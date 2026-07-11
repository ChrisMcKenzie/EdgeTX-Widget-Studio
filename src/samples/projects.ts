import { getModule } from '../modules/registry'
import { createId, createEmptyProject } from '../features/editor/projectFactory'
import { resolveZone } from '../features/editor/profiles'
import type {
  ElrsLinkElement,
  TelemetryElement,
  TextElement,
  BarElement,
  WidgetProject,
} from '../types/project'
import { defaultMockTelemetry } from '../modules/telemetryPresets'

export function createElrsLinkSample(): WidgetProject {
  const zone = resolveZone('480x272', 'main-half')
  const project = createEmptyProject({
    name: 'ELRS Link Panel',
    folderName: 'ELRSLINK',
    displayName: 'ELRS Link',
    radioProfileId: '480x272',
    zonePresetId: 'main-half',
    zone,
    mockTelemetry: defaultMockTelemetry(),
  })

  const title = getModule('text').create(createId(), 1, 8, 8) as TextElement
  project.elements.push({
    ...title,
    text: 'ELRS Link',
    font: 'MIDSIZE',
    bold: true,
    w: 140,
    h: 22,
  })

  const lq = getModule('elrsLink').create(createId(), 2, 8, 40) as ElrsLinkElement
  project.elements.push({
    ...lq,
    metric: 'RQly',
    label: 'LQ',
    units: '%',
    w: 100,
    h: 40,
  })

  const rssi = getModule('elrsLink').create(createId(), 3, 120, 40) as ElrsLinkElement
  project.elements.push({
    ...rssi,
    metric: '1RSS',
    label: 'RSSI',
    units: 'dBm',
    w: 100,
    h: 40,
    color: '#38bdf8',
  })

  const bar = getModule('hbar').create(createId(), 4, 8, 90) as BarElement
  project.elements.push({
    ...bar,
    source: 'RQly',
    label: 'LQ',
    min: 0,
    max: 100,
    w: 200,
    h: 24,
  })

  const snr = getModule('elrsLink').create(createId(), 5, 8, 130) as ElrsLinkElement
  project.elements.push({
    ...snr,
    metric: 'RSNR',
    label: 'SNR',
    units: 'dB',
    w: 90,
    h: 36,
  })

  const pwr = getModule('elrsLink').create(createId(), 6, 110, 130) as ElrsLinkElement
  project.elements.push({
    ...pwr,
    metric: 'TPWR',
    label: 'PWR',
    units: 'mW',
    w: 90,
    h: 36,
    color: '#f59e0b',
  })

  return project
}

export function createBatterySample(): WidgetProject {
  const zone = resolveZone('480x272', 'quarter')
  const project = createEmptyProject({
    name: 'Battery Monitor',
    folderName: 'BATTMON',
    displayName: 'Battery',
    radioProfileId: '480x272',
    zonePresetId: 'quarter',
    zone,
  })

  const title = getModule('text').create(createId(), 1, 8, 8) as TextElement
  project.elements.push({
    ...title,
    text: 'Battery',
    bold: true,
    font: 'MIDSIZE',
    w: 100,
    h: 22,
  })

  const telem = getModule('telemetry').create(createId(), 2, 8, 40) as TelemetryElement
  project.elements.push({
    ...telem,
    source: 'RxBt',
    label: 'RxBt',
    units: 'V',
    decimals: 1,
    warnBelow: 14.8,
    w: 100,
    h: 40,
  })

  const bar = getModule('vbar').create(createId(), 3, 130, 20) as BarElement
  project.elements.push({
    ...bar,
    source: 'RxBt',
    label: 'V',
    min: 14,
    max: 16.8,
    w: 28,
    h: 100,
  })

  const curr = getModule('telemetry').create(createId(), 4, 8, 90) as TelemetryElement
  project.elements.push({
    ...curr,
    source: 'Curr',
    label: 'Current',
    units: 'A',
    decimals: 1,
    color: '#f59e0b',
    w: 100,
    h: 40,
  })

  return project
}

export const SAMPLE_PROJECTS: {
  id: string
  name: string
  create: () => WidgetProject
}[] = [
  { id: 'elrs-link', name: 'ELRS Link Panel', create: createElrsLinkSample },
  { id: 'battery', name: 'Battery Monitor', create: createBatterySample },
]
