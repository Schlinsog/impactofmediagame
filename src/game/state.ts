import type { ItemId, JournalId, LessonId } from './content'

export type SceneId = 'street' | 'classroom' | 'diner' | 'tvshop' | 'arcade' | 'tower'

export type GameState = {
  name: string
  scene: SceneId
  inventory: ItemId[]
  flags: Record<string, boolean>
  lessons: Partial<Record<LessonId, boolean>>
  /** Free-text answers and classify choices, keyed by step id. */
  answers: Record<string, string>
  journals: JournalId[]
  startedAt: string
  /** Resume code for the cloud copy (shown to the student as XXXX-XXXX). */
  code?: string
  /** ISO time of the last change; used to pick the newer of two copies. */
  savedAt?: string
  /** Last cloud revision this copy was synced with. */
  rev?: number
  /** The `savedAt` value that was last synced to the cloud. */
  syncedAt?: string
  /** Static Falls LIVE! (the end-of-unit game show). */
  show?: ShowSave
}

/** Game show progress. The first finished run is the official one; later runs are practice. */
export type ShowSave = {
  /** The Show Pass the teacher gave this student (checked against `name`). */
  pass?: string
  /** A run in progress, so closing the show keeps the student's place and questions. */
  run?: ShowRun
  official?: ShowResult
}

export type ShowRun = {
  seed: number
  practice: boolean
  startedAt: string
  /** Position in the show plan. */
  idx: number
  /** Option picked for each answered question, by plan index. */
  picks: Record<number, number>
  /** Plan index where each lifeline was used. */
  life: { hint?: number; pop?: number; rewind?: number }
  wager?: number
  eq?: number
  text?: string
}

export type ShowResult = {
  score: number
  /** Percent of the possible points in rounds 1 to 4, without streaks, bonuses or the wager. */
  accuracy: number
  rounds: { name: string; earned: number; possible: number }[]
  lifelinesUsed: string[]
  bestStreak: number
  wager: { bet: number; won: boolean } | null
  /** Essential Question chosen for the Final Broadcast, and what the student wrote. */
  eq: string
  text: string
  missed: { prompt: string; yours: string; correct: string }[]
  /** Short code the teacher can check against the name and score. */
  verify: string
  finishedAt: string
}

const KEY = 'static-falls-save-v1'

export function newGame(name: string): GameState {
  return {
    name,
    scene: 'street',
    inventory: [],
    flags: {},
    lessons: {},
    answers: {},
    journals: [],
    startedAt: new Date().toISOString(),
    savedAt: new Date().toISOString(),
  }
}

export function loadGame(): GameState | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    return normalizeState(JSON.parse(raw))
  } catch {
    return null
  }
}

const SCENE_IDS: SceneId[] = ['street', 'classroom', 'diner', 'tvshop', 'arcade', 'tower']

/** Checks that an object from storage, a file or the server is a usable save, and fills in missing fields. */
export function normalizeState(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Partial<GameState>
  if (typeof p.name !== 'string' || !SCENE_IDS.includes(p.scene as SceneId)) return null
  const base = newGame(p.name)
  return {
    ...base,
    ...p,
    inventory: Array.isArray(p.inventory) ? p.inventory : [],
    flags: p.flags && typeof p.flags === 'object' ? p.flags : {},
    lessons: p.lessons && typeof p.lessons === 'object' ? p.lessons : {},
    answers: p.answers && typeof p.answers === 'object' ? p.answers : {},
    journals: Array.isArray(p.journals) ? p.journals : [],
    show: p.show && typeof p.show === 'object' ? p.show : undefined,
    savedAt: typeof p.savedAt === 'string' ? p.savedAt : p.startedAt ?? '',
  }
}

/** Which of two copies of the same save has the most recent change. */
export function newer(a: GameState, b: GameState) {
  return (b.savedAt ?? '') > (a.savedAt ?? '') ? b : a
}

/* ----- save files ----- */

const FILE_TAG = 'static-falls-save'

export function saveFileName(s: GameState) {
  return `static-falls-save-${(s.name || 'student').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`
}

export function downloadSaveFile(s: GameState) {
  const body = JSON.stringify({ type: FILE_TAG, version: 1, state: s }, null, 2)
  const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = saveFileName(s)
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function readSaveFile(file: File): Promise<GameState | null> {
  if (file.size > 512 * 1024) return null
  try {
    const json = JSON.parse(await file.text())
    return normalizeState(json?.type === FILE_TAG ? json.state : json)
  } catch {
    return null
  }
}

export function saveGame(state: GameState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or disabled: the game still works, it just won't resume */
  }
}

export function clearGame() {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

export function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length
}
