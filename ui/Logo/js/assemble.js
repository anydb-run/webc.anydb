import { progress, ramp } from '../../../ext/webc/ease/_.js'
import { stackPress } from '../../../ext/webc/wgpu/draft/stack.js'
import {
  TILT_BASE,
  TILT_SETTLE,
  TILT_SPAN
} from '../../../ext/webc/wgpu/draft/_.js'
import {
  PAPER_START,
  PAPER_END,
  RISE_END,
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
  IMPACT,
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

export const stackSet = (pose, rise, lower, upper, cap, drop, impact = 0) => {
  const base = -2.24 - 16 * rise * drop - 1.3 * impact,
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
    paper = ramp(age, PAPER_START, PAPER_END),
    // An upper frame starts rising before the lower liquid reaches its rim.
    ice = progress(age, ICE_FRAME, ICE_RIM),
    blue = progress(age, COVER_FRAME, COVER_RIM),
    disc = progress(age, HUB_FRAME, HUB_RIM),
    over = Math.max(0, elapsed - DRAW_END) / (CLOSED - DRAW_END),
    [c_lower, c_upper, c_cap, raw_impact] = stackPress(
      over,
      0.04,
      0.54,
      0.28,
      0.8,
      0.42,
      0.94,
      2.2,
      24,
      42
    ),
    impact = raw_impact * (1 - ramp(elapsed, INTRO - 0.3, INTRO)) || 0,
    // Top-down press: cover lands on spacer first, then both press onto the base.
    lower = c_lower * ramp(ice, 0, 0.74),
    upper = c_upper * ramp(blue, 0, 0.78),
    cap = c_cap * ramp(disc, 0, 0.87),
    settle = 1 - ramp(elapsed, CLOSED - 0.9, INTRO),
    tilt_lift = 1 - ramp(finish, 0.32, 0.98)
  pose[IMPACT] = impact
  pose[SPIN] = ASSEMBLY_ANGLE * (1 - ramp(finish, 0.15, 0.95))
  pose[TILT] =
    rise * (TILT_BASE + TILT_SPAN * tilt_lift + TILT_SETTLE * settle) +
    0.032 * impact
  stackSet(pose, rise, lower, upper, cap, c_lower, impact)
  // Keep underlying layers and plan circle intact until the upper stack covers them.
  pose[INK] = 1 - ramp(finish, 0.72, 0.96)
  pose[ICE_WIRE] = ice
  pose[COVER_WIRE] = blue
  pose[HUB_WIRE] = disc
  pose[SIGHT] = ramp(disc, 0, 0.32)
  pose[ICE] = ramp(age, ICE_START, ICE_END)
  pose[COVER] = ramp(age, COVER_START, COVER_END)
  pose[PAPER] = paper
  pose[HUB] = ramp(age, HUB_START, HUB_END)
  pose[DRAW] = age
  pose[RULE] = ramp(age, 3.1, HUB_RIM) * (1 - ramp(finish, 0.05, 0.52))
  pose[SHEET] = 1 - ramp(finish, 0.36, 0.94)
}
