import { describe, expect, it } from 'vitest'
import { layoutFacade } from '../src/engine/layout'
import { planBays } from '../src/engine/bays'
import { planSashes } from '../src/engine/sashes'
import { splitEven } from '../src/engine/utils'
import { DEFAULT_INPUT, type LayoutInput } from '../src/engine/types'

const base = (overrides: Partial<LayoutInput> = {}): LayoutInput => ({ ...DEFAULT_INPUT, ...overrides })

describe('splitEven 均摊', () => {
  it('余数从中间摊开，最大最小差不超过 1', () => {
    const parts = splitEven(100, 3)
    expect(parts.reduce((a, b) => a + b, 0)).toBe(100)
    expect(Math.max(...parts) - Math.min(...parts)).toBe(1)
  })
  it('整除时各份相等', () => {
    expect(splitEven(90, 3)).toEqual([30, 30, 30])
  })
})

describe('横向分格', () => {
  it('跨宽之和精确等于立面总宽（含转角）', () => {
    const r = layoutFacade(base())
    const sum = r.bays.reduce((a, b) => a + b.width, 0)
    expect(sum).toBe(DEFAULT_INPUT.totalWidth)
  })

  it('balanced 模式各直段跨宽差不超过 1mm', () => {
    const plan = planBays(base({ remainderMode: 'balanced' }))
    const straight = plan.bays.filter((b) => !b.isCorner).map((b) => b.width)
    expect(Math.max(...straight) - Math.min(...straight)).toBeLessThanOrEqual(1)
  })

  it('edge 模式收口板保留在边跨且不窄于下限', () => {
    const plan = planBays(base({ totalWidth: 23875, moduleWidth: 1500, minEdgeWidth: 400 }))
    const straight = plan.bays.filter((b) => !b.isCorner)
    expect(straight[0].width).toBeGreaterThanOrEqual(400)
    expect(straight[straight.length - 1].width).toBeGreaterThanOrEqual(400)
  })

  it('余量放不下收口下限时让模数保收口，并留痕', () => {
    // 直段 3800，模数 1500 → 3 跨；内跨 1500 后两边各 1150，低于下限 1200
    const plan = planBays(
      base({ totalWidth: 5000, leftReturn: 600, rightReturn: 600, moduleWidth: 1500, minEdgeWidth: 1200 }),
    )
    const straight = plan.bays.filter((b) => !b.isCorner)
    expect(straight[0].width).toBe(1200)
    expect(plan.notes.join('')).toContain('让模数、保收口')
  })

  it('跨宽超玻璃加工上限报 hard 警告', () => {
    const r = layoutFacade(base({ moduleWidth: 3000, maxGlassWidth: 1600, totalWidth: 9000, leftReturn: 0, rightReturn: 0 }))
    expect(r.warnings.some((w) => w.code === 'GLASS_OVERSIZE')).toBe(true)
  })

  it('转角包板被标记为 corner', () => {
    const r = layoutFacade(base({ leftReturn: 600, rightReturn: 600 }))
    expect(r.bays[0].isCorner).toBe(true)
    expect(r.bays[r.bays.length - 1].isCorner).toBe(true)
  })
})

describe('竖向分格与防火封堵', () => {
  it('板顶横梁钉死在每层边界且 fixed=true', () => {
    const r = layoutFacade(base())
    const firestops = r.transoms.filter((t) => t.kind === 'firestop')
    expect(firestops).toHaveLength(DEFAULT_INPUT.floorCount)
    firestops.forEach((t, i) => {
      expect(t.fixed).toBe(true)
      expect(t.y).toBe(DEFAULT_INPUT.floorHeight * (i + 1))
    })
  })

  it('每行高度之和等于层高', () => {
    const r = layoutFacade(base())
    r.rows.forEach((rows, f) => {
      expect(rows.reduce((a, row) => a + row.height, 0)).toBe(r.floors[f].height)
    })
  })

  it('可视行高不超玻璃加工高', () => {
    const r = layoutFacade(base({ floorHeight: 6000, maxGlassHeight: 2400, spandrelHeight: 800 }))
    for (const rows of r.rows) {
      for (const row of rows.filter((x) => x.kind === 'vision')) {
        expect(row.height).toBeLessThanOrEqual(2400)
      }
    }
  })

  it('逐层层高生效', () => {
    const r = layoutFacade(
      base({ totalHeight: 10500, floorCount: 3, floorHeight: 4000, floorHeights: [3500, 3500, 3500] }),
    )
    expect(r.floors.map((f) => f.height)).toEqual([3500, 3500, 3500])
  })
})

