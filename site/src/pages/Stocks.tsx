import { useMemo, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowUp, Plus, Search, Trash2 } from 'lucide-react'
import { positionSize } from '../lib/calc'
import { SAMPLE_SEASON, SAMPLE_STOCKS, SIGNALS, type SampleStock, type Signal } from '../lib/sample'
import { isNumberRecord, manwon, money, pct, useStocks, useStored, won, type Stock } from '../lib/store'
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

const NumberChip = ({ label, placeholder, value, onChange, on }: { label: string; placeholder: string; value: number; onChange: (n: number) => void; on: boolean }) => (
  <input aria-label={label} placeholder={placeholder} inputMode="numeric" value={on ? value : ''}
    onChange={(e) => { const t = e.target.value.replace(/\D/g, '').slice(0, 9); onChange(t ? Number(t) : 0) }}
    className={cx('h-9 w-28 rounded-full border bg-transparent px-3 text-center text-sm tabular-nums', on && 'border-primary')} />
)

const RS_STEPS = [0, 50, 70, 80, 90]
const CAPS = [[0, '전체'], [500, '500억+'], [1000, '1000억+'], [5000, '5000억+'], [10000, '1조+'], [50000, '5조+'], [100000, '10조+']] as const
type SortKey = 'rs' | 'm1' | 'm3' | 'y1'

export function RS() {
  const [area, setArea] = useState<'krus' | 'world'>('krus')
  const [open, setOpen] = useState<SampleStock | null>(null)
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
      <Pills label="시장 범위" value={area} onChange={setArea} items={[['krus', '한국·미국만'], ['world', '전 세계']]} />
      {area === 'world' ? <Card><h2 className="text-lg font-bold">전 세계 순위는 준비 중입니다</h2><p className="mt-1 text-sub">나라별 지수 시세를 연결하면 나라끼리 견준 순위를 보여 드릴 예정입니다.</p></Card> : <>
      <SampleNotice />
      <Sectors />
      <Card className="mb-5 space-y-5">
        <label className="flex h-11 items-center gap-2 rounded-lg border bg-bg px-3"><Search size={18} aria-hidden className="text-sub" />
          <input aria-label="종목 검색" placeholder="코드 / 종목명" value={q} onChange={(e) => setQ(e.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" /></label>
        <Filter label="최소 RS 점수">{RS_STEPS.map((v) => <Chip key={v} on={min === v} onClick={() => setMin(v)}>{v ? `${v}+` : '전체'}</Chip>)}
          <NumberChip label="최소 RS 점수 직접 입력" placeholder="숫자 넣기" value={min} onChange={setMin} on={!RS_STEPS.includes(min)} /></Filter>
        <Filter label="신호"><Chip on={sig === 'all'} onClick={() => setSig('all')}>전체</Chip>
          {SIGNALS.map(([k, e, t]) => <Chip key={k} on={sig === k} onClick={() => setSig(k)}><span aria-hidden>{e}</span> {t}</Chip>)}</Filter>
        <Filter label="시가총액">{CAPS.map(([v, t]) => <Chip key={v} on={cap === v} onClick={() => setCap(v)}>{t}</Chip>)}
          <NumberChip label="최소 시가총액 직접 입력 (억원)" placeholder="억원" value={cap} onChange={setCap} on={!CAPS.some(([v]) => v === cap)} /></Filter>
      </Card>
      <h2 aria-live="polite" className="mb-2 text-lg font-bold">{rows.length}개 종목</h2>
      <Table rows={rows} sort={sort} setSort={setSort} onOpen={setOpen} />
      {open && <Detail stock={open} onOpen={setOpen} onClose={() => setOpen(null)} />}
      </>}
    </>
  )
}
const Filter = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div role="group" aria-label={label}><p className="mb-2 text-sm text-sub">{label}</p><div className="flex flex-wrap gap-2">{children}</div></div>
)

