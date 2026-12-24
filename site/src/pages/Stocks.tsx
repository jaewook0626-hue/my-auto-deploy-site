import { useMemo, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, Plus, Search, Trash2 } from 'lucide-react'
import { positionSize } from '../lib/calc'
import { SAMPLE_SEASON, SAMPLE_STOCKS, SIGNALS, type SampleStock, type Signal } from '../lib/sample'
import { isNumberRecord, money, pct, useStocks, useStored, won, type Stock } from '../lib/store'
import { Card, Chip, cx, HowTo, inputClass, NumberField, Pills, Primary, SampleNotice, Sheet, Title } from '../ui'

const tone = (n: number) => (n > 0 ? 'text-rise' : n < 0 ? 'text-fall' : 'text-sub')
const blank = (kind: Stock['kind']): Stock => ({ id: '', kind, name: '', currency: 'KRW', qty: 0, avg: 0, price: 0, stop: 0 })

export function MyStocks() {
  const [stocks, setStocks, failed] = useStocks()
  const [kind, setKind] = useState<Stock['kind']>('hold')
  const [edit, setEdit] = useState<Stock | null>(null)
  const list = stocks.filter((s) => s.kind === kind)

  const save = (s: Stock) => {
    setStocks((all) => s.id ? all.map((x) => (x.id === s.id ? s : x)) : [...all, { ...s, id: `${Date.now()}-${Math.random()}` }])
    setKind(s.kind)
    setEdit(null)
  }
  return (
    <>
      <Title sub="가진 종목과 지켜볼 종목을 이 기기에 적어 둡니다.">내 종목</Title>
      <Pills label="종목 구분" value={kind} onChange={setKind} items={[['hold', '보유'], ['watch', '관심']]} />
      {failed && <p role="alert" className="mb-4 text-sm text-rise">이 브라우저에 저장하지 못했습니다. 창을 닫으면 내용이 사라질 수 있습니다.</p>}
      {kind === 'hold' && <Totals list={list} />}
      <Card>
        {list.length === 0
          ? <p className="py-6 text-center text-sub">{kind === 'hold' ? '아직 적어 둔 보유 종목이 없습니다.' : '아직 적어 둔 관심 종목이 없습니다.'}</p>
          : <ul className="divide-y">{list.map((s) => {
              const gain = s.avg > 0 && s.price > 0 ? (s.price / s.avg - 1) * 100 : null
              const hit = s.stop > 0 && s.price > 0 && s.price <= s.stop
              return (
                <li key={s.id} className="flex items-center gap-3 py-3 first:pt-0">
                  <button onClick={() => setEdit(s)} className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left">
                    <span className="min-w-0">
                      <span className="block font-semibold">{s.name}</span>
                      <span className="block text-sm text-sub">
                        {s.kind === 'hold' ? `${s.qty.toLocaleString()}주 · 평균 ${money(s.avg, s.currency)}` : s.price > 0 ? '눌러서 고치기' : '현재가를 적어 보세요'}
                      </span>
                      {hit && <span className="mt-1 inline-block rounded bg-rise/15 px-2 py-0.5 text-xs font-bold text-rise">손절가에 닿음</span>}
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="block">{s.price > 0 ? money(s.price, s.currency) : '—'}</span>
                      {s.kind === 'hold' && gain !== null && <span className={cx('block text-sm font-semibold', tone(gain))}>{pct(gain)}</span>}
                    </span>
                  </button>
                  <button aria-label={`${s.name} 삭제`} className="grid size-10 shrink-0 place-items-center text-sub hover:text-rise"
                    onClick={() => confirm(`'${s.name}'을(를) 목록에서 지울까요?`) && setStocks((all) => all.filter((x) => x.id !== s.id))}><Trash2 size={18} /></button>
                </li>)
            })}</ul>}
        <div className="mt-4"><Primary onClick={() => setEdit(blank(kind))}>{kind === 'hold' ? '보유 종목 추가' : '관심 종목 추가'}</Primary></div>
      </Card>
      <p className="mt-3 text-sm text-sub">시세 연결 전이라 현재가는 직접 적어 주셔야 합니다. 브라우저 기록을 지우면 목록도 함께 지워집니다.</p>
      {edit && <Editor stock={edit} onSave={save} onClose={() => setEdit(null)} />}
    </>
  )
}

