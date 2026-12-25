import { $toggle, $un } from '../../../ext/webc/dom/_.js'
import loop, { NEXT, SKIP, STOP } from '../../../ext/webc/wgpu/loop.js'
import pointer from './pointer.js'
import motion, { BUSY } from './motion.js'
import callout from './callout.js'
import { HOVER } from './pose.js'

const ATTRACT = 'Attract',
  DISABLED = 'aria-disabled',
  LABEL = 'aria-label'

export default (host, pose, draw, hide, connect) => {
  let attracted = false,
    interactive,
    wake = () => {}
  const [step, aim, replay, action, press, delay] = motion(pose),
    label_li = ['AnyDB', host.dataset.start, host.getAttribute(LABEL)],
    activate = () => {
      wake()
      replay()
    },
    [locate, pointerStop, reset] = pointer(host, aim, press, activate, () =>
      wake()
    ),
    [dimUpdate, dimStop] = callout(host),
    stateSet = (command, hover) => {
      if (interactive !== command) {
        interactive = command
        host.setAttribute(DISABLED, String(!command))
        host.setAttribute(LABEL, label_li[command])
      }
      if (attracted !== hover) {
        attracted = hover
        $toggle(host, ATTRACT, attracted)
      }
    },
    hover = connect?.(() => wake()),
    tick = (dt, reduced, force) => {
      const tracking = hover?.(dt),
        rect = locate(pose, force),
        moving = step(dt, reduced)
      stateSet(action(), !!pose[HOVER])
      if (!draw(force, rect)) return SKIP
      dimUpdate(pose, rect)
      if (!moving) return STOP
      return tracking ? NEXT : delay() || NEXT
    },
    [loopWake, loopStop] = loop(
      host,
      tick,
      (ready, is_reduced) => {
        host.disabled = !ready || is_reduced
        if (host.disabled) {
          hide?.()
          dimStop()
          reset()
          stateSet(BUSY, false)
        }
      },
      (gap) => step(gap)
    )
  wake = loopWake
  return $un([pointerStop, dimStop, loopStop])
}
