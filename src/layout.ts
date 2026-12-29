// Metres. Y points up, and the crossing is centred on the origin.
export const ROAD = 10
export const STRIPE_WIDTH = 5.2
const d = Math.SQRT1_2

// Centre, unit direction along the stripes' normal, and distance to the kerb.
export const routes = [
  { x: 0, z: -13.4, dx: 1, dz: 0, half: ROAD },
  { x: 0, z: 13.4, dx: 1, dz: 0, half: ROAD },
  { x: -13.4, z: 0, dx: 0, dz: 1, half: ROAD },
  { x: 13.4, z: 0, dx: 0, dz: 1, half: ROAD },
  { x: 0, z: 0, dx: d, dz: -d, half: ROAD / d + 1.4 },
]

export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
