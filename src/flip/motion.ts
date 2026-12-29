/** Side view in illustration units, with the ground at y = 0 and gravity pointing down. */
export interface Point { x: number; y: number }
const joints = ['hip', 'shoulder', 'head', 'knee', 'foot', 'elbow', 'hand', 'rearKnee', 'rearFoot', 'rearElbow', 'rearHand'] as const
type Joint = typeof joints[number]
/** Joint coordinates used by both the controlled athlete and the ragdoll. */
export type Skeleton = Record<Joint, Point>

const radians = Math.PI / 180
const lengths = { spine: 59, neck: 30, thigh: 47, shin: 46, arm: 35, forearm: 34 }
const radius: Record<Joint, number> = {
  hip: 17, shoulder: 18, head: 29, knee: 12, foot: 12, elbow: 10, hand: 9,
  rearKnee: 12, rearFoot: 12, rearElbow: 10, rearHand: 9,
}

// Angles are relative to the turning body. Flex the knees first, tighten the
// tuck during the fast part of rotation, then extend before touching down.
// time, rotation, lean, thigh, shin, upper arm, forearm, limb separation
const poses = [
  [0, 0, 5, 9, -8, -10, 14, 12],
  [.12, 0, 34, 61, -42, -65, -42, 5],
  [.155, 0, 20, 44, -30, 36, 85, 5],
  [.2, 0, -5, 4, -3, 157, 175, 6],
  [.34, 46, -9, 24, -18, 145, 166, 12],
  [.43, 99, 14, 85, -14, 65, 93, 9],
  [.53, 180, 27, 118, -13, 4, 24, 6],
  [.65, 273, 24, 113, -9, 8, 27, 6],
  [.72, 313, 21, 74, -18, 76, 103, 9],
  [.81, 350, 17, 24, -10, 99, 109, 11],
  [.85, 360, 13, 14, -9, 86, 96, 11],
  [.9, 360, 35, 62, -44, 83, 110, 6],
  [1, 360, 2, 8, -7, 148, 158, 22],
]

// Start a chained rotation exactly where the previous extension finished.
// Bring the arms overhead without crouching or touching the ground again.
const airborne = [
  [0, 0, 13, 14, -9, 86, 96, 11],
  [.18, 7, -3, 12, -7, 139, 153, 7],
  ...poses.filter(p => p[0] >= .34),
]

function extend(origin: Point, angle: number, length: number): Point {
  return { x: origin.x + Math.sin(angle * radians) * length, y: origin.y + Math.cos(angle * radians) * length }
}

/** Interpolate articulated poses around a ballistic centre of mass. */
export function pose(progress: number, arc?: number, chained = false): Skeleton {
  const frames = chained ? airborne : poses
  const i = Math.max(1, frames.findIndex(p => p[0] >= Math.min(progress, 1)))
  const end = frames[i]
  const start = frames[i - 1]
  const t = Math.max(0, Math.min(1, (progress - start[0]) / (end[0] - start[0])))
  const [, turn, lean, thigh, shin, arm, forearm, split] = start.map((v, j) => v + (end[j] - v) * t)
  const hip = { x: 0, y: 0 }
  const shoulder = extend(hip, 180 + turn - lean, lengths.spine)
  const head = extend(shoulder, 180 + turn - lean - 5, lengths.neck)
  const knee = extend(hip, turn + thigh - split / 2, lengths.thigh)
  const rearKnee = extend(hip, turn + thigh + split / 2, lengths.thigh)
  // Set the near hand on his hip as he salutes with the far arm.
  const salute = Math.max(0, (progress - .9) / .1)
  const elbow = extend(shoulder, turn + arm - split - salute * 158, lengths.arm)
  const rearElbow = extend(shoulder, turn + arm + split, lengths.arm)
  const body = {
    hip, shoulder, head, knee, rearKnee, elbow, rearElbow,
    foot: extend(knee, turn + shin - split / 2, lengths.shin),
    rearFoot: extend(rearKnee, turn + shin + split / 2, lengths.shin),
    hand: extend(elbow, turn + forearm - split - salute * 94, lengths.forearm),
    rearHand: extend(rearElbow, turn + forearm + split, lengths.forearm),
  }
  const flight = arc ?? Math.max(0, Math.min(1, (progress - .2) / .65))
  const lift = 4 * flight * (1 - flight)
  const grounded = Math.max(body.foot.y, body.rearFoot.y) + radius.foot
  const x = 50 - 100 * flight - (1 - lift) * (body.foot.x + body.rearFoot.x) / 2
  const y = -(1 - lift) * grounded - lift * (105 + (shoulder.y + knee.y) / 4) - 175 * lift
  for (const key of joints) {
    body[key].x += x
    body[key].y += y
  }
  return body
}

