import { useCallback, useRef, useState } from 'react'
import type { ModuleType, WidgetElement, WidgetProject } from '../../types/project'
import { getProfile } from './profiles'
import { PreviewElement } from './PreviewElement'
import { GRID_SIZE } from './editorReducer'

interface Props {
  project: WidgetProject
  selectedId: string | null
  onSelect: (id: string | null) => void
  onMove: (id: string, x: number, y: number) => void
  onResize: (id: string, w: number, h: number, x?: number, y?: number) => void
  onDropModule: (type: ModuleType, x: number, y: number) => void
}

type DragMode = 'move' | 'resize'

export function Canvas({ project, selectedId, onSelect, onMove, onResize, onDropModule }: Props) {
  const profile = getProfile(project.radioProfileId)
  const stageRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1.25)
  const drag = useRef<{
    mode: DragMode
    id: string
    startX: number
    startY: number
    orig: WidgetElement
  } | null>(null)

  const zoneStyle = {
    width: project.zone.w,
    height: project.zone.h,
    background: project.options.showBackground ? project.options.backgroundColor : 'transparent',
  }

  const toLocal = useCallback((clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: (clientX - rect.left) / scale,
      y: (clientY - rect.top) / scale,
    }
  }, [scale])

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!drag.current) return
      const { mode, id, startX, startY, orig } = drag.current
      const dx = (e.clientX - startX) / scale
      const dy = (e.clientY - startY) / scale
      if (mode === 'move') {
        onMove(id, orig.x + dx, orig.y + dy)
      } else {
        onResize(id, Math.max(GRID_SIZE, orig.w + dx), Math.max(GRID_SIZE, orig.h + dy))
      }
    },
    [onMove, onResize, scale],
  )

  const endDrag = useCallback(() => {
    drag.current = null
  }, [])

  const startMove = (id: string, e: React.PointerEvent) => {
    const el = project.elements.find((x) => x.id === id)
    if (!el || el.locked) return
    drag.current = {
      mode: 'move',
      id,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...el },
    }
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
  }

  const sorted = [...project.elements].sort((a, b) => a.zIndex - b.zIndex)

  return (
    <div className="canvas-wrap">
      <div className="canvas-toolbar">
        <span className="muted">
          Radio {profile.width}×{profile.height} · Zone {project.zone.w}×{project.zone.h}
        </span>
        <label>
          Zoom
          <input
            type="range"
            min={0.75}
            max={2.5}
            step={0.05}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="canvas-scroll">
        <div
          className="radio-bezel"
          style={{ width: profile.width * scale + 24, height: profile.height * scale + 24 }}
        >
          <div
            className="radio-screen"
            style={{
              width: profile.width * scale,
              height: profile.height * scale,
            }}
          >
            <div
              className="radio-screen-inner"
              style={{
                width: profile.width,
                height: profile.height,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            >
              <div className="screen-chrome">EdgeTX preview (simulated)</div>
              <div
                ref={stageRef}
                className="widget-zone"
                style={{
                  ...zoneStyle,
                  left: 0,
                  top: 28,
                }}
                onMouseDown={() => onSelect(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const type = e.dataTransfer.getData('application/x-edgetx-module') as ModuleType
                  if (!type) return
                  const local = toLocal(e.clientX, e.clientY)
                  onDropModule(type, local.x, local.y)
                }}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                <div className="grid-overlay" />
                {sorted.map((el) => (
                  <div
                    key={el.id}
                    onPointerDown={(e) => {
                      onSelect(el.id)
                      startMove(el.id, e)
                    }}
                  >
                    <PreviewElement
                      el={el}
                      project={project}
                      selected={el.id === selectedId}
                      onSelect={onSelect}
                    />
                    {el.id === selectedId ? (
                      <div
                        className="resize-handle"
                        style={{ left: el.x + el.w - 6, top: el.y + el.h - 6, zIndex: 9999 }}
                        onPointerDown={(e) => {
                          e.stopPropagation()
                          drag.current = {
                            mode: 'resize',
                            id: el.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            orig: { ...el },
                          }
                          ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
                        }}
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
