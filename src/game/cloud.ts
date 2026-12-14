import { normalizeState, type GameState } from './state'

/** Cloud copies of saves, keyed by an 8-character resume code. */

export type SyncStatus = 'off' | 'saving' | 'saved' | 'offline' | 'conflict'

export const formatCode = (c?: string) => (c ? `${c.slice(0, 4)}-${c.slice(4)}` : '')
export const cleanCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '')

export async function createCloudSave(s: GameState): Promise<{ code: string; rev: number } | null> {
  try {
    const r = await fetch('/api/saves', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ state: s }),
    })
    if (!r.ok) return null
    const j = (await r.json()) as { code?: string; rev?: number }
    return j.code ? { code: j.code, rev: j.rev ?? 1 } : null
  } catch {
    return null
  }
}

export type PushResult =
  | { status: 'saved'; rev: number }
  | { status: 'conflict'; rev: number }
  | { status: 'offline' | 'missing' }

export async function pushCloudSave(s: GameState, keepalive = false): Promise<PushResult> {
  try {
    const r = await fetch(`/api/save/${s.code}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ state: s }),
      keepalive,
    })
    const j = (await r.json().catch(() => ({}))) as { rev?: number }
    if (r.status === 409) return { status: 'conflict', rev: j.rev ?? 0 }
    if (r.status === 404) return { status: 'missing' }
    return r.ok ? { status: 'saved', rev: j.rev ?? (s.rev ?? 0) + 1 } : { status: 'offline' }
  } catch {
    return { status: 'offline' }
  }
}

export type FetchResult = { ok: true; state: GameState } | { ok: false; error: string }

export async function fetchCloudSave(code: string): Promise<FetchResult> {
  const c = cleanCode(code)
  if (c.length !== 8) return { ok: false, error: 'Resume codes are 8 letters and numbers, like ABCD-2345.' }
  try {
    const r = await fetch(`/api/save/${c}`, { cache: 'no-store' })
    if (r.status === 404) return { ok: false, error: 'No save matches that code. Check it and try again.' }
    if (!r.ok) return { ok: false, error: 'Couldn’t reach the save server. Try again in a moment.' }
    const { state } = (await r.json()) as { state?: unknown }
    const s = normalizeState(state)
    return s ? { ok: true, state: { ...s, code: c, syncedAt: s.savedAt } } : { ok: false, error: 'That save couldn’t be read.' }
  } catch {
    return { ok: false, error: 'You seem to be offline. Connect to the internet and try again.' }
  }
}

/**
 * Picks the copy to play from a save in this browser and the cloud copy of the same code.
 * The cloud wins when another device has synced since; if both changed, the most recent edit wins.
 */
export function reconcile(local: GameState, cloud: GameState): GameState {
  const cloudRev = cloud.rev ?? 0
  if (cloudRev <= (local.rev ?? 0)) return local
  const localChanged = (local.savedAt ?? '') > (local.syncedAt ?? '')
  if (localChanged && (local.savedAt ?? '') > (cloud.savedAt ?? '')) return { ...local, rev: cloudRev }
  return cloud
}
