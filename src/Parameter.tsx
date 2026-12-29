import { useState, type ReactElement } from 'react'
import { CircleHelp, type LucideIcon } from 'lucide-react'

/** Slider and number input metadata shared across experiments. */
export type Field = readonly [key: string, label: string, icon: LucideIcon, min: number, max: number, step: number, unit: string, help: string]

/** Edits a bounded simulation parameter through either input. */
export function Parameter({ field, value, change }: { field: Field, value: number, change: (v: number) => void }): ReactElement {
  const [key, name, Icon, min, max, step, unit, help] = field
  const [draft, setDraft] = useState<string | null>(null)
  const percent = (value - min) / (max - min) * 100
  const update = (number: number) => change(Math.max(min, Math.min(max, Math.round(number / step) * step)))
  return <div className="field">
    <div className="row">
      <label htmlFor={key}><Icon size={16}/>{name}</label>
      <span className="info" tabIndex={0} aria-label={help}><CircleHelp size={13}/><span role="tooltip">{help}</span></span>
      <div className="numeric">
        <input aria-label={name + ' value'} type="number" min={min} max={max} step={step}
          value={draft ?? value} onFocus={e => e.target.select()}
          onChange={e => {
            setDraft(e.target.value)
            const n = e.target.valueAsNumber
            if (Number.isFinite(n) && n >= min && n <= max) update(n)
          }}
          onBlur={e => {
            if (Number.isFinite(e.target.valueAsNumber)) update(e.target.valueAsNumber)
            setDraft(null)
          }}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }}/>
        {unit && <span>{unit}</span>}
      </div>
    </div>
    <input type="range" id={key} min={min} max={max} step={step} value={value}
      style={{ background: 'linear-gradient(90deg,var(--gold) ' + percent + '%,#495161 ' + percent + '%)' }}
      onChange={e => change(e.target.valueAsNumber)}/>
  </div>
}

/** Formats whole seconds as a match or simulation clock. */
export function clock(time: number): string {
  return [Math.floor(time / 60), Math.floor(time % 60)].map(n => String(n).padStart(2, '0')).join(':')
}