describe('开启扇', () => {
  it('开启扇绝不落在转角板上', () => {
    const r = layoutFacade(base({ sashCount: 20 }))
    const cornerIdx = new Set(r.bays.filter((b) => b.isCorner).map((b) => b.index))
    expect(r.sashes.every((s) => !cornerIdx.has(s.bayIndex))).toBe(true)
  })

  it('开启扇尺寸与面积不超五金限值', () => {
    const r = layoutFacade(base())
    for (const s of r.sashes) {
      expect(s.width).toBeGreaterThanOrEqual(DEFAULT_INPUT.sashMinWidth)
      expect(s.width).toBeLessThanOrEqual(DEFAULT_INPUT.sashMaxWidth)
      expect(s.height).toBeLessThanOrEqual(DEFAULT_INPUT.sashMaxHeight)
      expect(s.areaM2).toBeLessThanOrEqual(DEFAULT_INPUT.sashMaxArea + 1e-9)
    }
  })

  it('需求超出合格容量时按容量布置并报 SASH_CAPACITY', () => {
    const r = layoutFacade(
      base({ totalWidth: 4000, leftReturn: 300, rightReturn: 300, sashCount: 99, floorCount: 2 }),
    )
    expect(r.warnings.some((w) => w.code === 'SASH_CAPACITY')).toBe(true)
    const cornerIdx = new Set(r.bays.filter((b) => b.isCorner).map((b) => b.index))
    expect(r.sashes.every((s) => !cornerIdx.has(s.bayIndex))).toBe(true)
  })

  it('配额在各层均摊，上下层尽量同位对齐', () => {
    const r = layoutFacade(base({ sashCount: 6, floorCount: 3 }))
    const perFloor = [0, 0, 0]
    r.sashes.forEach((s) => perFloor[s.floorIndex]++)
    expect(Math.max(...perFloor) - Math.min(...perFloor)).toBeLessThanOrEqual(1)
    // 三层各 2 扇时，跨位集合应一致
    const baySets = perFloor.map((_, f) => new Set(r.sashes.filter((s) => s.floorIndex === f).map((s) => s.bayIndex)))
    expect(baySets[0]).toEqual(baySets[1])
    expect(baySets[1]).toEqual(baySets[2])
  })

  it('无开启扇需求时不产生扇与相关警告', () => {
    const r = layoutFacade(base({ sashCount: 0 }))
    expect(r.sashes).toHaveLength(0)
    expect(r.warnings.some((w) => w.code.startsWith('SASH'))).toBe(false)
  })

  it('planSashes 拒绝超面积格位', () => {
    const plan = planBays(base({ sashMaxArea: 0.3, sashMinWidth: 600, sashMaxWidth: 750, sashMaxHeight: 1400 }))
    const sp = planSashes(
      base({ sashMaxArea: 0.3, sashCount: 6 }),
      plan.bays,
      layoutFacade(base()).rows,
    )
    // 750×1400=1.05m² > 0.3 → 一个都放不下
    expect(sp.warnings.some((w) => w.code === 'SASH_CAPACITY' || w.code === 'SASH_NO_VISION_ROW')).toBe(true)
  })
})

describe('总装与统计', () => {
  it('默认参数排版无 hard 警告', () => {
    const r = layoutFacade(base())
    expect(r.warnings.filter((w) => w.level === 'hard')).toEqual([])
    expect(r.ok).toBe(true)
  })

  it('板件数 = 跨数 × 每层行数之和', () => {
    const r = layoutFacade(base())
    const rowTotal = r.rows.reduce((a, rows) => a + rows.length, 0)
    expect(r.panels).toHaveLength(r.bays.length * rowTotal)
  })

  it('非法输入被拦截', () => {
    const r = layoutFacade(base({ totalWidth: -1 }))
    expect(r.ok).toBe(false)
    expect(r.warnings.some((w) => w.code === 'INPUT_INVALID')).toBe(true)
  })

  it('竖龙骨在各层贯通（同一组 x 坐标）', () => {
    const r = layoutFacade(base())
    const xs = r.mullions.map((m) => m.x)
    expect(xs).toEqual([...new Set(xs)].sort((a, b) => a - b))
    expect(xs[0]).toBe(0)
    expect(xs[xs.length - 1]).toBe(DEFAULT_INPUT.totalWidth)
  })
})
