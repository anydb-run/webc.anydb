import mesh from './js/mesh.js'
import pointer from './js/pointer.js'
import motion from './js/motion.js'
import { BOUNDS, FIELD, MARK, poseMake } from './js/pose.js'
import { HEIGHT, rayTable, WIDTH } from './js/ray.js'
import render from './js/render.js'
import { BRAKE, INTRO, START, UNDO, WAKE } from './js/timing.js'

const SIZE = 207

export default {
  name: 'AnyDB Logo',
  cssSize: SIZE,
  canvasInset: 50,
  shader: './js/shader.wgsl.js',
  poseMake,
  render,
  stats: () => {
    const [data, index_li, split] = mesh(),
      rt = rayTable()
    return {
      vertices: data.length / 4,
      indices: index_li.length,
      split,
      mesh_bytes: data.buffer.byteLength,
      ray_table: [WIDTH, HEIGHT, rt.byteLength]
    }
  },
  phases: [
    { name: 'seed', t: 0 },
    { name: 'seed_in', t: WAKE / 4 },
    { name: 'seed_wave', t: WAKE / 3 },
    { name: 'seed_follow', t: 0, ptr: [-3, 1] },
    { name: 'seed_hover', t: 0, ptr: [0.36, -0.12] },
    { name: 'drafting', t: START + 1.2 },
    { name: 'extrude_wire', t: START + 6.5 },
    { name: 'liquid_fill', t: START + 10.5 },
    { name: 'closing', t: START + 16.0 },
    { name: 'spin_vortex', t: INTRO + 5.5 },
    { name: 'blackhole_idle', t: INTRO + 13.0 },
    { name: 'blackhole_pointer', t: INTRO + 13.0, ptr: [0.25, -0.15] },
    {
      name: 'blackhole_pointer_dark',
      t: INTRO + 13.0,
      ptr: [0.25, -0.15],
      bg: '#0b1020'
    },
    { name: 'brake_mid', t: INTRO + 13.0, replay: BRAKE * 0.4 },
    { name: 'undo_mid', t: INTRO + 13.0, replay: BRAKE + UNDO * 0.45 }
  ],
  apply: (pose, ph) => {
    pose.fill(0)
    const [step, aim, replay] = motion(pose),
      n = Math.max(1, Math.ceil(ph.t / 0.05))
    for (let i = 0; i < n; ++i) step(ph.t / n, false)
    if (ph.ptr) {
      // Still frames have no pointer event to initialise the visible field.
      pose.fill((SIZE * FIELD) / (2 * MARK), BOUNDS, BOUNDS + 4)
      aim(ph.ptr[0], ph.ptr[1], true)
      for (let i = 0; i < 40; ++i) step(1 / 60, false)
    }
    if (ph.replay) {
      replay()
      const rn = Math.max(1, Math.ceil(ph.replay / 0.05))
      for (let i = 0; i < rn; ++i) step(ph.replay / rn, false)
    }
  },
  play: (host, pose) => {
    const [step, aim, replay, , press] = motion(pose),
      [locate, stop] = pointer(host, aim, press, replay, () => {})
    return {
      step: (dt) => {
        locate(pose)
        step(dt)
      },
      stop
    }
  }
}
