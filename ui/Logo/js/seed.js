import { clamp, follow, progress, ramp } from '../../../ext/webc/ease/_.js'
import seedBeat from './seedBeat.js'
import {
  CORE,
  EXPAND,
  SEED_BLOOM,
  SEED_EXTRUDE,
  SEED_FILL,
  SEED_HATCH,
  SEED_HOLLOW,
  SEED_OUTLINE
} from './pose.js'
import { BREATH, RELEASE, SEED_DRAFT, SINGULARITY, WAKE } from './timing.js'

const PERIOD = BREATH + 0.24,
  PRESS_TIME = 0.08

export default (pose) => {
  let first = true,
    phase = 0,
    charge = 0,
    press = 0,
    target = 0,
    awake = false,
    speed = 0
  const settle = () => {
      awake = false
      target = 0
    },
    aim = (tracking, inside, fresh) => {
      if (!tracking) return settle()
      if (!fresh && !awake) return
      awake = true
      target = +inside
    },
    reset = (elapsed = -1) => {
      first = elapsed >= 0
      phase = first ? elapsed : 0
      charge = press = speed = target = 0
      awake = false
      pose.fill(0, CORE)
    },
    // A short tap still has a compression stroke. Release starts at the
    // current deflection, even in the middle of a breath or a long press.
    draw = (dt, held, release = -1, birth = -1) => {
      if (!first) phase = (phase + dt) % PERIOD
      else if (!held) phase = Math.min(WAKE, phase + dt)
      const opening = release >= 0,
        auto = first && phase === WAKE,
        expand = ramp(release, PRESS_TIME, RELEASE),
        squeeze = held || (opening && !auto && release < PRESS_TIME)
      if (opening && awake) settle()
      charge = follow(charge, target, 9, dt, 0.001)
      // Exact critically damped response, preserving velocity across a release.
      const frequency = squeeze ? 48 : 24,
        decay = Math.exp(-frequency * dt),
        offset = press - +squeeze,
        travel = (speed + frequency * offset) * dt
      press = +squeeze + (offset + travel) * decay
      speed = (speed - frequency * travel) * decay
      const cycle = first
        ? ((2 * phase) / WAKE) % 1
        : Math.min(1, phase / BREATH)
      seedBeat(pose, cycle, charge, press, birth)
      pose[EXPAND] = expand
      const u = first ? clamp(phase / SINGULARITY) : 1
      // Store normalized opening progress; shader derives dot -> axes -> pop -> hollow.
      pose[SEED_BLOOM] = u
      pose[SEED_HOLLOW] = first ? ramp(u, 0.4, 0.76) : 1
      if (first) {
        if (phase < SINGULARITY && expand <= 0) {
          pose[SEED_OUTLINE] =
            pose[SEED_HATCH] =
            pose[SEED_EXTRUDE] =
            pose[SEED_FILL] =
              0
        } else {
          // Outline is already snapped into place by the singularity pop.
          const d = Math.min(
            1,
            Math.max(
              (phase - SINGULARITY) / (SEED_DRAFT - SINGULARITY),
              expand * 2
            )
          )
          pose[SEED_OUTLINE] = 1
          pose[SEED_HATCH] = progress(d, 0, 0.42)
          pose[SEED_EXTRUDE] = ramp(d, 0.28, 0.68)
          pose[SEED_FILL] = progress(d, 0.52, 1)
        }
      } else {
        pose[SEED_OUTLINE] =
          pose[SEED_HATCH] =
          pose[SEED_EXTRUDE] =
          pose[SEED_FILL] =
            1
      }
      if (
        first ||
        phase < BREATH ||
        opening ||
        held ||
        target !== charge ||
        press > 0.001
      )
        return 0
      return PERIOD - phase
    }
  return [draw, aim, reset]
}
