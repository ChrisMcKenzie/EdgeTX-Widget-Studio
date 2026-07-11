interface Props {
  open: boolean
  title: string
  code: string
  issues: { level: 'error' | 'warning'; message: string }[]
  onClose: () => void
  onCopy: () => void
  onDownloadZip: () => void
}

export function LuaModal({ open, title, code, issues, onClose, onCopy, onDownloadZip }: Props) {
  if (!open) return null
  const blocked = issues.some((i) => i.level === 'error')
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="lua-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="lua-title">{title}</h2>
          <div className="btn-row">
            <button type="button" onClick={onCopy}>
              Copy
            </button>
            <button type="button" className="primary" disabled={blocked} onClick={onDownloadZip}>
              Download ZIP
            </button>
            <button type="button" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
        {issues.length > 0 ? (
          <ul className="issues">
            {issues.map((i, idx) => (
              <li key={idx} className={i.level}>
                {i.level.toUpperCase()}: {i.message}
              </li>
            ))}
          </ul>
        ) : null}
        <pre className="code-block">{code}</pre>
      </div>
    </div>
  )
}
