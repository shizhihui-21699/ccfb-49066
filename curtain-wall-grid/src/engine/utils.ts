// 数值与分配工具

/**
 * 把 total 分成 n 份整数，余数按“从中间向两侧”均摊，
 * 使最大份与最小份之差不超过 1，且首尾（收口板）尽可能接近。
 */
export function splitEven(total: number, n: number): number[] {
  if (n <= 0) return []
  const base = Math.floor(total / n)
  let remainder = total - base * n
  const parts = new Array<number>(n).fill(base)
  // 从中间开始向外摊余数，避免余数全堆到端头
  const order = centerOutOrder(n)
  for (const i of order) {
    if (remainder <= 0) break
    parts[i] += 1
    remainder -= 1
  }
  return parts
}

/** 中间向两侧的索引顺序：n=5 -> [2,1,3,0,4] */
export function centerOutOrder(n: number): number[] {
  const order: number[] = []
  const center = Math.floor((n - 1) / 2)
  let l = center
  let r = center + 1
  while (l >= 0 || r < n) {
    if (l >= 0) order.push(l--)
    if (r < n) order.push(r++)
  }
  return order
}

export const round1 = (v: number): number => Math.round(v * 10) / 10
export const mm = (v: number): string => `${Math.round(v)}`
export const m2 = (v: number): string => (v / 1_000_000).toFixed(2)

/** 向下取整到模数 */
export function floorToModule(v: number, mod: number): number {
  if (!mod || mod <= 0) return Math.round(v)
  return Math.floor(v / mod) * mod
}

/** 最接近的模数倍数 */
export function roundToModule(v: number, mod: number): number {
  if (!mod || mod <= 0) return Math.round(v)
  return Math.round(v / mod) * mod
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v))
}

export function groupBy<T>(arr: T[], key: (t: T) => number): Map<number, T[]> {
  const map = new Map<number, T[]>()
  for (const item of arr) {
    const k = key(item)
    const list = map.get(k)
    if (list) list.push(item)
    else map.set(k, [item])
  }
  return map
}
