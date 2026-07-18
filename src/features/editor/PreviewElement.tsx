import type { CSSProperties, ReactNode } from 'react'
import type { WidgetElement, WidgetProject } from '../../types/project'
import { formatTelemetryValue, formatTimerSeconds } from '../../modules/telemetryPresets'

function fontSizePx(font: string): number {
  switch (font) {
    case 'SMLSIZE':
      return 10
    case 'MIDSIZE':
      return 16
    case 'DBLSIZE':
      return 22
    default:
      return 13
  }
}

function alignCss(align: string): CSSProperties['textAlign'] {
  if (align === 'CENTER') return 'center'
  if (align === 'RIGHT') return 'right'
  return 'left'
}

function readMock(project: WidgetProject, source: string): number | string | undefined {
  return project.mockTelemetry[source]
}

function asNumber(value: number | string | undefined): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))) {
    return Number(value)
  }
  return undefined
}

export function PreviewElement({
  el,
  project,
  selected,
  onSelect,
}: {
  el: WidgetElement
  project: WidgetProject
  selected: boolean
  onSelect: (id: string) => void
}) {
  const style: CSSProperties = {
    position: 'absolute',
    left: el.x,
    top: el.y,
    width: el.w,
    height: el.h,
    boxSizing: 'border-box',
    outline: selected ? '1px solid #38bdf8' : '1px solid transparent',
    cursor: 'move',
    overflow: 'hidden',
    zIndex: el.zIndex,
    userSelect: 'none',
  }

  let content: ReactNode = null

  switch (el.type) {
    case 'text':
      content = (
        <div
          style={{
            color: el.color,
            fontSize: fontSizePx(el.font),
            fontWeight: el.bold ? 700 : 400,
            textAlign: alignCss(el.align),
            width: '100%',
            lineHeight: 1.2,
          }}
        >
          {el.text}
        </div>
      )
      break
    case 'rect':
      content = (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: el.filled ? el.fill : 'transparent',
            border: el.strokeWidth > 0 ? `${el.strokeWidth}px solid ${el.stroke}` : undefined,
            boxSizing: 'border-box',
          }}
        />
      )
      break
    case 'line':
      content = (
        <div
          style={{
            width: '100%',
            height: Math.max(1, el.strokeWidth),
            marginTop: Math.max(0, Math.floor((el.h - el.strokeWidth) / 2)),
            background: el.color,
          }}
        />
      )
      break
    case 'image':
      content = (
        <div
          className="preview-image-placeholder"
          title={el.path}
          style={{ width: '100%', height: '100%' }}
        >
          {el.label || 'IMG'}
        </div>
      )
      break
    case 'telemetry':
    case 'elrsLink': {
      const source = el.type === 'elrsLink' ? el.metric : el.source
      const raw = readMock(project, source)
      const num = asNumber(raw)
      let color = el.color
      if (el.type === 'telemetry' && el.warnBelow !== undefined && num !== undefined && num < el.warnBelow) {
        color = el.warnColor
      }
      content = (
        <div style={{ width: '100%', textAlign: alignCss(el.align), color, lineHeight: 1.15 }}>
          {el.showLabel && el.label ? (
            <div style={{ fontSize: 10, opacity: 0.85 }}>{el.label}</div>
          ) : null}
          <div style={{ fontSize: fontSizePx(el.font), fontWeight: el.bold ? 700 : 400 }}>
            {formatTelemetryValue(raw, el.decimals, el.units)}
          </div>
        </div>
      )
      break
    }
    case 'timer': {
      const source = `Tmr${el.timerIndex + 1}`
      const raw = asNumber(readMock(project, source)) ?? 0
      content = (
        <div style={{ width: '100%', textAlign: alignCss(el.align), color: el.color, lineHeight: 1.15 }}>
          {el.showLabel && el.label ? (
            <div style={{ fontSize: 10, opacity: 0.85 }}>{el.label}</div>
          ) : null}
          <div style={{ fontSize: fontSizePx(el.font), fontWeight: el.bold ? 700 : 400 }}>
            {formatTimerSeconds(raw)}
          </div>
        </div>
      )
      break
    }
    case 'hbar':
    case 'vbar': {
      const num = asNumber(readMock(project, el.source)) ?? el.min
      const span = el.max - el.min || 1
      const pct = Math.max(0, Math.min(1, (num - el.min) / span))
      if (el.type === 'hbar') {
        content = (
          <div style={{ width: '100%', height: '100%', background: el.background, position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: `${pct * 100}%`,
                background: el.color,
              }}
            />
            <div
              style={{
                position: 'relative',
                display: 'flex',
                justifyContent: 'space-between',
                padding: '2px 4px',
                color: '#fff',
                fontSize: 10,
              }}
            >
              <span>{el.showLabel ? el.label : ''}</span>
              <span>{el.showValue ? Math.round(num) : ''}</span>
            </div>
          </div>
        )
      } else {
        content = (
          <div style={{ width: '100%', height: '100%', background: el.background, position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: `${pct * 100}%`,
                background: el.color,
              }}
            />
            {el.showLabel ? (
              <div
                style={{
                  position: 'absolute',
                  bottom: -14,
                  left: 0,
                  right: 0,
                  textAlign: 'center',
                  color: '#fff',
                  fontSize: 9,
                }}
              >
                {el.label}
              </div>
            ) : null}
          </div>
        )
      }
      break
    }
    case 'gauge': {
      const num = asNumber(readMock(project, el.source)) ?? el.min
      const span = el.max - el.min || 1
      const pct = Math.max(0, Math.min(1, (num - el.min) / span))
      content = (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: el.background,
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${pct * 100}%`,
              background: el.color,
              opacity: 0.85,
            }}
          />
          <div style={{ position: 'relative', fontSize: 10 }}>{el.label}</div>
          {el.showValue ? (
            <div style={{ position: 'relative', fontSize: 12, fontWeight: 700 }}>{Math.round(num)}</div>
          ) : null}
        </div>
      )
      break
    }
    case 'custom':
      content = (
        <div className="preview-custom" title="Custom Lua (runs on radio)">
          <strong>{el.label || 'Custom Lua'}</strong>
          <span>{el.code.trim() ? 'Lua snippet' : 'Empty — edit code'}</span>
        </div>
      )
      break
    default:
      content = null
  }

  return (
    <div
      className={`preview-el${selected ? ' selected' : ''}`}
      style={style}
      onMouseDown={(e) => {
        e.stopPropagation()
        onSelect(el.id)
      }}
      data-id={el.id}
    >
      {content}
    </div>
  )
}
