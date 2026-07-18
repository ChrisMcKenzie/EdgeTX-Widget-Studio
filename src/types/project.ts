export type FontSize = 'SMLSIZE' | 'NORMAL' | 'MIDSIZE' | 'DBLSIZE'
export type Align = 'LEFT' | 'CENTER' | 'RIGHT'
export type ModuleType =
  | 'text'
  | 'rect'
  | 'line'
  | 'image'
  | 'telemetry'
  | 'hbar'
  | 'vbar'
  | 'gauge'
  | 'timer'
  | 'elrsLink'
  | 'custom'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface RadioProfile {
  id: string
  name: string
  width: number
  height: number
}

export interface ZonePreset {
  id: string
  name: string
  rect: Rect
}

export interface BaseElement {
  id: string
  type: ModuleType
  name: string
  x: number
  y: number
  w: number
  h: number
  zIndex: number
  locked?: boolean
}

export interface TextElement extends BaseElement {
  type: 'text'
  text: string
  color: string
  font: FontSize
  align: Align
  bold: boolean
}

export interface RectElement extends BaseElement {
  type: 'rect'
  fill: string
  stroke: string
  strokeWidth: number
  filled: boolean
}

export interface LineElement extends BaseElement {
  type: 'line'
  color: string
  strokeWidth: number
}

export interface ImageElement extends BaseElement {
  type: 'image'
  /** Relative SD path under /WIDGETS/<folder>/ or absolute /IMAGES/... */
  path: string
  label: string
}

export interface TelemetryElement extends BaseElement {
  type: 'telemetry'
  source: string
  label: string
  units: string
  decimals: number
  color: string
  font: FontSize
  align: Align
  bold: boolean
  showLabel: boolean
  warnBelow?: number
  warnColor: string
}

export interface BarElement extends BaseElement {
  type: 'hbar' | 'vbar'
  source: string
  label: string
  min: number
  max: number
  color: string
  background: string
  showValue: boolean
  showLabel: boolean
}

export interface GaugeElement extends BaseElement {
  type: 'gauge'
  source: string
  label: string
  min: number
  max: number
  color: string
  background: string
  showValue: boolean
}

export interface TimerElement extends BaseElement {
  type: 'timer'
  /** EdgeTX timer index 0..2 (Tmr1..Tmr3) */
  timerIndex: number
  label: string
  color: string
  font: FontSize
  align: Align
  bold: boolean
  showLabel: boolean
}

export interface ElrsLinkElement extends BaseElement {
  type: 'elrsLink'
  /** Which ELRS link metric to show */
  metric: '1RSS' | '2RSS' | 'RQly' | 'RSNR' | 'RFMD' | 'TPWR'
  label: string
  units: string
  decimals: number
  color: string
  font: FontSize
  align: Align
  bold: boolean
  showLabel: boolean
}

/**
 * Escape hatch for special sensors / CRSF / custom drawing.
 * User Lua is injected into the generated widget create/refresh functions.
 */
export interface CustomElement extends BaseElement {
  type: 'custom'
  /** Label shown in the studio preview */
  label: string
  /**
   * Extra telemetry / field names to resolve in create (comma or newline separated).
   * Available via val("Name") in refresh code.
   */
  sources: string
  /**
   * Optional Lua body run inside create(zone, opts) after fields are resolved.
   * Locals: widget, zone, opts
   */
  createCode: string
  /**
   * Lua body run inside refresh after visual modules of lower z-index.
   * Locals: widget, zone coords zx/zy/zw/zh, val(source), event, touchState
   * Also: ox, oy, ow, oh = this element's rect relative to the zone
   */
  code: string
}

export type WidgetElement =
  | TextElement
  | RectElement
  | LineElement
  | ImageElement
  | TelemetryElement
  | BarElement
  | GaugeElement
  | TimerElement
  | ElrsLinkElement
  | CustomElement

export interface WidgetOptions {
  backgroundColor: string
  showBackground: boolean
}

export interface MockTelemetry {
  [source: string]: number | string
}

export interface WidgetProject {
  version: 1
  id: string
  name: string
  /** EdgeTX widget folder name (<= 8 chars) */
  folderName: string
  /** EdgeTX display name (<= 10 chars) */
  displayName: string
  radioProfileId: string
  zonePresetId: string
  zone: Rect
  options: WidgetOptions
  elements: WidgetElement[]
  mockTelemetry: MockTelemetry
  updatedAt: string
}

export const PROJECT_VERSION = 1 as const
export const STORAGE_KEY = 'edgetx-widget-studio:draft:v1'
