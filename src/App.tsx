import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { CustomCodeModal } from './components/CustomCodeModal'
import { Header } from './components/Header'
import { HelpModal } from './components/HelpModal'
import { LuaModal } from './components/LuaModal'
import { Canvas } from './features/editor/Canvas'
import { createInitialState, editorReducer } from './features/editor/editorReducer'
import { Inspector } from './features/editor/Inspector'
import { ModulePalette } from './features/editor/ModulePalette'
import {
  downloadText,
  exportProjectJson,
  loadDraft,
  parseProjectJson,
  saveDraft,
} from './features/editor/persistence'
import { generateLua, validateProject } from './features/export/luaGenerator'
import { downloadZip } from './features/export/zipExport'
import { SAMPLE_PROJECTS } from './samples/projects'
import type { CustomElement, ModuleType, WidgetElement } from './types/project'

export default function App() {
  const [state, dispatch] = useReducer(
    editorReducer,
    undefined,
    () => createInitialState(loadDraft() ?? undefined),
  )
  const [helpOpen, setHelpOpen] = useState(false)
  const [luaOpen, setLuaOpen] = useState(false)
  const [customCodeId, setCustomCodeId] = useState<string | null>(null)
  const [customCodeIsNew, setCustomCodeIsNew] = useState(false)
  const pendingCustomPromptRef = useRef(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const selected = useMemo(
    () => state.project.elements.find((e) => e.id === state.selectedId) ?? null,
    [state.project.elements, state.selectedId],
  )

  const customEditing = useMemo(() => {
    if (!customCodeId) return null
    const el = state.project.elements.find((e) => e.id === customCodeId)
    return el?.type === 'custom' ? el : null
  }, [state.project.elements, customCodeId])

  const issues = useMemo(() => validateProject(state.project), [state.project])
  const lua = useMemo(() => generateLua(state.project), [state.project])

  useEffect(() => {
    saveDraft(state.project)
  }, [state.project])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        dispatch({ type: 'UNDO' })
      } else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault()
        dispatch({ type: 'REDO' })
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedId) {
        const tag = (e.target as HTMLElement)?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
        e.preventDefault()
        dispatch({ type: 'DELETE_ELEMENT' })
      } else if (mod && e.key.toLowerCase() === 'd' && state.selectedId) {
        e.preventDefault()
        dispatch({ type: 'DUPLICATE_ELEMENT' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state.selectedId])

  const openCustomCode = (id: string, isNew = false) => {
    setCustomCodeId(id)
    setCustomCodeIsNew(isNew)
  }

  const addModule = (type: ModuleType, x?: number, y?: number) => {
    if (type === 'custom') pendingCustomPromptRef.current = true
    dispatch({ type: 'ADD_ELEMENT', moduleType: type, x, y })
  }

  // Prompt for Lua when a Custom Lua module is added from the palette / drop.
  useEffect(() => {
    if (!pendingCustomPromptRef.current || !state.selectedId) return
    const el = state.project.elements.find((e) => e.id === state.selectedId)
    if (el?.type !== 'custom') return
    pendingCustomPromptRef.current = false
    openCustomCode(el.id, true)
  }, [state.selectedId, state.project.elements])

  return (
    <div className="app">
      <Header
        dirty={state.dirty}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        onNew={() => {
          if (state.dirty && !confirm('Start a new widget? Unsaved canvas changes stay in local draft until overwritten.')) {
            return
          }
          dispatch({ type: 'NEW' })
        }}
        onUndo={() => dispatch({ type: 'UNDO' })}
        onRedo={() => dispatch({ type: 'REDO' })}
        onExportJson={() =>
          downloadText(`${state.project.folderName}.project.json`, exportProjectJson(state.project))
        }
        onImportJson={() => fileRef.current?.click()}
        onShowLua={() => setLuaOpen(true)}
        onDownloadZip={() => {
          const errs = validateProject(state.project)
          if (errs.some((i) => i.level === 'error')) {
            setLuaOpen(true)
            return
          }
          downloadZip(state.project)
        }}
        onHelp={() => setHelpOpen(true)}
        onSample={(id) => {
          const sample = SAMPLE_PROJECTS.find((s) => s.id === id)
          if (!sample) return
          dispatch({ type: 'LOAD', project: sample.create() })
        }}
      />

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          try {
            const text = await file.text()
            dispatch({ type: 'LOAD', project: parseProjectJson(text) })
          } catch (err) {
            alert(err instanceof Error ? err.message : 'Failed to import project')
          }
        }}
      />

      <div className="workspace">
        <ModulePalette onAdd={(type) => addModule(type)} />
        <main className="center-pane">
          <Canvas
            project={state.project}
            selectedId={state.selectedId}
            onSelect={(id) => dispatch({ type: 'SELECT', id })}
            onMove={(id, x, y) => dispatch({ type: 'MOVE_ELEMENT', id, x, y })}
            onResize={(id, w, h, x, y) => dispatch({ type: 'RESIZE_ELEMENT', id, w, h, x, y })}
            onDropModule={(type, x, y) => addModule(type, x, y)}
          />
        </main>
        <Inspector
          project={state.project}
          selected={selected}
          onMeta={(patch) => dispatch({ type: 'SET_META', patch })}
          onProfile={(radioProfileId, zonePresetId) =>
            dispatch({ type: 'SET_PROFILE', radioProfileId, zonePresetId })
          }
          onZone={(zone, zonePresetId) => dispatch({ type: 'SET_ZONE', zone, zonePresetId })}
          onOptions={(options) => dispatch({ type: 'SET_OPTIONS', options })}
          onUpdateElement={(id, patch) =>
            dispatch({ type: 'UPDATE_ELEMENT', id, patch: patch as Partial<WidgetElement> })
          }
          onMock={(source, value) => dispatch({ type: 'SET_MOCK', source, value })}
          onDelete={() => dispatch({ type: 'DELETE_ELEMENT' })}
          onDuplicate={() => dispatch({ type: 'DUPLICATE_ELEMENT' })}
          onBringForward={() => dispatch({ type: 'BRING_FORWARD' })}
          onSendBackward={() => dispatch({ type: 'SEND_BACKWARD' })}
          onEditCustomCode={(id) => openCustomCode(id, false)}
        />
      </div>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <LuaModal
        open={luaOpen}
        title={`Generated Lua — ${state.project.displayName}`}
        code={lua}
        issues={issues}
        onClose={() => setLuaOpen(false)}
        onCopy={() => void navigator.clipboard.writeText(lua)}
        onDownloadZip={() => downloadZip(state.project)}
      />
      <CustomCodeModal
        open={Boolean(customEditing)}
        element={customEditing}
        isNew={customCodeIsNew}
        onClose={() => {
          setCustomCodeId(null)
          setCustomCodeIsNew(false)
        }}
        onSave={(draft) => {
          if (!customEditing) return
          dispatch({
            type: 'UPDATE_ELEMENT',
            id: customEditing.id,
            patch: draft as Partial<CustomElement>,
          })
        }}
      />
    </div>
  )
}