/** 원본의 종목 페이지처럼 한 종목의 점수와 수익률, 같은 업종 종목을 모아 보여 준다. */
function Detail({ stock: s, onOpen, onClose }: { stock: SampleStock; onOpen: (s: SampleStock) => void; onClose: () => void }) {
  const [stocks, setStocks] = useStocks()
  const added = stocks.some((x) => x.name === s.name)
  const peers = SAMPLE_STOCKS.filter((x) => x.sector === s.sector && x.code !== s.code).slice(0, 5)
  const rows = [['RS 점수 (100점 만점)', String(s.rs), 0], ['업종', s.sector, 0], ['시가총액', manwon(s.cap * 10000), 0], ['1개월', pct(s.m1), s.m1], ['3개월', pct(s.m3), s.m3], ['1년', pct(s.y1), s.y1]] as const
  return (
    <Sheet title={`${s.name} (${s.code})`} onClose={onClose}>
      <p className="mb-3 text-sm text-sub">가상 종목입니다. 실제 시세가 아닙니다.</p>
      <dl className="divide-y border-y">{rows.map(([k, v, n]) => <div key={k} className="flex justify-between gap-3 py-2.5"><dt className="text-sub">{k}</dt><dd className={cx('font-semibold tabular-nums', n !== 0 && tone(n))}>{v}</dd></div>)}</dl>
      <h3 className="mb-1 mt-5 font-bold">같은 업종({s.sector})의 다른 종목</h3>
      <ul className="mb-5">{peers.map((x) => <li key={x.code}><button onClick={() => onOpen(x)} className="flex min-h-11 w-full items-center justify-between text-left"><span className="text-link underline">{x.name}</span><span className="text-sm text-sub">RS {x.rs}</span></button></li>)}</ul>
      <Primary disabled={added} onClick={() => setStocks((all) => [...all, { ...blank('watch'), id: `${Date.now()}`, name: s.name }])}>{added ? '관심 종목에 담았어요' : '관심 종목에 담기'}</Primary>
    </Sheet>
  )
}

function Table({ rows, sort, setSort, onOpen }: { onOpen: (s: SampleStock) => void; rows: SampleStock[]; sort: { key: SortKey; desc: boolean }; setSort: (s: { key: SortKey; desc: boolean }) => void }) {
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
            <th scope="row" className="sticky left-0 bg-card px-4 py-3 text-left font-semibold"><button onClick={() => onOpen(s)} className="text-left"><span className="underline-offset-4 hover:underline">{s.name}</span><span className="block text-xs font-normal text-sub">{s.sector}</span></button></th>
            <td className="px-3 font-bold">{s.rs}</td>
            {[s.m1, s.m3, s.y1].map((v, i) => <td key={i} className={cx('px-3', tone(v))}>{pct(v)}</td>)}
            <td className="whitespace-nowrap px-4 text-left text-sm"><span aria-hidden>{g[1]}</span> {g[2]}</td></tr>
        })}</tbody>
      </table>
    </div>
  )
}

function Sectors() {
  const [least, setLeast] = useState(5)
  const all = useMemo(() => [...new Set(SAMPLE_STOCKS.map((s) => s.sector))].map((name) => {
    const l = SAMPLE_STOCKS.filter((s) => s.sector === name)
    return { name, n: l.length, rs: l.reduce((a, s) => a + s.rs, 0) / l.length }
  }).sort((a, b) => b.rs - a.rs), [])
  const rows = all.filter((r) => r.n >= least)
  return (
    <section className="mb-6"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">업종별 평균 RS</h2>
      <select aria-label="업종에 든 최소 종목 수" value={least} onChange={(e) => setLeast(Number(e.target.value))} className="h-10 rounded-full border bg-card px-3 text-sm">
        {[1, 5, 10].map((n) => <option key={n} value={n}>종목 {n}개 이상</option>)}</select></div>
      {!rows.length && <Card><p className="text-center text-sub">종목이 {least}개 이상인 업종이 없습니다.</p></Card>}
      {rows.length > 0 && <div className="rounded-2xl border bg-card"><table className="w-full text-right tabular-nums">
        <thead className="text-sm text-sub"><tr><th scope="col" className="px-4 py-3 text-left">업종</th><th scope="col" className="px-4">종목 수</th><th scope="col" className="px-4">평균 RS</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.name} className="border-t"><th scope="row" className="px-4 py-3 text-left font-medium">{r.name}</th><td className="px-4 text-sub">{r.n}</td>
          <td className={cx('px-4', r.rs >= 60 ? 'text-rise' : r.rs < 40 ? 'text-fall' : '')}>{r.rs.toFixed(1)}</td></tr>)}</tbody></table></div>}</section>
  )
}

