import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ITEMS, LESSONS, TUBES, type ItemId, type JournalId, type LessonId, type Line } from './content'
import { EndingPanel, JournalPanel, MapPanel, NotesPanel } from './Panels'
import { LessonPanel } from './LessonPanel'
import { GameShow } from './GameShow'
import { TeacherTools } from './TeacherTools'
import {
  CASE_STUDIES,
  SCENES,
  SPEAKERS,
  VERBS,
  objective,
  type Ctx,
  type Hotspot,
  type Panel,
  type Verb,
} from './scenes'
import { Character, FeedEye, ItemIcon, KinescopeHead, KinescopeTV, LOOKS, characterRows } from './sprites'
import {
  clearGame,
  downloadSaveFile,
  loadGame,
  newGame,
  readSaveFile,
  saveGame,
  type GameState,
  type SceneId,
} from './state'
import {
  createCloudSave,
  fetchCloudSave,
  formatCode,
  pushCloudSave,
  reconcile,
  type SyncStatus,
} from './cloud'
import { A11yPanel, A11yProvider, restoreFocus, speak, stopSpeaking, useA11y, useModal } from './a11y'
import { CLOUD_SAVES, bgUrl as img } from './hosting'

type Dialog = { lines: Line[]; i: number; after?: () => void }
type Overlay = Panel | 'ending' | { lesson: LessonId } | null

const TUBE_HEX = ['#ff5a4f', '#ff9a2f', '#ffe14f', '#4fff7a', '#4fb4ff']

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

function spriteAspect(rows: string[]) {
  return (Math.max(...rows.map((r) => r.length)) + 2) / (rows.length + 2)
}

export function Game() {
  const [state, setStateRaw] = useState<GameState | null>(null)
  const [localSave, setLocalSave] = useState<GameState | null>(null)
  const [booted, setBooted] = useState(false)
  const [sync, setSync] = useState<SyncStatus>('off')
  const [codeNotice, setCodeNotice] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [openShow, setOpenShow] = useState(false)
  const [teacher, setTeacher] = useState(false)
  const stateRef = useRef<GameState | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const inFlight = useRef(false)
  const again = useRef(false)
  const blocked = useRef(false)

  useEffect(() => {
    setLocalSave(loadGame())
    setBooted(true)
    const onHash = () => setTeacher(window.location.hash === '#teacher')
    onHash()
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  /** Changes that don't count as play (sync bookkeeping): saved locally, not re-synced. */
  const patch = useCallback((p: Partial<GameState>) => {
    if (!stateRef.current) return
    stateRef.current = { ...stateRef.current, ...p }
    saveGame(stateRef.current)
    setStateRaw(stateRef.current)
  }, [])

  /** Sends the current state to the cloud, creating a resume code the first time. */
  const flush = useCallback(
    async (keepalive = false) => {
      window.clearTimeout(timer.current)
      const s = stateRef.current
      if (!s || blocked.current || !CLOUD_SAVES) return
      if (inFlight.current) {
        again.current = true
        return
      }
      inFlight.current = true
      setSync('saving')
      try {
        if (!s.code) {
          const made = await createCloudSave(s)
          if (!made) return setSync('offline')
          patch({ code: made.code, rev: made.rev, syncedAt: s.savedAt })
          setCodeNotice(true)
          if ((stateRef.current?.savedAt ?? '') !== s.savedAt) again.current = true
          return setSync('saved')
        }
        if (s.savedAt === s.syncedAt) return setSync('saved')
        const r = await pushCloudSave(s, keepalive)
        if (r.status === 'saved') {
          patch({ rev: r.rev, syncedAt: s.savedAt })
          setSync('saved')
        } else if (r.status === 'conflict') {
          blocked.current = true
          again.current = false
          setSync('conflict')
          setConflict(true)
        } else if (r.status === 'missing') {
          // The cloud copy is gone (e.g. a test database was reset): make a fresh code.
          patch({ code: undefined, rev: undefined, syncedAt: undefined })
          again.current = true
        } else setSync('offline')
      } finally {
        inFlight.current = false
        if (again.current) {
          again.current = false
          timer.current = window.setTimeout(() => flush(), 300)
        }
      }
    },
    [patch],
  )

  const update = useCallback(
    (fn: (s: GameState) => GameState) => {
      if (!stateRef.current) return
      stateRef.current = { ...fn(stateRef.current), savedAt: new Date().toISOString() }
      saveGame(stateRef.current)
      setStateRaw(stateRef.current)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => flush(), 1500)
    },
    [flush],
  )

  // Push right away when the tab is hidden or closed, so nothing waits on the timer.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush(true)
    }
    const onPageHide = () => flush(true)
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [flush])

  // Retry when the connection comes back.
  useEffect(() => {
    const onOnline = () => flush()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [flush])

  const start = (s: GameState, show = false) => {
    setOpenShow(show)
    stateRef.current = s
    blocked.current = false
    setConflict(false)
    saveGame(s)
    setStateRaw(s)
    setSync(!CLOUD_SAVES ? 'off' : s.code ? 'saved' : 'saving')
    flush()
  }

  const quit = () => {
    flush()
    setLocalSave(stateRef.current)
    setStateRaw(null)
    stateRef.current = null
    setCodeNotice(false)
    setConflict(false)
  }

  if (teacher)
    return (
      <A11yProvider>
        <TeacherTools
          onExit={() => {
            window.history.replaceState(null, '', window.location.pathname + window.location.search)
            setTeacher(false)
          }}
        />
      </A11yProvider>
    )
  if (!state)
    return (
      <A11yProvider>
        <TitleScreen booted={booted} localSave={localSave} onStart={start} />
      </A11yProvider>
    )
  return (
    <A11yProvider>
      <Play
        state={state}
        stateRef={stateRef as React.RefObject<GameState>}
        update={update}
        sync={sync}
        onQuit={quit}
        openShow={openShow}
      />
      {codeNotice && state.code && <CodeNotice s={state} onClose={() => setCodeNotice(false)} />}
      {conflict && (
        <ConflictPanel
          s={state}
          onLoadCloud={(cloud) => start(cloud)}
          onKeepHere={(rev) => {
            blocked.current = false
            setConflict(false)
            patch({ rev, syncedAt: undefined })
            flush()
          }}
        />
      )}
    </A11yProvider>
  )
}

