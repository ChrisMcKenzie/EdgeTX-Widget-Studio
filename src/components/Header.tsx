interface Props {
  dirty: boolean
  canUndo: boolean
  canRedo: boolean
  onNew: () => void
  onUndo: () => void
  onRedo: () => void
  onExportJson: () => void
  onImportJson: () => void
  onShowLua: () => void
  onDownloadZip: () => void
  onHelp: () => void
  onSample: (id: string) => void
}

export function Header({
  dirty,
  canUndo,
  canRedo,
  onNew,
  onUndo,
  onRedo,
  onExportJson,
  onImportJson,
  onShowLua,
  onDownloadZip,
  onHelp,
  onSample,
}: Props) {
  return (
    <header className="app-header">
      <div className="brand">
        <strong>EdgeTX Widget Studio</strong>
        <span className="muted">{dirty ? 'Unsaved draft' : 'Draft saved'}</span>
      </div>
      <div className="header-actions">
        <button type="button" onClick={onNew}>
          New
        </button>
        <button type="button" disabled={!canUndo} onClick={onUndo}>
          Undo
        </button>
        <button type="button" disabled={!canRedo} onClick={onRedo}>
          Redo
        </button>
        <select
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) onSample(e.target.value)
            e.target.value = ''
          }}
          aria-label="Load sample"
        >
          <option value="" disabled>
            Samples…
          </option>
          <option value="elrs-link">ELRS Link Panel</option>
          <option value="battery">Battery Monitor</option>
        </select>
        <button type="button" onClick={onImportJson}>
          Import JSON
        </button>
        <button type="button" onClick={onExportJson}>
          Export JSON
        </button>
        <button type="button" onClick={onShowLua}>
          View Lua
        </button>
        <button type="button" className="primary" onClick={onDownloadZip}>
          Download ZIP
        </button>
        <button type="button" onClick={onHelp}>
          Help
        </button>
      </div>
    </header>
  )
}
