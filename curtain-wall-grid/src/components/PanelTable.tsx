import type { LayoutResult, Panel } from '../engine/types'

interface PanelTableProps {
  result: LayoutResult
  activePanelId: string | null
  onSelectPanel: (id: string | null) => void
}

const KIND_LABEL: Record<Panel['kind'], string> = {
  glass: '玻璃',
  spandrel: '层间封修',
  'corner-glass': '转角玻璃',
}

export function PanelTable({ result, activePanelId, onSelectPanel }: PanelTableProps) {
  return (
    <div className="card">
      <h2>
        板件清单
        <span style={{ fontWeight: 400, color: 'var(--ink-soft)' }}>点击行在图上定位</span>
      </h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>编号</th>
              <th>楼层</th>
              <th>跨序</th>
              <th>类型</th>
              <th>宽 mm</th>
              <th>高 mm</th>
              <th>面积 m²</th>
              <th>标记</th>
            </tr>
          </thead>
          <tbody>
            {result.panels.map((p) => (
              <tr
                key={p.id}
                className={activePanelId === p.id ? 'active' : ''}
                onClick={() => onSelectPanel(activePanelId === p.id ? null : p.id)}
              >
                <td>{p.id}</td>
                <td>{p.floorIndex + 1}F</td>
                <td>第{p.bayIndex + 1}跨</td>
                <td>{KIND_LABEL[p.kind]}</td>
                <td>{Math.round(p.width)}</td>
                <td>{Math.round(p.height)}</td>
                <td>{((p.width * p.height) / 1_000_000).toFixed(2)}</td>
                <td>
                  {p.isCorner && <span className="tag corner">转角</span>}{' '}
                  {p.containsSash && <span className="tag sash">开扇</span>}{' '}
                  {p.oversize && <span className="tag over">超尺寸</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
