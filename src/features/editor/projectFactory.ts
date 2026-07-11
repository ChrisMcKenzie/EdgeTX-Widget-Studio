import { defaultMockTelemetry } from '../../modules/telemetryPresets'
import type { WidgetProject } from '../../types/project'
import { resolveZone } from './profiles'

export function createId(prefix = 'el'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

export function sanitizeFolderName(name: string): string {
  return name
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 8)
    .toUpperCase() || 'MYWIDGET'
}

export function sanitizeDisplayName(name: string): string {
  return name.replace(/[^\x20-\x7E]/g, '').slice(0, 10) || 'MyWidget'
}

export function createEmptyProject(partial?: Partial<WidgetProject>): WidgetProject {
  const radioProfileId = partial?.radioProfileId ?? '480x272'
  const zonePresetId = partial?.zonePresetId ?? 'main-half'
  const zone = partial?.zone ?? resolveZone(radioProfileId, zonePresetId)
  const name = partial?.name ?? 'Untitled Widget'
  const now = new Date().toISOString()

  return {
    version: 1,
    id: partial?.id ?? createId('proj'),
    name,
    folderName: partial?.folderName ?? sanitizeFolderName(name),
    displayName: partial?.displayName ?? sanitizeDisplayName(name),
    radioProfileId,
    zonePresetId,
    zone,
    options: partial?.options ?? {
      backgroundColor: '#000000',
      showBackground: true,
    },
    elements: partial?.elements ?? [],
    mockTelemetry: partial?.mockTelemetry ?? defaultMockTelemetry(),
    updatedAt: partial?.updatedAt ?? now,
  }
}

export function cloneProject(project: WidgetProject): WidgetProject {
  return structuredClone(project)
}

export function snap(value: number, grid: number): number {
  if (grid <= 1) return Math.round(value)
  return Math.round(value / grid) * grid
}

export function clampElementToZone(
  el: { x: number; y: number; w: number; h: number },
  zone: { w: number; h: number },
): { x: number; y: number; w: number; h: number } {
  const w = Math.max(8, Math.min(el.w, zone.w))
  const h = Math.max(4, Math.min(el.h, zone.h))
  const x = Math.max(0, Math.min(el.x, zone.w - w))
  const y = Math.max(0, Math.min(el.y, zone.h - h))
  return { x, y, w, h }
}
