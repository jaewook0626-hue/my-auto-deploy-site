import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { DEFAULT_STRESS, mixForLimit, simulateRetirement, stressLoss, type RetireInput } from '../lib/calc'
import { isNumberRecord, manwon, useStored } from '../lib/store'
import { Card, HowTo, NumberField, Pills, Primary, Title } from '../ui'

const TYPES = [['안전형', 10], ['보수형', 15], ['균형형', 20], ['공격형', 30]] as const
const PARTS = [['stock', '주식', '--series-1'], ['bond', '채권', '--series-2'], ['cash', '현금', '--series-3']] as const

export function Today() {
  const [view, setView] = useState<'mine' | 'dynamic'>('mine')
  return (
    <>
      <Pills label="자산배분 화면" value={view} onChange={setView} items={[['mine', '내 자산배분'], ['dynamic', '고급 · 동적자산배분 신호']]} />
      {view === 'mine' ? <Wizard /> : <Card><h2 className="text-lg font-bold">동적자산배분 신호는 준비 중입니다</h2><p className="mt-1 text-sub">실제 시세를 연결하면 전략별 이번 달 비중을 보여 드릴 예정입니다.</p></Card>}
    </>
  )
}

function Wizard() {
  const [step, setStep] = useState(1)
  const [saved, setSaved] = useStored('note_alloc', { limit: 20, amount: 1000, ...DEFAULT_STRESS }, isNumberRecord(['limit', 'amount', 'stock', 'bond']))
  const mix = mixForLimit(saved.limit, saved)
  const set = (p: Partial<typeof saved>) => setSaved((v) => ({ ...v, ...p }))
  const loss = stressLoss(mix, saved)
  return (
    <Card>
      <p className="text-sm font-semibold text-sub">{step}/3단계</p>
      <Title action={<HowTo>
        <p>견딜 수 있는 손실을 먼저 정하고, 폭락 때도 그 안에 머물도록 주식 비중을 정하는 방법입니다.</p>
        <p>폭락 때 주식은 {saved.stock}%, 채권은 {saved.bond}% 떨어지고 현금은 그대로라고 가정합니다. 가정은 3단계에서 바꾸실 수 있습니다.</p>
        <p>과거 자료로 검증한 비중이 아니며, 실제 손실은 더 클 수 있습니다.</p>
      </HowTo>}>{['어디까지 견딜 수 있으세요?', '얼마를 나눌까요?', '이렇게 나눠 보세요'][step - 1]}</Title>

      {step === 1 && <>
        <div className="grid grid-cols-2 gap-3">{TYPES.map(([name, limit]) => (
          <button key={name} onClick={() => { set({ limit }); setStep(2) }} className="rounded-2xl border-2 p-4 text-left hover:border-primary">
            <span className="flex items-center gap-1 text-lg font-bold">{name}<ChevronRight size={16} aria-hidden className="text-sub" /></span>
            <span className="text-sm text-sub">MDD −{limit}%까지</span>
          </button>))}</div>
        <details className="mt-4"><summary className="min-h-10 py-2 text-sub">직접 정하기</summary>
          <div className="mt-2 space-y-3"><NumberField label="견딜 수 있는 손실" unit="%" min={1} max={100} value={saved.limit} onChange={(limit) => set({ limit })} />
            <Primary onClick={() => setStep(2)}>다음</Primary></div></details>
      </>}

      {step === 2 && <div className="space-y-4">
        <NumberField label="나눌 돈" unit="만원" min={1} max={1e8} value={saved.amount} onChange={(amount) => set({ amount })} />
        <Primary onClick={() => setStep(3)}>비중 보기</Primary>
        <Back onClick={() => setStep(1)} /></div>}

      {step === 3 && <>
        <div className="flex h-6 gap-0.5" aria-hidden>{PARTS.map(([k, , c]) => mix[k] > 0 && <div key={k} style={{ width: `${mix[k]}%`, background: `var(${c})` }} className="first:rounded-l last:rounded-r" />)}</div>
        <table className="mt-3 w-full tabular-nums"><caption className="sr-only">자산별 비중과 금액</caption>
          <tbody className="divide-y">{PARTS.map(([k, name, c]) => <tr key={k}>
            <th scope="row" className="py-3 text-left font-semibold"><span aria-hidden className="mr-2 inline-block size-3 rounded-sm" style={{ background: `var(${c})` }} />{name}</th>
            <td className="text-right font-bold">{mix[k]}%</td><td className="text-right">{manwon((saved.amount * mix[k]) / 100)}</td></tr>)}</tbody></table>
        <p className="mt-3 rounded-xl bg-inset p-4">가정한 폭락이 오면 약 <b>−{loss.toFixed(1)}%</b>, {manwon((saved.amount * loss) / 100)}이 줄어듭니다.</p>
        <details className="my-4"><summary className="min-h-10 py-2 text-sub">폭락 가정 바꾸기</summary>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <NumberField label="주식 하락" unit="%" min={1} max={100} value={saved.stock} onChange={(stock) => set({ stock })} />
            <NumberField label="채권 하락" unit="%" max={100} value={saved.bond} onChange={(bond) => set({ bond })} /></div></details>
        <Back onClick={() => setStep(1)} label="처음부터 다시" /></>}
    </Card>
  )
}
const Back = ({ onClick, label = '이전' }: { onClick: () => void; label?: string }) =>
  <button onClick={onClick} className="min-h-11 w-full rounded-xl border font-semibold">{label}</button>

