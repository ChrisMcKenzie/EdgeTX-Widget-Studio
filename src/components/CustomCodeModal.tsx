import { useEffect, useState } from 'react'
import type { CustomElement } from '../types/project'

export interface CustomCodeDraft {
  label: string
  sources: string
  createCode: string
  code: string
}

interface Props {
  open: boolean
  element: CustomElement | null
  /** True when the module was just added — show a welcoming prompt. */
  isNew?: boolean
  onClose: () => void
  onSave: (draft: CustomCodeDraft) => void
}

export function CustomCodeModal({ open, element, isNew = false, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<CustomCodeDraft>({
    label: '',
    sources: '',
    createCode: '',
    code: '',
  })

  useEffect(() => {
    if (!open || !element) return
    setDraft({
      label: element.label,
      sources: element.sources,
      createCode: element.createCode,
      code: element.code,
    })
  }, [open, element])

  if (!open || !element) return null

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="custom-code-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="custom-code-title">
            {isNew ? 'Add custom Lua code' : 'Edit custom Lua code'}
          </h2>
          <div className="btn-row" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className="primary"
              onClick={() => {
                onSave(draft)
                onClose()
              }}
            >
              Save
            </button>
            <button type="button" onClick={onClose}>
              {isNew ? 'Skip for now' : 'Cancel'}
            </button>
          </div>
        </div>
        <div className="modal-body custom-code-modal">
          <p className="muted">
            Use this escape hatch for special sensors, CRSF helpers, or drawing that the visual
            modules do not cover. Code is injected into the exported EdgeTX widget Lua.
          </p>

          <label className="field">
            <span>Preview label</span>
            <input
              value={draft.label}
              onChange={(e) => setDraft((d) => ({ ...d, label: e.target.value }))}
            />
          </label>

          <label className="field">
            <span>Extra telemetry sources (comma or newline separated)</span>
            <textarea
              className="code-input compact"
              rows={2}
              value={draft.sources}
              placeholder={'RxBt\nRQly'}
              onChange={(e) => setDraft((d) => ({ ...d, sources: e.target.value }))}
            />
          </label>

          <label className="field">
            <span>Create hook (optional — runs in create)</span>
            <textarea
              className="code-input"
              rows={5}
              spellCheck={false}
              value={draft.createCode}
              placeholder={'-- Locals: widget, zone, opts\n-- widget.state = { tick = 0 }'}
              onChange={(e) => setDraft((d) => ({ ...d, createCode: e.target.value }))}
            />
          </label>

          <label className="field">
            <span>Refresh code (runs each frame)</span>
            <textarea
              className="code-input"
              rows={12}
              spellCheck={false}
              value={draft.code}
              onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value }))}
            />
          </label>

          <details className="custom-code-help">
            <summary>Available locals &amp; tips</summary>
            <ul>
              <li>
                <code>zx, zy, zw, zh</code> — widget zone rect on the LCD
              </li>
              <li>
                <code>ox, oy, ow, oh</code> — this module&apos;s rect relative to the zone
              </li>
              <li>
                <code>val(&quot;Sensor&quot;)</code> — cached <code>getValue</code> for listed sources
              </li>
              <li>
                <code>widget</code>, <code>event</code>, <code>touchState</code> — EdgeTX refresh args
              </li>
              <li>
                Create hook: initialize <code>widget</code> state or call one-time setup APIs
              </li>
              <li>
                Preview in the studio is a placeholder — run the exported Lua on the radio to verify
              </li>
            </ul>
          </details>
        </div>
      </div>
    </div>
  )
}
