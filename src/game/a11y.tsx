import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

/**
 * Accessibility settings. Stored separately from the game save so changing
 * them never touches a student's progress or answers.
 */
export type A11ySettings = {
  /** Action-list controls, no walking, dialog in a caption box, stage hidden from screen readers. */
  simple: boolean
  largeText: boolean
  contrast: boolean
  readableFont: boolean
  reduceMotion: boolean
  readAloud: boolean
  captions: boolean
}

const KEY = 'static-falls-a11y-v1'

export const DEFAULT_A11Y: A11ySettings = {
  simple: false,
  largeText: false,
  contrast: false,
  readableFont: false,
  reduceMotion: false,
  readAloud: false,
  captions: true,
}

function load(): A11ySettings {
  if (typeof window === 'undefined') return DEFAULT_A11Y
  const base = {
    ...DEFAULT_A11Y,
    reduceMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    contrast: window.matchMedia?.('(prefers-contrast: more)').matches ?? false,
  }
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? { ...base, ...(JSON.parse(raw) as Partial<A11ySettings>) } : base
  } catch {
    return base
  }
}

type Ctx = { a: A11ySettings; set: (patch: Partial<A11ySettings>) => void; announce: (msg: string) => void }
const A11yContext = createContext<Ctx>({ a: DEFAULT_A11Y, set: () => {}, announce: () => {} })
export const useA11y = () => useContext(A11yContext)

export function A11yProvider({ children }: { children: React.ReactNode }) {
  const [a, setA] = useState<A11ySettings>(DEFAULT_A11Y)
  const [msg, setMsg] = useState('')
  useEffect(() => setA(load()), [])

  const set = useCallback((patch: Partial<A11ySettings>) => {
    setA((cur) => {
      const next = { ...cur, ...patch }
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }, [])

  /* Toggle the text between two equal strings so repeated messages are still read. */
  const flip = useRef(false)
  const announce = useCallback((m: string) => {
    flip.current = !flip.current
    setMsg(m + (flip.current ? '' : ' '))
  }, [])

  const cls = [
    'a11y-root',
    a.simple && 'a11y-simple',
    a.largeText && 'a11y-large',
    a.contrast && 'a11y-contrast',
    a.readableFont && 'a11y-font',
    a.reduceMotion && 'a11y-calm',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <A11yContext.Provider value={{ a, set, announce }}>
      <div className={cls}>
        {children}
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {msg}
        </div>
      </div>
    </A11yContext.Provider>
  )
}

/* ------------------------------------------------------------------ */

export function speak(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 0.95
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
}

/* ------------------------------------------------------------------ */

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'

/**
 * Modal behaviour for panels: moves focus in, keeps Tab inside, closes on
 * Escape, and gives focus back to where it was when the panel closes.
 */
export function useModal<T extends HTMLElement>(onClose?: () => void) {
  const ref = useRef<T>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const prev = document.activeElement as HTMLElement | null
    if (!el.contains(document.activeElement)) {
      const auto = el.querySelector<HTMLElement>('[autofocus], [data-autofocus]')
      ;(auto ?? el).focus()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeRef.current) {
        e.stopPropagation()
        closeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => x.offsetParent !== null)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    el.addEventListener('keydown', onKey)
    return () => {
      el.removeEventListener('keydown', onKey)
      window.setTimeout(() => restoreFocus(prev), 0)
    }
  }, [])

  return ref
}

/** Focus an element if it's still on the page, otherwise the game's "home" control. */
export function restoreFocus(prev: HTMLElement | null) {
  if (document.querySelector('.panel-backdrop')) return
  if (prev && prev.isConnected && prev !== document.body) return prev.focus()
  document.querySelector<HTMLElement>('[data-focus-home]')?.focus()
}

/* ------------------------------------------------------------------ */

const OPTIONS: { key: keyof A11ySettings; label: string; help: string }[] = [
  {
    key: 'simple',
    label: 'Accessible controls',
    help: 'Play with a list of buttons instead of pointing and clicking. No walking or pixel hunting. Dialog appears in a caption box with a Continue button. Works with a keyboard, switch access and screen readers.',
  },
  { key: 'largeText', label: 'Larger text', help: 'Makes text in the game, lessons and menus about 30% bigger.' },
  { key: 'contrast', label: 'High contrast', help: 'Solid backgrounds behind all text, brighter colours and stronger outlines.' },
  {
    key: 'readableFont',
    label: 'Easy-to-read font',
    help: 'Swaps the pixel fonts for Atkinson Hyperlegible, a font designed for readers with low vision.',
  },
  {
    key: 'reduceMotion',
    label: 'Reduce motion',
    help: 'Turns off flicker, bobbing, glitch and fade effects, and shows recap text all at once instead of typing it out.',
  },
  {
    key: 'readAloud',
    label: 'Read dialog aloud',
    help: 'Your device reads each line of dialog out loud. Lessons also get a "Read aloud" button.',
  },
  { key: 'captions', label: 'Captions on videos', help: 'Turns on captions by default in the YouTube videos.' },
]

export function A11yPanel({ onClose }: { onClose: () => void }) {
  const { a, set } = useA11y()
  const ref = useModal<HTMLDivElement>(onClose)
  return (
    <div className="panel-backdrop" onClick={onClose}>
      <div
        ref={ref}
        className="panel a11y-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="a11y-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="panel__header">
          <div>
            <div className="panel__kicker">Settings</div>
            <h2 id="a11y-title">Accessibility options</h2>
          </div>
          <button className="px-btn px-btn--ghost" onClick={onClose} aria-label="Close accessibility options">
            ✕
          </button>
        </header>
        <div className="panel__body">
          <p className="a11y-panel__intro">
            Turn on anything that helps. These settings are saved in this browser and don’t affect your progress or
            answers.
          </p>
          <ul className="a11y-options">
            {OPTIONS.map((o) => (
              <li key={o.key}>
                <label className="a11y-option">
                  <input
                    type="checkbox"
                    checked={a[o.key]}
                    onChange={(e) => set({ [o.key]: e.target.checked })}
                    aria-describedby={`a11y-help-${o.key}`}
                  />
                  <span className="a11y-option__label">{o.label}</span>
                </label>
                <p className="a11y-option__help" id={`a11y-help-${o.key}`}>
                  {o.help}
                </p>
              </li>
            ))}
          </ul>
          <div className="btn-row">
            <button
              className="px-btn"
              onClick={() =>
                set({ simple: true, largeText: true, contrast: true, readableFont: true, reduceMotion: true, captions: true })
              }
            >
              Turn on all display options
            </button>
            <button className="px-btn" onClick={() => set(DEFAULT_A11Y)}>
              Reset to default
            </button>
          </div>
          <div className="howto">
            <strong>Keyboard</strong>
            <p>Tab / Shift+Tab moves between buttons. Enter or Space presses them.</p>
            <p>Enter, Space or Escape continues dialog. Escape closes a panel.</p>
            <p>You can also use your browser’s zoom (Ctrl/Cmd and +). The game resizes to fit.</p>
          </div>
        </div>
        <footer className="panel__footer">
          <span />
          <button className="px-btn px-btn--go" onClick={onClose}>
            Done
          </button>
        </footer>
      </div>
    </div>
  )
}