const bones: [Joint, Joint, number, boolean?][] = [
  ['hip', 'shoulder', lengths.spine], ['shoulder', 'head', lengths.neck],
  ['hip', 'head', lengths.spine + lengths.neck - 1],
  ['hip', 'knee', lengths.thigh], ['knee', 'foot', lengths.shin],
  ['hip', 'rearKnee', lengths.thigh], ['rearKnee', 'rearFoot', lengths.shin],
  ['shoulder', 'elbow', lengths.arm], ['elbow', 'hand', lengths.forearm],
  ['shoulder', 'rearElbow', lengths.arm], ['rearElbow', 'rearHand', lengths.forearm],
  // Minimum spans keep elbows and knees from folding completely backwards.
  ['hip', 'foot', 46, true], ['hip', 'rearFoot', 46, true],
  ['shoulder', 'hand', 31, true], ['shoulder', 'rearHand', 31, true],
]
const tick = 1 / 120
const gravity = 1550

/** A missed input releases the current pose into a fixed-step, joint-constrained fall. */
export class Tumble {
  readonly body: Skeleton
  private previous: Skeleton
  private steps = 0
  impact?: { x: number; time: number }

  /** Carry the rotation of the missed stage into the fall, with a backward hop on takeoff. */
  constructor(progress: number, stage: number, arc?: number, chained = false) {
    this.body = pose(progress, arc, chained)
    this.previous = pose(progress, arc, chained)
    const hip = this.body.hip
    for (const key of joints) {
      const p = this.body[key]
      const spin = [3.6, 4.3, 2.2][stage]
      const kick = key === 'hand' || key === 'rearFoot' ? 220 : key === 'rearHand' || key === 'foot' ? -220 : 0
      this.previous[key].x -= (-98 + spin * (p.y - hip.y) + kick) * tick
      this.previous[key].y -= ([-245, -175, 135][stage] - spin * (p.x - hip.x) - Math.abs(kick) * .6) * tick
    }
  }

  /** Simulate up to the given seconds since the failed input. */
  advanceTo(seconds: number): void {
    const target = Math.floor(Math.min(1.8, seconds) / tick)
    while (this.steps < target) {
      this.steps++
      for (const key of joints) {
        const p = this.body[key], old = this.previous[key]
        const dx = (p.x - old.x) * .994, dy = (p.y - old.y) * .994
        old.x = p.x
        old.y = p.y
        p.x += dx
        p.y += dy + gravity * tick * tick
      }
      for (let i = 0; i < 9; i++) {
        for (const [a, b, length, minimum] of bones) {
          const p = this.body[a], q = this.body[b]
          const dx = q.x - p.x, dy = q.y - p.y
          const span = Math.max(.001, Math.hypot(dx, dy))
          if (minimum && span >= length) continue
          const adjust = .5 * (1 - length / span)
          p.x += dx * adjust
          p.y += dy * adjust
          q.x -= dx * adjust
          q.y -= dy * adjust
        }
        for (const key of joints) this.floor(key)
      }
    }
  }

  private floor(key: Joint) {
    const p = this.body[key], old = this.previous[key]
    const ground = -radius[key]
    if (p.y <= ground) return
    const speed = p.y - old.y
    if (!this.impact && speed > 2) this.impact = { x: p.x, time: this.steps * tick }
    p.y = ground
    old.y = ground + Math.max(0, speed * .23)
    old.x += (p.x - old.x) * .22
  }
}
