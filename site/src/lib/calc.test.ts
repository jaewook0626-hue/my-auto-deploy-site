import { describe, expect, it } from 'vitest'
import { DEFAULT_STRESS, mixForLimit, positionSize, simulateRetirement, stressLoss } from './calc'

describe('mixForLimit', () => {
  it.each([0, 1, 5, 10, 15, 20, 30, 50, 80])('한도 %i%%를 넘지 않고 합이 100이다', (limit) => {
    const m = mixForLimit(limit, DEFAULT_STRESS)
    expect(m.stock + m.bond + m.cash).toBe(100)
    expect(Math.min(m.stock, m.bond, m.cash)).toBeGreaterThanOrEqual(0)
    expect(stressLoss(m, DEFAULT_STRESS)).toBeLessThanOrEqual(limit + 1e-9)
  })
  it('한도가 클수록 주식이 늘어난다', () => {
    const s = [10, 15, 20, 30].map((l) => mixForLimit(l, DEFAULT_STRESS).stock)
    expect(s).toEqual([...s].sort((a, b) => a - b))
    expect(new Set(s).size).toBe(4)
  })
})

describe('simulateRetirement', () => {
  const base = { age: 40, retireAge: 60, endAge: 90, assets: 0, saving: 100, spending: 100, pension: 0, returnPct: 0 }
  it('수익률 0이면 단순 합산과 같다', () => {
    const r = simulateRetirement(base)
    expect(r.atRetire).toBe(24000)
    expect(r.needed).toBe(36000)
    expect(r.depletedAge).toBe(80)
  })
  it('필요 금액을 갖고 은퇴하면 끝까지 간다', () => {
    const need = simulateRetirement({ ...base, returnPct: 3 }).needed
    const at = (assets: number) => simulateRetirement({ ...base, age: 60, assets, returnPct: 3 })
    expect(at(need).depletedAge).toBeNull()
    expect(at(need).points.at(-1)!.balance).toBeCloseTo(0, 2)
    expect(at(need * 0.98).depletedAge).not.toBeNull()
  })
  it('이미 은퇴한 경우 현재 자산이 은퇴 시점 자산이다', () => {
    expect(simulateRetirement({ ...base, age: 60, assets: 500 }).atRetire).toBe(500)
  })
})

describe('positionSize', () => {
  it('손실 한도로 수량을 정한다', () => {
    expect(positionSize(10_000_000, 1, 50_000, 45_000)).toEqual({ qty: 20, cost: 1_000_000, loss: 100_000 })
  })
  it('계좌보다 많이 사지 않는다', () => {
    expect(positionSize(1_000_000, 5, 10_000, 9_990)!.qty).toBe(100)
  })
  it('손절가가 매수가 이상이면 계산하지 않는다', () => {
    expect(positionSize(1_000_000, 1, 10_000, 10_000)).toBeNull()
  })
})
