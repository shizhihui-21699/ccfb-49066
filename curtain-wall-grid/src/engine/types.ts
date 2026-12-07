// 幕墙立面分格 —— 领域类型定义（单位均为 mm）

export interface LayoutInput {
  /** 立面总宽（含左右转角包板展开宽度） */
  totalWidth: number
  /** 立面总高 */
  totalHeight: number
  /** 层数 */
  floorCount: number
  /** 层高（各层等层高时使用；各层不同高时走 floorHeights） */
  floorHeight: number
  /** 可选：逐层层高，长度等于 floorCount 时优先使用，之和须等于 totalHeight */
  floorHeights?: number[]
  /** 左/右转角（包板）展开宽度，>0 时该侧第一跨为转角板 */
  leftReturn: number
  rightReturn: number
  /** 期望竖分格模数（标准跨宽） */
  moduleWidth: number
  /** 收口板（边跨）最小允许宽度 */
  minEdgeWidth: number
  /** 玻璃最大加工宽 / 高 */
  maxGlassWidth: number
  maxGlassHeight: number
  /** 余量分配方式：edge=端头收口板消化（默认），balanced=各跨均摊 */
  remainderMode: 'edge' | 'balanced'
  /** 每层梁间（层间）封修带高度：自层底梁向上的不透明段，0 表示不设 */
  spandrelHeight: number
  /** 全楼开启扇总数（0=不设） */
  sashCount: number
  /** 开启扇最小 / 最大宽度（五金限值） */
  sashMinWidth: number
  sashMaxWidth: number
  /** 开启扇最大高度（五金限值） */
  sashMaxHeight: number
  /** 单扇最大面积 m²（五金承重限值） */
  sashMaxArea: number
  /** 开启扇宽度模数（0 表示不按模数取整） */
  sashModule: number
  /** 横梁间可见玻璃的最小高度（小于该值合并，避免碎横档） */
  minRowHeight: number
}

export interface Bay {
  index: number
  x: number
  width: number
  isCorner: boolean
}

export interface Floor {
  index: number
  y: number
  height: number
}

export interface Row {
  index: number
  y: number
  height: number
  kind: 'spandrel' | 'vision'
}

export interface Transom {
  y: number
  kind: 'firestop' | 'spandrel-top' | 'intermediate'
  /** 不可移动（层间防火封堵处横梁钉死） */
  fixed: boolean
}

export interface Mullion {
  x: number
  kind: 'main' | 'secondary'
}

export type PanelKind = 'glass' | 'spandrel' | 'corner-glass'

export interface Panel {
  id: string
  bayIndex: number
  floorIndex: number
  rowIndex: number
  x: number
  y: number
  width: number
  height: number
  kind: PanelKind
  isCorner: boolean
  containsSash: boolean
  oversize: boolean
}

export interface Sash {
  id: string
  bayIndex: number
  floorIndex: number
  rowIndex: number
  x: number
  y: number
  width: number
  height: number
  areaM2: number
  overAreaLimit: boolean
}

export type WarningLevel = 'hard' | 'soft'

export interface LayoutWarning {
  level: WarningLevel
  code:
    | 'EDGE_TOO_NARROW'
    | 'GLASS_OVERSIZE'
    | 'SASH_CAPACITY'
    | 'SASH_TOO_SMALL'
    | 'SASH_OVERAREA'
    | 'SASH_NO_VISION_ROW'
    | 'INPUT_INVALID'
    | 'ROW_TOO_SHORT'
  message: string
}

export interface Stats {
  bayCount: number
  panelCount: number
  sashCount: number
  mainMullionMeters: number
  secondaryMullionMeters: number
  transomMeters: number
  glassAreaM2: number
  minBayWidth: number
  maxBayWidth: number
}

export interface LayoutResult {
  ok: boolean
  bays: Bay[]
  floors: Floor[]
  rows: Row[][]
  transoms: Transom[]
  mullions: Mullion[]
  panels: Panel[]
  sashes: Sash[]
  warnings: LayoutWarning[]
  stats: Stats
}

export const DEFAULT_INPUT: LayoutInput = {
  totalWidth: 24000,
  totalHeight: 12000,
  floorCount: 3,
  floorHeight: 4000,
  floorHeights: undefined,
  leftReturn: 600,
  rightReturn: 600,
  moduleWidth: 1500,
  minEdgeWidth: 400,
  maxGlassWidth: 1800,
  maxGlassHeight: 2400,
  remainderMode: 'edge',
  spandrelHeight: 800,
  sashCount: 6,
  sashMinWidth: 600,
  sashMaxWidth: 750,
  sashMaxHeight: 1400,
  sashMaxArea: 1.2,
  sashModule: 50,
  minRowHeight: 300,
}
