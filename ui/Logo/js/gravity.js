import { follow, ramp } from '../../../ext/webc/wgpu/math.js'
import {
  CLOCK,
  HOVER,
  INCLINE,
  LENS,
  MARK,
  ORBIT,
  PITCH,
  PULL,
  ROLL,
  TIP_X,
  TIP_Y,
  TRAIL_X,
  TRAIL_Y,
  YAW
} from './pose.js'

const PULL_LIMIT = 3.2,
  DECAY = 0.001,
  // Soften the inverse-square pull near the centre and taper before the edge of the field.
  strength = (distance) =>
    (1 - ramp(distance, 0.96, 1.24)) / (1 + (distance / 0.5) ** 2)

export default (pose) => {
  let x = 0,
    y = 0,
    inside = false,
    force = 0,
    tilt = 0,
    distance = 0
  const aim = (dx, dy, radius, tracking, hover) => {
      distance = radius
      inside = hover
      force = tracking ? strength(distance) : 0
      tilt = (1 - ramp(distance, 0.5, 0.98)) / Math.max(1, distance * 2)
      x = dx
      y = dy
    },
    update = (dt, reduced) => {
      if (reduced) {
        pose[YAW] = pose[PITCH] = 0
        pose.fill(0, TIP_X, HOVER + 1)
        return
      }
      const lens = pose[LENS],
        orbit = pose[ORBIT],
        active = force >= DECAY && lens > 0.6
      pose[YAW] = follow(pose[YAW], x * tilt * 0.5, 8, dt)
      pose[PITCH] = follow(pose[PITCH], y * tilt * 0.36, 8, dt)
      pose[INCLINE] =
        lens * (0.305 + 0.14 * Math.sin(orbit) + pose[PITCH] * 0.46)
      pose[ROLL] = lens * (0.17 + 0.32 * Math.sin(orbit * 2) + pose[YAW])
      pose[HOVER] = +(active && inside)
      if (!active && !pose[PULL]) return
      const pull = follow(pose[PULL], active ? force : 0, active ? 7 : 4, dt)
      if (!active && (pull < DECAY || !lens)) {
        pose.fill(0, TIP_X, HOVER + 1)
        return
      }
      if (active) {
        // Only the rendered tip moves. Hit testing remains at the actual pointer.
        const scale = MARK - (PULL_LIMIT * pull) / Math.max(0.15, distance)
        pose[TIP_X] = x * scale
        pose[TIP_Y] = -y * scale
        if (!pose[PULL]) {
          pose[TRAIL_X] = pose[TIP_X]
          pose[TRAIL_Y] = pose[TIP_Y]
        }
      }
      pose[TRAIL_X] = follow(pose[TRAIL_X], pose[TIP_X], 7, dt)
      pose[TRAIL_Y] = follow(pose[TRAIL_Y], pose[TIP_Y], 7, dt)
      pose[PULL] = pull
      pose[CLOCK] = (pose[CLOCK] + dt) % 60
    }
  return [update, aim]
}
