import { planBays } from './bays'
import { planVertical } from './rows'
import { planSashes } from './sashes'
import type {
  LayoutInput,
  LayoutResult,
  LayoutWarning,
  Mullion,
  Panel,
  Stats,
} from './types'

function validate(input: LayoutInput): LayoutWarning[] {
  const warnings: LayoutWarning[] = []
  const checks: Array<[boolean, string]> = [
    [input.totalWidth > 0, '立面总宽必须为正数'],
    [input.totalHeight > 0, '立面总高必须为正数'],
    [input.floorCount >= 1, '层数至少为 1'],
    [input.floorHeight > 0, '层高必须为正数'],
    [input.moduleWidth > 0, '模数宽度必须为正数'],
    [input.minEdgeWidth > 0, '收口板下限必须为正数'],
    [input.maxGlassWidth > 0 && input.maxGlassHeight > 0, '玻璃加工尺寸必须为正数'],
    [input.leftReturn >= 0 && input.rightReturn >= 0, '转角宽度不能为负'],
    [input.leftReturn + input.rightReturn < input.totalWidth, '两侧转角展开宽之和不能≥立面总宽'],
    [input.sashMinWidth <= input.sashMaxWidth, '开启扇最小宽不能大于最大宽'],
    [input.sashMaxArea > 0, '开启扇面积限值必须为正数'],
    [input.spandrelHeight >= 0, '层间封修高度不能为负'],
  ]
  for (const [ok, message] of checks) {
    if (!ok) warnings.push({ level: 'hard', code: 'INPUT_INVALID', message })
  }
  return warnings
}

/**
 * 排版总装：横向分格 → 竖向分格（防火封堵横梁钉死）→ 开启扇分配 → 板件清单与统计。
 * 硬约束冲突以 hard 警告显式上报，不做静默裁切；软约束让步过程写入 notes（经 UI 展示）。
 */
export function layoutFacade(input: LayoutInput): LayoutResult {
  const inputWarnings = validate(input)
  const bayPlan = planBays(input)
  const verticalPlan = planVertical(input)
  const sashPlan = planSashes(input, bayPlan.bays, verticalPlan.rows)

  const warnings = [...inputWarnings, ...bayPlan.warnings, ...verticalPlan.warnings, ...sashPlan.warnings]

  // 竖龙骨：每个跨边界一道，全高贯通（上下层竖龙骨天然对齐）
  const mullions: Mullion[] = []
  const xs = new Set<number>()
  for (const b of bayPlan.bays) {
    xs.add(b.x)
    xs.add(b.x + b.width)
  }
  for (const x of xs) mullions.push({ x, kind: 'main' })
  mullions.sort((a, b) => a.x - b.x)

  // 板件
  const panels: Panel[] = []
  const sashKeys = new Set(sashPlan.sashes.map((s) => `${s.floorIndex}:${s.bayIndex}:${s.rowIndex}`))
  verticalPlan.floors.forEach((_floor, f) => {
    for (const row of verticalPlan.rows[f]) {
      for (const bay of bayPlan.bays) {
        const kind = row.kind === 'spandrel' ? 'spandrel' : bay.isCorner ? 'corner-glass' : 'glass'
        panels.push({
          id: `P${panels.length + 1}`,
          bayIndex: bay.index,
          floorIndex: f,
          rowIndex: row.index,
          x: bay.x,
          y: row.y,
          width: bay.width,
          height: row.height,
          kind,
          isCorner: bay.isCorner,
          containsSash: sashKeys.has(`${f}:${bay.index}:${row.index}`),
          oversize: bay.width > input.maxGlassWidth || row.height > input.maxGlassHeight,
        })
      }
    }
  })

  const straightWidths = bayPlan.bays.filter((b) => !b.isCorner).map((b) => b.width)
  const stats: Stats = {
    bayCount: bayPlan.bays.length,
    panelCount: panels.length,
    sashCount: sashPlan.sashes.length,
    mainMullionMeters: (mullions.length * input.totalHeight) / 1000,
    secondaryMullionMeters: 0,
    transomMeters: (verticalPlan.transoms.length * input.totalWidth) / 1000,
    glassAreaM2: panels
      .filter((p) => p.kind !== 'spandrel')
      .reduce((a, p) => a + (p.width * p.height) / 1_000_000, 0),
    minBayWidth: straightWidths.length ? Math.min(...straightWidths) : 0,
    maxBayWidth: straightWidths.length ? Math.max(...straightWidths) : 0,
  }

  return {
    ok: warnings.every((w) => w.level !== 'hard'),
    bays: bayPlan.bays,
    floors: verticalPlan.floors,
    rows: verticalPlan.rows,
    transoms: verticalPlan.transoms,
    mullions,
    panels,
    sashes: sashPlan.sashes,
    warnings,
    stats,
  }
}

/** 让步过程留痕：供 UI 的“排版说明”面板展示 */
export function layoutNotes(input: LayoutInput): string[] {
  return [...planBays(input).notes, ...planVertical(input).notes, ...planSashes(input, planBays(input).bays, planVertical(input).rows).notes]
}
