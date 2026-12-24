import './_.styl'
import { $un } from '../../ext/webc/dom/_.js'
import { mount } from '../../ext/webc/wgpu/_.js'
import animate from './js/animate.js'
import { poseMake } from './js/pose.js'
import render from './js/render.js'

// Mount 3D WebGPU AnyDB.run logo into host containing a <canvas>; falls back to static SVG.
export default (host) =>
  mount(host, async (device, el, un) => {
    const pose = poseMake(),
      [draw, stop] = await render(device, el.firstElementChild, pose)
    return $un([stop, animate(el, pose, draw, un)])
  })
