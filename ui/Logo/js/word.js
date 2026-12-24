import { progress } from '../../../ext/webc/wgpu/math.js'
import {
  DENSITY,
  DEPTH,
  DUST,
  CLOCK,
  ENERGY,
  HATCH,
  FORM,
  PULL,
  PITCH,
  SWEEP,
  YAW
} from '../../../ext/webc/Word3d/js/cue.js'
import {
  BEND_X,
  CORE,
  CLOCK as TIME,
  COVER,
  EXPAND,
  LENS,
  LIFT,
  OPEN,
  PAPER,
  PULL as GRAVITY,
  TITLE_AGE,
  WAVE
} from './pose.js'

// Trace the blueprint, then let the cover fill it. The same tracks run backwards.
export default (out, pose) => {
  const seed = pose[CORE] > 0,
    free = 1 - pose[EXPAND],
    breath = seed ? (1 - pose[CORE]) * free : 0,
    spread = pose[OPEN],
    cover = pose[COVER],
    lens = pose[LENS],
    age = pose[TITLE_AGE]
  out[FORM] = progress(age, 0, 2.2)
  // One compression wave at the horizon, then only respond to the pointer.
  out[PULL] = 3.2 * lens * (1 - lens) + 0.84 * pose[GRAVITY]
  out[DUST] = pose[GRAVITY] * lens
  out[CLOCK] = out[DUST] ? pose[TIME] : 0
  out[YAW] = 0.12 * pose[BEND_X] * pose[LIFT] + 0.058 * spread
  out[PITCH] = -0.22 * breath - 0.095 * spread
  out[DEPTH] = 1.7 * spread - 2.3 * breath
  out[SWEEP] = seed ? pose[WAVE] : cover
  out[ENERGY] = seed ? 0.28 * free : 0.68
  out[HATCH] = pose[PAPER]
  out[DENSITY] = lens
  return progress(age, 1.08, 3.28)
}
