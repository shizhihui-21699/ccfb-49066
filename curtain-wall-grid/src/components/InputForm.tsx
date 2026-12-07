import type { LayoutInput } from '../engine/types'
import { NumberField } from './NumberField'

interface InputFormProps {
  input: LayoutInput
  onChange: (patch: Partial<LayoutInput>) => void
  onReset: () => void
  onPreset: (preset: Partial<LayoutInput>) => void
}

const PRESETS: Array<{ name: string; patch: Partial<LayoutInput> }> = [
  {
    name: '标准单元式',
    patch: { totalWidth: 24000, totalHeight: 12000, floorCount: 3, floorHeight: 4000, moduleWidth: 1500, spandrelHeight: 800 },
  },
  {
    name: '小模数大层高',
    patch: { totalWidth: 18000, totalHeight: 16800, floorCount: 4, floorHeight: 4200, moduleWidth: 1200, spandrelHeight: 900, sashCount: 8 },
  },
  {
    name: '无转角框架式',
    patch: { leftReturn: 0, rightReturn: 0, totalWidth: 15000, totalHeight: 9000, floorCount: 2, floorHeight: 4500, moduleWidth: 1500, sashCount: 4 },
  },
]

export function InputForm({ input, onChange, onReset, onPreset }: InputFormProps) {
  return (
    <div className="card">
      <h2>排版参数</h2>

      <div className="field-grid">
        <NumberField label="立面总宽" value={input.totalWidth} onChange={(v) => onChange({ totalWidth: v })} />
        <NumberField label="立面总高" value={input.totalHeight} onChange={(v) => onChange({ totalHeight: v })} />
        <NumberField label="层数" unit="层" min={1} step={1} value={input.floorCount} onChange={(v) => onChange({ floorCount: Math.max(1, Math.round(v)) })} />
        <NumberField label="层高" value={input.floorHeight} onChange={(v) => onChange({ floorHeight: v, floorHeights: undefined })} />
        <NumberField label="左转角包板宽" value={input.leftReturn} onChange={(v) => onChange({ leftReturn: v })} hint="0=无转角" />
        <NumberField label="右转角包板宽" value={input.rightReturn} onChange={(v) => onChange({ rightReturn: v })} hint="转角板禁开扇" />
      </div>

      <h2 style={{ marginTop: 16 }}>横向分格</h2>
      <div className="field-grid">
        <NumberField label="竖分格模数" value={input.moduleWidth} onChange={(v) => onChange({ moduleWidth: v })} />
        <NumberField label="收口板最小宽" value={input.minEdgeWidth} onChange={(v) => onChange({ minEdgeWidth: v })} />
        <NumberField label="玻璃最大加工宽" value={input.maxGlassWidth} onChange={(v) => onChange({ maxGlassWidth: v })} />
        <div className="field">
          <label>余量分配</label>
          <div className="ctrl">
            <select
              value={input.remainderMode}
              onChange={(e) => onChange({ remainderMode: e.target.value as LayoutInput['remainderMode'] })}
            >
              <option value="edge">端头收口板消化</option>
              <option value="balanced">各跨均摊（等距龙骨）</option>
            </select>
          </div>
        </div>
      </div>

      <h2 style={{ marginTop: 16 }}>竖向与防火</h2>
      <div className="field-grid">
        <NumberField label="玻璃最大加工高" value={input.maxGlassHeight} onChange={(v) => onChange({ maxGlassHeight: v })} />
        <NumberField label="层间封修带高度" value={input.spandrelHeight} onChange={(v) => onChange({ spandrelHeight: v })} hint="板顶横梁即防火封堵位，钉死" />
        <NumberField label="最小行高" value={input.minRowHeight} onChange={(v) => onChange({ minRowHeight: v })} />
      </div>

      <h2 style={{ marginTop: 16 }}>开启扇（五金限值）</h2>
      <div className="field-grid">
        <NumberField label="开启扇总数" unit="扇" min={0} step={1} value={input.sashCount} onChange={(v) => onChange({ sashCount: Math.max(0, Math.round(v)) })} />
        <NumberField label="取整模数" value={input.sashModule} onChange={(v) => onChange({ sashModule: v })} hint="0=不取整" />
        <NumberField label="扇最小宽" value={input.sashMinWidth} onChange={(v) => onChange({ sashMinWidth: v })} />
        <NumberField label="扇最大宽" value={input.sashMaxWidth} onChange={(v) => onChange({ sashMaxWidth: v })} />
        <NumberField label="扇最大高" value={input.sashMaxHeight} onChange={(v) => onChange({ sashMaxHeight: v })} />
        <NumberField label="单扇最大面积" unit="m²" step={0.1} value={input.sashMaxArea} onChange={(v) => onChange({ sashMaxArea: v })} />
      </div>

      <div className="btn-row">
        {PRESETS.map((p) => (
          <button key={p.name} onClick={() => onPreset(p.patch)}>
            {p.name}
          </button>
        ))}
      </div>
      <div className="btn-row">
        <button className="primary" onClick={onReset}>
          恢复默认参数
        </button>
        <button onClick={() => window.print()}>打印 / 存 PDF</button>
      </div>
      <p className="hint">
        约束松弛次序：① 让模数贴合轮廓 → ② 保收口板下限 → ③ 防火横梁不动、只排可视带横档 → ④ 开启扇避转角、受五金限值 → ⑤ 竖龙骨全高贯通保证上下层对齐。
      </p>
    </div>
  )
}
