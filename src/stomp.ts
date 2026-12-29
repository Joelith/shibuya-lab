import { ROAD } from './layout'
import type { Motion, Trip } from './behaviour'

// Seconds on the simulation clock. The foot stays planted briefly before lifting.
export const IMPACT = .9
export const LIFT = IMPACT + .55
export const EXIT = LIFT + .85
export const RECOVERY = 3.2
export const STOMP_END = LIFT + RECOVERY

// Rendering and physics share one expanding front, measured from the impact point.
export const WAVE_DURATION = .85
const WAVE_START = 6
const WAVE_END = 23

export function waveRadius(time: number) {
  if (time < IMPACT) return 0
  const progress = Math.min(1, (time - IMPACT) / WAVE_DURATION)
  return WAVE_START + (WAVE_END - WAVE_START) * progress
}

// Scale by mass so walkers at equal distances get the same change in speed.
export function waveImpulse(x: number, z: number, mass: number) {
  const distance = Math.hypot(x, z)
  const strength = Math.min(1, Math.max(0, (WAVE_END - distance) / (WAVE_END - WAVE_START)))
  const outward = 9 * mass * strength / (distance || 1)
  return { x: x * outward, y: 10 * mass * strength, z: z * outward }
}

// These same pads form the model's sole and the hit area on the road.
export const heel = { x: 0, z: -2.7, rx: 4.8, rz: 5 }
export const ball = { x: 0, z: .7, rx: 6.25, rz: 4.5 }
export const toes = [-1, 0, 1].map(side => ({
  x: side * 4.25, z: side ? 4 : 5.1, rx: 2.3, rz: 2.9,
}))
const pads = [heel, ball, ...toes]

export function underFoot(x: number, z: number) {
  return pads.some(p => ((x - p.x) / p.rx) ** 2 + ((z - p.z) / p.rz) ** 2 <= 1)
}

export function escapeVelocity(p: Motion, trip: Trip, speed: number, origin = { x: 0, z: 0 }) {
  // Run along the crossing away from the impact, avoiding the traffic lanes.
  const direction = Math.sign((p.x - origin.x) * trip.dx + (p.z - origin.z) * trip.dz) || 1
  if (trip.dx && trip.dz && Math.min(Math.abs(p.x), Math.abs(p.z)) > ROAD + 2) {
    // Split onto the two footpaths instead of running straight into the corner building.
    return Math.abs(p.x) > Math.abs(p.z)
      ? { x: Math.sign(p.x) * speed, z: 0 }
      : { x: 0, z: Math.sign(p.z) * speed }
  }
  return { x: trip.dx * direction * speed, z: trip.dz * direction * speed }
}
