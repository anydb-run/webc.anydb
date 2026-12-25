import { canvasSize, pixelScale } from '../../../ext/webc/wgpu/gpu.js'
import targetMake from '../../../ext/webc/wgpu/target.js'
import { DENSITY } from './mesh.js'
import { FIELD, MARK, PIXEL, PULL, SPACING, SPAN } from './pose.js'

// Scale the canvas between the logo span and the expanded particle field.
export default (device, context, format, pose) => {
  let span = SPAN
  const { canvas } = context,
    [passBegin, drop] = targetMake(device, context, format),
    resize = (next, box) => {
      const width = (box ?? canvas.parentElement.getBoundingClientRect()).width
      if (!width) return false
      const unit = width / MARK
      // Match the projection without changing the button or the logo's pixel density.
      if (next !== span) {
        span = next
        canvas.style.scale = span === SPAN ? '' : String(span / SPAN)
      }
      pose[PIXEL] = 1 / unit
      pose[SPACING] = Math.max(1.85, 3.6 / unit)
      canvasSize(
        canvas,
        device,
        next,
        next,
        Math.min(DENSITY, unit * pixelScale(2, Infinity)),
        64
      )
      return true
    },
    reset = () => {
      drop()
      span = SPAN
      canvas.style.scale = ''
    }
  return [
    (encoder, screen, force, box) => {
      const next = pose[PULL] ? FIELD : SPAN
      if ((force || next !== span || !canvas.width) && !resize(next, box))
        return null
      return passBegin(encoder, screen)
    },
    drop,
    reset
  ]
}
