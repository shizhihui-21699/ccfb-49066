import type { Floor, LayoutInput, LayoutWarning, Row, Transom } from './types'

export interface VerticalPlan {
  floors: Floor[]
  /** rows[f] 为第 f 层的横梁间分格（自下而上） */
  rows: Row[][]
  /** 全楼横梁（去重后的 y 坐标），含钉死的层间防火封堵横梁 */
  transoms: Transom[]
  warnings: LayoutWarning[]
  notes: string[]
}

/**
 * 竖向分格（横梁定位）：
 * - 楼层边界即结构梁位，层间防火封堵横梁钉死在每层板顶（不可移动）；
 * - 每层自下而上：层间封修带（spandrel，不透明）+ 可视玻璃带；
 * - 可视玻璃带按玻璃最大加工高排横档，余数均摊；
 * - 层间封修带本身作为一行（spandrel 板），不再细分。
 */
export function planVertical(input: LayoutInput): VerticalPlan {
  const warnings: LayoutWarning[] = []
  const notes: string[] = []
  const { totalHeight, floorCount, floorHeight, floorHeights, spandrelHeight, maxGlassHeight, minRowHeight } = input

  // 层高
  let heights: number[]
  if (floorHeights && floorHeights.length === floorCount && floorHeights.every((h) => h > 0)) {
    heights = [...floorHeights]
    const sum = heights.reduce((a, b) => a + b, 0)
    if (Math.abs(sum - totalHeight) > 2) {
      warnings.push({
        level: 'hard',
        code: 'INPUT_INVALID',
        message: `逐层层高之和 ${sum}mm 与立面总高 ${totalHeight}mm 不符。`,
      })
    }
  } else {
    if (Math.abs(floorHeight * floorCount - totalHeight) > 2) {
      warnings.push({
        level: 'hard',
        code: 'INPUT_INVALID',
        message: `层高 × 层数 = ${floorHeight * floorCount}mm，与立面总高 ${totalHeight}mm 不符。`,
      })
    }
    heights = new Array<number>(floorCount).fill(floorHeight)
  }

  const floors: Floor[] = []
  const rowsPerFloor: Row[][] = []
  const transomSet = new Map<number, Transom>()
  let y = 0

  heights.forEach((h, f) => {
    floors.push({ index: f, y, height: h })
    const rows: Row[] = []
    const sp = Math.min(Math.max(0, spandrelHeight), h - minRowHeight)

    // 层间封修带：自层底梁向上（与梁、防火封堵同属一个构造带）
    if (sp > 0) {
      rows.push({ index: 0, y, height: sp, kind: 'spandrel' })
    }
    const visionY = y + sp
    const visionH = h - sp
    if (visionH >= minRowHeight) {
      const n = Math.max(1, Math.ceil(visionH / maxGlassHeight))
      const base = Math.floor(visionH / n)
      let rem = visionH - base * n
      let ry = visionY
      for (let i = 0; i < n; i++) {
        const rh = base + (rem > 0 ? 1 : 0)
        if (rem > 0) rem--
        rows.push({ index: rows.length, y: ry, height: rh, kind: 'vision' })
        ry += rh
      }
      if (n > 1) {
        notes.push(`第 ${f + 1} 层可视带高 ${visionH}mm，按加工高 ${maxGlassHeight}mm 设 ${n} 行玻璃、${n - 1} 道中间横档。`)
      }
    } else if (sp > 0) {
      warnings.push({
        level: 'soft',
        code: 'ROW_TOO_SHORT',
        message: `第 ${f + 1} 层扣除层间封修后可视高仅 ${visionH}mm（< ${minRowHeight}mm），未再分可视行，请复核层高与封修高度。`,
      })
    }

    rowsPerFloor.push(rows)
    y += h

    // 板顶横梁 = 层间防火封堵位，钉死
    transomSet.set(y, { y, kind: 'firestop', fixed: true })
  })

  // 中间横档与封修顶横梁
  rowsPerFloor.forEach((rows) => {
    rows.forEach((r) => {
      const top = r.y + r.height
      if (r.kind === 'spandrel' && !transomSet.has(top)) {
        transomSet.set(top, { y: top, kind: 'spandrel-top', fixed: false })
      } else if (r.kind === 'vision' && !transomSet.has(top)) {
        transomSet.set(top, { y: top, kind: 'intermediate', fixed: false })
      }
    })
  })

  const transoms = [...transomSet.values()].sort((a, b) => a.y - b.y)
  return { floors, rows: rowsPerFloor, transoms, warnings, notes }
}
