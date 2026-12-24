import { ramp } from '../../../ext/webc/wgpu/math.js'
import {
  DENSITY,
  DEPTH,
  ENERGY,
  HATCH,
  PITCH,
  SWEEP,
  YAW
} from '../../../ext/webc/Word3d/js/cue.js'
import {
  BEND_X,
  CORE,
  COVER,
  EXPAND,
  HUB,
  LENS,
  LIFT,
  OPEN,
  PAPER,
  WAVE
} from './pose.js'

// Trace the blueprint, then let the cover fill it. The same tracks run backwards.
export default (out, pose) => {
  const seed = pose[CORE] > 0,
    free = 1 - pose[EXPAND],
    breath = seed ? (1 - pose[CORE]) * free : 0,
    spread = pose[OPEN],
    cover = pose[COVER]
  out[YAW] = 0.12 * pose[BEND_X] * pose[LIFT] + 0.058 * spread
  out[PITCH] = -0.22 * breath - 0.095 * spread
  out[DEPTH] = 1.7 * spread - 2.3 * breath
  out[SWEEP] = seed ? pose[WAVE] : cover
  out[ENERGY] = seed ? 0.28 * free : 0.68
  out[HATCH] = pose[PAPER]
  out[DENSITY] = pose[LENS]
  return pose[HUB]
}
