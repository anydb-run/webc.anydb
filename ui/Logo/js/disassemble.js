import { stackSet } from './assemble.js'
import { progress, ramp, TURN } from '../../../ext/webc/ease/_.js'
import { TILT_BACK, TILT_BASE } from '../../../ext/webc/wgpu/draft/_.js'
import {
  ASSEMBLY_ANGLE,
  HATCH_CUT,
  ICE_FRAME,
  JOIN,
  PAPER_END,
  PAPER_START,
  RISE_END
} from './timing.js'
import {
  SPIN,
  TILT,
  INK,
  ICE_WIRE,
  COVER_WIRE,
  HUB_WIRE,
  SIGHT,
  ICE,
  COVER,
  HUB,
  PAPER,
  DRAW,
  IMPACT,
  RULE,
  SHEET,
  REVEAL
} from './pose.js'

const QUARTER = TURN / 4

// First expose the seams, then lose the material. Keep a complete drawing
// under the descending frames until the camera reaches the normal.
export default (pose, time, stop) => {
  const delta = ASSEMBLY_ANGLE + (stop % TURN),
    shortest = delta - Math.round(delta / QUARTER) * QUARTER,
    align = ramp(time, 0.14, 1.88),
    rise = 1 - ramp(time, 2.78, RISE_END),
    lift = ramp(time, 0.4, 2.08) * rise,
    remain = ICE_FRAME - PAPER_START,
    age =
      JOIN -
      (JOIN - ICE_FRAME) * ramp(time, 2.95, 4.2) -
      remain * 0.41 * progress(time, 4.2, 5.18) -
      remain * 0.59 * progress(time, 5.18, 6.56) -
      PAPER_START * ramp(time, 6.56, 7.38)
  stackSet(
    pose,
    rise,
    lift,
    ramp(time, 0.57, 2.2) * rise,
    ramp(time, 0.26, 1.86) * rise,
    ramp(time, 0.45, 2.12)
  )
  pose[SPIN] = ASSEMBLY_ANGLE - shortest * (1 - align)
  pose[IMPACT] = 0
  pose[TILT] = (TILT_BASE + TILT_BACK * align) * rise
  pose[SHEET] = ramp(time, 0.18, 1.28)
  pose[RULE] = ramp(time, 0.44, 2.14) * (1 - ramp(time, HATCH_CUT, 3.35))
  pose[INK] = ramp(time, 0.82, 1.92)
  pose[REVEAL] = ramp(time, 0, 0.94)
  pose[DRAW] = Math.max(0, age)
  pose[ICE_WIRE] = 1 - progress(time, 3.16, 4.14)
  pose[COVER_WIRE] = 1 - progress(time, 2.88, 3.7)
  pose[HUB_WIRE] = 1 - progress(time, 3.4, 4.23)
  pose[SIGHT] = 1 - ramp(time, 4.02, 4.23)
  pose[ICE] = 1 - ramp(time, 1.44, 3.18)
  pose[COVER] = 1 - ramp(time, 1.08, 2.92)
  pose[HUB] = 1 - ramp(time, 1.72, 3.28)
  pose[PAPER] = ramp(age, PAPER_START, PAPER_END)
}
