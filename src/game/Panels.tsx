import { useState } from 'react'
import { useModal } from './a11y'
import { ESSENTIAL_QUESTIONS, JOURNALS, JOURNAL_RULES, LESSONS, type LessonId, type Step } from './content'
import { MAP_LOCATIONS, tubeCount } from './scenes'
import { scorecardLines } from './show'
import type { GameState, SceneId } from './state'

function PanelShell({
  title,
  kicker,
  onClose,
  children,
  footer,
  className = '',
}: {
  title: string
  kicker?: string
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}) {
  const ref = useModal<HTMLDivElement>(onClose)
  return (
    <div className="panel-backdrop" onClick={onClose}>
      <div
        ref={ref}
        className={`panel ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="panel__header">
          <div>
            {kicker && <div className="panel__kicker">{kicker}</div>}
            <h2>{title}</h2>
          </div>
          <button className="px-btn px-btn--ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="panel__body">{children}</div>
        {footer && <footer className="panel__footer">{footer}</footer>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

export function MapPanel({
  s,
  onGo,
  onClose,
}: {
  s: GameState
  onGo: (scene: SceneId) => void
  onClose: () => void
}) {
  const [msg, setMsg] = useState<string | null>(null)
  return (
    <PanelShell title="Town Map of Static Falls" kicker={`Signal Tubes: ${tubeCount(s)} / 5`} onClose={onClose} className="map-panel">
      <div className="town-map">
        <svg className="town-map__roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M18 30 L34 72 L46 58 L78 62 M46 58 L66 30 L86 14" />
        </svg>
        {MAP_LOCATIONS.map((loc) => {
          const lock = loc.locked(s)
          const here = s.scene === loc.scene
          return (
            <button
              key={loc.scene}
              className={`map-pin ${lock ? 'is-locked' : ''} ${here ? 'is-here' : ''}`}
              style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
              aria-label={`${loc.label}. ${lock ? 'Locked' : here ? 'You are here' : loc.blurb}`}
              onClick={() => (lock ? setMsg(`${loc.label}: ${lock}`) : onGo(loc.scene))}
            >
              <span className="map-pin__dot" aria-hidden="true">{lock ? '🔒' : here ? '★' : '●'}</span>
              <span className="map-pin__label">{loc.label}</span>
              <span className="map-pin__blurb">{here ? 'You are here' : loc.blurb}</span>
            </button>
          )
        })}
      </div>
      <p className="map-msg" aria-live="polite">
        {msg ?? 'Choose a place to travel there.'}
      </p>
    </PanelShell>
  )
}

/* ------------------------------------------------------------------ */

const ORDER: LessonId[] = [
  'media',
  'diary',
  'consume',
  'algorithms',
  'more-algorithms',
  'ava',
  'jordan',
  'marcus',
  'priya',
  'bubbles',
  'essential',
]

function stepLabel(step: Step): string | null {
  if (step.kind === 'text' || step.kind === 'classify') return step.prompt
  return null
}

export function buildNotesText(s: GameState) {
  const out: string[] = []
  out.push('STATIC FALLS: A MEDIA LITERACY MYSTERY')
  out.push('Unit 1: Self Reflection · Field Notes')
  out.push(`Student: ${s.name || '(no name)'}`)
  out.push(`Exported: ${new Date().toLocaleString()}`)
  out.push(`Signal Tubes restored: ${s.flags['tubes-in'] ? 5 : tubeCount(s)} / 5`)
  out.push('')
  if (s.show?.official) {
    out.push('== Static Falls LIVE! (official run) ==')
    out.push(...scorecardLines(s.name, s.show.official).slice(2))
    out.push('')
  }
  for (const id of ORDER) {
    const lesson = LESSONS[id]
    const lines: string[] = []
    for (const step of lesson.steps) {
      if (step.kind === 'text') {
        const a = s.answers[step.id]
        if (a?.trim()) lines.push(`Q: ${step.prompt}\nA: ${a.trim()}`)
      } else if (step.kind === 'classify') {
        step.items.forEach((it, i) => {
          const c = s.answers[`${step.id}:${i}`]
          if (!c) return
          const why = s.answers[`${step.id}:${i}:why`]
          lines.push(`• “${it.text}” → ${c}${why ? `\n  Why: ${why.trim()}` : ''}`)
        })
      }
    }
    if (!lines.length) continue
    out.push(`== ${lesson.title} ${s.lessons[id] ? '(complete)' : '(in progress)'} ==`)
    out.push(...lines.map((l) => l + '\n'))
  }
  if (s.journals.length) {
    out.push('== Journal assignments (handwritten, 250+ words each) ==')
    for (const j of s.journals) out.push(`Journal #${JOURNALS[j].number}: ${JOURNALS[j].title}`)
  }
  return out.join('\n')
}

export function NotesPanel({ s, onClose }: { s: GameState; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const text = buildNotesText(s)
  const fileName = `field-notes-${(s.name || 'student').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }
  const print = () => {
    const w = window.open('', '_blank')
    if (!w) return
    const pre = w.document.createElement('pre')
    pre.style.cssText = 'font: 14px/1.5 Georgia, serif; white-space: pre-wrap; max-width: 46rem; margin: 2rem auto;'
    pre.textContent = text
    w.document.title = 'Field Notes'
    w.document.body.appendChild(pre)
    w.print()
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked */
    }
  }

  const answered = ORDER.flatMap((id) => LESSONS[id].steps.map((st) => ({ id, st }))).filter(
    ({ st }) => stepLabel(st) && (st.kind === 'text' ? s.answers[st.id]?.trim() : true),
  )
  const empty = answered.length === 0 && !s.show?.official

  return (
    <PanelShell
      title="Field Notes"
      kicker={`Reporter: ${s.name || 'unknown'}`}
      onClose={onClose}
      className="notes-panel"
      footer={
        <>
          <span className="lesson__count">Saved in this browser only. Export to turn in!</span>
          <div className="btn-row">
            <button className="px-btn" onClick={copy}>
              {copied ? '✔ Copied' : '⧉ Copy'}
            </button>
            <button className="px-btn" onClick={download}>
              ⬇ Download .txt
            </button>
            <button className="px-btn px-btn--go" onClick={print}>
              ⎙ Print
            </button>
          </div>
        </>
      }
    >
      {empty ? (
        <p className="empty">No answers yet. Every written answer you give in the game shows up here.</p>
      ) : (
        <pre className="notes-text" tabIndex={0} aria-label="Your field notes">
          {text}
        </pre>
      )}
    </PanelShell>
  )
}

/* ------------------------------------------------------------------ */

export function JournalPanel({ s, onClose }: { s: GameState; onClose: () => void }) {
  return (
    <PanelShell title="Composition Notebook" kicker="Daily Journal" onClose={onClose} className="journal-panel">
      <blockquote className="slide__quote">
        {JOURNAL_RULES.quote}
        <cite>— {JOURNAL_RULES.quoteBy}</cite>
      </blockquote>
      <h3 className="slide__title">Instructions & Expectations</h3>
      <ul className="rules">
        {JOURNAL_RULES.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <h3 className="slide__title">Assigned Journals</h3>
      {s.journals.length === 0 && <p className="empty">No journals assigned yet. Ms. Okafor will give you the first one.</p>}
      {s.journals.map((id) => {
        const j = JOURNALS[id]
        return (
          <div className="journal-card" key={id}>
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
          </div>
        )
      })}
    </PanelShell>
  )
}

/* ------------------------------------------------------------------ */

export function EndingPanel({
  s,
  onNotes,
  onShow,
  onClose,
}: {
  s: GameState
  onNotes: () => void
  onShow: () => void
  onClose: () => void
}) {
  return (
    <PanelShell title="SIGNAL RESTORED" kicker="Unit 1 Complete" onClose={onClose} className="ending-panel">
      <div className="ending">
        <div className="ending__tubes" aria-hidden="true">
          {['#ff5a4f', '#ff9a2f', '#ffe14f', '#4fff7a', '#4fb4ff'].map((c) => (
            <span key={c} style={{ background: c, boxShadow: `0 0 18px ${c}` }} />
          ))}
        </div>
        <p>
          Thanks to you, {s.name || 'detective'}, the people of Static Falls can see past their feeds again. They
          still use their screens, but now they ask <em>why</em> they’re seeing what they see.
        </p>
        <h3 className="slide__title">You explored the Essential Questions</h3>
        <ul className="rules">
          {ESSENTIAL_QUESTIONS.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
        <p>
          Don’t forget: Journals #1–3 are handwritten (250+ words each), and your 4-day Media Diary starts Wednesday.
        </p>
        <p className="ending__show">
          📺 <strong>Coming up: STATIC FALLS LIVE!</strong> Turn in your Field Notes. Once your teacher reads them, they’ll
          give you a Show Pass to go on air for the end-of-unit game show. Use the tower console any time.
        </p>
      </div>
      <div className="btn-row btn-row--center">
        <button className="px-btn px-btn--go" onClick={onNotes}>
          Open my Field Notes to turn in
        </button>
        <button className="px-btn" onClick={onShow}>
          📺 I have a Show Pass
        </button>
        <button className="px-btn" onClick={onClose}>
          Keep exploring
        </button>
      </div>
    </PanelShell>
  )
}
