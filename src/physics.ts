// SI units throughout. Simulation time advances in integer ticks to avoid drift.
export const TICKS_PER_SECOND = 60
export const STEP = 1 / TICKS_PER_SECOND

export function signalAt(tick: number) {
  const walkTicks = 20 * TICKS_PER_SECOND
  const cycleTicks = walkTicks + 10 * TICKS_PER_SECOND
  const phase = tick % cycleTicks
  const green = phase < walkTicks
  return { green, remaining: Math.ceil(((green ? walkTicks : cycleTicks) - phase) / TICKS_PER_SECOND) }
}

export const PAVEMENT = .8

// This slider models a range of surfaces. Below pavement, feet slip while
// steering and braking. Above pavement, add speed-dependent resistance to
// simulate trudging through sticky material. Neither effect acts in midair.
export function surfaceFor(friction: number) {
  const slip = Math.max(0, 1 - friction / PAVEMENT)
  return {
    slip,
    ice: Math.min(1, slip * 1.55) ** 2,
    response: .25 + 5 * slip ** 4,
    resistance: 8 * Math.max(0, friction - PAVEMENT),
    traction: Math.min(friction, PAVEMENT),
    slidingFriction: .055 * friction,
  }
}

type Surface = ReturnType<typeof surfaceFor>
type Velocity = { vx: number, vz: number }

export function walkingImpulse({ vx, vz }: Velocity, target: { x: number, z: number }, mass: number, gravity: number, surface: Surface, balance = 0) {
  const dx = target.x - vx, dz = target.z - vz
  const speed2 = vx ** 2 + vz ** 2
  let ax = dx / surface.response, az = dz / surface.response

  // A forward push can still build speed on ice. Sideways corrections and
  // braking take longer, so a glancing collision can carry someone off course.
  if (speed2 < .0001) {
    ax = dx / .25
    az = dz / .25
  } else if (surface.slip > 0) {
    const forward = Math.max(0, (dx * vx + dz * vz) / speed2)
    const push = forward * (1 / .25 - 1 / surface.response)
    ax += push * vx
    az += push * vz
  }

  // Exaggerate alternating foot pushes on ice. Only push while trying to
  // walk, perpendicular to the intended direction, within the same grip cap.
  if (balance && surface.ice) {
    const push = 1.25 * surface.ice * balance / Math.max(1, Math.hypot(target.x, target.z))
    ax -= target.z * push
    az += target.x * push
  }

  // Limit the total foot force to μmg. Resist sliding separately using
  // horizontal drag, scaled by the load on the ground.
  const g = Math.max(0, gravity)
  const grip = Math.min(1, surface.traction * g / (Math.hypot(ax, az) || 1))
  const drag = surface.resistance * g / 9.81
  return {
    x: mass * STEP * (grip * ax - drag * vx),
    y: 0,
    z: mass * STEP * (grip * az - drag * vz),
  }
}

// Rapier has already resolved the ordinary contact. This deliberately adds
// energy for a cartoon spring effect. Equal and opposite horizontal impulses
// conserve the pair's horizontal momentum. The vertical kick models a jump.
export function rebound(bounce: number, closingSpeed: number, massA: number, massB: number) {
  if (bounce <= .25 || closingSpeed <= .25) return null
  const strength = (bounce - .25) / .75
  const extraSeparation = Math.min(9, (closingSpeed - .25) * 4.4) * strength
  const reducedMass = massA * massB / (massA + massB)
  const lift = Math.sqrt(Math.max(0, (bounce - .7) / .3))
  const jumpSpeed = Math.min(6, Math.max(0, closingSpeed - .5) * 3.5) * lift
  return { impulse: reducedMass * extraSeparation, jumpSpeed, recovery: .14 + .3 * strength }
}
