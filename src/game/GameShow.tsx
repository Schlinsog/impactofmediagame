import { useEffect, useMemo, useRef, useState } from 'react'
import { speak, stopSpeaking, useA11y, useModal } from './a11y'
import { ESSENTIAL_QUESTIONS } from './content'
import { SPEAKERS } from './scenes'
import { KinescopeTV } from './sprites'
import {
  CLEAR_SIGNAL,
  LIFELINES,
  ROUND_INFO,
  buildPlan,
  canPop,
  checkPass,
  cleanPass,
  finishRun,
  formatPass,
  popped,
  rewindText,
  scorecardLines,
  tally,
  type LifelineId,
  type PlanItem,
  type PlanQ,
} from './show'
import { wordCount, type GameState, type ShowResult, type ShowRun, type ShowSave } from './state'

type Props = {
  s: GameState
  update: (fn: (s: GameState) => GameState) => void
  onClose: () => void
}

const MIN_WORDS = 60

type Who = keyof typeof SPEAKERS
const CHEERS: [Who, string][] = [
  ['priya', 'YES! Clear signal!'],
  ['gus', 'Now THAT’S active thinking.'],
  ['jordan', 'Ooh, they saw right through it.'],
  ['marcus', 'Okay, okay, I’m taking notes.'],
  ['rosa', 'Writing that one in my media diary!'],
  ['kinescope', 'Splendid! Crystal-clear reception!'],
]
const JEERS: [Who, string][] = [
  ['feed', 'Static! Delicious static.'],
  ['feed', 'Shhh… just keep scrolling.'],
  ['feed', 'See? You should let ME decide.'],
  ['kinescope', 'A little fuzz! Shake it off. Next question!'],
  ['gus', 'Happens to the best of us. I watched cooking videos for nine hours.'],
]
const ROUND_LINES: [string, string][] = [
  ['Ladies, gentlemen and detectives, welcome to the first-ever broadcast of STATIC FALLS LIVE!', 'Ha! You’ll be begging for my recommendations by round two.'],
  ['Round two! The townspeople have been busy. Tell us how they’re using their media.', 'Active, passive… who cares? Just watch.'],
  ['Round three! New residents, new feeds. Can you think like an algorithm, and then outsmart one?', 'Finally, a round about ME.'],
  ['Round four! Every great idea has a source. Who said it?', 'I said it. I said ALL of it. …No? Fine.'],
  ['The final round. THE FEED has a challenge for you.', 'One question. Bet big, or are you scared of losing your precious points?'],
]

const newSeed = () => Math.floor(Math.random() * 2 ** 31)

