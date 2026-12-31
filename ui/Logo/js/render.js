import {
  bufferMake,
  contextInit,
  dirtySync,
  INDEX_FORMAT
} from '../../../ext/webc/wgpu/gpu.js'
import { flatPipeline, solidPipeline } from '../../../ext/webc/wgpu/pipeline.js'
import scopeMake from '../../../ext/webc/wgpu/scope.js'
import mesh from './mesh.js'
import targetMake from './target.js'
import code from './shader.wgsl.js'
import {
  CORE,
  TITLE_AGE,
  REVEAL,
  BLUR,
  HOVER,
  HUB,
  INK,
  SHEET,
  LENS,
  PULL,
  COVER_WIRE,
  ICE_WIRE,
  HUB_WIRE,
  PAPER
} from './pose.js'
import {
  BLADE_COUNT,
  CORE_ID,
  LIQUID_ID,
  GUIDE_ID,
  FLOW_ID,
  LENS_ID,
  POINTER_ID,
  DUST_ID,
  RING_COUNT,
  DUST_COUNT,
  QUAD
} from './layer.js'
import { rayBind } from './ray.js'

export default async (device, canvas, pose) => {
  const [context, format, unconfigure] = contextInit(device, canvas),
    { queue } = device,
    { VERTEX, INDEX, UNIFORM } = GPUBufferUsage,
    [own, , dispose, guard] = scopeMake()
  own(unconfigure)
  return guard(async () => {
    const [data, index_li, split] = mesh(),
      geometry = own(bufferMake(device, data.buffer, VERTEX | INDEX)),
      index_offset = index_li.byteOffset,
      core_count = index_li.length - split,
      params = pose.subarray(0, TITLE_AGE),
      last = new Float32Array(TITLE_AGE).fill(NaN),
      uniform = own(bufferMake(device, params, UNIFORM)),
      [ray, sampler, rayDrop] = rayBind(device)
    own(rayDrop)
    const module = device.createShaderModule({ code }),
      entry_li = [
        { binding: 0, resource: { buffer: uniform } },
        { binding: 1, resource: ray },
        { binding: 2, resource: sampler }
      ],
      [solid, flat] = await Promise.all([
        solidPipeline(device, format, module, entry_li),
        flatPipeline(device, format, module, entry_li)
      ]),
      [begin, drop, reset] = targetMake(device, context, format, pose)
    own(reset)
    const guide = data.length / 4 - QUAD,
      submit_li = [null],
      draw = (force, rect) => {
        const changed = dirtySync(last, params)
        if (!force && !changed) return true
        const encoder = device.createCommandEncoder(),
          seed = pose[CORE] > 0,
          screen = seed || pose[LENS] === 1,
          pass = begin(encoder, screen, force, rect)
        if (!pass) {
          last.fill(NaN)
          return false
        }
        queue.writeBuffer(uniform, 0, params)
        if (screen) {
          flat(pass)
          if (seed) pass.draw(QUAD, 1, 0, GUIDE_ID)
        } else {
          solid(pass)
          pass.setVertexBuffer(0, geometry, 0, index_offset)
          pass.setIndexBuffer(geometry, INDEX_FORMAT, index_offset)
          if (pose[SHEET]) pass.draw(QUAD, pose[INK] ? 2 : 1, guide, GUIDE_ID)
          if (pose[BLUR] < 1 && pose[PAPER]) {
            const layer_count = pose[COVER_WIRE] ? 3 : pose[ICE_WIRE] ? 2 : 1
            pass.drawIndexed(split, layer_count * BLADE_COUNT)
          }
          if (!pose[REVEAL] && pose[HUB] > 0 && pose[HUB] < 1)
            pass.drawIndexed(core_count, 1, split, 0, LIQUID_ID)
          if (pose[HUB_WIRE]) pass.drawIndexed(core_count, 1, split, 0, CORE_ID)
          if (pose[BLUR]) pass.draw(QUAD, 1, guide, FLOW_ID)
        }
        if (pose[LENS])
          pass.draw(screen ? 8 : QUAD, 1, screen ? 0 : guide, LENS_ID)
        if (pose[PULL])
          pass.draw(
            QUAD,
            RING_COUNT + Math.ceil(DUST_COUNT * pose[PULL]),
            screen ? 0 : guide,
            DUST_ID
          )
        if (pose[HOVER]) pass.draw(QUAD, 1, screen ? 0 : guide, POINTER_ID)
        pass.end()
        submit_li[0] = encoder.finish()
        queue.submit(submit_li)
      }

    return [draw, dispose, drop]
  })
}
