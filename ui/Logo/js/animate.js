import { $toggle, $un } from '../../../ext/webc/dom/_.js'
import loop, { NEXT, STOP } from '../../../ext/webc/wgpu/loop.js'
import pointer from './pointer.js'
import motion, { BUSY } from './motion.js'
import { HOVER } from './pose.js'

const ATTRACT = 'Attract',
  DISABLED = 'aria-disabled',
  LABEL = 'aria-label'

export default (host, pose, draw, un) => {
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
    tick = (dt, reduced, force) => {
      const rect = locate(pose, force),
        moving = step(dt, reduced)
      stateSet(action(), !!pose[HOVER])
      try {
        draw(force, rect)
      } catch {
        un()
        return STOP
      }
      if (!moving) return STOP
      return delay() || NEXT
    },
    [loopWake, loopStop] = loop(
      host,
      tick,
      (ready, is_reduced) => {
        if (!ready || is_reduced) reset()
        host.disabled = !ready || is_reduced
        if (!ready) stateSet(BUSY, false)
      },
      (gap) => step(gap)
    )
  wake = loopWake
  return $un([pointerStop, loopStop])
}
