import { follow, ramp } from '../../../ext/webc/wgpu/math.js'
import seedBeat from './seedBeat.js'
import seedSwing from './seedSwing.js'
import { CORE, EXPAND } from './pose.js'
import { BREATH, RELEASE, WAKE } from './timing.js'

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
  const [swing, steer, center] = seedSwing(pose),
    settle = () => {
      awake = false
      target = 0
      steer(0, 0, 0)
    },
    aim = (dx, dy, distance, tracking, inside, fresh) => {
      if (!tracking) return settle()
      if (!fresh && !awake) return
      awake = true
      target = +inside
      steer(dx, dy, distance)
    },
    reset = (elapsed = -1) => {
      first = elapsed >= 0
      phase = first ? elapsed : 0
      charge = press = speed = target = 0
      awake = false
      pose.fill(0, CORE)
      center()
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
          : Math.min(1, phase / BREATH),
        radius = seedBeat(pose, cycle, charge, press, birth),
        free = (1 - press) * (1 - expand),
        moving = swing(dt, free * radius, charge * free)
      pose[EXPAND] = expand
      if (
        first ||
        phase < BREATH ||
        opening ||
        held ||
        target !== charge ||
        press > 0.001 ||
        moving
      )
        return 0
      return PERIOD - phase
    }
  return [draw, aim, reset]
}
