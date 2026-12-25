import {
  EXTRUSION,
  LIQUID_FILL,
  MENISCUS,
  vec3
} from '../../../ext/webc/wgpu/draft/_.js'
import { LINE_RIB, LINE_WIRE_LOWER, LINE_WIRE_UPPER, RIM } from './const.js'
import { PAPER_FLOW_START } from './timing.js'

export default /* wgsl */ `
// Paper has staggered strokes. All raised parts use independent wire tracks.
fn contour(part: u32, stage: f32) -> f32 {
  return select(pose.wire[part], stage, part == 2u);
}

// A traced perimeter grows a second rim and vertical construction lines.
${EXTRUSION}
${MENISCUS}
${LIQUID_FILL}

fn framework(v: Vertex, thickness: f32, aa: f32) -> f32 {
  if (v.edge <= 0.) { return 0.; }
  let frame = contour(v.layer, v.stage);
  let progress = smoothstep(0., 0.45, frame);
  let drawn = step(v.trace, progress) * smoothstep(0., 0.04, frame);
  let wall = smoothstep(0., 0.24, v.edge);
  let lower = pen(thickness * extrusion(frame) - v.depth, ${LINE_WIRE_LOWER}, aa);
  let upper = pen(v.depth, ${LINE_WIRE_UPPER}, aa);
  let spacing = select(8., 12., v.layer == 3u);
  let rib = pen((fract(v.trace * spacing + 0.5) - 0.5) * 6., ${LINE_RIB}, aa);
  return drawn * wall * max(max(upper, 0.78 * lower), 0.68 * rib);
}

// A puddle spreads across the base first, then its surface rises to the rim.
fn reservoir(p: vec2f, fill: f32, thickness: f32) -> vec3f {
  let phase = fill * 9. + p.x * 0.48;
  let ripple = sin(phase + p.y * 0.43) + 0.54 * cos(1.6 * phase - p.y * 0.7);
  let height = thickness * fill + ripple * 1.7 * fill * (1. - fill);
  return vec3f(p * smoothstep(0., 0.32, fill), height);
}

// The cross stays on the fixed top plane while the liquid rises beneath it.
fn hubWire(v: Vertex, mark: f32, aa: f32) -> vec4f {
  let wire = framework(v, THICKNESS.w, aa);
  let alpha = max(mark, wire * (1. - smoothstep(0.9, 1., v.stage)));
  if (alpha < ALPHA_EPS) { discard; }
  let tint = mix(INK, MARK_INK, smoothstep(0.5, 0.73, v.stage));
  return vec4f(tint, 1.) * alpha;
}

// The meniscus advances from the bore, with a small wave against the wall.
fn injection(v: Vertex, solid: vec3f, thickness: f32, aa: f32) -> vec4f {
  let wire = framework(v, thickness, aa);
  let flow = select(v.stage, smoothstep(${PAPER_FLOW_START}, 1., v.stage), v.layer == 2u);
  if (flow <= 0.) {
    if (wire < ALPHA_EPS) { discard; }
    return vec4f(INK, 1.) * wire;
  }
  let p = v.local;
  let radius = length(p);
  let wave = meniscus(p, flow);
  let depth = v.depth / max(0.1, thickness);
  let front = flow * 27. - 2. + 0.52 * wave + depth * 0.78;
  return liquidFill(solid, ${vec3(RIM)}, INK, wire, front - (radius - 11.9), flow, aa);
}
`
