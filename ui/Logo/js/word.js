import { progress } from '../../../ext/webc/ease/_.js'
import { TITLE_DRAW, HUB_FRAME, HUB_RIM, PAPER_END } from './timing.js'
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
} from '../../../ext/webc/wgpu/draft/letter.js'
import {
  CORE,
  CLOCK as TIME,
  COVER,
  DRAW,
  EXPAND,
  LENS,
  OPEN,
  ICE,
  IMPACT,
  LOWER,
  COVER_WIRE,
  PULL as GRAVITY,
  TITLE_AGE,
  WAVE
} from './pose.js'

// Start title hatching right as the right-side inner arcs appear so neither side pauses.
const HATCH_START = 0.25

// Trace the blueprint, then let the cover fill it. The same tracks run backwards.
export default (out, pose) => {
  const seed = pose[CORE] > 0,
    free = 1 - pose[EXPAND],
    breath = seed ? (1 - pose[CORE]) * free : 0,
    spread = pose[OPEN],
    cover = pose[COVER],
    lens = pose[LENS],
    age = pose[TITLE_AGE],
    impact = pose[IMPACT]
  // One compression wave at the horizon, then only respond to the pointer.
  out[PULL] = 3.2 * lens * (1 - lens) + 0.84 * pose[GRAVITY]
  out[DUST] = pose[GRAVITY] * lens
  out[CLOCK] = out[DUST] ? pose[TIME] : 0
  out[YAW] = 0.058 * spread
  out[PITCH] = -0.22 * breath - 0.095 * spread - 0.08 * impact
  out[DEPTH] = 1.7 * spread - 2.3 * breath - 0.55 * impact
  out[SWEEP] = seed ? pose[WAVE] : cover
  out[ENERGY] = seed ? 0.28 * free : 0.68
  out[DENSITY] = lens
  // Complete all wireframes and face hatching before slow staggered injection.
  const paper = progress(pose[DRAW], HATCH_START, PAPER_END),
    face = progress(pose[DRAW], HUB_FRAME, HUB_RIM),
    frame = pose[COVER_WIRE]
  stack(out, pose[LOWER], pose[ICE], spread, frame, cover)
  return assembly(out, age / TITLE_DRAW, paper, face)
}
