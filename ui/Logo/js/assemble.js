import { progress, ramp } from '../../../ext/webc/wgpu/math.js'
import {
  ASSEMBLY_ANGLE,
  INTRO,
  PLAN,
  START,
  CLOSED,
  DRAW_END,
  JOIN
} from './timing.js'
import {
  BASE,
  BLUR,
  CAP,
  COVER,
  COVER_WIRE,
  ICE_WIRE,
  HUB_WIRE,
  SIGHT,
  DRAW,
  HEIGHT,
  HUB,
  ICE,
  INK,
  LENS,
  MIDDLE,
  OPEN,
  PAPER,
  RISE,
  RULE,
  SHEET,
  SPIN,
  TILT,
  TIP_X,
  TOP
} from './pose.js'

export const stackSet = (pose, rise, lower, upper, cap, drop) => {
  const base = -2.24 - 16 * rise * drop,
    middle = base + 1.42 + 14.9 * lower,
    top = middle + 3.22 + 13.1 * upper
  pose[OPEN] = (lower + upper) / 2
  pose[CAP] = cap
  pose[TOP] = top
  pose[MIDDLE] = middle
  pose[BASE] = base
  pose[HEIGHT] = top + 0.8 + 21 * cap
  pose[RISE] = rise
  pose.fill(0, BLUR, DRAW)
  pose.fill(0, LENS, TIP_X)
}

export default (pose, elapsed) => {
  // Preserve the drawing pace, then leave time for the guides to retract.
  const finish = progress(elapsed, DRAW_END, CLOSED),
    age =
      elapsed < DRAW_END
        ? JOIN * progress(elapsed, START, DRAW_END)
        : JOIN + (PLAN - JOIN) * finish,
    rise = ramp(age, 3.15, 4.22),
    close = ramp(finish, 0, 1),
    lift = 1 - close,
    paper = ramp(age, 0.98, 3.15),
    // An upper frame starts rising before the lower liquid reaches its rim.
    ice = progress(age, 3.16, 4.38),
    blue = progress(age, 3.93, 5.3),
    disc = progress(age, 4.69, 6.05),
    // Fix the foundation before raising the other layers along the bore.
    lower = ramp(lift, 0.41, 0.99) * ramp(ice, 0, 0.74),
    upper = ramp(lift, 0.27, 0.91) * ramp(blue, 0, 0.78),
    cap = ramp(lift, 0.04, 0.72) * ramp(disc, 0, 0.87),
    settle = 1 - ramp(elapsed, CLOSED - 0.9, INTRO)
  pose[SPIN] = ASSEMBLY_ANGLE * lift
  pose[TILT] = rise * (0.24 + 0.85 * ramp(lift, 0.02, 0.9) + 0.04 * settle)
  stackSet(pose, rise, lower, upper, cap, ramp(lift, 0.3, 0.98))
  pose[INK] = ramp(lift, 0.42, 0.9)
  pose[ICE_WIRE] = ice
  pose[COVER_WIRE] = blue
  pose[HUB_WIRE] = disc
  pose[SIGHT] = ramp(disc, 0, 0.32)
  pose[ICE] = ramp(age, 3.9, 5.53)
  pose[COVER] = ramp(age, 5.21, 7.1)
  pose[PAPER] = paper
  pose[HUB] = ramp(age, 7.22, 8.87)
  pose[DRAW] = age
  pose[RULE] = ramp(age, 3.1, 6.04) * (1 - ramp(finish, 0.05, 0.52))
  pose[SHEET] = 1 - ramp(finish, 0.26, 0.86)
}
