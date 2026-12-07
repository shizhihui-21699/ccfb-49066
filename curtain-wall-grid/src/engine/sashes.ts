import type { Bay, LayoutInput, LayoutWarning, Row, Sash } from './types'
import { centerOutOrder, clamp, roundToModule } from './utils'

export interface SashPlan {
  sashes: Sash[]
  warnings: LayoutWarning[]
  notes: string[]
}

interface Cell {
  bay: Bay
  floorIndex: number
  row: Row
}

/**
 * 开启扇布置（五金限值优先）：
 * - 硬规则：转角板禁布开启扇；只落在可视玻璃行；
 * - 宽/高/单扇面积均受五金限值约束，超限的格子不参与分配；
 * - 各层数量均摊（低层优先），同层自立面中部向两侧散开，
 *   各层配额相等时开启扇自然上下对齐（竖龙骨对齐的延伸要求）；
 * - 每个格子至多一扇；合格格子不足时按容量布置并报警。
 */
export function planSashes(
  input: LayoutInput,
  bays: Bay[],
  rowsByFloor: Row[][],
): SashPlan {
  const warnings: LayoutWarning[] = []
  const notes: string[] = []
  const sashes: Sash[] = []
  const { sashCount, sashMinWidth, sashMaxWidth, sashMaxHeight, sashMaxArea, sashModule, floorCount } = input

  if (sashCount <= 0) return { sashes, warnings, notes }

  // 合格格子：按层归集
  const validByFloor = new Map<number, Cell[]>()
  const rejected: string[] = []
  for (let f = 0; f < rowsByFloor.length; f++) {
    const cells: Cell[] = []
    for (const bay of bays) {
      if (bay.isCorner) continue // 转角板禁开扇
      // 取该跨最低的可视行（人手可达高度优先）
      const visionRows = rowsByFloor[f].filter((r) => r.kind === 'vision')
      const row = visionRows[0]
      if (!row) continue
      if (bay.width < sashMinWidth) {
        rejected.push(`第${f + 1}层第${bay.index + 1}跨宽${bay.width}mm 小于开启扇最小宽${sashMinWidth}mm`)
        continue
      }
      if (row.height < sashMinWidth) {
        rejected.push(`第${f + 1}层可视行高${row.height}mm 不足，无法容纳开启扇`)
        continue
      }
      const sashW = clamp(roundToModule(Math.min(bay.width, sashMaxWidth), sashModule), sashMinWidth, sashMaxWidth)
      const sashH = Math.min(row.height, sashMaxHeight)
      const area = (sashW * sashH) / 1_000_000
      if (area > sashMaxArea) {
        rejected.push(`第${f + 1}层第${bay.index + 1}跨单扇面积 ${area.toFixed(2)}m² 超限值 ${sashMaxArea}m²`)
        continue
      }
      cells.push({ bay, floorIndex: f, row })
    }
    validByFloor.set(f, cells)
  }

  const totalCapacity = [...validByFloor.values()].reduce((a, c) => a + c.length, 0)
  if (totalCapacity === 0) {
    warnings.push({
      level: 'hard',
      code: 'SASH_NO_VISION_ROW',
      message: `没有可布置开启扇的合格格位（转角板禁布、且直段格位不满足五金限值）。${rejected.slice(0, 3).join('；')}。`,
    })
    return { sashes, warnings, notes }
  }

  // 各层配额均摊，余数从低层开始给
  const quota = new Array<number>(floorCount).fill(0)
  let need = Math.min(sashCount, totalCapacity)
  const base = Math.floor(need / floorCount)
  quota.fill(base)
  let rem = need - base * floorCount
  for (let f = 0; f < floorCount && rem > 0; f++) {
    quota[f] += 1
    rem--
  }

  const occupied = new Set<string>()
  for (let f = 0; f < floorCount; f++) {
    const cells = validByFloor.get(f) ?? []
    // 自中部向两侧选跨，促进上下层同位对齐
    const order = centerOutOrder(cells.length)
    let placed = 0
    for (const ci of order) {
      if (placed >= quota[f]) break
      const cell = cells[ci]
      const key = `${f}:${cell.bay.index}:${cell.row.index}`
      if (occupied.has(key)) continue
      occupied.add(key)
      const width = clamp(
        roundToModule(Math.min(cell.bay.width, sashMaxWidth), sashModule),
        sashMinWidth,
        sashMaxWidth,
      )
      const height = Math.min(cell.row.height, sashMaxHeight)
      const areaM2 = (width * height) / 1_000_000
      // 扇在跨内居中、靠行底（可视行下沿，便于手动开启）
      const x = cell.bay.x + (cell.bay.width - width) / 2
      const y = cell.row.y
      const over = areaM2 > sashMaxArea || width > sashMaxWidth || height > sashMaxHeight
      if (over) {
        warnings.push({
          level: 'hard',
          code: 'SASH_OVERAREA',
          message: `第${f + 1}层第${cell.bay.index + 1}跨开启扇 ${width}×${height}mm、${areaM2.toFixed(2)}m² 超五金限值。`,
        })
      }
      sashes.push({
        id: `S${sashes.length + 1}`,
        bayIndex: cell.bay.index,
        floorIndex: f,
        rowIndex: cell.row.index,
        x,
        y,
        width,
        height,
        areaM2,
        overAreaLimit: over,
      })
      placed++
    }
    if (placed < quota[f]) {
      notes.push(`第 ${f + 1} 层合格格位不足，配额 ${quota[f]} 扇仅落实 ${placed} 扇。`)
    }
  }

  if (sashes.length < sashCount) {
    warnings.push({
      level: 'hard',
      code: 'SASH_CAPACITY',
      message: `开启扇需求 ${sashCount} 扇，受转角禁布与五金限值限制只能布置 ${sashes.length} 扇。常规处理：放宽扇宽模数/面积限值，或加大直段跨宽后重排。`,
    })
  }
  if (rejected.length && sashes.length >= sashCount) {
    notes.push(`部分格位未选作开启扇：${rejected.slice(0, 2).join('；')}。`)
  }
  return { sashes, warnings, notes }
}
