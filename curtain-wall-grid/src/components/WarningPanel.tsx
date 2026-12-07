import type { LayoutWarning } from '../engine/types'

export function WarningPanel({ warnings, notes }: { warnings: LayoutWarning[]; notes: string[] }) {
  const hard = warnings.filter((w) => w.level === 'hard')
  const soft = warnings.filter((w) => w.level === 'soft')
  return (
    <div className="card">
      <h2>
        约束检查
        {hard.length === 0 ? <span className="ok-badge">✓ 无硬约束冲突</span> : <span style={{ color: 'var(--hard)' }}>{hard.length} 项硬冲突</span>}
      </h2>
      {warnings.length > 0 && (
        <ul className="warn-list">
          {hard.map((w, i) => (
            <li className="hard" key={`h${i}`}>
              <strong>硬约束｜</strong>
              {w.message}
            </li>
          ))}
          {soft.map((w, i) => (
            <li className="soft" key={`s${i}`}>
              <strong>提示｜</strong>
              {w.message}
            </li>
          ))}
        </ul>
      )}
      {notes.length > 0 && (
        <>
          <h2 style={{ marginTop: 14 }}>排版让步留痕</h2>
          <ol className="notes-list">
            {notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