const RETIRE: RetireInput = { age: 40, retireAge: 60, endAge: 90, assets: 10000, saving: 150, spending: 300, pension: 100, returnPct: 3 }

export function Retire() {
  const [v, setV] = useStored<RetireInput>('note_retire', RETIRE, isNumberRecord(Object.keys(RETIRE)))
  const set = (p: Partial<RetireInput>) => setV((x) => ({ ...x, ...p }))
  const ordered = v.age <= v.retireAge && v.retireAge < v.endAge
  const r = ordered ? simulateRetirement(v) : null
  return (
    <>
      <Title sub="모든 금액은 오늘 물가 기준입니다." action={<HowTo>
        <p>은퇴 전에는 매달 저축하고, 은퇴 뒤에는 생활비에서 연금을 뺀 만큼 꺼내 쓴다고 보고 계산합니다.</p>
        <p>수익률은 물가 상승률을 뺀 값으로 넣어 주세요. 연 5% 벌고 물가가 2% 오르면 약 3%입니다.</p>
        <p>해마다 수익이 일정하다고 본 단순 계산이며 세금은 빠져 있습니다. 은퇴 초기에 시장이 나쁘면 돈이 더 빨리 줄어듭니다.</p></HowTo>}>은퇴 계산</Title>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><div className="grid grid-cols-2 gap-3">
          <NumberField label="지금 나이" unit="세" min={15} max={100} value={v.age} onChange={(n) => set({ age: Math.round(n) })} />
          <NumberField label="은퇴 나이" unit="세" min={15} max={100} value={v.retireAge} onChange={(n) => set({ retireAge: Math.round(n) })} />
          <NumberField label="준비할 나이" unit="세까지" min={16} max={120} value={v.endAge} onChange={(n) => set({ endAge: Math.round(n) })} />
          <NumberField label="물가 뺀 수익률" unit="연 %" min={-10} max={20} value={v.returnPct} onChange={(returnPct) => set({ returnPct })} />
          <NumberField label="지금 모은 돈" unit="만원" max={1e8} value={v.assets} onChange={(assets) => set({ assets })} />
          <NumberField label="매달 저축" unit="만원" max={1e6} value={v.saving} onChange={(saving) => set({ saving })} />
          <NumberField label="은퇴 뒤 월 생활비" unit="만원" max={1e6} value={v.spending} onChange={(spending) => set({ spending })} />
          <NumberField label="은퇴 뒤 월 연금" unit="만원" max={1e6} value={v.pension} onChange={(pension) => set({ pension })} />
        </div></Card>
        <Card>{!r ? <p role="alert" className="text-rise">나이는 지금 ≤ 은퇴 &lt; 준비할 나이 순서로 넣어 주세요.</p> : <>
          <div aria-live="polite">
            <h2 className="text-lg font-bold">{r.depletedAge === null ? `${v.endAge}세까지 쓸 수 있습니다` : `${r.depletedAge}세에 돈이 떨어집니다`}</h2>
            <dl className="my-3 grid grid-cols-2 gap-3">
              <div><dt className="text-sm text-sub">은퇴할 때 모이는 돈</dt><dd className="text-lg font-bold">{manwon(r.atRetire)}</dd></div>
              <div><dt className="text-sm text-sub">은퇴할 때 필요한 돈</dt><dd className="text-lg font-bold">{manwon(r.needed)}</dd></div></dl>
          </div>
          <Chart points={r.points} retireAge={v.retireAge} />
          <details className="mt-3"><summary className="min-h-10 py-2 text-sub">표로 보기</summary>
            <table className="w-full text-right tabular-nums"><thead className="text-sm text-sub"><tr><th scope="col" className="text-left">나이</th><th scope="col">남은 돈</th></tr></thead>
              <tbody>{r.points.filter((p, i, a) => p.age % 5 === 0 || i === 0 || i === a.length - 1).map((p) => <tr key={p.age} className="border-t"><td className="py-2 text-left">{p.age}세</td><td>{manwon(p.balance)}</td></tr>)}</tbody></table></details>
        </>}</Card>
      </div>
    </>
  )
}

