import type { RadioProfile, ZonePreset } from '../../types/project'

export const RADIO_PROFILES: RadioProfile[] = [
  { id: '480x272', name: 'Color 480×272 (TX16S / Boxer class)', width: 480, height: 272 },
  { id: '800x480', name: 'Color 800×480 (TX16S HD / T18)', width: 800, height: 480 },
  { id: '320x480', name: 'Color 320×480 (NV14 portrait)', width: 320, height: 480 },
]

export const ZONE_PRESETS: ZonePreset[] = [
  { id: 'fullscreen', name: 'Full screen', rect: { x: 0, y: 0, w: 0, h: 0 } },
  { id: 'main-half', name: 'Main half', rect: { x: 0, y: 0, w: 0, h: 0 } },
  { id: 'topbar', name: 'Top bar slot', rect: { x: 0, y: 0, w: 70, h: 32 } },
  { id: 'quarter', name: 'Quarter panel', rect: { x: 0, y: 0, w: 0, h: 0 } },
  { id: 'custom', name: 'Custom zone', rect: { x: 0, y: 0, w: 200, h: 100 } },
]

export function resolveZone(
  profileId: string,
  presetId: string,
  custom?: { x: number; y: number; w: number; h: number },
): { x: number; y: number; w: number; h: number } {
  const profile = RADIO_PROFILES.find((p) => p.id === profileId) ?? RADIO_PROFILES[0]

  if (presetId === 'custom' && custom) {
    return { ...custom }
  }

  switch (presetId) {
    case 'topbar':
      return { x: 0, y: 0, w: Math.min(90, Math.floor(profile.width / 5)), h: 32 }
    case 'main-half':
      return { x: 0, y: 0, w: Math.floor(profile.width / 2), h: profile.height }
    case 'quarter':
      return {
        x: 0,
        y: 0,
        w: Math.floor(profile.width / 2),
        h: Math.floor(profile.height / 2),
      }
    case 'fullscreen':
    default:
      return { x: 0, y: 0, w: profile.width, h: profile.height }
  }
}

export function getProfile(id: string): RadioProfile {
  return RADIO_PROFILES.find((p) => p.id === id) ?? RADIO_PROFILES[0]
}
