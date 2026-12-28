// The game's name, in one place. `BRAND=<key>` at build time picks another one (vite.config.ts); the save key and the
// repository keep the working name.
export interface Brand {
  name: string
  /** The two lines of the logo. */
  first: string
  second: string
}

export const BRANDS: Record<string, Brand> = {
  lockstone: { name: 'Lockstone', first: 'Lock', second: 'stone' },
  'lock-the-dock': { name: 'Lock the Dock', first: 'Lock the', second: 'Dock' },
  quaystone: { name: 'Quaystone', first: 'Quay', second: 'stone' },
}

declare const __BRAND__: string
export const BRAND: Brand = BRANDS[typeof __BRAND__ === 'string' ? __BRAND__ : 'lockstone']
