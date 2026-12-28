import { crazyGamesPlatform } from './crazygames.ts'
import { localPlatform } from './local.ts'
import type { Platform } from './types.ts'

/** Rewarded ads exist only in the CrazyGames Full Launch build; the bundler drops their code from every other one. */
export const HAS_ADS = import.meta.env.VITE_PLATFORM === 'crazygames' && import.meta.env.VITE_CG_LAUNCH === 'full'
/** Coolmath Games: English only, no language choice. */
export const ENGLISH_ONLY = import.meta.env.VITE_PLATFORM === 'coolmath'

/** Chosen at build time: VITE_PLATFORM=crazygames or coolmath, VITE_CG_LAUNCH=full enables ads. */
export function createPlatform(): Platform {
  if (import.meta.env.VITE_PLATFORM === 'crazygames') return crazyGamesPlatform(import.meta.env.VITE_CG_LAUNCH === 'full')
  return localPlatform(ENGLISH_ONLY ? 'coolmath' : 'local')
}

export type { AdHooks, Platform } from './types.ts'
