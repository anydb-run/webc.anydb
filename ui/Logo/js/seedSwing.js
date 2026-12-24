import { BEND_X, BEND_Y, PLANE_X, PLANE_Y, STRETCH, LIFT } from './pose.js'

const DAMP = 11,
  RATE = 14

// Integrate both axes of the same damped spring, including on slow frames.
export default (pose) => {
  let x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    tx = 0,
    ty = 0
  const aim = (dx, dy, distance) => {
      // Saturate travel, not range. A distant pointer still sets the bearing.
      const gain = 1 / Math.hypot(distance, 0.21)
      tx = dx * gain
      ty = -dy * gain
    },
    reset = () => {
      x = y = vx = vy = tx = ty = 0
    },
    swing = (dt, free, lift) => {
      const decay = Math.exp(-DAMP * dt),
        c = decay * Math.cos(RATE * dt),
        s = (decay * Math.sin(RATE * dt)) / RATE,
        k = (DAMP * DAMP + RATE * RATE) * s,
        dx = x - tx,
        dy = y - ty
      x = tx + (c + DAMP * s) * dx + s * vx
      y = ty + (c + DAMP * s) * dy + s * vy
      vx = (c - DAMP * s) * vx - k * dx
      vy = (c - DAMP * s) * vy - k * dy

      // Keep the ball clear of the rim even on an abrupt pointer reversal.
      const scale = free / Math.max(1, Math.hypot(x, y)),
        nx = 0.43 * x * scale * lift,
        ny = (0.23 * y * scale - 0.43) * lift,
        nz = Math.sqrt(1 - nx * nx - ny * ny)
      pose[BEND_X] = x * scale
      pose[BEND_Y] = y * scale
      pose[PLANE_X] = nx
      pose[PLANE_Y] = ny
      pose[STRETCH] = 1 / (nz * (1 + nz))
      pose[LIFT] = lift
      return (
        Math.abs(x - tx) +
          Math.abs(y - ty) +
          (Math.abs(vx) + Math.abs(vy)) / RATE >
        0.001
      )
    }
  return [swing, aim, reset]
}
