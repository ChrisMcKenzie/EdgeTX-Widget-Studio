import type {
  Align,
  FontSize,
  ModuleType,
  WidgetElement,
} from '../types/project'
import { getPreset } from './telemetryPresets'

export interface ModuleDefinition {
  type: ModuleType
  label: string
  description: string
  category: 'draw' | 'data' | 'elrs' | 'advanced'
  defaultSize: { w: number; h: number }
  create: (id: string, zIndex: number, x: number, y: number) => WidgetElement
}

export const CUSTOM_CODE_STARTER = `-- Custom refresh code
-- Locals: zx, zy, zw, zh, ox, oy, ow, oh, widget, val, event, touchState
-- Example: draw a custom sensor value
-- local v = val("RxBt")
-- lcd.drawText(zx+ox, zy+oy, v and string.format("%.1fV", v) or "--", SMLSIZE+WHITE)
`

function base(
  id: string,
  type: ModuleType,
  name: string,
  zIndex: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  return { id, type, name, x, y, w, h, zIndex }
}

export const MODULE_REGISTRY: ModuleDefinition[] = [
  {
    type: 'text',
    label: 'Text',
    description: 'Static label',
    category: 'draw',
    defaultSize: { w: 80, h: 20 },
    create: (id, z, x, y) => ({
      ...base(id, 'text', 'Text', z, x, y, 80, 20),
      type: 'text',
      text: 'Label',
      color: '#FFFFFF',
      font: 'SMLSIZE' as FontSize,
      align: 'LEFT' as Align,
      bold: false,
    }),
  },
  {
    type: 'rect',
    label: 'Rectangle',
    description: 'Filled or outlined box',
    category: 'draw',
    defaultSize: { w: 60, h: 40 },
    create: (id, z, x, y) => ({
      ...base(id, 'rect', 'Rect', z, x, y, 60, 40),
      type: 'rect',
      fill: '#1e293b',
      stroke: '#94a3b8',
      strokeWidth: 1,
      filled: true,
    }),
  },
  {
    type: 'line',
    label: 'Line',
    description: 'Horizontal divider',
    category: 'draw',
    defaultSize: { w: 100, h: 4 },
    create: (id, z, x, y) => ({
      ...base(id, 'line', 'Line', z, x, y, 100, 4),
      type: 'line',
      color: '#94a3b8',
      strokeWidth: 2,
    }),
  },
  {
    type: 'image',
    label: 'Image',
    description: 'Bitmap placeholder (path on SD)',
    category: 'draw',
    defaultSize: { w: 48, h: 48 },
    create: (id, z, x, y) => ({
      ...base(id, 'image', 'Image', z, x, y, 48, 48),
      type: 'image',
      path: 'icon.bmp',
      label: 'IMG',
    }),
  },
  {
    type: 'telemetry',
    label: 'Telemetry',
    description: 'Numeric sensor value',
    category: 'data',
    defaultSize: { w: 90, h: 36 },
    create: (id, z, x, y) => {
      const p = getPreset('RxBt')!
      return {
        ...base(id, 'telemetry', 'Telemetry', z, x, y, 90, 36),
        type: 'telemetry',
        source: p.source,
        label: p.name,
        units: p.units,
        decimals: p.decimals,
        color: '#FFFFFF',
        font: 'MIDSIZE' as FontSize,
        align: 'CENTER' as Align,
        bold: true,
        showLabel: true,
        warnColor: '#ef4444',
      }
    },
  },
  {
    type: 'hbar',
    label: 'H-Bar',
    description: 'Horizontal progress bar',
    category: 'data',
    defaultSize: { w: 120, h: 28 },
    create: (id, z, x, y) => {
      const p = getPreset('RQly')!
      return {
        ...base(id, 'hbar', 'H-Bar', z, x, y, 120, 28),
        type: 'hbar',
        source: p.source,
        label: 'LQ',
        min: p.min,
        max: p.max,
        color: '#22c55e',
        background: '#334155',
        showValue: true,
        showLabel: true,
      }
    },
  },
  {
    type: 'vbar',
    label: 'V-Bar',
    description: 'Vertical progress bar',
    category: 'data',
    defaultSize: { w: 28, h: 80 },
    create: (id, z, x, y) => {
      const p = getPreset('RxBt')!
      return {
        ...base(id, 'vbar', 'V-Bar', z, x, y, 28, 80),
        type: 'vbar',
        source: p.source,
        label: 'V',
        min: 14,
        max: 16.8,
        color: '#38bdf8',
        background: '#334155',
        showValue: false,
        showLabel: true,
      }
    },
  },
  {
    type: 'gauge',
    label: 'Gauge',
    description: 'Arc-style gauge',
    category: 'data',
    defaultSize: { w: 80, h: 70 },
    create: (id, z, x, y) => {
      const p = getPreset('RSSI')!
      return {
        ...base(id, 'gauge', 'Gauge', z, x, y, 80, 70),
        type: 'gauge',
        source: p.source,
        label: 'RSSI',
        min: p.min,
        max: p.max,
        color: '#f59e0b',
        background: '#334155',
        showValue: true,
      }
    },
  },
  {
    type: 'timer',
    label: 'Timer',
    description: 'Model timer display',
    category: 'data',
    defaultSize: { w: 90, h: 36 },
    create: (id, z, x, y) => ({
      ...base(id, 'timer', 'Timer', z, x, y, 90, 36),
      type: 'timer',
      timerIndex: 0,
      label: 'Tmr1',
      color: '#FFFFFF',
      font: 'MIDSIZE' as FontSize,
      align: 'CENTER' as Align,
      bold: true,
      showLabel: true,
    }),
  },
  {
    type: 'elrsLink',
    label: 'ELRS Link',
    description: 'ExpressLRS link statistic',
    category: 'elrs',
    defaultSize: { w: 90, h: 36 },
    create: (id, z, x, y) => ({
      ...base(id, 'elrsLink', 'ELRS', z, x, y, 90, 36),
      type: 'elrsLink',
      metric: 'RQly',
      label: 'LQ',
      units: '%',
      decimals: 0,
      color: '#22c55e',
      font: 'MIDSIZE' as FontSize,
      align: 'CENTER' as Align,
      bold: true,
      showLabel: true,
    }),
  },
  {
    type: 'custom',
    label: 'Custom Lua',
    description: 'Inject Lua for special data or features',
    category: 'advanced',
    defaultSize: { w: 120, h: 48 },
    create: (id, z, x, y) => ({
      ...base(id, 'custom', 'Custom', z, x, y, 120, 48),
      type: 'custom',
      label: 'Custom Lua',
      sources: '',
      createCode: '',
      code: CUSTOM_CODE_STARTER,
    }),
  },
]

export function getModule(type: ModuleType): ModuleDefinition {
  const mod = MODULE_REGISTRY.find((m) => m.type === type)
  if (!mod) throw new Error(`Unknown module type: ${type}`)
  return mod
}
