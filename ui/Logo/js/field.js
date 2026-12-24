import { BOUNDS, FIELD, MARK } from './pose.js'

// Intersect the enlarged canvas and the visible viewport in CSS pixels.
export default (pose, rect, view, point) => {
  const {
      offsetLeft = 0,
      offsetTop = 0,
      width = innerWidth,
      height = innerHeight
    } = view ?? {},
    half = (rect.width * FIELD) / (2 * MARK),
    x = rect.left + rect.width / 2 - offsetLeft,
    y = rect.top + rect.height / 2 - offsetTop
  pose[BOUNDS] = Math.min(half, x)
  pose[BOUNDS + 1] = Math.min(half, height - y)
  pose[BOUNDS + 2] = Math.min(half, width - x)
  pose[BOUNDS + 3] = Math.min(half, y)
  if (!point) return false
  // Restore the native pointer before the rendered arrow would be clipped.
  const dx = point.clientX - offsetLeft,
    dy = point.clientY - offsetTop
  return Math.min(dx, dy, width - dx, height - dy) > 24
}
