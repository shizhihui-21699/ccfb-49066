import type { LayoutResult } from '../engine/types'

export function StatsBar({ result }: { result: LayoutResult }) {
  const s = result.stats
  const items: Array<[string, string]> = [
    ['竖分格跨数', `${s.bayCount} 跨`],
    ['板件总数', `${s.panelCount} 块`],
    ['开启扇', `${s.sashCount} 扇`],
    ['直段跨宽区间', `${Math.round(s.minBayWidth)}–${Math.round(s.maxBayWidth)} mm`],
    ['竖龙骨合计', `${s.mainMullionMeters.toFixed(1)} m`],
    ['横梁合计', `${s.transomMeters.toFixed(1)} m`],
    ['可视玻璃面积', `${s.glassAreaM2.toFixed(1)} m²`],
  ]
  return (
    <div className="stats">
      {items.map(([k, v]) => (
        <div className="stat" key={k}>
          <div className="k">{k}</div>
          <div className="v">{v}</div>
        </div>
      ))}
    </div>
  )
}
