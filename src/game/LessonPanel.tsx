import { useEffect, useMemo, useRef, useState } from 'react'
import { speak, stopSpeaking, useA11y, useModal } from './a11y'
import { JOURNALS, JOURNAL_RULES, LESSONS, type LessonId, type Step } from './content'
import { wordCount } from './state'
import { VideoTV } from './VideoTV'

type Props = {
  lessonId: LessonId
  answers: Record<string, string>
  onAnswer: (key: string, value: string) => void
  onJournal: (id: 'j1' | 'j2' | 'j3') => void
  onClose: () => void
  onComplete: () => void
}

export function LessonPanel({ lessonId, answers, onAnswer, onJournal, onClose, onComplete }: Props) {
  const lesson = LESSONS[lessonId]
  const [idx, setIdx] = useState(0)
  /* steps that start unlocked; a video the student already watched or read stays unlocked when they come back */
  const autoOk = (s: Step) =>
    s.kind === 'info' || s.kind === 'journal' || (s.kind === 'video' && answers[`video:${s.video}`] === 'seen')
  const [ok, setOk] = useState(() => autoOk(lesson.steps[0]))
  const step = lesson.steps[idx]
  const last = idx === lesson.steps.length - 1

  const ref = useModal<HTMLDivElement>(onClose)
  const body = useRef<HTMLDivElement>(null)
  const { a } = useA11y()
  const [reading, setReading] = useState(false)
  /* move focus to the new step so screen readers start reading it */
  const firstStep = useRef(true)
  useEffect(() => {
    setReading(false)
    stopSpeaking()
    if (firstStep.current) return void (firstStep.current = false)
    const el = body.current
    if (el && !el.contains(document.activeElement)) el.focus()
  }, [idx])
  useEffect(() => () => stopSpeaking(), [])
  const readStep = () => {
    if (reading) {
      stopSpeaking()
      return setReading(false)
    }
    const text = body.current?.innerText ?? ''
    speak(text)
    setReading(true)
  }

  const next = () => {
    if (step.kind === 'journal') onJournal(step.journal)
    if (last) return onComplete()
    setOk(autoOk(lesson.steps[idx + 1]))
    setIdx(idx + 1)
  }

  return (
    <div className="panel-backdrop">
      <div ref={ref} className="panel lesson" role="dialog" aria-modal="true" aria-labelledby="lesson-title" tabIndex={-1}>
        <header className="panel__header">
          <div>
            <div className="panel__kicker">{lesson.slideRef}</div>
            <h2 id="lesson-title">{lesson.title}</h2>
          </div>
          <button className="px-btn px-btn--ghost" onClick={onClose} aria-label="Close lesson">
            ✕
          </button>
        </header>
        <div className="lesson__progress" aria-hidden="true">
          {lesson.steps.map((_, i) => (
            <span key={i} className={i < idx ? 'done' : i === idx ? 'now' : ''} />
          ))}
        </div>
        <div className="panel__body" key={idx} ref={body} tabIndex={-1} aria-label={`Step ${idx + 1} of ${lesson.steps.length}`} role="group">
          <StepView step={step} answers={answers} onAnswer={onAnswer} setOk={setOk} />
        </div>
        <footer className="panel__footer">
          <span className="lesson__count">
            Step {idx + 1} of {lesson.steps.length}
            {(a.readAloud || a.simple) && typeof window !== 'undefined' && 'speechSynthesis' in window && step.kind !== 'video' && (
              <button className={`px-btn lesson__read ${reading ? 'is-on' : ''}`} onClick={readStep} aria-pressed={reading}>
                {reading ? '■ Stop reading' : '🔈 Read aloud'}
              </button>
            )}
          </span>
          <button className="px-btn px-btn--go" disabled={!ok} onClick={next}>
            {last ? 'Finish ★' : step.kind === 'journal' ? 'Add to my journal list ▶' : 'Continue ▶'}
          </button>
        </footer>
      </div>
    </div>
  )
}

