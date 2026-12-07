import { useMemo, useState } from 'react'
import { DEFAULT_INPUT, type LayoutInput } from './engine/types'
import { layoutFacade, layoutNotes } from './engine/layout'
import { InputForm } from './components/InputForm'
import { FacadeView } from './components/FacadeView'
import { StatsBar } from './components/StatsBar'
import { WarningPanel } from './components/WarningPanel'
import { PanelTable } from './components/PanelTable'
import { SashTable } from './components/SashTable'

const NUMERIC_KEYS: Array<keyof LayoutInput> = [
  'totalWidth',
  'totalHeight',
  'floorCount',
  'floorHeight',
  'leftReturn',
  'rightReturn',
  'moduleWidth',
  'minEdgeWidth',
  'maxGlassWidth',
  'maxGlassHeight',
  'spandrelHeight',
  'sashCount',
  'sashMinWidth',
  'sashMaxWidth',
  'sashMaxHeight',
  'sashMaxArea',
  'sashModule',
  'minRowHeight',
]

export default function App() {
  const [input, setInput] = useState<LayoutInput>(DEFAULT_INPUT)
  const [activePanelId, setActivePanelId] = useState<string | null>(null)

  const handleChange = (patch: Partial<LayoutInput>) => setInput((prev) => ({ ...prev, ...patch }))
  const handleReset = () => setInput(DEFAULT_INPUT)
  const handlePreset = (patch: Partial<LayoutInput>) =>
    setInput((prev) => ({ ...prev, ...patch, floorHeights: undefined }))

  // NaN（输入框清空时）统一归零，交给引擎校验给出中文提示
  const safeInput = useMemo<LayoutInput>(() => {
    const out: LayoutInput = { ...input }
    for (const k of NUMERIC_KEYS) {
      const v = out[k]
      if (typeof v === 'number' && !Number.isFinite(v)) {
        ;(out as unknown as Record<string, number>)[k] = 0
      }
    }
    return out
  }, [input])

  const result = useMemo(() => layoutFacade(safeInput), [safeInput])
  const notes = useMemo(() => layoutNotes(safeInput), [safeInput])

  return (
    <>
      <header className="app-header">
        <h1>幕墙立面分格排版</h1>
        <span className="sub">
          本机运行 · React + TypeScript · 硬约束：防火横梁钉死 / 玻璃加工上限 / 收口板下限 / 转角禁开扇 / 竖龙骨上下贯通
        </span>
      </header>

      <div className="app-layout">
        <div className="input-col">
          <InputForm input={input} onChange={handleChange} onReset={handleReset} onPreset={handlePreset} />
        </div>

        <main>
          <StatsBar result={result} />
          <div className="card">
            <h2>立面分格图</h2>
            <FacadeView input={safeInput} result={result} activePanelId={activePanelId} onSelectPanel={setActivePanelId} />
          </div>
          <WarningPanel warnings={result.warnings} notes={notes} />
          <div className="two-col">
            <PanelTable result={result} activePanelId={activePanelId} onSelectPanel={setActivePanelId} />
            <SashTable result={result} />
          </div>
        </main>
      </div>

      <p className="footer-note">
        说明：本工具按幕墙行业常规做法做方案阶段分格排版，尺寸单位 mm；龙骨线宽为图示表达，不含构造间隙与胶缝，下料尺寸需结合节点设计复核。
      </p>
    </>
  )
}
