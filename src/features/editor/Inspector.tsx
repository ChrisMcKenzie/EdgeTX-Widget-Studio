import { TELEMETRY_PRESETS } from '../../modules/telemetryPresets'
import { RADIO_PROFILES, ZONE_PRESETS, resolveZone } from './profiles'
import type { WidgetElement, WidgetProject } from '../../types/project'

interface Props {
  project: WidgetProject
  selected: WidgetElement | null
  onMeta: (patch: Partial<Pick<WidgetProject, 'name' | 'folderName' | 'displayName'>>) => void
  onProfile: (radioProfileId: string, zonePresetId?: string) => void
  onZone: (zone: WidgetProject['zone'], zonePresetId?: string) => void
  onOptions: (options: Partial<WidgetProject['options']>) => void
  onUpdateElement: (id: string, patch: Partial<WidgetElement>) => void
  onMock: (source: string, value: number | string) => void
  onDelete: () => void
  onDuplicate: () => void
  onBringForward: () => void
  onSendBackward: () => void
  onEditCustomCode?: (id: string) => void
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function Inspector({
  project,
  selected,
  onMeta,
  onProfile,
  onZone,
  onOptions,
  onUpdateElement,
  onMock,
  onDelete,
  onDuplicate,
  onBringForward,
  onSendBackward,
  onEditCustomCode,
}: Props) {
  const usedSources = new Set<string>()
  for (const el of project.elements) {
    if ('source' in el) usedSources.add(String(el.source))
    if (el.type === 'elrsLink') usedSources.add(el.metric)
    if (el.type === 'timer') usedSources.add(`Tmr${el.timerIndex + 1}`)
    if (el.type === 'custom') {
      for (const src of el.sources.split(/[\s,]+/)) {
        if (src.trim()) usedSources.add(src.trim())
      }
    }
  }

  return (
    <aside className="panel inspector">
      <h2>Project</h2>
      <Field label="Name">
        <input
          value={project.name}
          onChange={(e) => onMeta({ name: e.target.value })}
        />
      </Field>
      <Field label="Folder (≤8)">
        <input
          value={project.folderName}
          maxLength={8}
          onChange={(e) => onMeta({ folderName: e.target.value })}
        />
      </Field>
      <Field label="Display (≤10)">
        <input
          value={project.displayName}
          maxLength={10}
          onChange={(e) => onMeta({ displayName: e.target.value })}
        />
      </Field>
      <Field label="Radio profile">
        <select
          value={project.radioProfileId}
          onChange={(e) => onProfile(e.target.value)}
        >
          {RADIO_PROFILES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Zone preset">
        <select
          value={project.zonePresetId}
          onChange={(e) => {
            const id = e.target.value
            if (id === 'custom') {
              onZone(project.zone, 'custom')
            } else {
              onProfile(project.radioProfileId, id)
            }
          }}
        >
          {ZONE_PRESETS.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
      </Field>
      {project.zonePresetId === 'custom' ? (
        <div className="field-row">
          {(['w', 'h'] as const).map((k) => (
            <Field key={k} label={k.toUpperCase()}>
              <input
                type="number"
                value={project.zone[k]}
                onChange={(e) =>
                  onZone({ ...project.zone, [k]: Number(e.target.value) || 0 }, 'custom')
                }
              />
            </Field>
          ))}
        </div>
      ) : null}
      <Field label="Background">
        <input
          type="color"
          value={project.options.backgroundColor}
          onChange={(e) => onOptions({ backgroundColor: e.target.value })}
        />
      </Field>
      <label className="check">
        <input
          type="checkbox"
          checked={project.options.showBackground}
          onChange={(e) => onOptions({ showBackground: e.target.checked })}
        />
        Fill zone background
      </label>

      <h2>Mock telemetry</h2>
      <p className="muted small">Preview only — not live ELRS.</p>
      <div className="mock-list">
        {[...usedSources].sort().map((src) => {
          const preset = TELEMETRY_PRESETS.find((p) => p.source === src)
          const val = project.mockTelemetry[src] ?? preset?.defaultValue ?? 0
          return (
            <Field key={src} label={src}>
              <input
                type="number"
                step="any"
                value={typeof val === 'number' ? val : Number(val) || 0}
                onChange={(e) => onMock(src, Number(e.target.value))}
              />
            </Field>
          )
        })}
        {usedSources.size === 0 ? <p className="muted small">Add a data module to edit mocks.</p> : null}
      </div>

      <h2>Selected</h2>
      {!selected ? (
        <p className="muted small">Select an element on the canvas.</p>
      ) : (
        <>
          <div className="btn-row">
            <button type="button" onClick={onDuplicate}>
              Duplicate
            </button>
            <button type="button" onClick={onBringForward}>
              Forward
            </button>
            <button type="button" onClick={onSendBackward}>
              Back
            </button>
            <button type="button" className="danger" onClick={onDelete}>
              Delete
            </button>
          </div>
          <Field label="Name">
            <input
              value={selected.name}
              onChange={(e) => onUpdateElement(selected.id, { name: e.target.value })}
            />
          </Field>
          <div className="field-row">
            {(['x', 'y', 'w', 'h'] as const).map((k) => (
              <Field key={k} label={k.toUpperCase()}>
                <input
                  type="number"
                  value={selected[k]}
                  onChange={(e) =>
                    onUpdateElement(selected.id, { [k]: Number(e.target.value) || 0 })
                  }
                />
              </Field>
            ))}
          </div>
          <ElementFields
            el={selected}
            onChange={(patch) => onUpdateElement(selected.id, patch)}
            onEditCustomCode={
              selected.type === 'custom' && onEditCustomCode
                ? () => onEditCustomCode(selected.id)
                : undefined
            }
          />
        </>
      )}

      <button
        type="button"
        className="linkish"
        onClick={() => {
          const zone = resolveZone(project.radioProfileId, 'fullscreen')
          onZone(zone, 'fullscreen')
        }}
      >
        Reset zone to full screen
      </button>
    </aside>
  )
}

function ElementFields({
  el,
  onChange,
  onEditCustomCode,
}: {
  el: WidgetElement
  onChange: (patch: Partial<WidgetElement>) => void
  onEditCustomCode?: () => void
}) {
  const colorField = (key: string, value: string) => (
    <Field label={key}>
      <input
        type="color"
        value={value}
        onChange={(e) => onChange({ [key]: e.target.value } as Partial<WidgetElement>)}
      />
    </Field>
  )

  switch (el.type) {
    case 'text':
      return (
        <>
          <Field label="Text">
            <input value={el.text} onChange={(e) => onChange({ text: e.target.value })} />
          </Field>
          {colorField('color', el.color)}
          <FontAlignFields el={el} onChange={onChange} />
        </>
      )
    case 'rect':
      return (
        <>
          {colorField('fill', el.fill)}
          {colorField('stroke', el.stroke)}
          <Field label="Stroke width">
            <input
              type="number"
              value={el.strokeWidth}
              onChange={(e) => onChange({ strokeWidth: Number(e.target.value) || 0 })}
            />
          </Field>
          <label className="check">
            <input
              type="checkbox"
              checked={el.filled}
              onChange={(e) => onChange({ filled: e.target.checked })}
            />
            Filled
          </label>
        </>
      )
    case 'line':
      return (
        <>
          {colorField('color', el.color)}
          <Field label="Thickness">
            <input
              type="number"
              value={el.strokeWidth}
              onChange={(e) => onChange({ strokeWidth: Number(e.target.value) || 1 })}
            />
          </Field>
        </>
      )
    case 'image':
      return (
        <>
          <Field label="SD path">
            <input value={el.path} onChange={(e) => onChange({ path: e.target.value })} />
          </Field>
          <Field label="Placeholder">
            <input value={el.label} onChange={(e) => onChange({ label: e.target.value })} />
          </Field>
        </>
      )
    case 'telemetry':
      return (
        <>
          <SourceFields
            source={el.source}
            onSource={(source) => {
              const p = TELEMETRY_PRESETS.find((x) => x.source === source)
              onChange({
                source,
                units: p?.units ?? el.units,
                decimals: p?.decimals ?? el.decimals,
                label: p?.name ?? el.label,
              })
            }}
          />
          <Field label="Label">
            <input value={el.label} onChange={(e) => onChange({ label: e.target.value })} />
          </Field>
          <Field label="Units">
            <input value={el.units} onChange={(e) => onChange({ units: e.target.value })} />
          </Field>
          <Field label="Decimals">
            <input
              type="number"
              min={0}
              max={3}
              value={el.decimals}
              onChange={(e) => onChange({ decimals: Number(e.target.value) || 0 })}
            />
          </Field>
          <Field label="Warn below">
            <input
              type="number"
              value={el.warnBelow ?? ''}
              placeholder="optional"
              onChange={(e) =>
                onChange({
                  warnBelow: e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
            />
          </Field>
          {colorField('color', el.color)}
          {colorField('warnColor', el.warnColor)}
          <FontAlignFields el={el} onChange={onChange} />
          <label className="check">
            <input
              type="checkbox"
              checked={el.showLabel}
              onChange={(e) => onChange({ showLabel: e.target.checked })}
            />
            Show label
          </label>
        </>
      )
    case 'elrsLink':
      return (
        <>
          <Field label="Metric">
            <select
              value={el.metric}
              onChange={(e) => {
                const metric = e.target.value as typeof el.metric
                const p = TELEMETRY_PRESETS.find((x) => x.source === metric)
                onChange({
                  metric,
                  units: p?.units ?? el.units,
                  decimals: p?.decimals ?? el.decimals,
                  label: p?.name ?? el.label,
                })
              }}
            >
              {['1RSS', '2RSS', 'RQly', 'RSNR', 'RFMD', 'TPWR'].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Label">
            <input value={el.label} onChange={(e) => onChange({ label: e.target.value })} />
          </Field>
          <Field label="Units">
            <input value={el.units} onChange={(e) => onChange({ units: e.target.value })} />
          </Field>
          {colorField('color', el.color)}
          <FontAlignFields el={el} onChange={onChange} />
          <label className="check">
            <input
              type="checkbox"
              checked={el.showLabel}
              onChange={(e) => onChange({ showLabel: e.target.checked })}
            />
            Show label
          </label>
        </>
      )
    case 'timer':
      return (
        <>
          <Field label="Timer">
            <select
              value={el.timerIndex}
              onChange={(e) =>
                onChange({
                  timerIndex: Number(e.target.value),
                  label: `Tmr${Number(e.target.value) + 1}`,
                })
              }
            >
              <option value={0}>Timer 1</option>
              <option value={1}>Timer 2</option>
              <option value={2}>Timer 3</option>
            </select>
          </Field>
          <Field label="Label">
            <input value={el.label} onChange={(e) => onChange({ label: e.target.value })} />
          </Field>
          {colorField('color', el.color)}
          <FontAlignFields el={el} onChange={onChange} />
        </>
      )
    case 'hbar':
    case 'vbar':
    case 'gauge':
      return (
        <>
          <SourceFields source={el.source} onSource={(source) => onChange({ source })} />
          <Field label="Label">
            <input value={el.label} onChange={(e) => onChange({ label: e.target.value })} />
          </Field>
          <div className="field-row">
            <Field label="Min">
              <input
                type="number"
                value={el.min}
                onChange={(e) => onChange({ min: Number(e.target.value) })}
              />
            </Field>
            <Field label="Max">
              <input
                type="number"
                value={el.max}
                onChange={(e) => onChange({ max: Number(e.target.value) })}
              />
            </Field>
          </div>
          {colorField('color', el.color)}
          {colorField('background', el.background)}
          {'showValue' in el ? (
            <label className="check">
              <input
                type="checkbox"
                checked={el.showValue}
                onChange={(e) => onChange({ showValue: e.target.checked })}
              />
              Show value
            </label>
          ) : null}
          {'showLabel' in el ? (
            <label className="check">
              <input
                type="checkbox"
                checked={el.showLabel}
                onChange={(e) => onChange({ showLabel: e.target.checked })}
              />
              Show label
            </label>
          ) : null}
        </>
      )
    case 'custom':
      return (
        <>
          <Field label="Preview label">
            <input value={el.label} onChange={(e) => onChange({ label: e.target.value })} />
          </Field>
          <Field label="Extra sources">
            <textarea
              className="code-input compact"
              rows={2}
              value={el.sources}
              placeholder="RxBt, RQly"
              onChange={(e) => onChange({ sources: e.target.value })}
            />
          </Field>
          <p className="muted small">
            {el.code.trim() || el.createCode.trim()
              ? 'Custom Lua configured.'
              : 'No Lua yet — open the editor to add code.'}
          </p>
          {onEditCustomCode ? (
            <button type="button" className="primary" onClick={onEditCustomCode}>
              Edit custom Lua…
            </button>
          ) : null}
        </>
      )
    default:
      return null
  }
}

function SourceFields({
  source,
  onSource,
}: {
  source: string
  onSource: (source: string) => void
}) {
  return (
    <>
      <Field label="Sensor preset">
        <select value={source} onChange={(e) => onSource(e.target.value)}>
          {TELEMETRY_PRESETS.map((p) => (
            <option key={p.id} value={p.source}>
              {p.name} ({p.source})
            </option>
          ))}
          {!TELEMETRY_PRESETS.some((p) => p.source === source) ? (
            <option value={source}>{source} (custom)</option>
          ) : null}
        </select>
      </Field>
      <Field label="Custom source">
        <input value={source} onChange={(e) => onSource(e.target.value)} />
      </Field>
    </>
  )
}

function FontAlignFields({
  el,
  onChange,
}: {
  el: Extract<WidgetElement, { font: string; align: string; bold: boolean }>
  onChange: (patch: Partial<WidgetElement>) => void
}) {
  return (
    <>
      <Field label="Font">
        <select value={el.font} onChange={(e) => onChange({ font: e.target.value as typeof el.font })}>
          <option value="SMLSIZE">Small</option>
          <option value="NORMAL">Normal</option>
          <option value="MIDSIZE">Medium</option>
          <option value="DBLSIZE">Double</option>
        </select>
      </Field>
      <Field label="Align">
        <select
          value={el.align}
          onChange={(e) => onChange({ align: e.target.value as typeof el.align })}
        >
          <option value="LEFT">Left</option>
          <option value="CENTER">Center</option>
          <option value="RIGHT">Right</option>
        </select>
      </Field>
      <label className="check">
        <input
          type="checkbox"
          checked={el.bold}
          onChange={(e) => onChange({ bold: e.target.checked })}
        />
        Bold
      </label>
    </>
  )
}
