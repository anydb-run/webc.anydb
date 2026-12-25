import { vec3 } from '../../../ext/webc/wgpu/draft/_.js'
import {
  AXIS_ALPHA,
  AXIS_DASH,
  AXIS_X,
  AXIS_Y,
  DOT_RADIUS,
  LINE_AXIS,
  LINE_RIM,
  RIPPLE_COL
} from './const.js'

export default /* wgsl */ `
fn seedScale() -> f32 {
  return max(1., pose.pixel * 1.45);
}

// Hand-drafted opening with zero solid fill circle and pixel-exact handoff at t = 1:
// 1. place a crisp 3px dot at the origin
// 2. draw crosshair axes symmetrically outward from the dot
// 3. stroke the hollow outer ring clockwise from 12 o'clock
// 4. expand dot, axes and ring together into elevation() + plan()
fn seedInk(p: vec2f, aa: f32) -> vec4f {
  let t = pose.fold.x;
  let u = mix(pose.fold.y, 1., t);
  let draft = pose.seed_draft;
  let small = seedScale();
  let r = length(p);
  let dot_r = mix(1.5 * pose.pixel, ${DOT_RADIUS}, t);
  let dot_aa = mix(aa, max(0.06, pose.pixel * 0.65), t);
  let dot = (1. - smoothstep(dot_r - dot_aa, dot_r + dot_aa, r)) * smoothstep(0., 0.14, u);

  let radius = mix(7.15 * pose.seed.y * small, PLAN_RADIUS * PLAN_SCALE, t);
  let ext_base = radius + 3.65 * pose.seed.z * small;
  let ext_x = mix(ext_base, ${AXIS_X}., t);
  let ext_y = mix(ext_base, ${AXIS_Y}., t);
  let w_axis = mix(${LINE_AXIS} * 1.15 * small, ${LINE_AXIS}, t);
  let axes_raw = axesDraft(p, ext_x, ext_y, smoothstep(0.18, 1., u), smoothstep(0.26, 1., u), w_axis, 0., aa);
  let q = abs(p);
  let dash = step(0.38, fract((q.x + q.y) / ${AXIS_DASH} + 0.5));
  let dash_mix = smoothstep(0.15, 0.9, t);
  let axis = axes_raw * mix(0.72, ${AXIS_ALPHA} * mix(1., dash, dash_mix), dash_mix);

  // Clockwise hollow outer ring (no solid disc fill).
  let edge = r - radius;
  let w_ring = mix(${LINE_RIM} * 1.12 * small, ${LINE_RIM}, t);
  let turn = fract(0.25 - atan2(p.y, p.x) / 6.2831853);
  let ring_p = mix(draft.x, 1., t);
  let rim = pen(edge, w_ring, aa) * step(turn, ring_p) * smoothstep(0., 0.04, ring_p);

  var colour = INK;
  var alpha = max(max(dot, rim), axis);
  let wave = pose.seed.w;
  if (wave > 0.) {
    let front = edge - 16. * (1. - (1. - wave) * (1. - wave)) * small;
    let echo = pen(front, 0.14 * small, aa);
    let fade = smoothstep(0., 0.19, wave) * (1. - smoothstep(0.19, 1., wave)) * (1. - smoothstep(0., 0.22, t));
    let ripple = 0.31 * echo * fade;
    colour = mix(colour, ${vec3(RIPPLE_COL)}, saturate(ripple - alpha) * 2.);
    alpha = max(alpha, ripple);
  }
  return vec4f(colour, 1.) * alpha;
}
`
