import { progress, ramp } from '../../../ext/webc/ease/_.js'
import {
  PAPER_START,
  PAPER_END,
  RISE_END,
  TILT_BASE,
  ICE_FRAME,
  ICE_RIM,
  COVER_FRAME,
  COVER_RIM,
  HUB_FRAME,
  HUB_RIM,
  ICE_START,
  ICE_END,
  COVER_START,
  COVER_END,
  HUB_START,
  HUB_END,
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
  LOWER,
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
  pose[LOWER] = lower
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
    rise = ramp(age, PAPER_END, RISE_END),
    close = ramp(finish, 0, 1),
    lift = 1 - close,
    paper = ramp(age, PAPER_START, PAPER_END),
    // An upper frame starts rising before the lower liquid reaches its rim.
    ice = progress(age, ICE_FRAME, ICE_RIM),
    blue = progress(age, COVER_FRAME, COVER_RIM),
    disc = progress(age, HUB_FRAME, HUB_RIM),
    // Fix the foundation before raising the other layers along the bore.
    lower = ramp(lift, 0.41, 0.99) * ramp(ice, 0, 0.74),
    upper = ramp(lift, 0.27, 0.91) * ramp(blue, 0, 0.78),
    cap = ramp(lift, 0.04, 0.72) * ramp(disc, 0, 0.87),
    settle = 1 - ramp(elapsed, CLOSED - 0.9, INTRO)
  pose[SPIN] = ASSEMBLY_ANGLE * lift
  pose[TILT] = rise * (TILT_BASE + 0.85 * ramp(lift, 0.02, 0.9) + 0.04 * settle)
  stackSet(pose, rise, lower, upper, cap, ramp(lift, 0.3, 0.98))
  pose[INK] = ramp(lift, 0.42, 0.9)
  pose[ICE_WIRE] = ice
  pose[COVER_WIRE] = blue
  pose[HUB_WIRE] = disc
  pose[SIGHT] = ramp(disc, 0, 0.32)
  pose[ICE] = ramp(age, ICE_START, ICE_END)
  pose[COVER] = ramp(age, COVER_START, COVER_END)
  pose[PAPER] = paper
  pose[HUB] = ramp(age, HUB_START, HUB_END)
  pose[DRAW] = age
  pose[RULE] = ramp(age, 3.1, 6.04) * (1 - ramp(finish, 0.05, 0.52))
  pose[SHEET] = 1 - ramp(finish, 0.26, 0.86)
}
