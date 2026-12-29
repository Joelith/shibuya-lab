import { routes, STRIPE_WIDTH } from './layout'

export interface Motion {
  x: number
  z: number
  vx: number
  vz: number
  y: number
}

export function planTrip(random: () => number, warmStart: boolean) {
  // The long diagonal serves two of our six equal streams.
  const route = routes[Math.min(4, Math.floor(random() * 6))]
  const sign = random() < .5 ? 1 : -1
  const dx = sign * route.dx, dz = sign * route.dz
  const lane = (random() - .44) * (STRIPE_WIDTH - .85)
  const x = route.x - dz * lane, z = route.z + dx * lane
  const along = warmStart ? (random() * 2 - 1) * route.half : -route.half - 4 - random() * 5
  return {
    dx, dz, x, z, half: route.half, startX: x + along * dx, startZ: z + along * dz,
    pace: .82 + random() * .36, committed: warmStart, entered: null as number | null,
  }
}
export type Trip = ReturnType<typeof planTrip>

export function progress(t: Trip, p: Motion) {
  return (p.x - t.x) * t.dx + (p.z - t.z) * t.dz
}

// A small spatial hash keeps perception local even when many people are close.
export class Neighbours {
  private cells = new Map<number, Motion[]>()
  private key(p: Motion) { return Math.floor(p.x / 2) + 1024 * Math.floor(p.z / 2) }
  clear() { this.cells.clear() }
  add(p: Motion) {
    const key = this.key(p)
    const bucket = this.cells.get(key)
    if (bucket) bucket.push(p)
    else this.cells.set(key, [p])
  }
  desiredVelocity(t: Trip, p: Motion, speed: number, green: boolean, time: number) {
    const along = progress(t, p)
    const waitDistance = -t.half - .85 - along
    if (!t.committed && green && waitDistance < .5) {
      t.committed = true
      t.entered = time
    }
    const waiting = !green && !t.committed
    const pace = speed * t.pace
    const forward = waiting ? Math.min(pace, Math.sqrt(9 * Math.max(0, waitDistance))) : pace
    const lateral = (p.x - t.x) * -t.dz + (p.z - t.z) * t.dx
    let side = -Math.max(-1, Math.min(1, lateral * .7))
    let brake = 0
    const key = this.key(p)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const bucket = this.cells.get(key + i + 1024 * j)
      if (!bucket) continue
      for (const other of bucket) {
        if (other === p || Math.abs(p.y - other.y) > 1.4) continue
        const x = other.x - p.x, z = other.z - p.z
        const ahead = x * t.dx + z * t.dz, across = z * t.dx - x * t.dz
        if (ahead < 0 || ahead > 1.8 || Math.abs(across) > .95) continue
        const proximity = (1 - Math.abs(across) / .95) * (1 - ahead / 1.8)
        side += (across > .05 ? -1 : 1) * proximity * 1.5
        brake = Math.max(brake, proximity)
      }
    }
    const v = forward * (1 - .83 * brake)
    side = Math.max(-pace * .6, Math.min(pace * .6, side))
    return { x: t.dx * v - t.dz * side, z: t.dz * v + t.dx * side }
  }
}
