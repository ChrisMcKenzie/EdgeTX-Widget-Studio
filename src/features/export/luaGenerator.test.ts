import { describe, expect, it } from 'vitest'
import { createEmptyProject, createId } from '../editor/projectFactory'
import { getModule } from '../../modules/registry'
import {
  generateLua,
  luaEscape,
  validateProject,
  colorToLua,
} from './luaGenerator'
import { buildExportFiles, buildZipBytes } from './zipExport'
import { formatTelemetryValue, formatTimerSeconds } from '../../modules/telemetryPresets'
import { createElrsLinkSample } from '../../samples/projects'
import type { TelemetryElement } from '../../types/project'

describe('luaEscape', () => {
  it('escapes quotes and backslashes', () => {
    expect(luaEscape('a"b\\c')).toBe('a\\"b\\\\c')
  })
})

describe('validateProject', () => {
  it('flags invalid folder names', () => {
    const p = createEmptyProject({ folderName: 'TOOLONGNAME', displayName: 'Ok' })
    const issues = validateProject(p)
    expect(issues.some((i) => i.level === 'error')).toBe(true)
  })

  it('accepts a valid sample', () => {
    const p = createElrsLinkSample()
    const issues = validateProject(p)
    expect(issues.filter((i) => i.level === 'error')).toHaveLength(0)
  })
})

describe('generateLua', () => {
  it('emits required widget contract and cached field ids', () => {
    const p = createEmptyProject({
      folderName: 'TESTWGT',
      displayName: 'TestWgt',
    })
    const telem = getModule('telemetry').create(createId(), 1, 4, 4) as TelemetryElement
    p.elements.push({ ...telem, source: 'RQly', label: 'LQ' })
    const lua = generateLua(p)
    expect(lua).toContain('local function create(zone, opts)')
    expect(lua).toContain('local function refresh(widget, event, touchState)')
    expect(lua).toContain('getFieldInfo(source)')
    expect(lua).toContain('resolveField("RQly")')
    expect(lua).toContain('getValue(id)')
    expect(lua).toContain('return {')
    expect(lua).toContain('name = name')
    expect(lua).toContain('create = create')
    expect(lua).toContain('refresh = refresh')
  })

  it('is deterministic for the same project', () => {
    const p = createElrsLinkSample()
    expect(generateLua(p)).toBe(generateLua(p))
  })

  it('maps colors to lcd.RGB', () => {
    expect(colorToLua('#22c55e')).toBe('lcd.RGB(34,197,94)')
  })
})

describe('zip export', () => {
  it('uses SD-card paths under WIDGETS/<folder>/main.lua', () => {
    const p = createElrsLinkSample()
    const files = buildExportFiles(p)
    expect(files.map((f) => f.path)).toContain(`WIDGETS/${p.folderName}/main.lua`)
    expect(files.map((f) => f.path)).toContain(`${p.folderName}.project.json`)
    const bytes = buildZipBytes(p)
    expect(bytes.byteLength).toBeGreaterThan(100)
  })
})

describe('telemetry formatting', () => {
  it('formats numbers and timers', () => {
    expect(formatTelemetryValue(12.34, 1, 'V')).toBe('12.3V')
    expect(formatTelemetryValue(undefined, 0, '')).toBe('--')
    expect(formatTimerSeconds(185)).toBe('3:05')
  })
})