type Trade = { name: string; buy: string; sell: string }
const isTrades = (v: unknown) => Array.isArray(v) && v.every((t: Trade) => t && [t.name, t.buy, t.sell].every((x) => typeof x === 'string'))
/** 기기 시간대의 날짜를 YYYY-MM-DD로 적는다. */
const dateAfter = (offset: number) => {
  const d = new Date(); d.setDate(d.getDate() + offset)
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}
const short = (iso: string) => { const [, m, d] = iso.split('-'); return `${Number(m)}/${Number(d)}` }
const daysTo = (iso: string) => Math.round((Date.parse(iso) - Date.parse(dateAfter(0))) / 86_400_000)
const status = (t: Trade) => {
  const b = daysTo(t.buy), s = daysTo(t.sell)
  return b > 0 ? `${b}일 뒤 사는 날` : b === 0 ? '오늘 사는 날' : s > 0 ? `${s}일 뒤 파는 날` : s === 0 ? '오늘 파는 날' : '끝남'
}

export function Season() {
  const [view, setView] = useState<'soon' | 'stock'>('soon')
  const [trades, setTrades] = useStored<Trade[]>('note_season', [], isTrades)
  return (
    <>
      <Title sub="해마다 비슷한 시기에 올랐던 종목을 날짜 순으로 봅니다."
        action={<HowTo><p>과거 여러 해 동안 같은 날짜에 사고팔았을 때 몇 번 올랐는지 세는 방법입니다.</p><p>수많은 종목과 날짜를 뒤지면 우연히 잘 맞은 조합도 나옵니다. 과거 성적만 믿고 사지 않으시기를 권합니다.</p></HowTo>}>계절성</Title>
      <Pills label="계절성 화면" value={view} onChange={setView} items={[['soon', '다가오는 신호'], ['stock', '종목 분석']]} />
      {view === 'stock' ? <Card><h2 className="text-lg font-bold">종목 분석은 준비 중입니다</h2><p className="mt-1 text-sub">실제 시세를 연결하면 한 종목이 몇 월에 올랐는지 달별로 보여 드릴 예정입니다.</p></Card> : <>
        <SampleNotice />
        <Card className="mb-4">
          <h2 className="text-lg font-bold">내 계절성 연습</h2>
          {trades.length === 0 ? <p className="mt-2 text-sub">아래에서 [살래요]를 누르면 사는 날과 파는 날까지 남은 날짜를 여기서 세어 드립니다. 실제 주문은 나가지 않습니다.</p>
            : <ul className="mt-2 divide-y">{trades.map((t) => <li key={t.name} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0"><p className="font-bold">{t.name}</p><p className="text-sm text-sub">{short(t.buy)} 사기 → {short(t.sell)} 팔기</p></div>
              <span className="flex shrink-0 items-center gap-1 text-sm font-bold">{status(t)}
                <button aria-label={`${t.name} 연습 빼기`} onClick={() => setTrades((all) => all.filter((x) => x.name !== t.name))} className="grid size-10 place-items-center text-sub hover:text-rise"><Trash2 size={18} /></button></span></li>)}</ul>}
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-bold">곧 살 날이 오는 종목</h2>
          <ul className="divide-y">{SAMPLE_SEASON.map((s) => {
            const added = trades.some((x) => x.name === s.name), buy = dateAfter(s.inDays), sell = dateAfter(s.inDays + s.hold)
            return (
              <li key={s.name} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="font-bold">{s.name}</p><p className="text-sm text-sub">{short(buy)} 사기 → {short(sell)} 팔기</p></div>
                  <span className="shrink-0 rounded-md bg-inset px-2.5 py-1 text-sm font-bold">{s.inDays}일 뒤</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p><b>10번 중 {s.wins}번 오름</b> <span className="whitespace-nowrap text-sm text-sub">평균 {pct(s.avg)}</span></p>
                  <button disabled={added} onClick={() => setTrades((all) => [...all, { name: s.name, buy, sell }])}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full bg-pill px-4 text-sm font-bold text-pill-fg disabled:opacity-50">
                    {added ? '담았어요' : <><Plus size={16} aria-hidden />살래요</>}</button>
                </div>
              </li>)
          })}</ul>
        </Card></>}
    </>
  )
}