function Totals({ list }: { list: Stock[] }) {
  const rows = (['KRW', 'USD'] as const).flatMap((c) => {
    const l = list.filter((s) => s.currency === c && s.price > 0 && s.avg > 0 && s.qty > 0)
    if (!l.length) return []
    const value = l.reduce((a, s) => a + s.qty * s.price, 0), cost = l.reduce((a, s) => a + s.qty * s.avg, 0)
    return [{ c, value, gain: value - cost, rate: (value / cost - 1) * 100 }]
  })
  if (!rows.length) return null
  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-2">{rows.map((r) => (
      <Card key={r.c}>
        <p className="text-sm text-sub">{r.c === 'KRW' ? '원화' : '달러'} 평가금액</p>
        <p className="text-2xl font-bold">{money(r.value, r.c)}</p>
        <p className={cx('text-sm font-semibold', tone(r.gain))}>{r.gain > 0 ? '+' : r.gain < 0 ? '−' : ''}{money(Math.abs(r.gain), r.c)} ({pct(r.rate)})</p>
      </Card>))}
    </div>
  )
}

function Editor({ stock, onSave, onClose }: { stock: Stock; onSave: (s: Stock) => void; onClose: () => void }) {
  const [s, setS] = useState(stock)
  const set = (p: Partial<Stock>) => setS((v) => ({ ...v, ...p }))
  const incomplete = !s.name.trim() || (s.kind === 'hold' && !(s.qty > 0 && s.avg > 0))
  const submit = (e: FormEvent) => { e.preventDefault(); if (!incomplete) onSave({ ...s, name: s.name.trim() }) }
  return (
    <Sheet title={stock.id ? '종목 고치기' : '종목 추가'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm text-sub">구분
            <select className={cx(inputClass, 'mt-1 text-fg')} value={s.kind} onChange={(e) => set({ kind: e.target.value as Stock['kind'] })}>
              <option value="hold">보유</option><option value="watch">관심</option></select></label>
          <label className="text-sm text-sub">통화
            <select className={cx(inputClass, 'mt-1 text-fg')} value={s.currency} onChange={(e) => set({ currency: e.target.value as Stock['currency'] })}>
              <option value="KRW">원</option><option value="USD">달러</option></select></label>
        </div>
        <label className="block text-sm text-sub">종목 이름
          <input className={cx(inputClass, 'mt-1 text-fg')} maxLength={60} value={s.name} onChange={(e) => set({ name: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3">
          {s.kind === 'hold' && <>
            <NumberField label="수량" unit="주" value={s.qty} onChange={(qty) => set({ qty })} />
            <NumberField label="평균 매수가" value={s.avg} onChange={(avg) => set({ avg })} />
          </>}
          <NumberField label="현재가" value={s.price} onChange={(price) => set({ price })} />
          <NumberField label="손절가" value={s.stop} onChange={(stop) => set({ stop })} />
        </div>
        <p className="text-sm text-sub">현재가와 손절가는 모르면 0으로 두셔도 됩니다.</p>
        <Primary type="submit" disabled={incomplete}>저장</Primary>
      </form>
    </Sheet>
  )
}

const IDEAS = [
  ['trade', '트레이딩 아이디어', '상승 흐름에 올라탄 종목을 짧게 보유하는 방식입니다.'],
  ['value', '가치투자 아이디어', '이익과 자산에 비해 값이 싼 종목을 오래 보유하는 방식입니다.'],
  ['guru', '투자 대가 따라 사기', '공시로 드러난 유명 투자자의 매매를 참고하는 방식입니다.'],
  ['season', '계절성 아이디어', '해마다 비슷한 시기에 올랐던 종목을 찾는 방식입니다.'],
  ['plan', '매매계획', '사기 전에 수량과 손실 한도를 먼저 정합니다.'],
] as const

export function Ideas({ go }: { go: (r: string) => void }) {
  const [tab, setTab] = useState<(typeof IDEAS)[number][0]>('trade')
  return (
    <>
      <Title sub="조건에 맞는 종목을 방식별로 모아 봅니다.">베스트 매수 아이디어</Title>
      <div role="group" aria-label="투자 방식" className="mb-3 flex flex-wrap gap-1 rounded-xl border bg-inset p-1">
        {IDEAS.map(([k, t]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}
          className={cx('min-h-11 rounded-lg px-4 text-sm', tab === k ? 'bg-card font-bold' : 'text-sub hover:text-fg')}>{t}</button>)}
      </div>
      <p className="mb-6">{IDEAS.find(([k]) => k === tab)![2]}</p>
      {tab === 'plan' ? <Plan /> : <>
        <h2 className="text-xl font-bold">아직 종목을 고를 수 없습니다</h2>
        <p className="mb-4 mt-1 text-sub">실제 시세를 연결하면 이 자리에 종목과 과거 성적이 함께 나옵니다.</p>
        <Primary onClick={() => go('stocks/mine')}>먼저 내 종목 적어 두기</Primary>
      </>}
    </>
  )
}

function Plan() {
  const [p, setP] = useStored('note_plan', { account: 10_000_000, risk: 1, buy: 50_000, stop: 45_000 }, isNumberRecord(['account', 'risk', 'buy', 'stop']))
  const r = positionSize(p.account, p.risk, p.buy, p.stop)
  return (
    <Card>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="투자금" unit="원" min={1} value={p.account} onChange={(account) => setP({ ...p, account })} />
        <NumberField label="한 번에 잃어도 되는 비율" unit="%" min={0.1} max={100} value={p.risk} onChange={(risk) => setP({ ...p, risk })} />
        <NumberField label="살 가격" unit="원" min={1} value={p.buy} onChange={(buy) => setP({ ...p, buy })} />
        <NumberField label="손절 가격" unit="원" value={p.stop} onChange={(stop) => setP({ ...p, stop })} />
      </div>
      <div aria-live="polite" className="mt-5 border-t pt-4">
        {r ? <><p className="text-sub">살 수 있는 수량</p><p className="text-3xl font-bold">{r.qty.toLocaleString()}주</p>
          <p className="mt-1">매수 금액 {won(r.cost)} · 손절하면 −{won(r.loss)}</p>
          <p className="mt-2 text-sm text-sub">손절 가격에 그대로 팔린다고 본 계산입니다. 급락하거나 수수료·세금이 붙으면 더 잃을 수 있습니다.</p></>
          : <p className="text-rise">손절 가격은 살 가격보다 낮아야 합니다.</p>}
      </div>
    </Card>
  )
}

const CAPS = [[0, '전체'], [500, '500억+'], [1000, '1000억+'], [5000, '5000억+'], [10000, '1조+'], [50000, '5조+'], [100000, '10조+']] as const
type SortKey = 'rs' | 'm1' | 'm3' | 'y1'

export function RS() {
  const [q, setQ] = useState('')
  const [min, setMin] = useState(0)
  const [sig, setSig] = useState<Signal | 'all'>('all')
  const [cap, setCap] = useState(0)
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'rs', desc: true })
  const rows = useMemo(() => SAMPLE_STOCKS
    .filter((s) => s.rs >= min && s.cap >= cap && (sig === 'all' || s.signal === sig) && `${s.code} ${s.name}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (a[sort.key] - b[sort.key]) * (sort.desc ? -1 : 1)), [q, min, sig, cap, sort])
  return (
    <>
      <Title sub="같은 시장의 다른 종목보다 얼마나 잘 올랐는지 점수로 봅니다."
        action={<HowTo label="RS란?"><p>RS(상대강도)는 최근 수익률을 같은 시장의 종목들과 견주어 매긴 점수입니다. 90점이면 대략 상위 10% 안에 든다는 뜻입니다.</p><p>이미 오른 종목을 찾는 지표일 뿐, 앞으로도 오른다는 보장은 아닙니다.</p></HowTo>}>RS 순위</Title>
      <SampleNotice />
      <Card className="mb-5 space-y-5">
        <label className="flex h-11 items-center gap-2 rounded-lg border bg-bg px-3"><Search size={18} aria-hidden className="text-sub" />
          <input aria-label="종목 검색" placeholder="코드 / 종목명" value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" /></label>
        <Filter label="최소 RS 점수">{[0, 50, 70, 80, 90].map((v) => <Chip key={v} on={min === v} onClick={() => setMin(v)}>{v ? `${v}+` : '전체'}</Chip>)}</Filter>
        <Filter label="신호"><Chip on={sig === 'all'} onClick={() => setSig('all')}>전체</Chip>
          {SIGNALS.map(([k, e, t]) => <Chip key={k} on={sig === k} onClick={() => setSig(k)}><span aria-hidden>{e}</span> {t}</Chip>)}</Filter>
        <Filter label="시가총액">{CAPS.map(([v, t]) => <Chip key={v} on={cap === v} onClick={() => setCap(v)}>{t}</Chip>)}</Filter>
      </Card>
      <h2 aria-live="polite" className="mb-2 text-lg font-bold">{rows.length}개 종목</h2>
      <Table rows={rows} sort={sort} setSort={setSort} />
      <Sectors />
    </>
  )
}
const Filter = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div role="group" aria-label={label}><p className="mb-2 text-sm text-sub">{label}</p><div className="flex flex-wrap gap-2">{children}</div></div>
)

function Table({ rows, sort, setSort }: { rows: SampleStock[]; sort: { key: SortKey; desc: boolean }; setSort: (s: { key: SortKey; desc: boolean }) => void }) {
  if (!rows.length) return <Card><p className="text-center text-sub">조건에 맞는 종목이 없습니다. 필터를 줄여 보세요.</p></Card>
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card" tabIndex={0} role="region" aria-label="RS 순위 표">
      <table className="w-full min-w-[34rem] text-right tabular-nums">
        <thead className="bg-inset text-sm"><tr>
          <th scope="col" className="sticky left-0 bg-inset px-4 py-3 text-left">종목</th>
          {([['rs', 'RS'], ['m1', '1개월'], ['m3', '3개월'], ['y1', '1년']] as const).map(([k, t]) => {
            const on = sort.key === k, Icon = on && !sort.desc ? ArrowUp : ArrowDown
            return <th key={k} scope="col" aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : 'none'} className="px-3">
              <button className="inline-flex min-h-11 items-center gap-1 font-bold" onClick={() => setSort({ key: k, desc: on ? !sort.desc : true })}>{t}
                <Icon size={14} aria-hidden className={on ? 'text-link' : 'opacity-30'} /></button></th>
          })}
          <th scope="col" className="px-4 text-left">신호</th></tr></thead>
        <tbody className="divide-y">{rows.map((s) => {
          const g = SIGNALS.find(([k]) => k === s.signal)!
          return <tr key={s.code}>
            <th scope="row" className="sticky left-0 bg-card px-4 py-3 text-left font-semibold">{s.name}<span className="block text-xs font-normal text-sub">{s.sector}</span></th>
            <td className="px-3 font-bold">{s.rs}</td>
            {[s.m1, s.m3, s.y1].map((v, i) => <td key={i} className={cx('px-3', tone(v))}>{pct(v)}</td>)}
            <td className="whitespace-nowrap px-4 text-left text-sm"><span aria-hidden>{g[1]}</span> {g[2]}</td></tr>
        })}</tbody>
      </table>
    </div>
  )
}

function Sectors() {
  const rows = useMemo(() => [...new Set(SAMPLE_STOCKS.map((s) => s.sector))].map((name) => {
    const l = SAMPLE_STOCKS.filter((s) => s.sector === name)
    return { name, n: l.length, rs: l.reduce((a, s) => a + s.rs, 0) / l.length }
  }).sort((a, b) => b.rs - a.rs), [])
  return (
    <><h2 className="mb-2 mt-8 text-lg font-bold">업종별 평균 RS</h2>
      <div className="rounded-2xl border bg-card"><table className="w-full text-right tabular-nums">
        <thead className="text-sm text-sub"><tr><th scope="col" className="px-4 py-3 text-left">업종</th><th scope="col" className="px-4">종목 수</th><th scope="col" className="px-4">평균 RS</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.name} className="border-t"><th scope="row" className="px-4 py-3 text-left font-medium">{r.name}</th><td className="px-4 text-sub">{r.n}</td>
          <td className={cx('px-4', r.rs >= 60 ? 'text-rise' : r.rs < 40 ? 'text-fall' : '')}>{r.rs.toFixed(1)}</td></tr>)}</tbody></table></div></>
  )
}

const day = (offset: number) => { const d = new Date(); d.setDate(d.getDate() + offset); return `${d.getMonth() + 1}/${d.getDate()}` }

export function Season() {
  const [stocks, setStocks] = useStocks()
  return (
    <>
      <Title sub="해마다 비슷한 시기에 올랐던 종목을 날짜 순으로 봅니다."
        action={<HowTo><p>과거 여러 해 동안 같은 날짜에 사고팔았을 때 몇 번 올랐는지 세는 방법입니다.</p><p>수많은 종목과 날짜를 뒤지면 우연히 잘 맞은 조합도 나옵니다. 과거 성적만 믿고 사지 않으시기를 권합니다.</p></HowTo>}>계절성</Title>
      <SampleNotice />
      <Card>
        <h2 className="mb-2 text-lg font-bold">곧 살 날이 오는 종목</h2>
        <ul className="divide-y">{SAMPLE_SEASON.map((s) => {
          const added = stocks.some((x) => x.name === s.name)
          return (
            <li key={s.name} className="py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><p className="font-bold">{s.name}</p><p className="text-sm text-sub">{day(s.inDays)} 사기 → {day(s.inDays + s.hold)} 팔기</p></div>
                <span className="shrink-0 rounded-md bg-inset px-2.5 py-1 text-sm font-bold">{s.inDays}일 뒤</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p><b>10번 중 {s.wins}번 오름</b> <span className="text-sm text-sub">평균 {pct(s.avg)}</span></p>
                <button disabled={added} onClick={() => setStocks((all) => [...all, { ...blank('watch'), id: `${Date.now()}`, name: s.name }])}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full bg-pill px-4 text-sm font-bold text-pill-fg disabled:opacity-50">
                  {added ? '담았어요' : <><Plus size={16} aria-hidden />관심에 담기</>}</button>
              </div>
            </li>)
        })}</ul>
      </Card>
    </>
  )
}
