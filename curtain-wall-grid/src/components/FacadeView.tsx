import { useState } from 'react'
import type { LayoutInput, LayoutResult, Panel } from '../engine/types'

interface FacadeViewProps {
  input: LayoutInput
  result: LayoutResult
  activePanelId: string | null
  onSelectPanel: (id: string | null) => void
}

const MARGIN = { left: 900, right: 400, top: 700, bottom: 1100 }

export function FacadeView({ input, result, activePanelId, onSelectPanel }: FacadeViewProps) {
  const [hover, setHover] = useState<Panel | null>(null)
  const W = input.totalWidth
  const H = input.totalHeight
  const vbW = W + MARGIN.left + MARGIN.right
  const vbH = H + MARGIN.top + MARGIN.bottom

  // 建筑坐标（y 向上）→ SVG 坐标（y 向下）
  const sx = (x: number) => MARGIN.left + x
  const sy = (y: number) => MARGIN.top + (H - y)

  const dimColor = '#5a6675'
  const fire = '#c0392b'

  return (
    <div className="drawing-wrap">
      <svg
        className="facade-svg"
        viewBox={`0 0 ${vbW} ${vbH}`}
        role="img"
        aria-label="幕墙立面分格图"
      >
        {/* 板件（玻璃/封修/转角） */}
        {result.panels.map((p) => {
          const px = sx(p.x)
          const py = sy(p.y + p.height)
          const cls = ['panel', p.kind === 'spandrel' ? 'spandrel' : '', p.isCorner ? 'corner' : '', p.oversize ? 'oversize' : '', activePanelId === p.id ? 'active' : '']
            .filter(Boolean)
            .join(' ')
          return (
            <rect
              key={p.id}
              className={cls}
              x={px}
              y={py}
              width={p.width}
              height={p.height}
              onClick={() => onSelectPanel(activePanelId === p.id ? null : p.id)}
              onMouseEnter={() => setHover(p)}
              onMouseLeave={() => setHover(null)}
            />
          )
        })}

        {/* 开启扇 */}
        {result.sashes.map((s) => {
          const x = sx(s.x)
          const y = sy(s.y + s.height)
          return (
            <g key={s.id}>
              <rect className="sash" x={x} y={y} width={s.width} height={s.height} rx={20} />
              {/* 铰链线（左侧） */}
              <line className="sash-hinge" x1={x} y1={y + 40} x2={x} y2={y + s.height - 40} />
              <text
                x={x + s.width / 2}
                y={y + s.height / 2 - 30}
                textAnchor="middle"
                className="tag-text"
                style={{ fontSize: 130, fontWeight: 600, fill: 'var(--sash-line)' }}
              >
                扇
              </text>
              <text x={x + s.width / 2} y={y + s.height / 2 + 150} textAnchor="middle" className="tag-text">
                {Math.round(s.width)}×{Math.round(s.height)}
              </text>
            </g>
          )
        })}

        {/* 横梁（先画，竖龙骨压在其上） */}
        {result.transoms.map((t, i) => (
          <line
            key={`t${i}`}
            className={`transom ${t.kind === 'firestop' ? 'firestop' : ''}`}
            x1={sx(0)}
            x2={sx(W)}
            y1={sy(t.y)}
            y2={sy(t.y)}
          />
        ))}

        {/* 竖龙骨：全高贯通 */}
        {result.mullions.map((m, i) => (
          <line
            key={`m${i}`}
            className="mullion"
            x1={sx(m.x)}
            x2={sx(m.x)}
            y1={sy(0)}
            y2={sy(H)}
          />
        ))}

        {/* 板内宽高标注（每跨宽 + 每行高） */}
        {result.bays.map((b) => {
          const cx = sx(b.x + b.width / 2)
          // 取该跨最上层可视行的中部写跨宽，避免与扇文字重叠时仍可读
          return (
            <text key={`bw${b.index}`} className="dim-text" x={cx} y={sy(H) + 260} textAnchor="middle">
              {Math.round(b.width)}
              {b.isCorner ? ' (转)' : ''}
            </text>
          )
        })}
        {/* 行高标注（左侧，按第一层各行） */}
        {result.rows[0]?.map((r) => (
          <text
            key={`rh${r.index}`}
            className="row-dim"
            x={sx(0) - 120}
            y={sy(r.y + r.height / 2) + 30}
            textAnchor="end"
          >
            {r.kind === 'spandrel' ? `封修${Math.round(r.height)}` : Math.round(r.height)}
          </text>
        ))}

        {/* 层高标注（左外侧） */}
        {result.floors.map((f) => (
          <g key={`fh${f.index}`}>
            <line className="dim-line" x1={sx(0) - 620} x2={sx(0) - 480} y1={sy(f.y)} y2={sy(f.y)} />
            <line className="dim-line" x1={sx(0) - 620} x2={sx(0) - 480} y1={sy(f.y + f.height)} y2={sy(f.y + f.height)} />
            <line className="dim-line" x1={sx(0) - 550} x2={sx(0) - 550} y1={sy(f.y)} y2={sy(f.y + f.height)} />
            <text
              className="row-dim"
              x={sx(0) - 660}
              y={sy(f.y + f.height / 2) + 30}
              textAnchor="end"
              style={{ fontWeight: 600 }}
            >
              {f.index + 1}F {Math.round(f.height)}
            </text>
          </g>
        ))}

        {/* 底部跨宽尺寸链 */}
        {result.bays.map((b) => {
          const x1 = sx(b.x)
          const x2 = sx(b.x + b.width)
          const yy = sy(0) + 480
          return (
            <g key={`bd${b.index}`}>
              <line className="dim-line" x1={x1} x2={x2} y1={yy} y2={yy} />
              <line className="dim-line" x1={x1} x2={x1} y1={yy - 60} y2={yy + 60} />
              <line className="dim-line" x1={x2} x2={x2} y1={yy - 60} y2={yy + 60} />
            </g>
          )
        })}

        {/* 防火封堵标记 */}
        {result.transoms
          .filter((t) => t.kind === 'firestop')
          .map((t, i) => (
            <g key={`fire${i}`}>
              <text className="fire-label" x={sx(W) + 120} y={sy(t.y) - 40}>
                防火封堵
              </text>
              <text className="tag-text" x={sx(W) + 120} y={sy(t.y) + 90}>
                横梁钉死
              </text>
            </g>
          ))}

        {/* 总宽总高 */}
        <text className="dim-text" x={sx(W / 2)} y={sy(0) + 850} textAnchor="middle" style={{ fill: dimColor }}>
          总宽 {W.toLocaleString()} mm
        </text>
        <text
          className="dim-text"
          x={sx(0) - 820}
          y={sy(H / 2)}
          textAnchor="middle"
          transform={`rotate(-90 ${sx(0) - 820} ${sy(H / 2)})`}
          style={{ fill: dimColor }}
        >
          总高 {H.toLocaleString()} mm
        </text>

        {/* 悬浮信息 */}
        {hover && (
          <g pointerEvents="none">
            <rect
              x={Math.min(sx(hover.x) + 30, vbW - 3000)}
              y={Math.max(sy(hover.y + hover.height) - 40, 40)}
              width={2900}
              height={560}
              rx={40}
              fill="rgba(28,36,48,0.88)"
            />
            <text x={Math.min(sx(hover.x) + 90, vbW - 2960)} y={Math.max(sy(hover.y + hover.height) + 180, 240)} style={{ fill: '#fff', fontSize: 130 }}>
              {hover.id}｜{Math.round(hover.width)}×{Math.round(hover.height)}mm
              {hover.isCorner ? '｜转角板' : ''}
              {hover.kind === 'spandrel' ? '｜层间封修' : '｜玻璃'}
              {hover.containsSash ? '｜含开启扇' : ''}
              {hover.oversize ? '｜超加工尺寸' : ''}
            </text>
          </g>
        )}
      </svg>

      <div className="legend">
        <span className="item"><span className="swatch" style={{ background: '#fff' }} /> 可视玻璃</span>
        <span className="item"><span className="swatch" style={{ background: 'var(--spandrel)' }} /> 层间封修带</span>
        <span className="item"><span className="swatch" style={{ background: 'var(--corner)' }} /> 转角包板（禁开扇）</span>
        <span className="item"><span className="swatch" style={{ background: 'var(--sash)', border: '2px solid var(--sash-line)' }} /> 开启扇</span>
        <span className="item"><span className="swatch" style={{ background: '#2e3a4a', width: 6, borderRadius: 2 }} /> 竖龙骨（贯通）</span>
        <span className="item"><span className="swatch" style={{ background: '#4a5666', height: 6 }} /> 横龙骨</span>
        <span className="item"><span className="swatch" style={{ background: fire, height: 8 }} /> 防火封堵横梁（钉死）</span>
        <span className="item"><span className="swatch" style={{ border: '2px dashed var(--hard)', background: '#fff' }} /> 超加工尺寸</span>
      </div>
    </div>
  )
}
