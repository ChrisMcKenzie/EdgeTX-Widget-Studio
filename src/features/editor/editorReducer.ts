import type { ModuleType, WidgetElement, WidgetProject } from '../../types/project'
import { getModule } from '../../modules/registry'
import { resolveZone } from './profiles'
import {
  clampElementToZone,
  cloneProject,
  createEmptyProject,
  createId,
  sanitizeDisplayName,
  sanitizeFolderName,
  snap,
} from './projectFactory'

export const GRID_SIZE = 4
export const MAX_HISTORY = 50

export interface EditorState {
  project: WidgetProject
  selectedId: string | null
  past: WidgetProject[]
  future: WidgetProject[]
  dirty: boolean
}

export type EditorAction =
  | { type: 'LOAD'; project: WidgetProject }
  | { type: 'NEW' }
  | { type: 'SET_META'; patch: Partial<Pick<WidgetProject, 'name' | 'folderName' | 'displayName'>> }
  | { type: 'SET_PROFILE'; radioProfileId: string; zonePresetId?: string }
  | { type: 'SET_ZONE'; zone: WidgetProject['zone']; zonePresetId?: string }
  | { type: 'SET_OPTIONS'; options: Partial<WidgetProject['options']> }
  | { type: 'SET_MOCK'; source: string; value: number | string }
  | { type: 'ADD_ELEMENT'; moduleType: ModuleType; x?: number; y?: number }
  | { type: 'UPDATE_ELEMENT'; id: string; patch: Partial<WidgetElement> }
  | { type: 'MOVE_ELEMENT'; id: string; x: number; y: number }
  | { type: 'RESIZE_ELEMENT'; id: string; w: number; h: number; x?: number; y?: number }
  | { type: 'DELETE_ELEMENT'; id?: string }
  | { type: 'DUPLICATE_ELEMENT'; id?: string }
  | { type: 'SELECT'; id: string | null }
  | { type: 'BRING_FORWARD'; id?: string }
  | { type: 'SEND_BACKWARD'; id?: string }
  | { type: 'UNDO' }
  | { type: 'REDO' }

function pushHistory(state: EditorState, nextProject: WidgetProject): EditorState {
  const past = [...state.past, cloneProject(state.project)].slice(-MAX_HISTORY)
  return {
    ...state,
    project: { ...nextProject, updatedAt: new Date().toISOString() },
    past,
    future: [],
    dirty: true,
  }
}

function mapElement(
  elements: WidgetElement[],
  id: string,
  fn: (el: WidgetElement) => WidgetElement,
): WidgetElement[] {
  return elements.map((el) => (el.id === id ? fn(el) : el))
}

function nextZ(elements: WidgetElement[]): number {
  return elements.reduce((m, el) => Math.max(m, el.zIndex), 0) + 1
}

