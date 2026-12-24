import { TURN, ramp } from '../../../ext/webc/wgpu/math.js'
import { CORE, RING, TICK, WAVE } from './pose.js'

// All three radii turn together at zero velocity. Only the outward stroke
// sheds a ripple. A landing or press compresses the whole figure in place.
export default (pose, phase, charge, press, birth) => {
  const breath = (1 - Math.cos(TURN * phase)) / 2,
    landing = 1 - ramp(Math.abs(birth), 0, 0.38),
    scale = 1 - 0.15 * press - 0.1 * landing,
    radius = 1 - 0.26 * breath
  pose[CORE] = scale * (1 - 0.23 * breath)
  pose[RING] = scale * (radius + 0.05 * charge)
  pose[TICK] = scale * (1 - 0.32 * breath + 0.24 * charge)
  pose[WAVE] = phase > 0.5 && phase < 1 ? 2 * phase - 1 : 0
  return scale * radius
}
