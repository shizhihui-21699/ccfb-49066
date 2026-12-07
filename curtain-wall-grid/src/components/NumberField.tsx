interface NumberFieldProps {
  label: string
  value: number
  unit?: string
  step?: number
  min?: number
  onChange: (v: number) => void
  full?: boolean
  invalid?: boolean
  hint?: string
}

export function NumberField({ label, value, unit = 'mm', step, min = 0, onChange, full, invalid, hint }: NumberFieldProps) {
  return (
    <div className={`field${full ? ' full' : ''}${invalid ? ' invalid' : ''}`}>
      <label>{label}</label>
      <div className="ctrl">
        <input
          type="number"
          value={Number.isFinite(value) ? value : ''}
          min={min}
          step={step}
          onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
        />
        <span className="unit">{unit}</span>
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  )
}
