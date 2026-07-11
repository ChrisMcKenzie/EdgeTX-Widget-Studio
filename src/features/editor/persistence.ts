import { STORAGE_KEY, type WidgetProject } from '../../types/project'
import { createEmptyProject } from './projectFactory'

export function saveDraft(project: WidgetProject): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project))
  } catch {
    // ignore quota / private mode
  }
}

export function loadDraft(): WidgetProject | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as WidgetProject
    if (parsed?.version !== 1 || !Array.isArray(parsed.elements)) return null
    return parsed
  } catch {
    return null
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

export function exportProjectJson(project: WidgetProject): string {
  return JSON.stringify(project, null, 2)
}

export function parseProjectJson(text: string): WidgetProject {
  const parsed = JSON.parse(text) as WidgetProject
  if (parsed?.version !== 1 || !Array.isArray(parsed.elements)) {
    throw new Error('Invalid project file: expected version 1 WidgetProject')
  }
  return {
    ...createEmptyProject(),
    ...parsed,
    options: { ...createEmptyProject().options, ...parsed.options },
    mockTelemetry: { ...createEmptyProject().mockTelemetry, ...parsed.mockTelemetry },
  }
}

export function downloadText(filename: string, content: string, mime = 'application/json'): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
