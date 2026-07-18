import { MODULE_REGISTRY } from '../../modules/registry'
import type { ModuleType } from '../../types/project'

interface Props {
  onAdd: (type: ModuleType) => void
}

export function ModulePalette({ onAdd }: Props) {
  const groups = [
    { id: 'draw', title: 'Drawing' },
    { id: 'data', title: 'Telemetry & data' },
    { id: 'elrs', title: 'ELRS' },
    { id: 'advanced', title: 'Advanced' },
  ] as const

  return (
    <aside className="panel palette">
      <h2>Modules</h2>
      <p className="muted small">Drag onto the canvas or click to add.</p>
      {groups.map((g) => (
        <div key={g.id} className="palette-group">
          <h3>{g.title}</h3>
          <div className="palette-list">
            {MODULE_REGISTRY.filter((m) => m.category === g.id).map((m) => (
              <button
                key={m.type}
                type="button"
                className="palette-item"
                draggable
                title={m.description}
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-edgetx-module', m.type)
                  e.dataTransfer.effectAllowed = 'copy'
                }}
                onClick={() => onAdd(m.type)}
              >
                <strong>{m.label}</strong>
                <span>{m.description}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </aside>
  )
}
