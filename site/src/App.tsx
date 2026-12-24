import { Fragment, useEffect, useRef, useState } from 'react'
import { Bitcoin, ChartLine, ChartPie, CircleQuestionMark, Moon, Search, Sun } from 'lucide-react'
import { BRAND } from './brand'
import { useStocks } from './lib/store'
import { Card, cx, inputClass, Sheet } from './ui'
import { Ideas, MyStocks, RS, Season } from './pages/Stocks'
import { Retire, Today } from './pages/Allocation'

type Tab = { id: string; name: string; soon?: string; group?: string }
const SECTIONS = [
  { id: 'stocks', name: '개별주', Icon: ChartLine, tabs: [
    { id: 'mine', name: '내 종목' }, { id: 'ideas', name: '베스트 매수' },
    { id: 'market', name: '시황', group: '직접 조사', soon: '시장 전체의 오름세와 내림세를 히트맵으로 보여 드릴 예정입니다. 실제 시세가 필요합니다.' },
    { id: 'rs', name: 'RS' },
    { id: 'chart', name: '차트', soon: '종목별 가격 차트와 이동평균선을 보여 드릴 예정입니다. 실제 시세가 필요합니다.' },
    { id: 'season', name: '계절성' },
    { id: 'guru', name: '구루', soon: '유명 투자자의 분기 공시를 정리해 보여 드릴 예정입니다. 공시 자료 연결이 필요합니다.' }] },
  { id: 'alloc', name: '자산배분', Icon: ChartPie, tabs: [
    { id: 'today', name: '오늘' },
    { id: 'static', name: '정적자산배분', soon: '정해 둔 비중을 지켰을 때의 과거 성적을 보여 드릴 예정입니다. 장기 가격 자료가 필요합니다.' },
    { id: 'dynamic', name: '동적자산배분', soon: '시장 흐름에 따라 비중을 바꾸는 전략의 과거 성적과 이번 달 비중을 보여 드릴 예정입니다. 장기 가격 자료가 필요합니다.' },
    { id: 'retire', name: '은퇴' },
    { id: 'etf', name: 'ETF', soon: '자산군별 ETF를 견주어 보여 드릴 예정입니다. ETF 시세와 보수 자료가 필요합니다.' }] },
  { id: 'coin', name: '코인', Icon: Bitcoin, tabs: [
    { id: 'today', name: '오늘', soon: '비트코인이 비싼지 싼지 가늠하는 지표를 모아 보여 드릴 예정입니다. 코인 시세 연결이 필요합니다.' }] },
] satisfies { id: string; name: string; Icon: typeof ChartLine; tabs: Tab[] }[]

const TERMS = [
  ['MDD', '최대 낙폭. 가장 높았던 때부터 가장 낮았던 때까지 얼마나 떨어졌는지를 나타냅니다.'],
  ['RS (상대강도)', '같은 시장의 다른 종목보다 얼마나 잘 올랐는지를 100점 만점으로 매긴 점수입니다.'],
  ['손절가', '손실을 더 키우지 않으려고 미리 정해 두는 파는 가격입니다.'],
  ['정적자산배분', '주식·채권 등의 비중을 정해 두고 주기적으로 그 비중을 되맞추는 방법입니다.'],
  ['동적자산배분', '시장 흐름에 따라 자산의 비중을 바꾸는 방법입니다.'],
  ['리밸런싱', '가격이 움직여 틀어진 비중을 원래 계획대로 되돌리는 일입니다.'],
  ['계절성', '해마다 특정 시기에 비슷한 움직임을 보이는 경향입니다.'],
  ['박스권', '가격이 일정한 범위 안에서 오르내리는 상태입니다.'],
  ['시가총액', '주가에 발행 주식 수를 곱한 값으로, 회사의 시장 가치를 나타냅니다.'],
  ['ETF', '지수나 자산 묶음을 따라가도록 만들어 주식처럼 사고파는 펀드입니다.'],
] as const

const readRoute = () => {
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/')
  const section = SECTIONS.find((s) => s.id === a) ?? SECTIONS[0]!
  const tab: Tab = section.tabs.find((t) => t.id === b) ?? section.tabs[0]!
  return { section, tab }
}
const go = (r: string) => { location.hash = `/${r}` }

