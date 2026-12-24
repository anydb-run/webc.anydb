import { clamp, ramp, TURN } from '../../../ext/webc/wgpu/math.js'
import { BLUR, DRIFT, LENS, ORBIT, PRESSURE, PULSE, SPIN } from './pose.js'
import { ACCEL, BRAKE, MIN_BRAKE } from './timing.js'

const SPEED = TURN * 6,
  // The integral of u^4 (5 - 4u) gives exact travel even on slow displays.
  travel = (u) => u ** 5 * (1 - (2 * u) / 3),
  OFFSET = ACCEL * (1 - travel(1))

export const velocity = (u) => u ** 4 * (5 - 4 * u),
  acceleration = (time) => clamp(time / ACCEL),
  distance = (time, u) => SPEED * (u === 1 ? time - OFFSET : ACCEL * travel(u)),
  brakeTime = (u) => MIN_BRAKE + (BRAKE - MIN_BRAKE) * ramp(u, 0.04, 0.39),
  brakeDistance = (speed, duration, u) =>
    speed * SPEED * duration * (travel(1) - travel(u)),
  spin = (pose, angle, rate) => {
    pose[SPIN] = -(angle % TURN)
    pose[BLUR] = ramp(rate, 0.07, 0.4)
    pose[PRESSURE] = ramp(rate, 0.24, 0.8)
    pose[DRIFT] = (angle / 13) % TURN
    pose[PULSE] = (angle / 5) % TURN
    pose[LENS] = ramp(rate, 0.48, 0.99)
    pose[ORBIT] = (angle / 106) % TURN
  }