const SYNC_TEXT: Record<SyncStatus, string> = {
  off: 'Saved in this browser.',
  saving: 'Saving…',
  saved: 'Saved online and in this browser.',
  offline: 'Saved in this browser. Can’t reach the internet, so it will save online when you reconnect.',
  conflict: 'This game was played on another device. Choose which progress to keep.',
}

function SaveInfo({ s, sync }: { s: GameState; sync: SyncStatus }) {
  if (!CLOUD_SAVES)
    return (
      <div className="save-info">
        <p className="save-info__status is-off" role="status">
          Saved in this browser.
        </p>
        <p className="save-info__help">
          To keep playing at home or on another computer, choose “Download save file” below. Then open this game
          there and choose “Load save file”. Download a new one each time you stop playing.
        </p>
      </div>
    )
  return (
    <div className="save-info">
      {s.code ? (
        <p className="save-info__code">
          Resume code: <strong>{formatCode(s.code)}</strong>
        </p>
      ) : (
        <p className="save-info__code">Getting your resume code…</p>
      )}
      <p className={`save-info__status is-${sync}`} role="status">
        {SYNC_TEXT[sync]}
      </p>
      <p className="save-info__help">
        To keep playing at home or on another computer, open this game there and choose “I have a resume code”.
      </p>
    </div>
  )
}

function CodeNotice({ s, onClose }: { s: GameState; onClose: () => void }) {
  const ref = useModal<HTMLDivElement>(onClose)
  const [copied, setCopied] = useState(false)
  return (
    <div className="panel-backdrop panel-backdrop--top" onClick={onClose}>
      <div
        ref={ref}
        className="panel menu-panel code-notice"
        role="dialog"
        aria-modal="true"
        aria-labelledby="code-title"
        aria-describedby="code-desc"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="code-title">Your resume code</h2>
        <p className="code-notice__code" aria-label={`Resume code ${s.code!.split('').join(' ')}`}>
          {formatCode(s.code)}
        </p>
        <p id="code-desc">
          Write this down. Your game saves online as you play, so you can finish at home or on any computer by choosing “I
          have a resume code” on the title screen. You can see it again any time in ☰ Menu.
        </p>
        <div className="btn-col">
          <button className="px-btn px-btn--go" onClick={onClose} data-autofocus>
            Got it ▶
          </button>
          <button
            className="px-btn"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(formatCode(s.code))
                setCopied(true)
              } catch {
                /* clipboard blocked */
              }
            }}
          >
            {copied ? 'Copied ✓' : 'Copy code'}
          </button>
          <button className="px-btn" onClick={() => downloadSaveFile(s)}>
            Download a backup save file
          </button>
        </div>
      </div>
    </div>
  )
}

