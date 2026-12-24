/** 화면 확인용으로 만든 가상 종목입니다. 실제 회사나 시세와 무관하며, 3단계에서 실제 데이터로 바꿉니다. */
export const SIGNALS = [
  ['buy', '🔥', '매수 가능'], ['soon', '🟢', '임박'], ['box', '📦', '박스권'],
  ['chase', '⚠️', '추격 주의'], ['hot', '⏰', '이미 많이 오름'], ['ma', '📈', '평균선 근처'],
] as const
export type Signal = (typeof SIGNALS)[number][0]
export type SampleStock = { code: string; name: string; sector: string; rs: number; m1: number; m3: number; y1: number; cap: number; signal: Signal }

const SECTORS = ['소프트웨어', '화학', '제약', '금속', '유통', '기계·장비']
const CAPS = [320, 780, 1500, 4200, 7600, 13000, 28000, 61000, 124000]

export const SAMPLE_STOCKS: SampleStock[] = Array.from({ length: 36 }, (_, i) => {
  const rs = 99 - Math.round(i * 2.6)
  const wave = ((i * 37) % 23) - 11
  return {
    code: `EX${String(i + 1).padStart(3, '0')}`, name: `예시종목 ${i + 1}`, sector: SECTORS[(i * 5) % 6]!,
    rs, m1: (rs - 50) / 4 + wave / 2, m3: (rs - 50) / 1.5 + wave, y1: (rs - 45) * 1.8 + wave * 2,
    cap: CAPS[(i * 7) % CAPS.length]!, signal: SIGNALS[(i * 5 + 1) % 6]![0],
  }
})

export const SAMPLE_SEASON = [
  { name: '예시종목 4', inDays: 1, hold: 46, wins: 10, avg: 12.4 },
  { name: '예시종목 11', inDays: 2, hold: 23, wins: 10, avg: 9.8 },
  { name: '이름이 아주 긴 예시종목 홀딩스 17', inDays: 3, hold: 38, wins: 9, avg: 11.1 },
  { name: '예시종목 25', inDays: 5, hold: 30, wins: 9, avg: 7.3 },
]