const W = 360, H = 210, L = 8, R = 12, T = 30, B = 24
function Chart({ points, retireAge }: { points: RetireInputPoint[]; retireAge: number }) {
  const [hover, setHover] = useState<number | null>(null)
  const top = Math.max(1, ...points.map((p) => p.balance))
  const first = points[0]!.age, last = points.at(-1)!.age
  const x = (age: number) => L + ((age - first) / (last - first)) * (W - L - R)
  const y = (b: number) => H - B - (b / top) * (H - T - B)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.age).toFixed(1)},${y(p.balance).toFixed(1)}`).join('')
  const h = hover === null ? null : points[Math.min(hover, points.length - 1)]!
  const move = (d: number) => setHover((i) => Math.max(0, Math.min(points.length - 1, (i ?? 0) + d)))
  return (
    <figure>
      <figcaption className="flex justify-between text-sm"><span className="text-sub">나이별 남은 돈</span>
        <span className="font-semibold tabular-nums">{h ? `${h.age}세 · ${manwon(h.balance)}` : `최고 ${manwon(top)}`}</span></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" tabIndex={0}
        aria-label={`${first}세부터 ${last}세까지 남은 돈. 최고 ${manwon(top)}, 마지막 ${manwon(points.at(-1)!.balance)}. 좌우 화살표로 나이별 값을 볼 수 있습니다.`}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); move(1) } if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1) } }}
        onPointerLeave={() => setHover(null)} onBlur={() => setHover(null)}
        onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - b.left) / b.width) * W
          setHover(Math.max(0, Math.min(points.length - 1, Math.round(((px - L) / (W - L - R)) * (points.length - 1))))) }}>
        {[0, 0.5, 1].map((g) => <line key={g} x1={L} x2={W - R} y1={y(top * g)} y2={y(top * g)} stroke="var(--line)" />)}
        <line x1={x(retireAge)} x2={x(retireAge)} y1={T - 8} y2={H - B} stroke="var(--sub)" strokeWidth="1.5" strokeDasharray="6 4" />
        <text x={x(retireAge)} y={T - 13} fontSize="12" fill="var(--sub)" textAnchor={x(retireAge) < 50 ? 'start' : x(retireAge) > W - 50 ? 'end' : 'middle'}>은퇴 {retireAge}세</text>
        <path d={`${line}L${x(last)},${y(0)}L${x(first)},${y(0)}Z`} fill="var(--series-1)" opacity=".1" />
        <path d={line} fill="none" stroke="var(--series-1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {h && <><line x1={x(h.age)} x2={x(h.age)} y1={T} y2={H - B} stroke="var(--sub)" /><circle cx={x(h.age)} cy={y(h.balance)} r="5" fill="var(--series-1)" stroke="var(--card)" strokeWidth="2" /></>}
        <text x={L} y={H - 6} fontSize="12" fill="var(--sub)">{first}세</text>
        <text x={W - R} y={H - 6} fontSize="12" fill="var(--sub)" textAnchor="end">{last}세</text>
      </svg>
    </figure>
  )
}
type RetireInputPoint = { age: number; balance: number }