function ConflictPanel({
  s,
  onLoadCloud,
  onKeepHere,
}: {
  s: GameState
  onLoadCloud: (cloud: GameState) => void
  onKeepHere: (rev: number) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ref = useModal<HTMLDivElement>()
  const fetchCloud = async () => {
    setBusy(true)
    setError('')
    const r = await fetchCloudSave(s.code!)
    setBusy(false)
    if (!r.ok) setError(r.error)
    return r.ok ? r.state : null
  }
  return (
    <div className="panel-backdrop panel-backdrop--top">
      <div
        ref={ref}
        className="panel menu-panel"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="conflict-title"
        aria-describedby="conflict-desc"
        tabIndex={-1}
      >
        <h2 id="conflict-title">Saved on another device</h2>
        <p id="conflict-desc">
          Code {formatCode(s.code)} was played somewhere else (another computer or browser tab) after this one last saved.
          Which progress do you want to keep?
        </p>
        {error && (
          <p className="save-error" role="alert">
            {error}
          </p>
        )}
        <div className="btn-col">
          <button
            className="px-btn px-btn--go"
            disabled={busy}
            data-autofocus
            onClick={async () => {
              const cloud = await fetchCloud()
              if (cloud) onLoadCloud(cloud)
            }}
          >
            Load the other device’s progress
          </button>
          <button
            className="px-btn"
            disabled={busy}
            onClick={async () => {
              const cloud = await fetchCloud()
              if (cloud) onKeepHere(cloud.rev ?? 0)
            }}
          >
            Keep this screen’s progress
          </button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function TitleScreen({
  booted,
  localSave,
  onStart,
}: {
  booted: boolean
  localSave: GameState | null
  onStart: (s: GameState, show?: boolean) => void
}) {
  const [name, setName] = useState('')
  const [showEntry, setShowEntry] = useState(false)
  const [mode, setMode] = useState<'new' | 'code'>('new')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [a11yOpen, setA11yOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  /** Asks before a different student's save in this browser gets replaced. */
  const okToReplace = (incoming?: GameState) => {
    if (!localSave) return true
    if (incoming?.code && incoming.code === localSave.code) return true
    const keep =
      CLOUD_SAVES && localSave.code
      ? `It can still be opened later with resume code ${formatCode(localSave.code)}.`
      : 'It has no resume code yet, so it will be lost unless it was downloaded as a save file.'
    return window.confirm(`This browser already has ${localSave.name || 'another student'}’s game saved. Replace it? ${keep}`)
  }

  const continueLocal = async (show = false) => {
    if (!localSave) return
    if (!localSave.code || !CLOUD_SAVES) return onStart(localSave, show)
    setBusy(true)
    const r = await fetchCloudSave(localSave.code)
    setBusy(false)
    // Offline or not found: carry on with this browser's copy; it syncs later.
    onStart(r.ok ? reconcile(localSave, r.state) : localSave, show)
  }

  const resumeWithCode = async () => {
    setError('')
    setBusy(true)
    const r = await fetchCloudSave(code)
    setBusy(false)
    if (!r.ok) return setError(r.error)
    const pick = localSave?.code === r.state.code ? reconcile(localSave!, r.state) : r.state
    if (okToReplace(pick)) onStart(pick)
  }

  const loadFile = async (file?: File) => {
    setError('')
    if (!file) return
    const s = await readSaveFile(file)
    if (!s) return setError('That file isn’t a Static Falls save file.')
    if (okToReplace(s)) onStart({ ...s, savedAt: new Date().toISOString() })
  }

  const savedWhen = (s: GameState) => {
    if (!s.savedAt) return ''
    const d = new Date(s.savedAt)
    return isNaN(+d) ? '' : ` · ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
  }

  return (
    <div className="title-screen">
      <img className="title-screen__bg" src={img('/img/street.png', 1600)} alt="" />
      <div className="title-screen__inner">
        <p className="title-screen__unit">Media Literacy · Unit 1: Self Reflection</p>
        <h1 className="title-screen__logo">
          STATIC <span>FALLS</span>
        </h1>
        <p className="title-screen__tag">A point-and-click media mystery</p>
        <p className="title-screen__blurb">
          Every screen in town has gone haywire and THE FEED has stolen the Broadcast Tower’s five Signal Tubes.
          Watch the videos (or let Professor Kinescope read you the recap), answer questions, and win the tubes back.
        </p>
        {CLOUD_SAVES && (
          <div className="title-tabs" role="group" aria-label="How to start">
            <button className={`title-tab ${mode === 'new' ? 'is-on' : ''}`} aria-pressed={mode === 'new'} onClick={() => (setMode('new'), setError(''))}>
              New game
            </button>
            <button className={`title-tab ${mode === 'code' ? 'is-on' : ''}`} aria-pressed={mode === 'code'} onClick={() => (setMode('code'), setError(''))}>
              I have a resume code
            </button>
          </div>
        )}
        {mode === 'new' || !CLOUD_SAVES ? (
          <form
            className="title-screen__form"
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim() && okToReplace()) onStart(newGame(name.trim()))
            }}
          >
            <label htmlFor="player-name">Reporter name</label>
            <div className="title-screen__row">
              <input
                id="player-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your first & last name"
                maxLength={60}
                autoComplete="name"
              />
              <button className="px-btn px-btn--go" disabled={!name.trim()}>
                New game ▶
              </button>
            </div>
          </form>
        ) : (
          <form
            className="title-screen__form"
            onSubmit={(e) => {
              e.preventDefault()
              resumeWithCode()
            }}
          >
            <label htmlFor="resume-code">Resume code</label>
            <div className="title-screen__row">
              <input
                id="resume-code"
                className="code-input"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="ABCD-2345"
                maxLength={12}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-describedby={error ? 'title-error' : undefined}
                autoFocus
              />
              <button className="px-btn px-btn--go" disabled={busy || code.replace(/[^a-z0-9]/gi, '').length < 8}>
                {busy ? 'Loading…' : 'Resume ▶'}
              </button>
            </div>
          </form>
        )}
        {error && (
          <p id="title-error" className="save-error" role="alert">
            {error}
          </p>
        )}
        <div className="title-screen__more">
          {booted && localSave && (
            <button className="px-btn title-screen__continue" disabled={busy} onClick={() => continueLocal()}>
              ⟲ Continue {localSave.name ? `${localSave.name}’s` : 'saved'} game{savedWhen(localSave)}
            </button>
          )}
          <button className="px-btn" onClick={() => fileRef.current?.click()}>
            📂 Load save file
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              loadFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <button className="px-btn title-screen__live" onClick={() => setShowEntry(true)}>
            📺 Static Falls LIVE!
          </button>
          <button className="px-btn title-screen__a11y" onClick={() => setA11yOpen(true)} data-focus-home>
            ♿ Accessibility options
          </button>
        </div>
        <p className="title-screen__small">
          {CLOUD_SAVES
            ? 'Your game saves online as you play. You get a resume code to finish at home or on another computer.'
            : 'Your game saves in this browser as you play. To finish at home or on another computer, download your save file from ☰ Menu and load it there.'}
        </p>
      </div>
      {a11yOpen && <A11yPanel onClose={() => setA11yOpen(false)} />}
      {showEntry && (
        <ShowEntry
          localSave={localSave}
          busy={busy}
          onContinue={() => continueLocal(true)}
          onNew={(n) => {
            if (okToReplace()) onStart(newGame(n), true)
          }}
          onLoadFile={() => fileRef.current?.click()}
          onClose={() => setShowEntry(false)}
        />
      )}
    </div>
  )
}

/** Title-screen door into the game show, for finished students and students whose save is gone. */
function ShowEntry({
  localSave,
  busy,
  onContinue,
  onNew,
  onLoadFile,
  onClose,
}: {
  localSave: GameState | null
  busy: boolean
  onContinue: () => void
  onNew: (name: string) => void
  onLoadFile: () => void
  onClose: () => void
}) {
  const ref = useModal<HTMLDivElement>(onClose)
  const [other, setOther] = useState(!localSave)
  const [name, setName] = useState('')
  return (
    <div className="panel-backdrop panel-backdrop--top" onClick={onClose}>
      <div
        ref={ref}
        className="panel menu-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="entry-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="entry-title">📺 Static Falls LIVE!</h2>
        <p>The end-of-unit game show. You need a Show Pass from your teacher, made for your name.</p>
        {localSave && !other ? (
          <div className="btn-col">
            <button className="px-btn px-btn--go" disabled={busy} onClick={onContinue} data-autofocus>
              Go on air as {localSave.name || 'saved player'} ▶
            </button>
            <button className="px-btn" onClick={() => setOther(true)}>
              I’m someone else, or my save is gone
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim()) onNew(name.trim())
            }}
          >
            <p className="save-info__help">
              Have a save file? <button type="button" className="linkish" onClick={onLoadFile}>Load it first</button>, then
              use the tower console. Otherwise, type your name exactly as your teacher wrote it on your Show Pass.
            </p>
            <label htmlFor="entry-name">Your name</label>
            <div className="title-screen__row">
              <input
                id="entry-name"
                className="entry-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your first & last name"
                maxLength={60}
                autoComplete="name"
                data-autofocus
              />
              <button className="px-btn px-btn--go" disabled={!name.trim()}>
                Go ▶
              </button>
            </div>
          </form>
        )}
        <div className="btn-col">
          <button className="px-btn" onClick={onClose}>
            Back
          </button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Play({
  state: s,
  stateRef,
  update,
  sync,
  onQuit,
  openShow,
}: {
  state: GameState
  stateRef: React.RefObject<GameState>
  update: (fn: (s: GameState) => GameState) => void
  sync: SyncStatus
  onQuit: () => void
  openShow: boolean
}) {
  const scene = SCENES[s.scene]
  const { a, announce } = useA11y()
  const [a11yOpen, setA11yOpen] = useState(false)
  const [verb, setVerb] = useState<Verb>('walk')
  const [item, setItem] = useState<ItemId | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [overlay, setOverlay] = useState<Overlay>(openShow ? 'show' : null)
  const [showHotspots, setShowHotspots] = useState(false)
  const [menu, setMenu] = useState(false)
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: scene.start[0], y: scene.start[1] })
  const [walking, setWalking] = useState(false)
  const [frame, setFrame] = useState<0 | 1 | 2>(0)
  const [fade, setFade] = useState(false)
  const posRef = useRef(pos)
  const target = useRef<{ x: number; y: number; done?: () => void } | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  /* ----- dialog ----- */
  const say = useCallback((lines: Line[], after?: () => void) => {
    if (!lines.length) return after?.()
    setDialog({ lines, i: 0, after })
  }, [])

  const advance = useCallback(() => {
    setDialog((d) => {
      if (!d) return null
      if (d.i < d.lines.length - 1) return { ...d, i: d.i + 1 }
      if (d.after) window.setTimeout(d.after, 0)
      return null
    })
  }, [])

  /* ----- scene changes ----- */
  const goto = useCallback(
    (id: SceneId) => {
      setOverlay(null)
      setFade(true)
      window.setTimeout(() => {
        update((st) => ({ ...st, scene: id }))
        const sc = SCENES[id]
        const p = { x: sc.start[0], y: sc.start[1] }
        posRef.current = p
        setPos(p)
        target.current = null
        setWalking(false)
        setFade(false)
      }, 260)
    },
    [update],
  )

  /* ----- context handed to scene scripts ----- */
  const makeCtx = useCallback(
    (withItem?: ItemId): Ctx => {
      const cur = () => stateRef.current
      return {
        get s() {
          return cur()
        },
        item: withItem,
        say,
        lesson: (id) => setOverlay({ lesson: id }),
        give: (it) =>
          update((st) => (st.inventory.includes(it) ? st : { ...st, inventory: [...st.inventory, it] })),
        take: (it) => update((st) => ({ ...st, inventory: st.inventory.filter((x) => x !== it) })),
        has: (it) => cur().inventory.includes(it),
        flag: (k) => !!cur().flags[k],
        setFlag: (k) => update((st) => ({ ...st, flags: { ...st.flags, [k]: true } })),
        done: (id) => !!cur().lessons[id],
        goto,
        open: (p) => setOverlay(p),
      }
    },
    [say, update, goto, stateRef],
  )

  /* run onEnter scripts once the scene is shown */
  const entered = useRef<string | null>(null)
  useEffect(() => {
    if (entered.current === s.scene) return
    const t = window.setTimeout(() => {
      entered.current = s.scene
      scene.onEnter?.(makeCtx())
    }, 350)
    return () => window.clearTimeout(t)
  }, [s.scene, scene, makeCtx])

  /* ----- walking ----- */
  const walkTo = useCallback(
    (x: number, y: number, done?: () => void) => {
      const w = SCENES[stateRef.current.scene].walk
      target.current = { x: clamp(x, w.xMin, w.xMax), y: clamp(y, w.yMin, w.yMax), done }
      setWalking(true)
    },
    [stateRef],
  )

  useEffect(() => {
    if (!walking) return
    /* Drive the walk with rAF, plus a timer fallback: rAF can be paused or
       throttled (embedded previews, background tabs, some Chromebooks), which
       used to leave the walk cycle animating forever without moving. Time is
       read from performance.now() so a stale rAF timestamp can't stall it. */
    let raf = 0
    let timer = 0
    let stopped = false
    let last = performance.now()
    let startedAt = last
    let current: typeof target.current = null
    let acc = 0
    let f = 0
    const schedule = () => {
      raf = requestAnimationFrame(run)
      timer = window.setTimeout(run, 50)
    }
    const run = () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      if (!stopped) tick()
    }
    const tick = () => {
      const now = performance.now()
      const dt = clamp((now - last) / 1000, 0.008, 0.05)
      last = now
      const tg = target.current
      if (!tg) return setWalking(false)
      if (tg !== current) {
        current = tg
        startedAt = now
      }
      const p = posRef.current
      const dx = tg.x - p.x
      const dy = (tg.y - p.y) * 1.8
      const dist = Math.hypot(dx, dy)
      const step = 26 * dt
      /* hard stop: no walk across the stage should take more than ~8 s */
      if (dist <= step || !Number.isFinite(dist) || now - startedAt > 8000) {
        posRef.current = { x: tg.x, y: tg.y }
        setPos(posRef.current)
        setFrame(0)
        target.current = null
        tg.done?.()
        /* the arrival script may have started another walk */
        if (target.current) return schedule()
        setWalking(false)
        return
      }
      posRef.current = { x: p.x + (dx / dist) * step, y: p.y + ((dy / dist) * step) / 1.8 }
      setPos(posRef.current)
      acc += dt
      if (acc > 0.14) {
        acc = 0
        f = (f + 1) % 4
        setFrame(([1, 0, 2, 0] as const)[f])
      }
      schedule()
    }
    schedule()
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [walking])

  /* ----- sprite sizing ----- */
  const spriteH = useCallback(
    (y: number) => {
      const { yMin, yMax } = scene.walk
      const k = clamp((y - yMin) / Math.max(1, yMax - yMin), 0, 1)
      return scene.scale[0] + (scene.scale[1] - scene.scale[0]) * k
    },
    [scene],
  )

  const visibleHotspots = useMemo(
    () => scene.hotspots.filter((h) => !h.show || h.show(s)),
    [scene, s],
  )

  const rectOf = useCallback(
    (h: Hotspot): [number, number, number, number] => {
      if (h.npc) {
        const hh = spriteH(h.npc.y)
        const ww = hh * (9 / 16) * spriteAspect(characterRows(h.npc.look, 0))
        return [h.npc.x - ww / 2, h.npc.y - hh, ww, hh]
      }
      return h.rect ?? [0, 0, 0, 0]
    },
    [spriteH],
  )

  /* ----- interaction ----- */
  const busy = !!dialog || !!overlay || fade

  const runVerb = (h: Hotspot, v: Verb, withItem?: ItemId) => {
    const ctx = makeCtx(withItem)
    if (v === 'walk') {
      if (h.exit) return h.exit === 'map' ? ctx.open('map') : goto(h.exit)
      return
    }
    const handler = h[v]
    if (handler) return handler(ctx)
    const name = h.name
    const defaults: Record<Exclude<Verb, 'walk'>, string> = {
      look: `It’s the ${name}.`,
      talk: h.npc ? 'They don’t seem to hear me.' : `I don’t think the ${name} wants to chat.`,
      pickup: h.npc ? 'Picking people up is not a media literacy skill.' : `I can’t pick up the ${name}.`,
      use: withItem ? `Using the ${ITEMS[withItem].name} on that won’t help.` : `I can’t figure out how to use the ${name}.`,
      open: `The ${name} doesn’t open.`,
    }
    if (h.exit && (v === 'open' || v === 'use')) return h.exit === 'map' ? ctx.open('map') : goto(h.exit)
    say([{ who: 'player', text: defaults[v] }])
  }

  const clickHotspot = (h: Hotspot, v: Verb, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (busy) return
    const withItem = v === 'use' && item ? item : undefined
    setItem(null)
    setVerb('walk')
    const [wx, wy] = h.walkTo ?? [rectOf(h)[0] + rectOf(h)[2] / 2, scene.walk.yMax - 4]
    if (a.simple || a.reduceMotion) {
      /* no walking: jump straight there and act */
      const w = scene.walk
      posRef.current = { x: clamp(wx, w.xMin, w.xMax), y: clamp(wy, w.yMin, w.yMax) }
      setPos(posRef.current)
      return runVerb(h, v, withItem)
    }
    walkTo(wx, wy, () => runVerb(h, v, withItem))
  }

  const clickFloor = (e: React.MouseEvent) => {
    if (busy) return
    const r = stageRef.current?.getBoundingClientRect()
    if (!r) return
    setItem(null)
    setVerb('walk')
    walkTo(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100)
  }

  const clickItem = (it: ItemId) => {
    if (busy) return
    const panelFor: Partial<Record<ItemId, Panel>> = { map: 'map', notes: 'notes', journal: 'journal' }
    if (verb === 'look') {
      setVerb('walk')
      return say([{ who: 'player', text: ITEMS[it].description }])
    }
    if ((verb === 'use' || verb === 'open' || verb === 'walk') && panelFor[it]) {
      setVerb('walk')
      return setOverlay(panelFor[it]!)
    }
    if (verb === 'use') return setItem(it)
    if (verb === 'walk') return say([{ who: 'player', text: ITEMS[it].description }])
    setVerb('walk')
    say([{ who: 'player', text: verb === 'talk' ? 'Talking to my stuff won’t help.' : 'I’d rather keep it.' }])
  }

  /* ----- lessons ----- */
  const completeLesson = (id: LessonId) => {
    const lesson = LESSONS[id]
    setOverlay(null)
    update((st) => ({
      ...st,
      lessons: { ...st.lessons, [id]: true },
      inventory:
        lesson.reward && !st.inventory.includes(lesson.reward) ? [...st.inventory, lesson.reward] : st.inventory,
    }))
    const extra: Line[] = []
    let after: (() => void) | undefined
    const st = stateRef.current
    if (CASE_STUDIES.includes(id) && CASE_STUDIES.every((c) => st.lessons[c]) && !st.inventory.includes('tube-green')) {
      update((x) => ({ ...x, inventory: [...x.inventory, 'tube-green'] }))
      extra.push(
        { who: 'narrator', text: 'Every cabinet powers down at once. The change machine rattles and spits out something glowing…' },
        { who: 'narrator', text: 'You got the GREEN SIGNAL TUBE! (4 of 5)' },
        { who: 'priya', text: 'Go! The tower is the last stop. We’ve got your back.' },
      )
    }
    if (id === 'essential') {
      update((x) => ({ ...x, flags: { ...x.flags, won: true } }))
      after = () => setOverlay('ending')
    }
    say([...lesson.outro, ...extra], after)
  }

  /* ----- keyboard ----- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if ((e.target as HTMLElement)?.closest?.('[data-dialog-continue]')) return
      if (menu || a11yOpen) return
      if (dialog && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) {
        e.preventDefault()
        advance()
      } else if (!overlay && e.key.toLowerCase() === 'h') setShowHotspots((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialog, overlay, advance, menu, a11yOpen])

  /* ----- screen reader + read-aloud ----- */
  const line0 = dialog ? dialog.lines[dialog.i] : null
  useEffect(() => {
    if (!line0) return
    const who = SPEAKERS[line0.who].name
    announce(who ? `${who}: ${line0.text}` : line0.text)
    if (a.readAloud) speak(line0.text)
  }, [line0, a.readAloud, announce])
  useEffect(() => () => stopSpeaking(), [])

  /* in accessible controls, dialog takes focus and gives it back afterwards */
  const dialogOpen = !!dialog
  const beforeDialog = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!a.simple) return
    if (dialogOpen) {
      beforeDialog.current = document.activeElement as HTMLElement | null
      window.setTimeout(() => document.querySelector<HTMLElement>('.caption-box [data-dialog-continue]')?.focus(), 0)
    } else if (beforeDialog.current) {
      const prev = beforeDialog.current
      beforeDialog.current = null
      window.setTimeout(() => restoreFocus(prev), 0)
    }
  }, [dialogOpen, a.simple])

  /* after moving to a new scene, put focus somewhere sensible */
  useEffect(() => {
    if (!a.simple) return
    const t = window.setTimeout(() => {
      if (document.activeElement === document.body || !document.activeElement) restoreFocus(null)
    }, 320)
    return () => window.clearTimeout(t)
  }, [s.scene, a.simple])

  /* ----- speech placement ----- */
  const line = dialog ? dialog.lines[dialog.i] : null
  const speaker = line ? SPEAKERS[line.who] : null
  const speech = useMemo(() => {
    if (!line) return null
    if (line.who === 'player') {
      const h = spriteH(pos.y)
      return { x: pos.x, y: pos.y - h - 2, anchor: 'above' as const }
    }
    const spot = visibleHotspots.find(
      (h) => h.npc?.who === line.who || (line.who === 'kinescope' && h.id === 'kinescope') || (line.who === 'feed' && h.id === 'feed'),
    )
    if (spot) {
      const [x, y, w, hh] = rectOf(spot)
      if (line.who === 'feed') return { x: x + w / 2, y: y + hh + 2, anchor: 'below' as const }
      return { x: x + w / 2, y: y - 2, anchor: 'above' as const }
    }
    if (line.who === 'narrator') return null
    return { x: 0, y: 0, anchor: 'portrait' as const }
  }, [line, pos, spriteH, visibleHotspots, rectOf])

  const hoverSpot = visibleHotspots.find((h) => h.id === hover)
  const verbLabel = VERBS.find((v) => v.id === verb)!.label
  const sentence = `${verbLabel} ${item ? `${ITEMS[item].name} with ` : ''}${hoverSpot?.name ?? ''}`
  const playerH = spriteH(pos.y)
  const playerRows = characterRows(LOOKS.player, frame)
  const talkingWho = line?.who
  const tubesIn = !!s.flags['tubes-in']
  const tubeTotal = tubesIn ? 5 : TUBES.filter((t) => s.inventory.includes(t)).length
  const tags = showHotspots || a.simple

  return (
    <div className="game-shell">
      <div
        ref={stageRef}
        className={`stage ${fade ? 'is-fading' : ''} ${tags ? 'show-hotspots' : ''}`}
        aria-hidden={a.simple || undefined}
        onClick={clickFloor}
        onContextMenu={(e) => e.preventDefault()}
      >
        <img className="stage__bg" src={img(scene.bg)} alt={scene.name} draggable={false} />
        <div className="stage__vignette" />

        {/* scene dressing */}
        {s.scene === 'street' && !s.flags['met-kinescope'] && (
          <div className="window-face" style={{ left: '13.2%', top: '51.2%', width: '2.4%' }}>
            <KinescopeHead />
          </div>
        )}
        {s.scene === 'tvshop' && (
          <div className={`bench-kinescope ${talkingWho === 'kinescope' ? 'is-talking' : ''}`}>
            <KinescopeHead talking={talkingWho === 'kinescope'} />
            <div className="crt-scanlines" />
          </div>
        )}
        {s.scene === 'tower' && !tubesIn && (
          <div className="feed-eye">
            <FeedEye />
          </div>
        )}
        {s.scene === 'tower' && s.lessons.essential && (
          <div className="on-air-sign" aria-hidden="true">
            ON AIR
          </div>
        )}
        {s.scene === 'tower' && tubesIn && (
          <div className="tube-sockets">
            {TUBES.map((t, i) => (
              <span key={t} style={{ '--c': TUBE_HEX[i] } as React.CSSProperties} />
            ))}
          </div>
        )}

        {/* hotspots */}
        {visibleHotspots.map((h) => {
          const [x, y, w, hh] = rectOf(h)
          return (
            <button
              key={h.id}
              className={`hotspot ${h.npc ? 'hotspot--npc' : ''} ${h.exit ? 'hotspot--exit' : ''}`}
              style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${hh}%`, zIndex: h.npc ? Math.round(h.npc.y) : 1 }}
              aria-label={`${verbLabel} ${h.name}`}
              tabIndex={a.simple ? -1 : undefined}
              onMouseEnter={() => setHover(h.id)}
              onMouseLeave={() => setHover((c) => (c === h.id ? null : c))}
              onFocus={() => setHover(h.id)}
              onClick={(e) => clickHotspot(h, verb, e)}
              onDoubleClick={(e) => {
                e.stopPropagation()
                if (h.exit && !busy) runVerb(h, 'walk')
              }}
              onContextMenu={(e) => {
                e.preventDefault()
                clickHotspot(h, 'look', e)
              }}
            >
              {h.npc && (
                <Character look={h.npc.look} talking={talkingWho === h.npc.who} className="sprite" />
              )}
              {tags && <span className="hotspot__tag">{h.name}</span>}
            </button>
          )
        })}

        {/* player */}
        <div
          className={`player ${walking ? 'is-walking' : ''}`}
          style={{
            left: `${pos.x}%`,
            top: `${pos.y}%`,
            height: `${playerH}%`,
            aspectRatio: `${spriteAspect(playerRows)}`,
            zIndex: Math.round(pos.y),
          }}
        >
          <Character look={LOOKS.player} frame={frame} talking={talkingWho === 'player'} className="sprite" />
        </div>

        {/* speech */}
        {line && speaker && !a.simple && (
          <div className="dialog-layer" onClick={(e) => (e.stopPropagation(), advance())}>
            {speech?.anchor === 'portrait' ? (
              <div className="portrait-line">
                {line.who === 'kinescope' ? <KinescopeTV talking className="portrait-line__tv" /> : null}
                <div>
                  <div className="portrait-line__name" style={{ color: speaker.color }}>
                    {speaker.name}
                  </div>
                  <p style={{ color: speaker.color }}>{line.text}</p>
                </div>
              </div>
            ) : speech ? (
              <p
                className={`speech speech--${speech.anchor}`}
                style={{ left: `${clamp(speech.x, 18, 82)}%`, top: `${Math.max(speech.y, 3)}%`, color: speaker.color }}
              >
                {line.text}
              </p>
            ) : (
              <p className="narration">{line.text}</p>
            )}
            <button
              className="dialog-layer__more"
              data-dialog-continue
              onClick={(e) => (e.stopPropagation(), advance())}
            >
              click ▼<span className="sr-only"> Continue</span>
            </button>
          </div>
        )}

        <div className="stage__title">{scene.name}</div>
      </div>

      {/* ----- caption box (accessible controls) ----- */}
      {a.simple && line && speaker && (
        <div className="caption-box">
          {line.who === 'kinescope' && <KinescopeTV talking className="caption-box__tv" />}
          <div className="caption-box__text">
            {speaker.name && (
              <div className="caption-box__name" style={{ color: speaker.color }}>
                {speaker.name}
              </div>
            )}
            <p>{line.text}</p>
          </div>
          <button className="px-btn px-btn--go" data-dialog-continue onClick={advance}>
            {dialog && dialog.i < dialog.lines.length - 1 ? 'Continue ▶' : 'Done ▶'}
          </button>
        </div>
      )}

      {/* ----- HUD ----- */}
      {a.simple ? (
        !line && (
          <AccessibleHud
            s={s}
            sceneName={scene.name}
            hotspots={visibleHotspots}
            busy={busy}
            tubes={tubeTotal}
            onAct={(h, v) => clickHotspot(h, v)}
            onItem={(it, v) => {
              if (v === 'look') return say([{ who: 'player', text: ITEMS[it].description }])
              const panelFor: Partial<Record<ItemId, Panel>> = { map: 'map', notes: 'notes', journal: 'journal' }
              if (panelFor[it]) setOverlay(panelFor[it]!)
            }}
            onHint={() => say([{ who: 'kinescope', text: objective(stateRef.current) }])}
            onMenu={() => setMenu(true)}
            onA11y={() => setA11yOpen(true)}
          />
        )
      ) : (
      <div className="hud">
        <div className="hud__sentence">{busy && !overlay ? '' : sentence}</div>
        <div className="hud__main">
          <div className="verbs">
            {VERBS.map((v) => (
              <button
                key={v.id}
                className={`verb ${verb === v.id ? 'is-on' : ''}`}
                aria-pressed={verb === v.id}
                onClick={() => {
                  setVerb(v.id)
                  setItem(null)
                }}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="inventory" aria-label="Inventory">
            {Array.from({ length: Math.max(8, s.inventory.length) }).map((_, i) => {
              const it = s.inventory[i]
              return it ? (
                <button
                  key={it}
                  className={`inv-slot ${item === it ? 'is-on' : ''}`}
                  title={ITEMS[it].name}
                  aria-label={`${verbLabel} ${ITEMS[it].name}`}
                  onClick={() => clickItem(it)}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    say([{ who: 'player', text: ITEMS[it].description }])
                  }}
                  onMouseEnter={() => setHover(null)}
                >
                  <ItemIcon id={it} className="inv-icon" />
                </button>
              ) : (
                <span key={`empty-${i}`} className="inv-slot inv-slot--empty" aria-hidden="true" />
              )
            })}
          </div>
          <div className="hud__side">
            <div className="tube-meter" title="Signal Tubes" role="img" aria-label={`Signal Tubes: ${tubeTotal} of 5`}>
              {TUBES.map((t, i) => (
                <span
                  key={t}
                  className={s.inventory.includes(t) || tubesIn ? 'on' : ''}
                  style={{ '--c': TUBE_HEX[i] } as React.CSSProperties}
                />
              ))}
            </div>
            <button
              className="px-btn px-btn--hint"
              disabled={busy}
              onClick={() => say([{ who: 'kinescope', text: objective(stateRef.current) }])}
            >
              💡 Hint
            </button>
            <button className="px-btn" disabled={busy} onClick={() => setShowHotspots((v) => !v)} aria-pressed={showHotspots}>
              {showHotspots ? '◉ Hotspots' : '○ Hotspots'}
            </button>
            <button className="px-btn" onClick={() => setMenu((m) => !m)} data-focus-home>
              ☰ Menu
            </button>
          </div>
        </div>
      </div>
      )}

      {menu && (
        <MenuPanel
          s={s}
          sync={sync}
          hasNotes={s.inventory.includes('notes')}
          onClose={() => setMenu(false)}
          onNotes={() => (setMenu(false), setOverlay('notes'))}
          onShow={s.lessons.essential || s.show?.pass ? () => (setMenu(false), setOverlay('show')) : undefined}
          onA11y={() => (setMenu(false), setA11yOpen(true))}
          onQuit={onQuit}
        />
      )}
      {a11yOpen && <A11yPanel onClose={() => setA11yOpen(false)} />}

      {overlay === 'map' && (
        <MapPanel s={s} onClose={() => setOverlay(null)} onGo={(id) => (id === s.scene ? setOverlay(null) : goto(id))} />
      )}
      {overlay === 'notes' && <NotesPanel s={s} onClose={() => setOverlay(null)} />}
      {overlay === 'journal' && <JournalPanel s={s} onClose={() => setOverlay(null)} />}
      {overlay === 'ending' && (
        <EndingPanel s={s} onNotes={() => setOverlay('notes')} onShow={() => setOverlay('show')} onClose={() => setOverlay(null)} />
      )}
      {overlay === 'show' && <GameShow s={s} update={update} onClose={() => setOverlay(null)} />}
      {overlay && typeof overlay === 'object' && (
        <LessonPanel
          key={overlay.lesson}
          lessonId={overlay.lesson}
          answers={s.answers}
          onAnswer={(k, v) => update((st) => ({ ...st, answers: { ...st.answers, [k]: v } }))}
          onJournal={(j: JournalId) =>
            update((st) => (st.journals.includes(j) ? st : { ...st, journals: [...st.journals, j] }))
          }
          onClose={() => {
            setOverlay(null)
            say([{ who: 'player', text: 'I’ll come back to this. My answers so far are saved.' }])
          }}
          onComplete={() => completeLesson(overlay.lesson)}
        />
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function MenuPanel({
  s,
  sync,
  hasNotes,
  onClose,
  onNotes,
  onShow,
  onA11y,
  onQuit,
}: {
  s: GameState
  sync: SyncStatus
  hasNotes: boolean
  onClose: () => void
  onNotes: () => void
  onShow?: () => void
  onA11y: () => void
  onQuit: () => void
}) {
  const ref = useModal<HTMLDivElement>(onClose)
  return (
    <div className="panel-backdrop" onClick={onClose}>
      <div
        ref={ref}
        className="panel menu-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="menu-title">Paused</h2>
        <SaveInfo s={s} sync={sync} />
        <div className="btn-col">
          <button className="px-btn px-btn--go" onClick={onClose} data-autofocus>
            Resume
          </button>
          {hasNotes && (
            <button className="px-btn" onClick={onNotes}>
              Field Notes
            </button>
          )}
          {onShow && (
            <button className="px-btn" onClick={onShow}>
              📺 Static Falls LIVE!
            </button>
          )}
          <button className="px-btn" onClick={() => downloadSaveFile(s)}>
            {CLOUD_SAVES ? 'Download save file (backup)' : 'Download save file'}
          </button>
          <button className="px-btn" onClick={onA11y}>
            ♿ Accessibility options
          </button>
          <button className="px-btn" onClick={onQuit}>
            Title screen
          </button>
          <button
            className="px-btn px-btn--danger"
            onClick={() => {
              if (
                window.confirm(
                  CLOUD_SAVES && s.code
                    ? `Remove this game from this browser and start over? It can still be resumed later with code ${formatCode(s.code)}.`
                    : 'Erase all progress and answers in this browser? This cannot be undone.',
                )
              ) {
                clearGame()
                window.location.reload()
              }
            }}
          >
            Remove from this browser & restart
          </button>
        </div>
        <div className="howto">
          <strong>How to play</strong>
          <p>Pick a verb, then click something in the scene. Click the floor to walk. Right-click = Look at. Double-click an exit to leave fast.</p>
          <p>To use an item on something: pick “Use”, click the item, then click the thing.</p>
          <p>Press H (or the Hotspots button) to reveal everything you can click.</p>
          <p>Prefer buttons and a keyboard? Turn on “Accessible controls” in Accessibility options.</p>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

const ACTION_ORDER: Exclude<Verb, 'walk'>[] = ['look', 'talk', 'pickup', 'use', 'open']

/** Which actions to offer for a hotspot in the button-based controls. */
function actionsFor(h: Hotspot): Verb[] {
  const out: Verb[] = []
  if (h.exit) out.push('walk')
  for (const v of ACTION_ORDER) {
    if (v === 'look' || h[v] || (v === 'talk' && h.npc)) out.push(v)
  }
  return out
}

function AccessibleHud({
  s,
  sceneName,
  hotspots,
  busy,
  tubes,
  onAct,
  onItem,
  onHint,
  onMenu,
  onA11y,
}: {
  s: GameState
  sceneName: string
  hotspots: Hotspot[]
  busy: boolean
  tubes: number
  onAct: (h: Hotspot, v: Verb) => void
  onItem: (it: ItemId, v: 'look' | 'open') => void
  onHint: () => void
  onMenu: () => void
  onA11y: () => void
}) {
  const label = (v: Verb) => (v === 'walk' ? 'Go' : VERBS.find((x) => x.id === v)!.label)
  const panelItems: ItemId[] = ['map', 'notes', 'journal']
  return (
    <section className="ahud" aria-labelledby="ahud-where">
      <div className="ahud__top">
        <h2 id="ahud-where" tabIndex={-1} data-focus-home>
          <span className="ahud__kicker">You are at</span> {sceneName}
        </h2>
        <p className="ahud__tubes">Signal Tubes: {tubes} of 5</p>
      </div>
      <p className="ahud__goal">
        <strong>Goal:</strong> {objective(s)}
      </p>
      <div className="ahud__cols">
        <div>
          <h3>Things here</h3>
          <ul className="ahud__list">
            {hotspots.map((h) => (
              <li key={h.id}>
                <span className="ahud__name">{h.name}</span>
                <span className="ahud__acts">
                  {actionsFor(h).map((v) => (
                    <button
                      key={v}
                      className={`px-btn ${v === 'walk' ? 'px-btn--go' : ''}`}
                      disabled={busy}
                      aria-label={`${v === 'walk' ? 'Go to' : label(v)} ${h.name}`}
                      onClick={() => onAct(h, v)}
                    >
                      {label(v)}
                    </button>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Your items</h3>
          {s.inventory.length === 0 ? (
            <p className="empty">Nothing yet.</p>
          ) : (
            <ul className="ahud__list">
              {s.inventory.map((it) => (
                <li key={it}>
                  <span className="ahud__name">
                    <ItemIcon id={it} className="ahud__icon" /> {ITEMS[it].name}
                  </span>
                  <span className="ahud__acts">
                    <button className="px-btn" disabled={busy} aria-label={`Look at ${ITEMS[it].name}`} onClick={() => onItem(it, 'look')}>
                      Look at
                    </button>
                    {panelItems.includes(it) && (
                      <button className="px-btn" disabled={busy} aria-label={`Open ${ITEMS[it].name}`} onClick={() => onItem(it, 'open')}>
                        Open
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="ahud__bar">
        <button className="px-btn px-btn--hint" disabled={busy} onClick={onHint}>
          💡 Hint
        </button>
        <button className="px-btn" onClick={onA11y}>
          ♿ Accessibility
        </button>
        <button className="px-btn" onClick={onMenu}>
          ☰ Menu
        </button>
      </div>
    </section>
  )
}
