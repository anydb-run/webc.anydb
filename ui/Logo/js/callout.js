import Dim3d from '../../../ext/webc/Dim3d/_.js'
import { ramp } from '../../../ext/webc/ease/_.js'
import {
  DIM_X,
  DIM_Y0,
  DIM_Y1,
  DIM_Y2,
  DIM_Y3,
  HUB_RADIUS,
  INK,
  LEADER_X3,
  LEADER_Y
} from './const.js'
import { DRAW, MARK, RULE, SPAN } from './pose.js'

const TEXT_X = DIM_X + 2.6,
  SPEC_LI = [
    [TEXT_X, (DIM_Y0 + DIM_Y1) / 2, DIM_Y1 - DIM_Y0, 0],
    [TEXT_X, (DIM_Y1 + DIM_Y2) / 2, DIM_Y2 - DIM_Y1, 0],
    [TEXT_X, (DIM_Y2 + DIM_Y3) / 2, DIM_Y3 - DIM_Y2, 0],
    [LEADER_X3, LEADER_Y + 2.8, HUB_RADIUS * 2, 0, 'Ø ']
  ]

// Live dimension callouts anchored to the same coordinates as draft.js.
// Shows real CSS pixel measurements (no unit, two decimals) synchronized with pose[RULE].
export default (host) => {
  const prog_li = new Float32Array(SPEC_LI.length),
    [update, unmount] = Dim3d(host, SPEC_LI, {
      span: SPAN,
      font_size: 3.1,
      ink: INK
    })
  let last_w = 0,
    active = false
  return [
    (pose, rect) => {
      const rule = pose[RULE]
      if (rule <= 0) {
        if (!active) return false
        active = false
        return update(prog_li.fill(0), 1, 0)
      }
      active = true
      if (rect?.width) last_w = rect.width
      else if (!last_w) last_w = host.getBoundingClientRect().width
      const mark = Math.min(pose[DRAW], 2.8 + 3.6 * rule),
        unit = last_w ? last_w / MARK : 1
      prog_li[0] = ramp(mark, 3.6, 4.18)
      prog_li[1] = ramp(mark, 4.35, 5.0)
      prog_li[2] = ramp(mark, 5.3, 5.95)
      prog_li[3] = ramp(mark, 5.85, 6.32)
      return update(prog_li, unit, 0.86 * Math.min(1, rule * 1.4))
    },
    () => {
      active = false
      last_w = 0
      unmount()
    }
  ]
}
