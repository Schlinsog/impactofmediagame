import { useEffect, useRef, useState } from 'react'
import { VIDEOS, type VideoId } from './content'
import { KinescopeTV } from './sprites'
import { useA11y } from './a11y'

/**
 * The in-game television. Students either watch the embedded video, or let
 * Professor Kinescope (a floating head in a CRT) read them a recap, optionally aloud.
 */
export function VideoTV({
  videoId,
  alreadySeen,
  onUnlock,
}: {
  videoId: VideoId
  alreadySeen: boolean
  onUnlock: () => void
}) {
  const video = VIDEOS[videoId]
  const { a } = useA11y()
  const src =
    a.captions && video.embed.includes('youtube')
      ? `${video.embed}${video.embed.includes('?') ? '&' : '?'}cc_load_policy=1&cc_lang_pref=en`
      : video.embed
  const [tab, setTab] = useState<'watch' | 'recap'>('watch')
  const [seconds, setSeconds] = useState(0)
  const [unlocked, setUnlocked] = useState(alreadySeen)
  const WATCH_SECONDS = 45

  const unlock = () => {
    if (!unlocked) {
      setUnlocked(true)
      onUnlock()
    }
  }

  useEffect(() => {
    if (tab !== 'watch' || unlocked) return
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(t)
  }, [tab, unlocked])

  useEffect(() => {
    if (seconds >= WATCH_SECONDS) unlock()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds])

  return (
    <div className="video-tv">
      <div className="video-tv__meta">
        <span className="video-tv__label">NOW SHOWING</span>
        <strong>{video.title}</strong>
        <span className="video-tv__source">{video.source}</span>
      </div>
      <div className="video-tv__tabs" role="group" aria-label="How to take in the video">
        <button aria-pressed={tab === 'watch'} className={tab === 'watch' ? 'is-on' : ''} onClick={() => setTab('watch')}>
          ▶ Watch the video
        </button>
        <button aria-pressed={tab === 'recap'} className={tab === 'recap' ? 'is-on' : ''} onClick={() => setTab('recap')}>
          📺 Kinescope’s recap (read)
        </button>
      </div>

      {tab === 'watch' ? (
        <div className="video-tv__watch">
          <div className="crt-bezel">
            <div className="crt-screen">
              <iframe
                src={src}
                title={video.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <div className="crt-bezel__knobs">
              <span />
              <span />
              <span className="crt-bezel__brand">KINESCOPE</span>
            </div>
          </div>
          <p className="video-tv__help">
            Video blocked or won’t load? Switch to <button className="linkish" onClick={() => setTab('recap')}>Kinescope’s recap</button>{' '}
            or{' '}
            <a href={video.url} target="_blank" rel="noreferrer">
              open it in a new tab ↗
            </a>
            .
          </p>
          {!unlocked && (
            <p className="video-tv__timer">
              Keep watching… questions unlock in about {Math.ceil(Math.max(0, WATCH_SECONDS - seconds) / 5) * 5}s (or finish the recap).
            </p>
          )}
        </div>
      ) : (
        <Recap lines={video.recap} onFinish={unlock} />
      )}
    </div>
  )
}

function Recap({ lines, onFinish }: { lines: string[]; onFinish: () => void }) {
  const { a } = useA11y()
  const instant = a.reduceMotion || a.simple
  const [page, setPage] = useState(0)
  const [chars, setChars] = useState(0)
  const [speak, setSpeak] = useState(false)
  const text = lines[page]
  const typing = chars < text.length
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
  const finished = useRef(false)

  useEffect(() => {
    setChars(instant ? lines[page].length : 0)
  }, [page, instant, lines])

  useEffect(() => {
    if (!typing) return
    const t = window.setTimeout(() => setChars((c) => Math.min(text.length, c + 2)), 18)
    return () => window.clearTimeout(t)
  }, [chars, typing, text.length])

  useEffect(() => {
    if (!typing && page === lines.length - 1 && !finished.current) {
      finished.current = true
      onFinish()
    }
  }, [typing, page, lines.length, onFinish])

  useEffect(() => {
    if (!canSpeak) return
    window.speechSynthesis.cancel()
    if (speak) {
      const u = new SpeechSynthesisUtterance(text)
      u.rate = 0.95
      u.pitch = 0.8
      window.speechSynthesis.speak(u)
    }
    return () => window.speechSynthesis.cancel()
  }, [speak, text, canSpeak])

  return (
    <div className="recap">
      <div className="recap__head">
        <KinescopeTV talking={typing || speak} />
      </div>
      <div className="recap__bubble">
        <p className="recap__text" aria-hidden="true">
          {text.slice(0, chars)}
          {typing && <span className="caret">▌</span>}
        </p>
        <p className="sr-only" aria-live="polite">
          Recap page {page + 1} of {lines.length}. {text}
        </p>
        <div className="recap__controls">
          <button className="px-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            ◀ Back
          </button>
          <span className="recap__page">
            {page + 1} / {lines.length}
          </span>
          {typing ? (
            <button className="px-btn" onClick={() => setChars(text.length)}>
              Skip ▶▶
            </button>
          ) : (
            <button className="px-btn" disabled={page === lines.length - 1} onClick={() => setPage((p) => p + 1)}>
              Next ▶
            </button>
          )}
          {canSpeak && (
            <button className={`px-btn ${speak ? 'is-on' : ''}`} onClick={() => setSpeak((s) => !s)} aria-pressed={speak}>
              {speak ? '🔊 Reading aloud' : '🔈 Read aloud'}
            </button>
          )}
        </div>
        <p className="recap__note">This recap is Professor Kinescope’s summary of the video, not a word-for-word transcript.</p>
      </div>
    </div>
  )
}
