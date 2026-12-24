export type Mix = { stock: number; bond: number; cash: number }
export type Stress = { stock: number; bond: number }

/** 폭락장에서 동시에 이만큼 떨어진다고 보는 가정(%). 화면에서 바꿀 수 있다. */
export const DEFAULT_STRESS: Stress = { stock: 50, bond: 15 }

export const stressLoss = (m: Mix, s: Stress) => (m.stock * s.stock + m.bond * s.bond) / 100

/**
 * 손실 한도(%)를 넘지 않으면서 주식을 가장 많이 담는 비중(%).
 * 주식 외의 돈은 채권과 현금에 절반씩 나눈다. 주식이 0이어도 한도를 넘으면 채권을 줄인다.
 */
export function mixForLimit(limit: number, s: Stress): Mix {
  for (let stock = 100; stock >= 0; stock--) {
    const bond = Math.floor((100 - stock) / 2)
    const mix = { stock, bond, cash: 100 - stock - bond }
    if (stressLoss(mix, s) <= limit + 1e-9) return mix
  }
  const bond = s.bond > 0 ? Math.max(0, Math.min(50, Math.floor((limit / s.bond) * 100))) : 50
  return { stock: 0, bond, cash: 100 - bond }
}

export type RetireInput = {
  age: number; retireAge: number; endAge: number
  assets: number; saving: number; spending: number; pension: number
  returnPct: number
}
export type RetireResult = {
  points: { age: number; balance: number }[]
  atRetire: number; needed: number; depletedAge: number | null
}

/** 모든 금액은 오늘 물가 기준이므로 수익률도 물가를 뺀 실질 수익률(연 %)을 쓴다. */
export function simulateRetirement(i: RetireInput): RetireResult {
  const r = Math.pow(1 + i.returnPct / 100, 1 / 12) - 1
  const draw = Math.max(0, i.spending - i.pension)
  const n = (i.endAge - i.retireAge) * 12
  const needed = Math.abs(r) < 1e-12 ? draw * n : (draw * (1 - Math.pow(1 + r, -n))) / r

  let balance = i.assets
  let atRetire = i.assets
  let depletedAge: number | null = null
  const points = [{ age: i.age, balance }]
  for (let m = 1; m <= (i.endAge - i.age) * 12; m++) {
    const retired = m > (i.retireAge - i.age) * 12
    balance = balance * (1 + r) + (retired ? -draw : i.saving)
    // 부동소수점 오차로 마지막 달에 소진된 것처럼 보이지 않게 작은 여유를 둔다.
    if (balance < -1e-6 * Math.max(1, needed)) {
      if (depletedAge === null) depletedAge = i.age + Math.floor((m - 1) / 12)
    }
    if (balance < 0) balance = 0
    if (m === (i.retireAge - i.age) * 12) atRetire = balance
    if (m % 12 === 0) points.push({ age: i.age + m / 12, balance })
  }
  return { points, atRetire, needed, depletedAge }
}

/** 손절가에 팔렸을 때의 손실이 계좌의 riskPct%를 넘지 않는 최대 수량. */
export function positionSize(account: number, riskPct: number, buy: number, stop: number) {
  if (!(account > 0 && riskPct > 0 && buy > 0 && stop >= 0 && stop < buy)) return null
  const qty = Math.floor(Math.min((account * riskPct) / 100 / (buy - stop), account / buy) + 1e-9)
  return { qty, cost: qty * buy, loss: qty * (buy - stop) }
}
