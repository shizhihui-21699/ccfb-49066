import { describe, expect, it } from 'vitest'
import { layoutFacade, layoutNotes } from '../src/engine/layout'
import { DEFAULT_INPUT, type LayoutInput } from '../src/engine/types'

const cases: Array<[string, LayoutInput]> = [
  ['默认参数', DEFAULT_INPUT],
  ['收口吃紧', { ...DEFAULT_INPUT, totalWidth: 12050, moduleWidth: 1500, minEdgeWidth: 700, sashCount: 10 }],
  ['无转角+均摊', { ...DEFAULT_INPUT, leftReturn: 0, rightReturn: 0, remainderMode: 'balanced', totalWidth: 15000 }],
  ['超高可视带', { ...DEFAULT_INPUT, floorHeight: 6000, totalHeight: 18000, maxGlassHeight: 2000, floorCount: 3 }],
  ['扇需求超载', { ...DEFAULT_INPUT, sashCount: 99 }],
]

describe('端到端排版冒烟', () => {
  for (const [name, input] of cases) {
    it(name, () => {
      const r = layoutFacade(input)
      // 宽度精确闭合
      expect(r.bays.reduce((a, b) => a + b.width, 0)).toBe(input.totalWidth)
      // 每行高度闭合到层高
      r.rows.forEach((rows, f) => {
        expect(rows.reduce((a, row) => a + row.height, 0)).toBe(r.floors[f].height)
      })
      // 防火横梁钉死且位于各层板顶
      const fire = r.transoms.filter((t) => t.kind === 'firestop')
      expect(fire).toHaveLength(input.floorCount)
      expect(fire.every((t) => t.fixed)).toBe(true)
      // 开启扇不碰转角
      const cornerIdx = new Set(r.bays.filter((b) => b.isCorner).map((b) => b.index))
      expect(r.sashes.every((s) => !cornerIdx.has(s.bayIndex))).toBe(true)
      // 打印排版过程，便于人工审阅
      // eslint-disable-next-line no-console
      console.log(`\n[${name}]`, {
        跨宽: r.bays.map((b) => Math.round(b.width) + (b.isCorner ? '(转)' : '')),
        横梁: r.transoms.map((t) => `${t.y}${t.fixed ? '[钉死]' : ''}`),
        扇楼层分布: r.floors.map((_, f) => r.sashes.filter((s) => s.floorIndex === f).length),
        警告: r.warnings.map((w) => `[${w.level}]${w.code}`),
        留痕: layoutNotes(input),
      })
    })
  }
})
