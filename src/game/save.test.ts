import { describe, expect, it } from 'vitest'
import { newGame, normalizeState, readSaveFile, type GameState } from './state'
import { cleanCode, formatCode, reconcile } from './cloud'

const g = (p: Partial<GameState>): GameState => ({ ...newGame('Ada'), code: 'ABCD2345', ...p })

describe('save files and codes', () => {
  it('formats and cleans resume codes', () => {
    expect(formatCode('ABCD2345')).toBe('ABCD-2345')
    expect(cleanCode(' abcd-2345 ')).toBe('ABCD2345')
  })

  it('rejects things that are not saves', () => {
    expect(normalizeState(null)).toBeNull()
    expect(normalizeState({ name: 'x', scene: 'moon' })).toBeNull()
    expect(normalizeState({ name: 'x', scene: 'diner' })?.answers).toEqual({})
  })

  it('round-trips a downloaded save file', async () => {
    const s = g({ scene: 'arcade', answers: { a: 'hi' } })
    const file = new File([JSON.stringify({ type: 'static-falls-save', version: 1, state: s })], 'x.json')
    expect((await readSaveFile(file))?.answers).toEqual({ a: 'hi' })
    expect(await readSaveFile(new File(['nope'], 'x.json'))).toBeNull()
  })
})

describe('reconcile', () => {
  it('keeps this browser when the cloud has nothing newer', () => {
    const local = g({ rev: 3, savedAt: '2026-12-10T10:00:00Z' })
    expect(reconcile(local, g({ rev: 3, scene: 'diner' }))).toBe(local)
  })
  it('takes the cloud when another device synced since', () => {
    const local = g({ rev: 2, savedAt: '2026-12-10T10:00:00Z', syncedAt: '2026-12-10T10:00:00Z' })
    const cloud = g({ rev: 5, scene: 'tower', savedAt: '2026-12-10T20:00:00Z' })
    expect(reconcile(local, cloud)).toBe(cloud)
  })
  it('keeps unsynced local work that is newer, adopting the cloud revision', () => {
    const local = g({ rev: 2, savedAt: '2026-12-11T09:00:00Z', syncedAt: '2026-12-10T10:00:00Z' })
    const cloud = g({ rev: 4, savedAt: '2026-12-10T20:00:00Z' })
    expect(reconcile(local, cloud)).toMatchObject({ rev: 4, savedAt: local.savedAt })
  })
})
