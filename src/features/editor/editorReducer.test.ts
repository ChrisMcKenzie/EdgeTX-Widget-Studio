import { describe, expect, it } from 'vitest'
import { createInitialState, editorReducer } from './editorReducer'
import { createEmptyProject } from './projectFactory'

describe('editorReducer', () => {
  it('adds, selects, and deletes elements with history', () => {
    let state = createInitialState(createEmptyProject())
    state = editorReducer(state, { type: 'ADD_ELEMENT', moduleType: 'text', x: 10, y: 12 })
    expect(state.project.elements).toHaveLength(1)
    expect(state.selectedId).toBe(state.project.elements[0].id)
    expect(state.past).toHaveLength(1)

    const id = state.selectedId!
    state = editorReducer(state, { type: 'MOVE_ELEMENT', id, x: 20, y: 24 })
    expect(state.project.elements[0].x).toBe(20)
    expect(state.project.elements[0].y).toBe(24)

    state = editorReducer(state, { type: 'UNDO' })
    expect(state.project.elements[0].x).toBe(12)

    state = editorReducer(state, { type: 'REDO' })
    expect(state.project.elements[0].x).toBe(20)

    state = editorReducer(state, { type: 'DELETE_ELEMENT', id })
    expect(state.project.elements).toHaveLength(0)
    expect(state.selectedId).toBeNull()
  })

  it('duplicates an element with a new id', () => {
    let state = createInitialState(createEmptyProject())
    state = editorReducer(state, { type: 'ADD_ELEMENT', moduleType: 'rect' })
    const id = state.selectedId!
    state = editorReducer(state, { type: 'DUPLICATE_ELEMENT', id })
    expect(state.project.elements).toHaveLength(2)
    expect(state.project.elements[0].id).not.toBe(state.project.elements[1].id)
  })

  it('sanitizes folder and display names', () => {
    let state = createInitialState(createEmptyProject())
    state = editorReducer(state, {
      type: 'SET_META',
      patch: { folderName: 'too-long-name!!!', displayName: 'ThisNameIsWayTooLong' },
    })
    expect(state.project.folderName.length).toBeLessThanOrEqual(8)
    expect(state.project.displayName.length).toBeLessThanOrEqual(10)
  })
})
