export interface TelemetryPreset {
  id: string
  name: string
  source: string
  units: string
  decimals: number
  min: number
  max: number
  defaultValue: number
  category: 'elrs' | 'power' | 'flight' | 'gps' | 'timer' | 'other'
  description: string
}

/**
 * Common EdgeTX / ELRS telemetry sensor names.
 * Actual names on a radio depend on discovered sensors — users can override.
 */
export const TELEMETRY_PRESETS: TelemetryPreset[] = [
  {
    id: '1rss',
    name: 'ELRS RSSI Ant 1',
    source: '1RSS',
    units: 'dBm',
    decimals: 0,
    min: -120,
    max: 0,
    defaultValue: -65,
    category: 'elrs',
    description: 'ExpressLRS antenna 1 RSSI',
  },
  {
    id: '2rss',
    name: 'ELRS RSSI Ant 2',
    source: '2RSS',
    units: 'dBm',
    decimals: 0,
    min: -120,
    max: 0,
    defaultValue: -70,
    category: 'elrs',
    description: 'ExpressLRS antenna 2 RSSI',
  },
  {
    id: 'rqly',
    name: 'ELRS Link Quality',
    source: 'RQly',
    units: '%',
    decimals: 0,
    min: 0,
    max: 100,
    defaultValue: 98,
    category: 'elrs',
    description: 'Uplink packet success rate',
  },
  {
    id: 'rsnr',
    name: 'ELRS SNR',
    source: 'RSNR',
    units: 'dB',
    decimals: 0,
    min: -20,
    max: 20,
    defaultValue: 8,
    category: 'elrs',
    description: 'Signal-to-noise ratio',
  },
  {
    id: 'rfmd',
    name: 'ELRS RF Mode',
    source: 'RFMD',
    units: '',
    decimals: 0,
    min: 0,
    max: 15,
    defaultValue: 3,
    category: 'elrs',
    description: 'Packet rate / RF mode index',
  },
  {
    id: 'tpwr',
    name: 'ELRS TX Power',
    source: 'TPWR',
    units: 'mW',
    decimals: 0,
    min: 0,
    max: 1000,
    defaultValue: 100,
    category: 'elrs',
    description: 'Transmitter power',
  },
  {
    id: 'rssi',
    name: 'RSSI',
    source: 'RSSI',
    units: 'dB',
    decimals: 0,
    min: 0,
    max: 100,
    defaultValue: 85,
    category: 'elrs',
    description: 'Generic RSSI sensor',
  },
  {
    id: 'rxbt',
    name: 'Receiver Battery',
    source: 'RxBt',
    units: 'V',
    decimals: 1,
    min: 0,
    max: 30,
    defaultValue: 16.4,
    category: 'power',
    description: 'Receiver pack voltage',
  },
  {
    id: 'vfas',
    name: 'Flight Battery',
    source: 'VFAS',
    units: 'V',
    decimals: 1,
    min: 0,
    max: 30,
    defaultValue: 15.8,
    category: 'power',
    description: 'Main battery voltage',
  },
  {
    id: 'curr',
    name: 'Current',
    source: 'Curr',
    units: 'A',
    decimals: 1,
    min: 0,
    max: 200,
    defaultValue: 12.5,
    category: 'power',
    description: 'Current draw',
  },
  {
    id: 'cels',
    name: 'Cell Voltage',
    source: 'Cels',
    units: 'V',
    decimals: 2,
    min: 0,
    max: 5,
    defaultValue: 3.95,
    category: 'power',
    description: 'Per-cell / average cell voltage',
  },
  {
    id: 'alt',
    name: 'Altitude',
    source: 'Alt',
    units: 'm',
    decimals: 0,
    min: -100,
    max: 1000,
    defaultValue: 42,
    category: 'flight',
    description: 'Barometric / GPS altitude',
  },
  {
    id: 'gspd',
    name: 'Ground Speed',
    source: 'GSpd',
    units: 'km/h',
    decimals: 0,
    min: 0,
    max: 300,
    defaultValue: 65,
    category: 'gps',
    description: 'GPS ground speed',
  },
  {
    id: 'gps',
    name: 'GPS',
    source: 'GPS',
    units: '',
    decimals: 0,
    min: 0,
    max: 1,
    defaultValue: 1,
    category: 'gps',
    description: 'GPS fix present (preview uses mock lat/lon text)',
  },
  {
    id: 'tmr1',
    name: 'Timer 1',
    source: 'Tmr1',
    units: 's',
    decimals: 0,
    min: 0,
    max: 36000,
    defaultValue: 185,
    category: 'timer',
    description: 'Model timer 1 value in seconds',
  },
  {
    id: 'tmr2',
    name: 'Timer 2',
    source: 'Tmr2',
    units: 's',
    decimals: 0,
    min: 0,
    max: 36000,
    defaultValue: 60,
    category: 'timer',
    description: 'Model timer 2 value in seconds',
  },
  {
    id: 'tmr3',
    name: 'Timer 3',
    source: 'Tmr3',
    units: 's',
    decimals: 0,
    min: 0,
    max: 36000,
    defaultValue: 0,
    category: 'timer',
    description: 'Model timer 3 value in seconds',
  },
]

export function getPreset(source: string): TelemetryPreset | undefined {
  return TELEMETRY_PRESETS.find((p) => p.source === source)
}

export function defaultMockTelemetry(): Record<string, number | string> {
  const mock: Record<string, number | string> = {}
  for (const p of TELEMETRY_PRESETS) {
    mock[p.source] = p.defaultValue
  }
  mock.GPS = '45.5017,-73.5673'
  return mock
}

export function formatTelemetryValue(
  value: number | string | undefined,
  decimals: number,
  units: string,
): string {
  if (value === undefined || value === null || value === '') return '--'
  if (typeof value === 'string') {
    return units ? `${value} ${units}` : value
  }
  if (!Number.isFinite(value)) return '--'
  const text = decimals > 0 ? value.toFixed(decimals) : String(Math.round(value))
  return units ? `${text}${units}` : text
}

export function formatTimerSeconds(seconds: number): string {
  if (!Number.isFinite(seconds)) return '--:--'
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }
  return `${m}:${String(sec).padStart(2, '0')}`
}