export function GameShow({ s, update, onClose }: Props) {
  const show: ShowSave = s.show ?? {}
  const passOk = !!show.pass && checkPass(s.name, show.pass)
  const [practice, setPractice] = useState<ShowResult | null>(null)
  const ref = useModal<HTMLDivElement>(onClose)

  const setShow = (fn: (sh: ShowSave) => ShowSave) => update((st) => ({ ...st, show: fn(st.show ?? {}) }))

  let body: React.ReactNode
  if (!passOk) body = <PassGate name={s.name} onPass={(pass) => setShow((sh) => ({ ...sh, pass }))} />
  else if (show.run)
    body = (
      <RunView
        key={show.run.seed}
        s={s}
        run={show.run}
        setRun={(fn) => setShow((sh) => (sh.run ? { ...sh, run: fn(sh.run) } : sh))}
        onFinish={(result) => {
          if (show.run?.practice) {
            setPractice(result)
            setShow((sh) => ({ ...sh, run: undefined }))
          } else setShow((sh) => ({ ...sh, run: undefined, official: sh.official ?? result }))
        }}
      />
    )
  else
    body = (
      <Lobby
        s={s}
        official={show.official}
        practice={practice}
        onStart={() => {
          setPractice(null)
          setShow((sh) => ({
            ...sh,
            run: { seed: newSeed(), practice: !!sh.official, startedAt: new Date().toISOString(), idx: 0, picks: {}, life: {} },
          }))
        }}
        onClose={onClose}
      />
    )

  return (
    <div className="panel-backdrop">
      <div ref={ref} className="panel show-panel" role="dialog" aria-modal="true" aria-labelledby="show-title" tabIndex={-1}>
        <header className="panel__header show-header">
          <div className="show-marquee" aria-hidden="true">
            {Array.from({ length: 18 }).map((_, i) => (
              <span key={i} />
            ))}
          </div>
          <div>
            <div className="panel__kicker">Unit 1 · Summative game show</div>
            <h2 id="show-title" className="show-logo">
              STATIC FALLS <span>LIVE!</span>
            </h2>
          </div>
          <button className="px-btn px-btn--ghost" onClick={onClose} aria-label="Close the show (your place is saved)">
            ✕
          </button>
        </header>
        {body}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function HostLine({ who, text }: { who: Who; text: string }) {
  const sp = SPEAKERS[who]
  return (
    <div className={`show-line show-line--${who}`}>
      {who === 'kinescope' && <KinescopeTV talking className="show-line__tv" />}
      <p>
        <strong style={{ color: sp.color }}>{sp.name}:</strong> <span style={{ color: sp.color }}>{text}</span>
      </p>
    </div>
  )
}

function PassGate({ name, onPass }: { name: string; onPass: (pass: string) => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  return (
    <div className="panel__body">
      <HostLine who="kinescope" text="The studio is ready, detective! But nobody goes on air without a SHOW PASS from your teacher." />
      <p>
        Your teacher hands out Show Passes after reading your Field Notes. Each pass is made for one student’s name, so a
        friend’s pass won’t work for you.
      </p>
      <form
        className="show-pass"
        onSubmit={(e) => {
          e.preventDefault()
          if (checkPass(name, code)) return onPass(cleanPass(code))
          setError(
            `That Show Pass doesn’t match the name “${name}”. Check the code with your teacher, and make sure the pass was made for this exact name.`,
          )
        }}
      >
        <label htmlFor="show-pass-input">
          Show Pass for <strong>{name || '(no name)'}</strong>
        </label>
        <div className="title-screen__row">
          <input
            id="show-pass-input"
            className="code-input"
            value={code}
            onChange={(e) => (setCode(e.target.value.toUpperCase()), setError(''))}
            placeholder="ABC-123"
            maxLength={10}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-describedby={error ? 'show-pass-error' : undefined}
            data-autofocus
          />
          <button className="px-btn px-btn--go" disabled={cleanPass(code).length < 6}>
            Go on air ▶
          </button>
        </div>
      </form>
      {error && (
        <p id="show-pass-error" className="save-error show-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Lobby({
  s,
  official,
  practice,
  onStart,
  onClose,
}: {
  s: GameState
  official?: ShowResult
  practice: ShowResult | null
  onStart: () => void
  onClose: () => void
}) {
  if (official || practice)
    return (
      <>
        <div className="panel__body">
          {practice && (
            <>
              <p className="show-banner">PRACTICE RUN: this doesn’t change your official score.</p>
              <Results name={s.name} r={practice} practice />
              <hr className="show-rule" />
            </>
          )}
          {official && <Results name={s.name} r={official} />}
        </div>
        <footer className="panel__footer">
          <span className="lesson__count">Your official score is locked in. Practice runs are just for fun.</span>
          <div className="btn-row">
            <button className="px-btn" onClick={onStart}>
              ↻ Practice run
            </button>
            <button className="px-btn px-btn--go" onClick={onClose} data-autofocus>
              Done ▶
            </button>
          </div>
        </footer>
      </>
    )
  return (
    <>
      <div className="panel__body">
        <HostLine who="kinescope" text={`Welcome to the studio, ${s.name || 'detective'}! Tonight, the whole town is watching.`} />
        <HostLine who="feed" text="And I’m back. Get ONE question wrong and they’ll all come crawling back to their feeds." />
        <h3 className="slide__title">How the show works</h3>
        <ol className="show-rounds">
          {ROUND_INFO.map((r, i) => (
            <li key={r.name}>
              <strong>
                Round {i + 1}: {r.name}
              </strong>{' '}
              {r.blurb} <em>({r.each})</em>
            </li>
          ))}
          <li>
            <strong>Final Broadcast:</strong> a short written editorial your teacher scores.
          </li>
        </ol>
        <ul className="rules">
          <li>
            <strong>One answer per question.</strong> No take-backs, so read carefully. There is no timer.
          </li>
          <li>
            <strong>ON AIR streak:</strong> three right in a row and every answer is worth 1.5× until you miss.
          </li>
          <li>
            <strong>Lifelines</strong> (one of each):{' '}
            {(Object.keys(LIFELINES) as LifelineId[]).map((l, i) => (
              <span key={l}>
                {i > 0 && ' · '}
                {LIFELINES[l].icon} {LIFELINES[l].name}: {LIFELINES[l].rule}
              </span>
            ))}{' '}
            Every lifeline you don’t use is worth a 100-point bonus at the end.
          </li>
          <li>
            <strong>This is your official run.</strong> Your first finished show is the score that counts. If you close the
            show, your place is saved and you’ll pick up on the same question.
          </li>
        </ul>
      </div>
      <footer className="panel__footer">
        <span className="lesson__count">Top score in your class wins the Golden Ticket!</span>
        <button className="px-btn px-btn--go" onClick={onStart} data-autofocus>
          🔴 Go live! ▶
        </button>
      </footer>
    </>
  )
}

/* ------------------------------------------------------------------ */

function RunView({
  s,
  run,
  setRun,
  onFinish,
}: {
  s: GameState
  run: ShowRun
  setRun: (fn: (r: ShowRun) => ShowRun) => void
  onFinish: (r: ShowResult) => void
}) {
  const plan = useMemo(() => buildPlan(run.seed), [run.seed])
  const t = tally(plan, run)
  const idx = Math.min(run.idx, plan.length - 1)
  const item = plan[idx]
  const next = () => setRun((r) => ({ ...r, idx: r.idx + 1 }))
  const round = item.t === 'round' || item.t === 'q' ? item.round : item.t === 'wager' ? 4 : null

  const { a } = useA11y()
  const body = useRef<HTMLDivElement>(null)
  const [readingAt, setReadingAt] = useState<number | null>(null)
  const reading = readingAt === idx
  const first = useRef(true)
  useEffect(() => {
    stopSpeaking()
    if (first.current) return void (first.current = false)
    const el = body.current
    if (el && !el.contains(document.activeElement)) el.focus()
  }, [idx])
  useEffect(() => () => stopSpeaking(), [])

  const inRound = round === null ? [] : plan.filter((p) => p.t === 'q' && p.round === round)
  const qNum = item.t === 'q' ? inRound.indexOf(item) + 1 : 0

  return (
    <>
      <div className="show-hud" aria-label="Scoreboard">
        <span className="show-hud__score">
          SCORE <strong>{t.score}</strong>
        </span>
        <span className="show-hud__round">
          {round === null ? 'Final Broadcast' : `Round ${round + 1} of 5`}
          {qNum > 0 && ` · Q${qNum}/${inRound.length}`}
        </span>
        <span className={`show-hud__streak ${t.onAir ? 'is-on' : ''}`}>
          <span className="on-air-lamp" aria-hidden="true">
            ON AIR
          </span>
          <span className="sr-only">{t.onAir ? 'ON AIR: answers are worth 1.5 times. ' : ''}</span>
          Streak {t.streak}
        </span>
        <span className="show-hud__life">
          {(Object.keys(LIFELINES) as LifelineId[]).map((l) => (
            <span key={l} className={run.life[l] !== undefined ? 'is-used' : ''} title={LIFELINES[l].name}>
              <span aria-hidden="true">{LIFELINES[l].icon}</span>
              <span className="sr-only">
                {LIFELINES[l].name} {run.life[l] !== undefined ? 'used' : 'available'}.
              </span>
            </span>
          ))}
        </span>
      </div>
      <div className="panel__body" key={idx} ref={body} tabIndex={-1} role="group" aria-label={`Show step ${idx + 1} of ${plan.length}`}>
        {item.t === 'round' && <RoundCard round={item.round} />}
        {item.t === 'q' && <QuestionView q={item} idx={idx} run={run} setRun={setRun} t={t} />}
        {item.t === 'wager' && (
          <WagerView score={t.score} max={t.wagerMax} onBet={(bet) => setRun((r) => ({ ...r, wager: bet, idx: r.idx + 1 }))} />
        )}
        {item.t === 'broadcast' && <BroadcastView run={run} setRun={setRun} />}
      </div>
      <footer className="panel__footer">
        <span className="lesson__count">
          {run.practice ? 'Practice run' : 'Official run'} · your place is saved
          {(a.readAloud || a.simple) && typeof window !== 'undefined' && 'speechSynthesis' in window && (
            <button
              className={`px-btn lesson__read ${reading ? 'is-on' : ''}`}
              aria-pressed={reading}
              onClick={() => {
                if (reading) return stopSpeaking(), setReadingAt(null)
                speak(body.current?.innerText ?? '')
                setReadingAt(idx)
              }}
            >
              {reading ? '■ Stop reading' : '🔈 Read aloud'}
            </button>
          )}
        </span>
        <StepButton item={item} idx={idx} run={run} plan={plan} onNext={next} onFinish={() => onFinish(finishRun(s, plan, run))} />
      </footer>
    </>
  )
}

function StepButton({
  item,
  idx,
  run,
  plan,
  onNext,
  onFinish,
}: {
  item: PlanItem
  idx: number
  run: ShowRun
  plan: PlanItem[]
  onNext: () => void
  onFinish: () => void
}) {
  const btn = useRef<HTMLButtonElement>(null)
  const answered = item.t === 'q' && run.picks[idx] !== undefined
  useEffect(() => {
    if (answered) btn.current?.focus()
  }, [answered])
  if (item.t === 'round')
    return (
      <button className="px-btn px-btn--go" onClick={onNext} data-autofocus>
        {item.round === 4 ? 'Hear the challenge ▶' : 'Start round ▶'}
      </button>
    )
  if (item.t === 'q') {
    const lastOfRound = plan[idx + 1]?.t !== 'q'
    return (
      <button ref={btn} className="px-btn px-btn--go" disabled={!answered} onClick={onNext}>
        {lastOfRound ? 'Next round ▶' : 'Next question ▶'}
      </button>
    )
  }
  if (item.t === 'broadcast') {
    const ok = wordCount(run.text ?? '') >= MIN_WORDS && run.eq !== undefined
    return (
      <button className="px-btn px-btn--go" disabled={!ok} onClick={onFinish}>
        Sign off ★
      </button>
    )
  }
  return null
}

function RoundCard({ round }: { round: 0 | 1 | 2 | 3 | 4 }) {
  const info = ROUND_INFO[round]
  const [host, feed] = ROUND_LINES[round]
  return (
    <div className="show-round">
      <p className="show-round__num">ROUND {round + 1}</p>
      <h3 className="show-round__name">{info.name}</h3>
      <p>{info.blurb}</p>
      <p className="show-round__pts">{info.each}</p>
      <HostLine who="kinescope" text={host} />
      <HostLine who="feed" text={feed} />
    </div>
  )
}

function QuestionView({
  q,
  idx,
  run,
  setRun,
  t,
}: {
  q: PlanQ
  idx: number
  run: ShowRun
  setRun: (fn: (r: ShowRun) => ShowRun) => void
  t: ReturnType<typeof tally>
}) {
  const pick = run.picks[idx]
  const answered = pick !== undefined
  const out = t.outcomes[idx]
  const hidden = run.life.pop === idx ? popped(q, run.seed, idx) : []
  const lifeHere = (l: LifelineId) => run.life[l] === idx
  const takeLife = (l: LifelineId) => setRun((r) => (r.life[l] !== undefined ? r : { ...r, life: { ...r.life, [l]: idx } }))
  const lifeOk = (l: LifelineId) =>
    !answered && !q.wager && run.life[l] === undefined && (l !== 'pop' || canPop(q)) && !(l === 'hint' && lifeHere('rewind')) && !(l === 'rewind' && lifeHere('hint'))
  const reaction = useMemo(() => {
    const list = out?.correct ? CHEERS : JEERS
    return list[(run.seed + idx) % list.length]
  }, [out?.correct, run.seed, idx])
  const rewind = lifeHere('rewind') ? rewindText(q.source) : null

  return (
    <div className="quiz show-q">
      {q.wager && <p className="show-banner">Your bet: {run.wager ?? 0} points</p>}
      {q.context && (
        <div className="show-context">
          <p className="show-context__title">
            <span className="on-air-dot" aria-hidden="true" /> {q.context.title}
          </p>
          {q.context.lines.length > 1 ? (
            <ul>
              {q.context.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          ) : (
            <p className="show-context__one">“{q.context.lines[0]}”</p>
          )}
        </div>
      )}
      <h3 className="quiz__prompt">{q.prompt}</h3>
      <div className={`quiz__options ${q.fixed && q.options.length <= 3 ? 'show-q__row' : ''}`}>
        {q.options.map((o, i) => {
          if (hidden.includes(i)) return null
          const right = answered && i === q.answer
          const wrong = answered && i === pick && i !== q.answer
          return (
            <button
              key={i}
              className={`quiz__opt ${right ? 'is-right' : ''} ${wrong ? 'is-wrong' : ''} ${answered && i === pick ? 'is-selected' : ''}`}
              disabled={answered}
              onClick={() => setRun((r) => (r.picks[idx] !== undefined ? r : { ...r, picks: { ...r.picks, [idx]: i } }))}
            >
              {!q.fixed || q.options.length > 3 ? <span className="quiz__letter">{String.fromCharCode(65 + i)}</span> : null} {o}
              {right && <span className="sr-only"> (correct answer)</span>}
              {wrong && <span className="sr-only"> (your answer, not correct)</span>}
            </button>
          )
        })}
      </div>

      {!answered && !q.wager && (
        <div className="show-lifelines" role="group" aria-label="Lifelines">
          {(Object.keys(LIFELINES) as LifelineId[]).map((l) => (
            <button key={l} className="px-btn" disabled={!lifeOk(l)} onClick={() => takeLife(l)} title={LIFELINES[l].rule}>
              {LIFELINES[l].icon} {LIFELINES[l].name}
              <span className="sr-only">. {run.life[l] !== undefined ? 'Already used.' : LIFELINES[l].rule}</span>
            </button>
          ))}
        </div>
      )}
      {lifeHere('hint') && <HostLine who="kinescope" text={`Psst… ${q.hint} (This one is worth half points.)`} />}
      {lifeHere('pop') && <p className="show-note">🫧 POP! Two wrong answers vanished.</p>}
      {rewind && (
        <div className="show-rewind">
          <p className="show-context__title">📼 REWIND: {rewind.title}</p>
          {rewind.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <p className="show-note">This question now scores 0, but your streak is safe.</p>
        </div>
      )}

      {answered && out && (
        <>
          <p className={`quiz__feedback ${out.correct ? 'is-right' : 'is-wrong'}`} role="status">
            {out.correct
              ? `✔ ${q.wager ? `You won your bet! +${out.earned}` : `+${out.earned} points${out.onAir ? ' (ON AIR ×1.5)' : ''}`}. ${q.explain}`
              : `✘ ${q.wager && out.earned < 0 ? `You lost your bet: ${out.earned}. ` : ''}The answer was: ${q.options[q.answer]}. ${q.explain}`}
          </p>
          <HostLine who={reaction[0]} text={reaction[1]} />
        </>
      )}
    </div>
  )
}

function WagerView({ score, max, onBet }: { score: number; max: number; onBet: (bet: number) => void }) {
  const options = Array.from(new Set([0, Math.floor(max / 2 / 50) * 50, max]))
  return (
    <div className="show-round">
      <p className="show-round__num">THE WAGER</p>
      <HostLine who="feed" text={`You have ${score} points. Bet up to ${max} of them on ONE question. Get it right, win the bet. Get it wrong… it’s mine.`} />
      <HostLine who="kinescope" text="This question pulls the whole unit together. Choose your bet before you see it!" />
      {max === 0 && <p>You need at least 100 points to place a bet, so this one is just for glory.</p>}
      <div className="btn-row show-wager" role="group" aria-label="Choose your bet">
        {options.map((b) => (
          <button key={b} className={`px-btn ${b === max && b > 0 ? 'px-btn--hint' : ''}`} onClick={() => onBet(b)}>
            {b === 0 ? 'Bet nothing' : b === max ? `Bet the max: ${b}` : `Bet ${b}`}
          </button>
        ))}
      </div>
    </div>
  )
}

function BroadcastView({ run, setRun }: { run: ShowRun; setRun: (fn: (r: ShowRun) => ShowRun) => void }) {
  const text = run.text ?? ''
  const count = wordCount(text)
  return (
    <div className="text-answer">
      <p className="show-round__num">FINAL BROADCAST</p>
      <HostLine
        who="kinescope"
        text="The cameras are yours for one minute. Deliver an on-air editorial to the whole town. Your teacher scores this part."
      />
      <h3 className="quiz__prompt" id="eq-pick">
        1. Choose ONE Essential Question:
      </h3>
      <div className="show-eqs" role="radiogroup" aria-labelledby="eq-pick">
        {ESSENTIAL_QUESTIONS.map((q, i) => (
          <button
            key={q}
            role="radio"
            aria-checked={run.eq === i}
            className={`quiz__opt ${run.eq === i ? 'is-selected' : ''}`}
            onClick={() => setRun((r) => ({ ...r, eq: i }))}
          >
            <span className="quiz__check" aria-hidden="true">
              {run.eq === i ? '◉' : '○'}
            </span>{' '}
            {q}
          </button>
        ))}
      </div>
      <h3 className="quiz__prompt" id="bc-q">
        2. Answer it on air
      </h3>
      <p className="text-answer__helper" id="bc-help">
        Aim for {MIN_WORDS}–100 words. Make a clear claim, use ONE specific idea from a video or reading (O’Neil, Pariser,
        Postman, The Social Dilemma or the PBS video), and give an example from your own media life.
      </p>
      <textarea
        aria-labelledby="bc-q"
        aria-describedby="bc-help bc-count"
        rows={7}
        value={text}
        onChange={(e) => setRun((r) => ({ ...r, text: e.target.value }))}
        placeholder="Good evening, Static Falls…"
      />
      <div className={`text-answer__count ${count >= MIN_WORDS ? 'is-ok' : ''}`} id="bc-count">
        {count} / {MIN_WORDS} words {count >= MIN_WORDS ? '✔' : ''}
        {run.eq === undefined && ' · choose a question above'}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function exportText(name: string, r: ShowResult) {
  return scorecardLines(name, r).join('\n')
}

export function Results({ name, r, practice = false }: { name: string; r: ShowResult; practice?: boolean }) {
  const [copied, setCopied] = useState(false)
  const text = exportText(name, r)
  const bonus = (3 - r.lifelinesUsed.length) * 100
  const file = `static-falls-live-${(name || 'student').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`
  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    const el = document.createElement('a')
    el.href = url
    el.download = file
    document.body.appendChild(el)
    el.click()
    el.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const print = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const pre = w.document.createElement('pre')
    pre.style.cssText = 'font: 14px/1.5 Georgia, serif; white-space: pre-wrap; max-width: 46rem; margin: 2rem auto;'
    pre.textContent = text
    w.document.title = 'Static Falls LIVE! scorecard'
    w.document.body.appendChild(pre)
    w.print()
  }
  return (
    <section className="show-results" aria-label={practice ? 'Practice run results' : 'Official results'}>
      <p className="show-round__num">{practice ? 'PRACTICE RESULTS' : 'OFFICIAL SCORECARD'}</p>
      <p className="show-results__score">
        {r.score}
        <span> points</span>
      </p>
      <p className="show-results__acc">
        Accuracy: <strong>{r.accuracy}%</strong> <span className="show-note">(rounds 1–4, before streaks and bonuses)</span>
      </p>
      {r.accuracy >= CLEAR_SIGNAL && (
        <p className="clear-signal">★ CLEAR SIGNAL ★ You scored {CLEAR_SIGNAL}% or more!</p>
      )}
      <table className="show-table">
        <tbody>
          {r.rounds.map((x, i) => (
            <tr key={x.name}>
              <th scope="row">
                Round {i + 1}: {x.name}
              </th>
              <td>
                {x.earned} / {x.possible}
              </td>
            </tr>
          ))}
          <tr>
            <th scope="row">Round 5: THE FEED’s Challenge</th>
            <td>{r.wager && r.wager.bet > 0 ? `${r.wager.won ? '+' : '−'}${r.wager.bet}` : 'no bet'}</td>
          </tr>
          <tr>
            <th scope="row">Best ON AIR streak</th>
            <td>{r.bestStreak} in a row</td>
          </tr>
          <tr>
            <th scope="row">Lifelines used</th>
            <td>{r.lifelinesUsed.length ? r.lifelinesUsed.join(', ') : 'none'}{bonus ? ` (bonus +${bonus})` : ''}</td>
          </tr>
        </tbody>
      </table>
      {!practice && (
        <p className="show-verify">
          Verification code: <strong>{formatPass(r.verify)}</strong>
        </p>
      )}
      {!practice && (
        <p>Turn this scorecard in to your teacher. The top score in your class wins the Golden Ticket!</p>
      )}
      {r.missed.length > 0 && (
        <details className="show-review">
          <summary>Review what you missed ({r.missed.length})</summary>
          <ul>
            {r.missed.map((m, i) => (
              <li key={i}>
                <p>{m.prompt}</p>
                <p>
                  ✘ You said: {m.yours}
                  <br />✔ Answer: {m.correct}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}
      {!practice && (
        <div className="btn-row">
          <button
            className="px-btn"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text)
                setCopied(true)
                window.setTimeout(() => setCopied(false), 2000)
              } catch {
                /* clipboard blocked */
              }
            }}
          >
            {copied ? '✔ Copied' : '⧉ Copy scorecard'}
          </button>
          <button className="px-btn" onClick={download}>
            ⬇ Download .txt
          </button>
          <button className="px-btn px-btn--go" onClick={print}>
            ⎙ Print scorecard
          </button>
        </div>
      )}
    </section>
  )
}