export function createInitialState(project?: WidgetProject): EditorState {
  return {
    project: project ?? createEmptyProject(),
    selectedId: null,
    past: [],
    future: [],
    dirty: false,
  }
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'LOAD':
      return {
        project: cloneProject(action.project),
        selectedId: null,
        past: [],
        future: [],
        dirty: false,
      }
    case 'NEW':
      return createInitialState(createEmptyProject())
    case 'SET_META': {
      const patch = { ...action.patch }
      if (patch.folderName !== undefined) patch.folderName = sanitizeFolderName(patch.folderName)
      if (patch.displayName !== undefined) patch.displayName = sanitizeDisplayName(patch.displayName)
      return pushHistory(state, { ...state.project, ...patch })
    }
    case 'SET_PROFILE': {
      const radioProfileId = action.radioProfileId
      const zonePresetId = action.zonePresetId ?? state.project.zonePresetId
      const zone = resolveZone(radioProfileId, zonePresetId, state.project.zone)
      const elements = state.project.elements.map((el) => ({
        ...el,
        ...clampElementToZone(el, zone),
      }))
      return pushHistory(state, {
        ...state.project,
        radioProfileId,
        zonePresetId,
        zone,
        elements,
      })
    }
    case 'SET_ZONE': {
      const zone = action.zone
      const elements = state.project.elements.map((el) => ({
        ...el,
        ...clampElementToZone(el, zone),
      }))
      return pushHistory(state, {
        ...state.project,
        zone,
        zonePresetId: action.zonePresetId ?? 'custom',
        elements,
      })
    }
    case 'SET_OPTIONS':
      return pushHistory(state, {
        ...state.project,
        options: { ...state.project.options, ...action.options },
      })
    case 'SET_MOCK':
      return {
        ...state,
        project: {
          ...state.project,
          mockTelemetry: {
            ...state.project.mockTelemetry,
            [action.source]: action.value,
          },
          updatedAt: new Date().toISOString(),
        },
        dirty: true,
      }
    case 'ADD_ELEMENT': {
      const mod = getModule(action.moduleType)
      const x = snap(action.x ?? 8, GRID_SIZE)
      const y = snap(action.y ?? 8, GRID_SIZE)
      const el = mod.create(createId(), nextZ(state.project.elements), x, y)
      const clamped = { ...el, ...clampElementToZone(el, state.project.zone) }
      return {
        ...pushHistory(state, {
          ...state.project,
          elements: [...state.project.elements, clamped],
        }),
        selectedId: clamped.id,
      }
    }
    case 'UPDATE_ELEMENT': {
      const elements = mapElement(state.project.elements, action.id, (el) => {
        const next = { ...el, ...action.patch, id: el.id, type: el.type } as WidgetElement
        return { ...next, ...clampElementToZone(next, state.project.zone) }
      })
      return pushHistory(state, { ...state.project, elements })
    }
    case 'MOVE_ELEMENT': {
      const elements = mapElement(state.project.elements, action.id, (el) => ({
        ...el,
        ...clampElementToZone(
          { ...el, x: snap(action.x, GRID_SIZE), y: snap(action.y, GRID_SIZE) },
          state.project.zone,
        ),
      }))
      return pushHistory(state, { ...state.project, elements })
    }
    case 'RESIZE_ELEMENT': {
      const elements = mapElement(state.project.elements, action.id, (el) => ({
        ...el,
        ...clampElementToZone(
          {
            x: snap(action.x ?? el.x, GRID_SIZE),
            y: snap(action.y ?? el.y, GRID_SIZE),
            w: snap(action.w, GRID_SIZE),
            h: snap(action.h, GRID_SIZE),
          },
          state.project.zone,
        ),
      }))
      return pushHistory(state, { ...state.project, elements })
    }
    case 'DELETE_ELEMENT': {
      const id = action.id ?? state.selectedId
      if (!id) return state
      return {
        ...pushHistory(state, {
          ...state.project,
          elements: state.project.elements.filter((el) => el.id !== id),
        }),
        selectedId: state.selectedId === id ? null : state.selectedId,
      }
    }
    case 'DUPLICATE_ELEMENT': {
      const id = action.id ?? state.selectedId
      const src = state.project.elements.find((el) => el.id === id)
      if (!src) return state
      const copy = {
        ...structuredClone(src),
        id: createId(),
        name: `${src.name} copy`,
        x: src.x + GRID_SIZE * 2,
        y: src.y + GRID_SIZE * 2,
        zIndex: nextZ(state.project.elements),
      }
      const clamped = { ...copy, ...clampElementToZone(copy, state.project.zone) }
      return {
        ...pushHistory(state, {
          ...state.project,
          elements: [...state.project.elements, clamped],
        }),
        selectedId: clamped.id,
      }
    }
    case 'SELECT':
      return { ...state, selectedId: action.id }
    case 'BRING_FORWARD': {
      const id = action.id ?? state.selectedId
      if (!id) return state
      const maxZ = nextZ(state.project.elements)
      const elements = mapElement(state.project.elements, id, (el) => ({
        ...el,
        zIndex: Math.min(maxZ, el.zIndex + 1),
      }))
      return pushHistory(state, { ...state.project, elements })
    }
    case 'SEND_BACKWARD': {
      const id = action.id ?? state.selectedId
      if (!id) return state
      const elements = mapElement(state.project.elements, id, (el) => ({
        ...el,
        zIndex: Math.max(0, el.zIndex - 1),
      }))
      return pushHistory(state, { ...state.project, elements })
    }
    case 'UNDO': {
      if (state.past.length === 0) return state
      const previous = state.past[state.past.length - 1]
      return {
        project: previous,
        selectedId: state.selectedId,
        past: state.past.slice(0, -1),
        future: [cloneProject(state.project), ...state.future],
        dirty: true,
      }
    }
    case 'REDO': {
      if (state.future.length === 0) return state
      const [next, ...rest] = state.future
      return {
        project: next,
        selectedId: state.selectedId,
        past: [...state.past, cloneProject(state.project)],
        future: rest,
        dirty: true,
      }
    }
    default:
      return state
  }
}