function StepView({
  step,
  answers,
  onAnswer,
  setOk,
}: {
  step: Step
  answers: Record<string, string>
  onAnswer: (k: string, v: string) => void
  setOk: (v: boolean) => void
}) {
  switch (step.kind) {
    case 'info':
      return (
        <div className="slide">
          <h3 className="slide__title">{step.title}</h3>
          {step.quote && (
            <blockquote className="slide__quote">
              {step.quote.text}
              <cite>— {step.quote.by}</cite>
            </blockquote>
          )}
          {step.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )
    case 'video':
      return (
        <VideoTV
          videoId={step.video}
          alreadySeen={answers[`video:${step.video}`] === 'seen'}
          onUnlock={() => {
            onAnswer(`video:${step.video}`, 'seen')
            setOk(true)
          }}
        />
      )
    case 'mc':
      return <MultipleChoice step={step} answers={answers} onAnswer={onAnswer} setOk={setOk} />
    case 'multi':
      return <MultiSelect step={step} answers={answers} onAnswer={onAnswer} setOk={setOk} />
    case 'classify':
      return <Classify step={step} answers={answers} onAnswer={onAnswer} setOk={setOk} />
    case 'text':
      return <TextAnswer step={step} answers={answers} onAnswer={onAnswer} setOk={setOk} />
    case 'journal': {
      const j = JOURNALS[step.journal]
      return (
        <div className="journal-card">
          <div className="journal-card__tag">NEW JOURNAL ASSIGNMENT</div>
          <h3>
            JOURNAL #{j.number}: “{j.title}”
          </h3>
          <ul>
            {j.prompt.map((p, i) => (
              <li key={i} className={i === 0 ? 'lead' : ''}>
                {p}
              </li>
            ))}
          </ul>
          <p className="journal-card__rules">
            ✎ Handwrite it in your journal · at least 250 words · label it with the date and “{j.title}”.
          </p>
          <p className="journal-card__quote">{JOURNAL_RULES.quote}</p>
        </div>
      )
    }
  }
}

function MultipleChoice({
  step,
  answers,
  onAnswer,
  setOk,
}: {
  step: Extract<Step, { kind: 'mc' }>
  answers: Record<string, string>
  onAnswer: (k: string, v: string) => void
  setOk: (v: boolean) => void
}) {
  const prev = answers[step.id] === step.options[step.answer]
  const [picked, setPicked] = useState<number | null>(prev ? step.answer : null)
  const [wrong, setWrong] = useState<number[]>([])
  useEffect(() => {
    if (prev) setOk(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const correct = picked === step.answer
  return (
    <div className="quiz">
      <h3 className="quiz__prompt">{step.prompt}</h3>
      <div className="quiz__options">
        {step.options.map((o, i) => (
          <button
            key={i}
            className={`quiz__opt ${i === picked && correct ? 'is-right' : ''} ${wrong.includes(i) ? 'is-wrong' : ''}`}
            disabled={correct}
            aria-describedby={wrong.includes(i) ? `${step.id}-fb` : undefined}
            onClick={() => {
              setPicked(i)
              if (i === step.answer) {
                onAnswer(step.id, o)
                setOk(true)
              } else setWrong((w) => [...w, i])
            }}
          >
            <span className="quiz__letter">{String.fromCharCode(65 + i)}</span> {o}
            {wrong.includes(i) && <span className="sr-only"> (not correct)</span>}
            {i === picked && correct && <span className="sr-only"> (correct)</span>}
          </button>
        ))}
      </div>
      {picked !== null && (
        <p className={`quiz__feedback ${correct ? 'is-right' : 'is-wrong'}`} role="status" id={`${step.id}-fb`}>
          {correct ? `✔ ${step.explain}` : `✘ Not quite. Hint: ${step.hint}`}
        </p>
      )}
    </div>
  )
}

function MultiSelect({
  step,
  answers,
  onAnswer,
  setOk,
}: {
  step: Extract<Step, { kind: 'multi' }>
  answers: Record<string, string>
  onAnswer: (k: string, v: string) => void
  setOk: (v: boolean) => void
}) {
  const prev = !!answers[step.id]
  const [sel, setSel] = useState<number[]>(prev ? step.answers : [])
  const [result, setResult] = useState<'right' | 'wrong' | null>(prev ? 'right' : null)
  useEffect(() => {
    if (prev) setOk(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const check = () => {
    const right = sel.length === step.answers.length && step.answers.every((a) => sel.includes(a))
    setResult(right ? 'right' : 'wrong')
    if (right) {
      onAnswer(step.id, step.answers.map((a) => step.options[a]).join('; '))
      setOk(true)
    }
  }
  return (
    <div className="quiz">
      <h3 className="quiz__prompt">{step.prompt}</h3>
      <div className="quiz__options" role="group" aria-label="Select all that apply">
        {step.options.map((o, i) => {
          const on = sel.includes(i)
          return (
            <button
              key={i}
              className={`quiz__opt ${on ? 'is-selected' : ''}`}
              aria-pressed={on}
              disabled={result === 'right'}
              onClick={() => {
                setResult(null)
                setSel((s) => (on ? s.filter((x) => x !== i) : [...s, i]))
              }}
            >
              <span className="quiz__check" aria-hidden="true">{on ? '■' : '□'}</span> {o}
            </button>
          )
        })}
      </div>
      {result !== 'right' && (
        <button className="px-btn" disabled={!sel.length} onClick={check}>
          Check my answer
        </button>
      )}
      {result && (
        <p className={`quiz__feedback is-${result}`} role="status">
          {result === 'right' ? `✔ ${step.explain}` : `✘ Not quite. Hint: ${step.hint}`}
        </p>
      )}
    </div>
  )
}

function Classify({
  step,
  answers,
  onAnswer,
  setOk,
}: {
  step: Extract<Step, { kind: 'classify' }>
  answers: Record<string, string>
  onAnswer: (k: string, v: string) => void
  setOk: (v: boolean) => void
}) {
  const [wrong, setWrong] = useState<Record<number, string>>({})
  const choiceOf = (i: number) => answers[`${step.id}:${i}`]
  const whyOf = (i: number) => answers[`${step.id}:${i}:why`] ?? ''

  const complete = useMemo(
    () =>
      step.items.every((it, i) => {
        const c = choiceOf(i)
        if (!c) return false
        if (it.answer && c !== it.answer) return false
        if (step.requireWhy && wordCount(whyOf(i)) < 6) return false
        return true
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [answers, step],
  )
  useEffect(() => setOk(complete), [complete, setOk])

  return (
    <div className="classify">
      <h3 className="quiz__prompt">{step.prompt}</h3>
      {step.items.map((it, i) => {
        const c = choiceOf(i)
        const locked = !!c && (!it.answer || c === it.answer)
        return (
          <div key={i} className={`classify__item ${locked ? 'is-done' : ''}`}>
            <p className="classify__text">“{it.text}”</p>
            <div className="classify__cats" role="group" aria-label={`Category for: ${it.text}`}>
              {step.categories.map((cat) => (
                <button
                  key={cat}
                  className={`chip ${c === cat ? 'is-on' : ''} ${wrong[i] === cat ? 'is-wrong' : ''}`}
                  aria-pressed={c === cat}
                  disabled={!!it.answer && locked}
                  onClick={() => {
                    if (it.answer && cat !== it.answer) {
                      setWrong((w) => ({ ...w, [i]: cat }))
                      return
                    }
                    setWrong((w) => ({ ...w, [i]: '' }))
                    onAnswer(`${step.id}:${i}`, cat)
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
            {wrong[i] && !locked && <p className="quiz__feedback is-wrong" role="status">✘ Hmm, look at the definitions again.</p>}
            {step.requireWhy && c && (
              <label className="classify__why">
                <span>Why? (at least 6 words)</span>
                <textarea
                  rows={2}
                  value={whyOf(i)}
                  onChange={(e) => onAnswer(`${step.id}:${i}:why`, e.target.value)}
                  placeholder="Because…"
                />
              </label>
            )}
            {locked && (!step.requireWhy || wordCount(whyOf(i)) >= 6) && (
              <p className="classify__note">💡 {it.note}</p>
            )}
          </div>
        )
      })}
    </div>
  )
}

function TextAnswer({
  step,
  answers,
  onAnswer,
  setOk,
}: {
  step: Extract<Step, { kind: 'text' }>
  answers: Record<string, string>
  onAnswer: (k: string, v: string) => void
  setOk: (v: boolean) => void
}) {
  const value = answers[step.id] ?? ''
  const count = wordCount(value)
  useEffect(() => setOk(count >= step.minWords), [count, step.minWords, setOk])
  return (
    <div className="text-answer">
      <h3 className="quiz__prompt" id={`${step.id}-q`}>
        {step.prompt}
      </h3>
      {step.helper && (
        <p className="text-answer__helper" id={`${step.id}-help`}>
          {step.helper}
        </p>
      )}
      <textarea
        aria-labelledby={`${step.id}-q`}
        aria-describedby={`${step.helper ? `${step.id}-help ` : ''}${step.id}-count`}
        rows={6}
        value={value}
        onChange={(e) => onAnswer(step.id, e.target.value)}
        placeholder="Type your answer in your own words…"
        autoFocus
      />
      <div className={`text-answer__count ${count >= step.minWords ? 'is-ok' : ''}`} id={`${step.id}-count`}>
        {count} / {step.minWords} words {count >= step.minWords ? '✔' : ''}
      </div>
    </div>
  )
}
