import type { Bay, LayoutInput, LayoutWarning } from './types'
import { splitEven } from './utils'

export interface BayPlan {
  bays: Bay[]
  /** 被选为收口板的跨索引（一般为非转角的边跨） */
  edgeBayIndexes: number[]
  warnings: LayoutWarning[]
  /** 实际采用的跨数 */
  bayCount: number
  /** 排版策略说明（松弛过程留痕） */
  notes: string[]
}

/**
 * 横向分格（竖龙骨定位）：
 * 1. 转角包板宽度固定为独立跨（转角板，禁布置开启扇）；
 * 2. 剩余直段按期望模数估算跨数，候选跨数 n、n+1 比较，取平均跨宽最贴近模数者；
 * 3. edge 模式：两收口板各取一段，中间标准跨按模数；
 *    balanced 模式：全部跨均摊（竖龙骨严格等距，上下层对齐性最好）；
 * 4. 收口板窄过下限时报警（硬约束提示），并给出加宽建议。
 */
export function planBays(input: LayoutInput): BayPlan {
  const warnings: LayoutWarning[] = []
  const notes: string[] = []
  const {
    totalWidth,
    leftReturn,
    rightReturn,
    moduleWidth,
    minEdgeWidth,
    maxGlassWidth,
    remainderMode,
  } = input

  const leftCorner = Math.max(0, leftReturn)
  const rightCorner = Math.max(0, rightReturn)
  const straightWidth = totalWidth - leftCorner - rightCorner
  if (straightWidth < minEdgeWidth * 2) {
    warnings.push({
      level: 'hard',
      code: 'INPUT_INVALID',
      message: `直段展开宽 ${straightWidth}mm 不足以在两个转角之间排布（小于两倍收口下限 ${minEdgeWidth * 2}mm），请核对立面轮廓。`,
    })
    return { bays: [], edgeBayIndexes: [], warnings, bayCount: 0, notes }
  }

  // 直段跨数候选：以模数为中心，保证平均跨宽不超玻璃加工上限
  const ideal = straightWidth / moduleWidth
  const n0 = Math.max(2, Math.round(ideal))
  const candidates = [n0 - 1, n0, n0 + 1].filter((n) => n >= 2)
  let bestN = n0
  let bestScore = Infinity
  for (const n of candidates) {
    const avg = straightWidth / n
    if (avg > maxGlassWidth) continue // 超玻璃加工宽的候选直接淘汰
    const score = Math.abs(avg - moduleWidth)
    if (score < bestScore) {
      bestScore = score
      bestN = n
    }
  }
  // 所有候选都超宽时，按加工上限反算最少跨数
  if (!Number.isFinite(bestScore)) {
    bestN = Math.max(2, Math.ceil(straightWidth / maxGlassWidth))
    notes.push(`期望模数 ${moduleWidth}mm 超玻璃加工宽 ${maxGlassWidth}mm，按加工上限反算 ${bestN} 跨。`)
  }
  if (Math.abs(straightWidth / bestN - moduleWidth) > moduleWidth * 0.15) {
    notes.push(
      `直段均宽 ${Math.round(straightWidth / bestN)}mm 与模数 ${moduleWidth}mm 偏差超 15%，建议调整模数或跨数。`,
    )
  }

  // 生成直段各跨宽度
  let straightWidths: number[]
  let edgeIdx: number[] = []
  if (remainderMode === 'balanced' || bestN <= 2) {
    straightWidths = splitEven(straightWidth, bestN)
    edgeIdx = bestN <= 2 ? [0, bestN - 1] : []
  } else {
    // edge：中间 (n-2) 跨吃模数，两块收口板平分余量
    const innerCount = bestN - 2
    const innerTotal = innerCount * moduleWidth
    let edgeTotal = straightWidth - innerTotal
    if (edgeTotal / 2 < minEdgeWidth) {
      // 收口板保不住下限——先把收口板顶到下限，中间跨被迫小于模数（记录让步）
      edgeTotal = minEdgeWidth * 2
      const innerW = straightWidth - edgeTotal
      straightWidths = [
        minEdgeWidth,
        ...splitEven(innerW, innerCount),
        minEdgeWidth,
      ]
      notes.push(
        `模数排至端头余量不足，收口板先保下限 ${minEdgeWidth}mm，中间 ${innerCount} 跨缩为约 ${Math.round(innerW / innerCount)}mm（让模数、保收口）。`,
      )
    } else {
      const edgeW = Math.floor(edgeTotal / 2)
      straightWidths = [
        edgeW,
        ...new Array<number>(innerCount).fill(moduleWidth),
        edgeW + (edgeTotal - edgeW * 2), // 奇数余量放右收口
      ]
    }
    edgeIdx = [0, bestN - 1]
  }

  // 组装跨（含转角）
  const bays: Bay[] = []
  let x = 0
  if (leftCorner > 0) {
    bays.push({ index: 0, x, width: leftCorner, isCorner: true })
    x += leftCorner
  }
  straightWidths.forEach((w) => {
    bays.push({ index: bays.length, x, width: w, isCorner: false })
    x += w
  })
  if (rightCorner > 0) {
    bays.push({ index: bays.length, x, width: rightCorner, isCorner: true })
    x += rightCorner
  }

  // 收口板下限校验（balanced 模式下检查最窄直段边跨）
  const straightBays = bays.filter((b) => !b.isCorner)
  const edgeBays = edgeIdx.length
    ? edgeIdx.map((i) => straightBays[i]).filter(Boolean)
    : [straightBays[0], straightBays[straightBays.length - 1]]
  for (const b of edgeBays) {
    if (b && b.width < minEdgeWidth) {
      warnings.push({
        level: 'hard',
        code: 'EDGE_TOO_NARROW',
        message: `第 ${b.index + 1} 跨收口板宽 ${b.width}mm，低于下限 ${minEdgeWidth}mm。常规处理：减少一跨后重排，或加宽转角包板/轮廓。`,
      })
    }
  }
  // 玻璃加工宽校验
  for (const b of bays) {
    if (b.width > maxGlassWidth) {
      warnings.push({
        level: 'hard',
        code: 'GLASS_OVERSIZE',
        message: `第 ${b.index + 1} 跨宽 ${b.width}mm 超过玻璃最大加工宽 ${maxGlassWidth}mm，需增加竖龙骨分跨。`,
      })
    }
  }

  return {
    bays,
    edgeBayIndexes: edgeBays.map((b) => b.index),
    warnings,
    bayCount: bays.length,
    notes,
  }
}
