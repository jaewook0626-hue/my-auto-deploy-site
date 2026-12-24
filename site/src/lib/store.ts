import { useEffect, useState } from 'react'

/** 이 브라우저에만 저장되는 상태. 저장소를 못 쓰거나 값이 깨졌으면 기본값으로 시작한다. */
export function useStored<T>(key: string, initial: T, valid: (v: unknown) => boolean) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) {
        const v: unknown = JSON.parse(raw)
        if (valid(v)) return v as T
      }
    } catch { /* 기본값 사용 */ }
    return initial
  })
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); setFailed(false) } catch { setFailed(true) }
  }, [key, value])
  return [value, setValue, failed] as const
}

export type Stock = {
  id: string; kind: 'hold' | 'watch'; name: string; currency: 'KRW' | 'USD'
  qty: number; avg: number; price: number; stop: number
}
const isStock = (v: unknown) => {
  const s = v as Stock
  return !!s && typeof s.id === 'string' && typeof s.name === 'string' && (s.kind === 'hold' || s.kind === 'watch')
    && (s.currency === 'KRW' || s.currency === 'USD') && [s.qty, s.avg, s.price, s.stop].every(Number.isFinite)
}
export const useStocks = () =>
  useStored<Stock[]>('note_stocks', [], (v) => Array.isArray(v) && v.every(isStock))

export const isNumberRecord = (keys: string[]) => (v: unknown) =>
  !!v && typeof v === 'object' && keys.every((k) => Number.isFinite((v as Record<string, unknown>)[k]))

export const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`
export const money = (n: number, c: Stock['currency']) =>
  c === 'KRW' ? won(n) : `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}%`
/** 만원 단위 값을 '3억 2,000만원'처럼 읽기 쉽게 바꾼다. */
export function manwon(v: number) {
  const n = Math.round(v), eok = Math.floor(n / 10000), rest = n % 10000
  if (!eok) return `${rest.toLocaleString('ko-KR')}만원`
  return rest ? `${eok.toLocaleString('ko-KR')}억 ${rest.toLocaleString('ko-KR')}만원` : `${eok.toLocaleString('ko-KR')}억원`
}
