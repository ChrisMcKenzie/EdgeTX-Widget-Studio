import { describe, expect, it } from 'vitest'
import { createEmptyProject, createId } from '../editor/projectFactory'
import { getModule } from '../../modules/registry'
import {
  generateLua,
  luaEscape,
  validateProject,
  colorToLua,
  parseCustomSources,
  indentLua,
} from './luaGenerator'
import { buildExportFiles, buildZipBytes } from './zipExport'
import { formatTelemetryValue, formatTimerSeconds } from '../../modules/telemetryPresets'
import { createElrsLinkSample } from '../../samples/projects'
import type { CustomElement, TelemetryElement } from '../../types/project'

describe('luaEscape', () => {
  it('escapes quotes and backslashes', () => {
    expect(luaEscape('a"b\\c')).toBe('a\\"b\\\\c')
  })
})

describe('parseCustomSources', () => {
  it('splits comma and whitespace lists uniquely', () => {
    expect(parseCustomSources('RxBt, RQly\nRxBt')).toEqual(['RxBt', 'RQly'])
  })
})

describe('indentLua', () => {
  it('indents non-empty lines', () => {
    expect(indentLua('local a = 1\n\nreturn a', '  ')).toEqual([
      '  local a = 1',
      '',
      '  return a',
    ])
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

  it('warns when custom lua has no code', () => {
    const p = createEmptyProject({ folderName: 'CUST', displayName: 'Custom' })
    const custom = getModule('custom').create(createId(), 1, 4, 4) as CustomElement
    p.elements.push({ ...custom, code: '', createCode: '' })
    const issues = validateProject(p)
    expect(issues.some((i) => i.message.includes('no code'))).toBe(true)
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

  it('injects custom create/refresh code and extra sources', () => {
    const p = createEmptyProject({
      folderName: 'CUSTOM',
      displayName: 'Custom',
    })
    const custom = getModule('custom').create(createId(), 1, 8, 12) as CustomElement
    p.elements.push({
      ...custom,
      sources: 'RxBt, Special',
      createCode: 'widget.tick = 0',
      code: 'lcd.drawText(zx+ox, zy+oy, "Hi", SMLSIZE+WHITE)',
    })
    const lua = generateLua(p)
    expect(lua).toContain('resolveField("RxBt")')
    expect(lua).toContain('resolveField("Special")')
    expect(lua).toContain('widget.tick = 0')
    expect(lua).toContain('local ox, oy, ow, oh = 8, 12, 120, 48')
    expect(lua).toContain('lcd.drawText(zx+ox, zy+oy, "Hi", SMLSIZE+WHITE)')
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
