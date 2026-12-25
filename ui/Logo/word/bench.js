import svg from '../res/wordmark.svg' with { type: 'text' }
import asset from '../../../ext/webc/Word3d/asset.js'
import { DIRECTION } from '../../../ext/webc/wgpu/draft/letter.js'
import logo from '../bench.js'
import { poseMake } from '../js/pose.js'
import track from '../js/word.js'
import {
  drawingTime,
  HUB_RIM,
  ICE_START,
  PAPER_END,
  TITLE_DRAW
} from '../js/timing.js'
import motion from '../js/motion.js'

export default {
  ...asset(svg, '#1650c2'),
  name: 'AnyDB Word3d',
  shader: '../../../ext/webc/Word3d/js/shader.wgsl.js',
  phases: [
    { name: 'trace', t: TITLE_DRAW / 2 },
    { name: 'paper', t: drawingTime(PAPER_END) },
    { name: 'framework', t: drawingTime(HUB_RIM) },
    { name: 'spacer_fill', t: drawingTime(ICE_START + 1.0) },
    ...logo.phases.filter(({ name }) =>
      [
        'liquid_fill',
        'closing',
        'closing_25',
        'closing_55',
        'closing_80',
        'closing_95',
        'blackhole_idle',
        'undo_mid'
      ].includes(name)
    )
  ],
  apply: (params, phase) => {
    const pose = poseMake()
    logo.apply(pose, phase)
    params[DIRECTION] = -1
    track(params, pose)
  },
  play: (_, params) => {
    const pose = poseMake(),
      [step] = motion(pose)
    params[DIRECTION] = -1
    return {
      step: (dt) => {
        step(dt)
        track(params, pose)
      }
    }
  }
}