export default function App() {
  const [{ section, tab }, setRoute] = useState(readRoute)
  const [sheet, setSheet] = useState<'search' | 'terms' | null>(null)
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  const current = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    const f = () => { setRoute(readRoute()); window.scrollTo(0, 0) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  const path = `${section.id}/${tab.id}`
  useEffect(() => {
    const el = current.current, nav = el?.parentElement
    if (el && nav) nav.scrollLeft = el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2
    document.title = `${tab.name} · ${BRAND.head}${BRAND.tail}`
  }, [path, tab.name])
  const toggle = () => {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    try { localStorage.setItem('note_theme', next ? 'dark' : 'light') } catch { /* 이번 방문에만 적용 */ }
    setDark(next)
  }
  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-0">
      <header className="sticky top-0 z-20 border-b bg-bar">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-1 px-4">
          <a href="#/stocks/mine" className="mr-auto flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <img src="/favicon.svg" alt="" className="size-8" /><span>{BRAND.head}<span className="text-link">{BRAND.tail}</span></span></a>
          <nav aria-label="주 메뉴" className="mr-2 hidden gap-1 md:flex">{SECTIONS.map((s) => (
            <a key={s.id} href={`#/${s.id}/${s.tabs[0]!.id}`} aria-current={s === section ? 'true' : undefined}
              className={cx('rounded-lg px-4 py-2 font-semibold', s === section ? 'bg-inset' : 'text-sub hover:text-fg')}>{s.name}</a>))}</nav>
          <button aria-label="검색" onClick={() => setSheet('search')} className="grid size-11 place-items-center"><Search size={22} /></button>
          <button aria-label={dark ? '밝은 화면으로' : '어두운 화면으로'} onClick={toggle} className="grid size-11 place-items-center text-sub">{dark ? <Sun size={22} /> : <Moon size={22} />}</button>
        </div>
        <nav aria-label={`${section.name} 메뉴`} className="no-scrollbar relative mx-auto flex max-w-5xl overflow-x-auto border-t px-2">
          {section.tabs.map((t: Tab) => (
            <Fragment key={t.id}>
            {t.group && <span className="my-2 ml-1 flex items-center gap-1.5 whitespace-nowrap border-l pl-4 pr-1 text-sm font-semibold text-sub"><Search size={15} aria-hidden />{t.group}</span>}
            <a ref={t.id === tab.id ? current : undefined} href={`#/${section.id}/${t.id}`} aria-current={t.id === tab.id ? 'page' : undefined}
              className={cx('whitespace-nowrap border-b-2 px-4 py-3.5 font-semibold', t.id === tab.id ? 'border-fg' : 'border-transparent text-sub hover:text-fg')}>{t.name}</a></Fragment>))}
        </nav>
      </header>

      <main key={path} className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        {path === 'stocks/mine' && <MyStocks />}
        {path === 'stocks/ideas' && <Ideas go={go} />}
        {path === 'stocks/rs' && <RS />}
        {path === 'stocks/season' && <Season />}
        {path === 'alloc/today' && <Today />}
        {path === 'alloc/retire' && <Retire />}
        {tab.soon && <Card><h1 className="text-xl font-bold">{tab.name} 화면은 준비 중입니다</h1><p className="mt-2 text-sub">{tab.soon}</p></Card>}
      </main>
      <footer className="px-4 pb-24 pt-4 text-center text-sm text-sub md:pb-8">참고용 도구이며 투자 권유가 아닙니다. 투자 결과의 책임은 본인에게 있습니다.</footer>

      <button onClick={() => setSheet('terms')} className="fixed bottom-24 right-4 z-10 inline-flex min-h-12 items-center gap-2 rounded-full bg-pill px-5 font-bold text-pill-fg shadow-lg md:bottom-6">
        <CircleQuestionMark size={20} aria-hidden />용어 찾기</button>
      <nav aria-label="하단 메뉴" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t bg-bar pb-[env(safe-area-inset-bottom)] md:hidden">
        {SECTIONS.map((s) => <a key={s.id} href={`#/${s.id}/${s.tabs[0]!.id}`} aria-current={s === section ? 'true' : undefined}
          className={cx('relative flex h-18 flex-col items-center justify-center gap-1 text-sm', s === section ? 'font-bold' : 'text-sub')}>
          {s === section && <span aria-hidden className="absolute top-0 h-0.5 w-10 bg-fg" />}<s.Icon size={24} aria-hidden />{s.name}</a>)}
      </nav>
      {sheet === 'search' && <Finder onClose={() => setSheet(null)} />}
      {sheet === 'terms' && <Terms onClose={() => setSheet(null)} />}
    </div>
  )
}

function Finder({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [stocks] = useStocks()
  const items = [
    ...SECTIONS.flatMap((s) => s.tabs.map((t) => ({ key: `${s.id}/${t.id}`, name: t.name, note: s.name, to: `${s.id}/${t.id}` }))),
    ...stocks.map((s) => ({ key: s.id, name: s.name, note: s.kind === 'hold' ? '보유 종목' : '관심 종목', to: 'stocks/mine' })),
  ].filter((i) => `${i.name} ${i.note}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Sheet title="검색" onClose={onClose}>
      <input autoFocus aria-label="메뉴나 내 종목 검색" placeholder="메뉴 / 내 종목" className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="mt-3">{items.map((i) => <li key={i.key}><button className="flex min-h-11 w-full items-center justify-between gap-3 text-left" onClick={() => { go(i.to); onClose() }}><span className="font-semibold">{i.name}</span><span className="shrink-0 text-sm text-sub">{i.note}</span></button></li>)}</ul>
      {!items.length && <p className="py-4 text-center text-sub">찾는 항목이 없습니다.</p>}
    </Sheet>
  )
}

function Terms({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const list = TERMS.filter((t) => t.join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Sheet title="용어 찾기" onClose={onClose}>
      <input aria-label="용어 검색" placeholder="예: MDD" className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} />
      <dl className="mt-4 space-y-4">{list.map(([t, d]) => <div key={t}><dt className="font-bold">{t}</dt><dd className="text-sub">{d}</dd></div>)}</dl>
      {!list.length && <p className="text-sub">아직 없는 용어입니다.</p>}
    </Sheet>
  )
}
