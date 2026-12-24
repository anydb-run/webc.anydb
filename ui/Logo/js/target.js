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
      const unit = width / MARK,
        scale = Math.min(
          DENSITY,
          unit * Math.max(2, devicePixelRatio),
          device.limits.maxTextureDimension2D / next
        ),
        size = Math.max(64, Math.round(next * scale))
      // Match the projection without changing the button or the logo's pixel density.
      if (next !== span) {
        span = next
        canvas.style.scale = span === SPAN ? '' : String(span / SPAN)
      }
      pose[PIXEL] = 1 / unit
      pose[SPACING] = Math.max(1.85, 3.6 / unit)
      if (canvas.width !== size || canvas.height !== size)
        canvas.width = canvas.height = size
      return true
    }
  return [
    (encoder, screen, force, box) => {
      const next = pose[PULL] ? FIELD : SPAN
      if ((force || next !== span || !canvas.width) && !resize(next, box))
        return null
      return passBegin(encoder, screen)
    },
    drop
  ]
}
