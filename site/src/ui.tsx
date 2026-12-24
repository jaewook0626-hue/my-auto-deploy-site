import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Info, X } from 'lucide-react'

export const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

export const Card = ({ children, className }: { children: ReactNode; className?: string }) => (
  <section className={cx('rounded-2xl bg-card p-5 sm:p-6', className)}>{children}</section>
)

export function Title({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight">{children}</h1>
        {sub && <p className="mt-1 text-sm text-sub">{sub}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

/** 화면 위쪽의 큰 전환 버튼 */
export function Pills<T extends string>({ items, value, onChange, label }: {
  items: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void; label: string
}) {
  return (
    <div role="group" aria-label={label} className="mb-4 flex flex-wrap gap-2">
      {items.map(([k, text]) => (
        <button key={k} aria-pressed={k === value} onClick={() => onChange(k)}
          className={cx('min-h-10 rounded-full border px-4 text-sm font-semibold',
            k === value ? 'border-pill bg-pill text-pill-fg' : 'text-sub hover:text-fg')}>{text}</button>
      ))}
    </div>
  )
}

/** 필터용 작은 칩 */
export const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button aria-pressed={on} onClick={onClick}
    className={cx('min-h-9 rounded-full border px-3.5 text-sm',
      on ? 'border-primary bg-primary font-semibold text-white' : 'text-sub hover:text-fg')}>{children}</button>
)

export const Primary = ({ children, onClick, type = 'button', disabled }: {
  children: ReactNode; onClick?: () => void; type?: 'button' | 'submit'; disabled?: boolean
}) => (
  <button type={type} onClick={onClick} disabled={disabled}
    className="min-h-12 w-full rounded-xl bg-primary px-4 font-bold text-white hover:brightness-110 disabled:opacity-40">{children}</button>
)

export const inputClass = 'h-11 w-full min-w-0 rounded-lg border bg-bg px-3 text-base'

/** 입력 중인 글자를 그대로 두고, 올바른 숫자일 때만 밖으로 알린다. */
export function NumberField({ label, unit, value, onChange, min = 0, max = 1e12 }: {
  label: string; unit?: string; value: number; onChange: (n: number) => void; min?: number; max?: number
}) {
  const id = useId()
  const [text, setText] = useState(String(value))
  const last = useRef(value)
  useEffect(() => { if (value !== last.current) { last.current = value; setText(String(value)) } }, [value])
  const n = Number(text)
  const bad = text.trim() === '' || !Number.isFinite(n) || n < min || n > max
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm text-sub">{label}{unit && ` (${unit})`}</label>
      <input id={id} inputMode="decimal" value={text} aria-invalid={bad} aria-describedby={bad ? `${id}e` : undefined}
        className={cx(inputClass, 'tabular-nums', bad && 'border-rise')}
        onChange={(e) => {
          const t = e.target.value.replace(/,/g, '')
          setText(t)
          const v = Number(t)
          if (t.trim() !== '' && Number.isFinite(v) && v >= min && v <= max) { last.current = v; onChange(v) }
        }} />
      {bad && <p id={`${id}e`} className="mt-1 text-xs text-rise">
        {min.toLocaleString()}{max < 1e12 ? `~${max.toLocaleString()} 사이` : ' 이상'}의 숫자를 넣어 주세요.</p>}
    </div>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-card text-fg backdrop:bg-black/60">
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={() => ref.current?.close()} aria-label="닫기" className="grid size-10 place-items-center text-sub"><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function HowTo({ label = '이 방법은?', children }: { label?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex min-h-10 items-center gap-1 rounded-full border px-3.5 text-sm font-semibold">
        {label} <Info size={15} aria-hidden />
      </button>
      {open && <Sheet title={label} onClose={() => setOpen(false)}><div className="space-y-3 leading-relaxed">{children}</div></Sheet>}
    </>
  )
}

export const SampleNotice = () => (
  <p role="note" className="mb-4 rounded-xl border border-amber-500/60 bg-amber-500/10 px-4 py-3 text-sm">
    <b>예시 화면입니다.</b> 아래 종목과 숫자는 모두 가상이며 실제 시세가 아닙니다.
  </p>
)
