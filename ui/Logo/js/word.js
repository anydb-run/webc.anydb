import { progress, ramp } from '../../../ext/webc/ease/_.js'
import {
  TITLE_DRAW,
  PAPER_START,
  PAPER_FLOW_START,
  PAPER_SPAN,
  HUB_FRAME,
  COVER_FRAME,
  COVER_RIM,
  COVER_START,
  PAPER_END
} from './timing.js'
import assembly, { stack } from '../../../ext/webc/Word3d/js/assembly.js'
import {
  DENSITY,
  DEPTH,
  DUST,
  CLOCK,
  ENERGY,
  PULL,
  PITCH,
  SWEEP,
  YAW
} from '../../../ext/webc/wgpu/letter.js'
import {
  BEND_X,
  CORE,
  CLOCK as TIME,
  COVER,
  DRAW,
  EXPAND,
  LENS,
  LIFT,
  OPEN,
  ICE,
  LOWER,
  COVER_WIRE,
  PULL as GRAVITY,
  TITLE_AGE,
  WAVE
} from './pose.js'

const HATCH_START = PAPER_START + PAPER_FLOW_START * PAPER_SPAN,
  FRAME_END = progress(HUB_FRAME, COVER_FRAME, COVER_RIM)

// Trace the blueprint, then let the cover fill it. The same tracks run backwards.
export default (out, pose) => {
  const seed = pose[CORE] > 0,
    free = 1 - pose[EXPAND],
    breath = seed ? (1 - pose[CORE]) * free : 0,
    spread = pose[OPEN],
    cover = pose[COVER],
    lens = pose[LENS],
    age = pose[TITLE_AGE]
  // One compression wave at the horizon, then only respond to the pointer.
  out[PULL] = 3.2 * lens * (1 - lens) + 0.84 * pose[GRAVITY]
  out[DUST] = pose[GRAVITY] * lens
  out[CLOCK] = out[DUST] ? pose[TIME] : 0
  out[YAW] = 0.12 * pose[BEND_X] * pose[LIFT] + 0.058 * spread
  out[PITCH] = -0.22 * breath - 0.095 * spread
  out[DEPTH] = 1.7 * spread - 2.3 * breath
  out[SWEEP] = seed ? pose[WAVE] : cover
  out[ENERGY] = seed ? 0.28 * free : 0.68
  out[DENSITY] = lens
  // Use the blade gaps directly, including the staggered descent on return.
  const paper = progress(pose[DRAW], HATCH_START, PAPER_END),
    face = progress(pose[DRAW], HUB_FRAME, COVER_START),
    frame = ramp(pose[COVER_WIRE], 0, FRAME_END)
  stack(out, pose[LOWER], pose[ICE], spread, frame, cover)
  return assembly(out, age / TITLE_DRAW, paper, face)
}
