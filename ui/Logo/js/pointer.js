import { $on, $point, $un } from '../../../ext/webc/dom/_.js'
import { pointDoc } from '../../../ext/webc/wgpu/point.js'
import field from './field.js'

const TOUCH = 'touch'

// Reuse global pointer tracking from wgpu while owning press/tap gesture semantics.
export default (host, aim, press, activate, wake) => {
  const view = window.visualViewport
  let active,
    pose_ref,
    cancelled = false
  const cancel = () => {
      if (active === undefined) return
      active = undefined
      cancelled = true
      press(false)
      wake()
    },
    [pointLocate, pointStop, pointReset] = pointDoc(
      host,
      (rect, point, fresh) => {
        const safe = field(pose_ref, rect, view, point)
        if (!point) return
        const x = (point.clientX - rect.left) / rect.width - 0.5,
          y = (point.clientY - rect.top) / rect.height - 0.5,
          tracking = point.pointerType !== TOUCH
        aim(x, y, tracking, tracking && host.matches(':hover'), fresh, safe)
      },
      () => {
        cancel()
        aim(0, 0, false)
      },
      wake,
      cancel
    ),
    down = (event) => {
      if (!event.isPrimary || event.button !== 0) return
      active = event.pointerId
      cancelled = false
      wake()
      press(true)
    },
    up = (event) => {
      if (event.pointerId !== active) return
      const [x, y] = $point(host, event)
      if (x < 0 || x > 1 || y < 0 || y > 1) return cancel()
      active = undefined
      press(false)
      wake()
    }
  return [
    (pose, force = false) => {
      pose_ref = pose
      return pointLocate(force)
    },
    $un([
      pointStop,
      $on(host, 'pointerdown', down),
      $on(host, 'pointerup', up),
      $on(host, 'tap', (event) => {
        if (!event.detail || !cancelled) activate()
      })
    ]),
    pointReset
  ]
}
