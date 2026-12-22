import { describe, expect, it } from 'vitest'
import type { ItemId, Line } from './content'
import { CASE_STUDIES, MAP_LOCATIONS, SCENES, objective, tubeCount, type Ctx } from './scenes'
import { newGame, type GameState } from './state'

const allCaseStudies = Object.fromEntries(CASE_STUDIES.map((c) => [c, true]))
const before = { media: true, diary: true, consume: true, algorithms: true, 'more-algorithms': true }

function ctx(start: GameState) {
  let s = start
  const said: Line[] = []
  const c: Ctx = {
    get s() {
      return s
    },
    say: (lines) => void said.push(...lines),
    lesson: () => {},
    give: (it: ItemId) => void (s = { ...s, inventory: [...s.inventory, it] }),
    take: (it: ItemId) => void (s = { ...s, inventory: s.inventory.filter((x) => x !== it) }),
    has: (it) => s.inventory.includes(it),
    flag: (k) => !!s.flags[k],
    setFlag: (k) => void (s = { ...s, flags: { ...s.flags, [k]: true } }),
    done: (id) => !!s.lessons[id],
    goto: () => {},
    open: () => {},
  }
  return { c, said, state: () => s }
}

const towerLock = MAP_LOCATIONS.find((l) => l.scene === 'tower')!.locked!
const changeMachine = SCENES.arcade.hotspots.find((h) => h.id === 'change')!

describe('Green Tube after the tubes go into the tower console', () => {
  const inserted: GameState = {
    ...newGame('Ada'),
    scene: 'arcade',
    inventory: ['map', 'notes', 'journal'],
    flags: { 'met-kinescope': true, 'tubes-in': true },
    lessons: { ...before, ...allCaseStudies, bubbles: true },
  }

  it('keeps the tower open and counts all five tubes', () => {
    expect(towerLock(inserted)).toBeNull()
    expect(tubeCount(inserted)).toBe(5)
    expect(objective(inserted)).not.toMatch(/change machine/)
  })

  it('does not hand out a second tube', () => {
    const t = ctx(inserted)
    changeMachine.use!(t.c)
    expect(t.state().inventory).not.toContain('tube-green')
    expect(t.said.map((l) => l.text).join(' ')).toMatch(/tower console/)
  })
})

describe('change machine', () => {
  it('gives the Green Tube when every case study is done but the tube is missing', () => {
    const t = ctx({ ...newGame('Ada'), lessons: { ...before, ...allCaseStudies } })
    changeMachine.use!(t.c)
    expect(t.state().inventory).toContain('tube-green')
  })

  it('stays locked while a case study is left', () => {
    const t = ctx({ ...newGame('Ada'), lessons: { ...before, ava: true, jordan: true, marcus: true } })
    changeMachine.use!(t.c)
    expect(t.state().inventory).not.toContain('tube-green')
    expect(t.said[0].text).toMatch(/1 FEED STILL LOCKED/)
  })
})
