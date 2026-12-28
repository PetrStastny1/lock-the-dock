import type { Platform } from './types.ts'

/** Plain web build: no portal, no ads. Coolmath Games hosts this same build, in English only. */
export function localPlatform(name: 'local' | 'coolmath' = 'local'): Platform {
  return {
    name,
    adsEnabled: false,
    init: async () => {},
    locale: () => null,
    device: () => null,
    forcedMute: () => false,
    onForcedMuteChange: () => {},
    loadingStart: () => {},
    loadingStop: () => {},
    gameplayStart: () => {},
    gameplayStop: () => {},
    happytime: () => {},
    midgame: async () => {},
    rewarded: async () => false,
  }
}
