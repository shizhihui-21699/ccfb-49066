import type { LayoutResult } from '../engine/types'

export function SashTable({ result }: { result: LayoutResult }) {
  if (result.sashes.length === 0) return null
  return (
    <div className="card">
      <h2>开启扇清单（五金限值校核）</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>编号</th>
              <th>楼层</th>
              <th>跨序</th>
              <th>宽 mm</th>
              <th>高 mm</th>
              <th>面积 m²</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            {result.sashes.map((s) => (
              <tr key={s.id}>
                <td>{s.id}</td>
                <td>{s.floorIndex + 1}F</td>
                <td>第{s.bayIndex + 1}跨</td>
                <td>{Math.round(s.width)}</td>
                <td>{Math.round(s.height)}</td>
                <td>{s.areaM2.toFixed(2)}</td>
                <td>
                  {s.overAreaLimit ? <span className="tag over">超限</span> : <span className="tag sash">合格</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
