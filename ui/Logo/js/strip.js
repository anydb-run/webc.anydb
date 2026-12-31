import { PAPER_FLOW_START } from './timing.js'

export default /* wgsl */ `
// A tracing pass leads the retreating material. The section lines shorten
// in sequence as the underlying drawing becomes an empty outline.
fn stripMaterial(v: Vertex, solid: vec3f, aa: f32, mark: f32) -> vec4f {
  let frame = framework(v, THICKNESS[v.layer], aa);
  let hub = v.layer == 3u;
  let section = v.layer == 2u;
  let trace = smoothstep(-0.05, 0.05, pose.fold.w * 1.1 - v.trace - 0.05);
  let wire = max(frame * trace, mark * pose.fold.w);
  let r = length(v.local);
  let fill = select(v.stage, smoothstep(${PAPER_FLOW_START}, 1., v.stage), section);
  let limit = select(9.8 + 27. * fill, 9.6 * fill, hub);
  let surface = smoothstep(-aa, aa, limit - r) * smoothstep(0., 0.18, fill);
  let dotInk = (1. - smoothstep(0.88 - aa, 0.88 + aa, r)) * pose.wire.z;
  let mask = select(surface, max(surface, dotInk), hub);
  let ink = mix(INK, MARK_INK, mask * select(1., 0., section || v.layer == 1u));
  let alpha = max(wire, mask);
  if (alpha < ALPHA_EPS) { discard; }
  let paint = mix(solid, vec3f(0.08, 0.39, 0.88), select(0., 1. - smoothstep(0., 0.28, fill), hub));
  return vec4f(mix(paint, ink, wire), 1.) * alpha;
}
`
