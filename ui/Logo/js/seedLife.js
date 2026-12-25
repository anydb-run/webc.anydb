import { TURN, clamp, ramp } from '../../../ext/webc/ease/_.js'
import { SINGULARITY } from './timing.js'

const PHI = 1.618034,
  DAMP = 9.5,
  RATE = 13,
  MIN_BLOOM = 0.14,
  { sin, cos, exp, hypot, min, max, floor, pow } = Math,
  hash = (n) => {
    const x = sin(n * 127.1 + 311.7) * 43758.5453
    return x - floor(x)
  },
  // Singularity inhales briefly, then blooms outward with damped overshoot.
  bloomAt = (phase) => {
    if (phase <= 0) return [MIN_BLOOM, 1]
    const u = clamp(phase / SINGULARITY)
    if (u >= 1) return [1, 0]
    const glow = pow(1 - u, 2.2)
    if (u < 0.18) {
      return [MIN_BLOOM - 0.03 * sin((u / 0.18) * (TURN / 4)), glow]
    }
    const e = (u - 0.18) / 0.82
    return [1 - (1 - MIN_BLOOM + 0.03) * exp(-5.4 * e) * cos(6.2 * e), glow]
  }

// Autonomous organic drift, deterministic micro-hops, and singularity bloom.
export default (first_hop = 2.94) => {
  let age = 0,
    next_hop = first_hop,
    hop_n = 0,
    hx = 0,
    hy = 0,
    vx = 0,
    vy = 0
  const reset = (next = first_hop) => {
      age = 0
      hop_n = 0
      next_hop = next
      hx = hy = vx = vy = 0
    },
    step = (dt, first, phase, alive) => {
      age += dt
      const [bloom, glow] = first ? bloomAt(phase) : [1, 0]
      if (alive > 0 && age >= next_hop) {
        const a = hash(hop_n * 3.1 + 0.7) * TURN,
          spd = 2.0 + 0.85 * hash(hop_n * 7.3 + 1.9)
        vx += cos(a) * spd
        vy += sin(a) * spd
        next_hop = age + 2.4 + 1.4 * hash(hop_n * 5.7 + 0.3)
        ++hop_n
      }
      // Exact under-damped spring returning to rest after each micro-hop.
      const decay = exp(-DAMP * dt),
        c = decay * cos(RATE * dt),
        s = (decay * sin(RATE * dt)) / RATE,
        k = (DAMP * DAMP + RATE * RATE) * s,
        px = hx,
        py = hy
      hx = (c + DAMP * s) * px + s * vx
      hy = (c + DAMP * s) * py + s * vy
      vx = (c - DAMP * s) * vx - k * px
      vy = (c - DAMP * s) * vy - k * py
      // Incommensurate golden-ratio harmonics keep wandering aperiodic.
      const wx = 0.14 * sin(age * 1.15) + 0.06 * sin(age * 1.15 * PHI + 1.3),
        wy = 0.12 * cos(age * 0.89 + 0.7) + 0.05 * sin(age * 0.89 * PHI),
        ox = (wx + hx) * alive,
        oy = (wy + hy) * alive,
        hop_glow = min(0.28, hypot(vx, vy) * 0.14) * ramp(alive, 0.2, 0.8)
      return [bloom, max(glow, hop_glow), ox, oy, vx * alive, vy * alive]
    }
  return [step, reset]
}
