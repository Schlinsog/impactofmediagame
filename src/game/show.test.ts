import { describe, expect, it } from 'vitest'
import { buildPlan, checkPass, finishRun, formatPass, passFor, popped, tally, verifyCode, type PlanQ } from './show'
import { newGame, normalizeState, type ShowRun } from './state'

const run = (p: Partial<ShowRun> = {}): ShowRun => ({
  seed: 42,
  practice: false,
  startedAt: '2026-12-17T10:00:00Z',
  idx: 0,
  picks: {},
  life: {},
  ...p,
})

describe('Show Passes', () => {
  it('ties a pass to a name, ignoring capitals, spaces and punctuation', () => {
    const pass = passFor('Jordan Rivera')
    expect(pass).toMatch(/^[A-Z2-9]{6}$/)
    expect(checkPass('  jordan  RIVERA ', formatPass(pass).toLowerCase())).toBe(true)
    expect(checkPass('Priya Shah', pass)).toBe(false)
    expect(checkPass('', pass)).toBe(false)
  })

  it('verification codes change when the score is edited', () => {
    expect(verifyCode('Ada', 4200, 91)).toBe(verifyCode('ada', 4200, 91))
    expect(verifyCode('Ada', 4201, 91)).not.toBe(verifyCode('Ada', 4200, 91))
  })
})

describe('show plan', () => {
  it('is the same for the same seed and different for another', () => {
    expect(buildPlan(7)).toEqual(buildPlan(7))
    expect(JSON.stringify(buildPlan(7))).not.toBe(JSON.stringify(buildPlan(8)))
  })

  it('has every round, a wager and the final broadcast', () => {
    const plan = buildPlan(1)
    const qs = plan.filter((p): p is PlanQ => p.t === 'q')
    expect(qs.filter((q) => q.round === 0)).toHaveLength(10)
    expect(qs.filter((q) => q.round === 1)).toHaveLength(16)
    expect(qs.filter((q) => q.round === 2)).toHaveLength(12)
    expect(qs.filter((q) => q.round === 3)).toHaveLength(6)
    expect(qs.filter((q) => q.wager)).toHaveLength(1)
    expect(plan.at(-1)).toEqual({ t: 'broadcast' })
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length)
    for (const q of qs) expect(q.answer).toBeGreaterThanOrEqual(0)
    expect(tally(plan, run()).possible).toBe(3900)
  })

  it('pop the bubble removes two wrong answers, never the right one', () => {
    const plan = buildPlan(3)
    plan.forEach((q, i) => {
      if (q.t !== 'q' || q.options.length < 4) return
      const gone = popped(q, 3, i)
      expect(gone).toHaveLength(2)
      expect(gone).not.toContain(q.answer)
    })
  })
})

describe('scoring', () => {
  const plan = buildPlan(42)
  const qIdx = plan.flatMap((p, i) => (p.t === 'q' && !p.wager ? [i] : []))
  const right = (i: number) => (plan[i] as PlanQ).answer
  const wrong = (i: number) => ((plan[i] as PlanQ).answer + 1) % (plan[i] as PlanQ).options.length

  it('turns ON AIR after three in a row and pays 1.5×', () => {
    const picks = Object.fromEntries(qIdx.slice(0, 4).map((i) => [i, right(i)]))
    const t = tally(plan, run({ picks }))
    expect(t.outcomes[qIdx[3]].onAir).toBe(true)
    expect(t.outcomes[qIdx[3]].earned).toBe(150)
    expect(t.score).toBe(450)
    expect(t.base).toBe(400)
  })

  it('a miss resets the streak; hint halves; rewind scores 0 without breaking the streak', () => {
    const [a, b, c, d] = qIdx
    const t = tally(plan, run({ picks: { [a]: right(a), [b]: wrong(b), [c]: right(c), [d]: right(d) }, life: { hint: c, rewind: d } }))
    expect(t.outcomes[b].earned).toBe(0)
    expect(t.outcomes[c].earned).toBe(50)
    expect(t.outcomes[d].earned).toBe(0)
    expect(t.streak).toBe(1)
  })

  it('wins or loses the wager and adds unused-lifeline bonus at the end', () => {
    const wq = plan.findIndex((p) => p.t === 'q' && p.wager)
    const picks = Object.fromEntries(qIdx.map((i) => [i, right(i)]))
    const won = tally(plan, run({ picks: { ...picks, [wq]: right(wq) }, wager: 500 }), true)
    const lost = tally(plan, run({ picks: { ...picks, [wq]: wrong(wq) }, wager: 500 }), true)
    expect(won.score - lost.score).toBe(1000)
    expect(won.bonus).toBe(300)
    expect(won.accuracy).toBe(100)
    const res = finishRun(newGame('Ada'), plan, run({ picks: { ...picks, [wq]: right(wq) }, wager: 500, eq: 1, text: 'hi' }))
    expect(res.verify).toBe(verifyCode('Ada', res.score, 100))
    expect(res.missed).toEqual([])
  })
})

it('keeps show progress in saves', () => {
  const s = normalizeState({ ...newGame('Ada'), show: { pass: 'ABC123' } })
  expect(s?.show?.pass).toBe('ABC123')
  expect(normalizeState({ ...newGame('Ada'), show: 'nope' })?.show).toBeUndefined()
})
