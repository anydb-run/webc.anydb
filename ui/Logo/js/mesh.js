import join from '../../../ext/webc/wgpu/geo/strip.js'
import { STRIDE } from '../../../ext/webc/wgpu/gpu.js'
import { TURN } from '../../../ext/webc/ease/_.js'
import { QUAD } from './layer.js'
import { MARK } from './pose.js'

// Model coordinates are half the units of res/src/logo.svg, with Y up.
export const SCALE = 512,
  DENSITY = 8,
  TRACE_MAX = 32767

const SEGMENT_COUNT = 48,
  QUAD_STEP = 4,
  ARC_STEP = 10,
  { cos, sin, atan2, hypot, round } = Math,
  polar = (r, a) => [r * cos(a), r * sin(a)],
  logo = (x, y) => [(x - MARK) / 2, (MARK - y) / 2],
  blade = () => {
    const path_li = [],
      line = (x, y) => path_li.push(logo(x, y)),
      quad = (cx, cy, x, y) => {
        const [a, b] = path_li.at(-1),
          [u, v] = logo(cx, cy),
          [c, d] = logo(x, y)
        for (let i = 1; i <= QUAD_STEP; ++i) {
          const t = i / QUAD_STEP,
            s = 1 - t
          path_li.push([
            s * s * a + 2 * s * t * u + t * t * c,
            s * s * b + 2 * s * t * v + t * t * d
          ])
        }
      }
    line(73.42, 9.65)
    quad(78, 9.21, 77.04, 13.71)
    line(71.67, 38.96)
    quad(71.17, 41.31, 68.85, 40.7)
    const start = atan2(MARK - 40.7, 68.85 - MARK),
      end = atan2(MARK - 49.79, 44.91 - MARK)
    for (let i = 1; i <= ARC_STEP; ++i) {
      const a = start + ((end - start) * i) / ARC_STEP
      path_li.push(polar(11.9, a))
    }
    quad(43.57, 51.79, 41.23, 51.29)
    line(21.68, 47.13)
    quad(17.18, 46.18, 18.45, 41.75)
    line(24.93, 19.17)
    quad(26.39, 14.09, 31.65, 13.59)
    return path_li.reverse()
  }

// Three strips per plate. Each ring duplicates its first vertex at the seam.
export default () => {
  const outline = blade(),
    ring_count = outline.length + SEGMENT_COUNT + 2,
    vertex_count = 3 * ring_count + 2 + QUAD,
    index_count = 6 * ring_count + 8,
    buffer = new ArrayBuffer(vertex_count * STRIDE + index_count * 2),
    data = new Int16Array(buffer, 0, vertex_count * 4),
    index_li = new Uint16Array(buffer, data.byteLength),
    point = (x, y, z, trace) => {
      data[pos++] = round(x * SCALE)
      data[pos++] = round(y * SCALE)
      data[pos++] = z
      data[pos++] = trace
    },
    plate = (path_li, cx, cy) => {
      const count = path_li.length,
        anchor = pos / 4,
        first = anchor + 1
      let length = 0
      // Cache the perimeter prefix and outward normal together.
      for (let i = 0; i < count; ++i) {
        const edge = path_li[i],
          next = path_li[(i + 1) % count],
          dx = next[0] - edge[0],
          dy = next[1] - edge[1],
          span = hypot(dx, dy)
        edge.push(length, -dy / span, dx / span)
        length += span
      }
      point(cx, cy, 0, 0)
      let prev = path_li[count - 1]
      for (let i = 0; i <= count; ++i) {
        const edge = path_li[i % count],
          [x, y, distance, nx, ny] = edge,
          inset = 0.32 / (1 + prev[3] * nx + prev[4] * ny)
        point(
          x + (prev[3] + nx) * inset,
          y + (prev[4] + ny) * inset,
          0,
          i === count ? TRACE_MAX : round((TRACE_MAX * distance) / length)
        )
        index_li[cursor++] = first + i
        index_li[cursor++] = anchor
        prev = edge
      }
      for (let z = -1; z >= -2; --z) {
        const base = pos / 4
        cursor = join(index_li, base, cursor)
        for (let i = 0; i <= count; ++i) {
          const [x, y] = path_li[i % count]
          point(x, y, z, data[(first + i) * 4 + 3])
          index_li[cursor++] = base + i
          index_li[cursor++] = base + i - count - 1
        }
      }
    }
  let pos = 0,
    cursor = 0
  plate(outline, ...logo(49, 25))
  const split = cursor
  plate(
    Array.from({ length: SEGMENT_COUNT }, (_, i) =>
      polar(9, (TURN * i) / SEGMENT_COUNT)
    ),
    0,
    0
  )
  for (const y of [-1, 1]) {
    for (const x of [-1, 1]) point(x, y, 0, 0)
  }
  return [data, index_li, split]
}
