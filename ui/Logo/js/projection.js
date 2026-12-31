import { ASSEMBLY_YAW } from '../../../ext/webc/wgpu/draft/_.js'
import { SCALE, TRACE_MAX } from './mesh.js'
import { SPAN } from './pose.js'
import { PAPER_SPAN, PAPER_START, PAPER_STEP } from './timing.js'
import {
  BLADE_COUNT,
  CORE_ID,
  LIQUID_ID,
  GUIDE_ID,
  LENS_ID,
  POINTER_ID
} from './layer.js'

export default /* wgsl */ `
// Tight disk-space octagon covering the full black hole inclination and pull range.
@vertex fn flatVertex(@builtin(vertex_index) vid: u32, @builtin(instance_index) id: u32) -> FlatVertex {
  if (id == ${LENS_ID}u) {
    let sx = select(-1., 1., vid >= 4u);
    let top = (vid & 1u) != 0u;
    let mid = vid >= 2u && vid <= 5u;
    let local = vec2f(
      sx * select(45.5, select(18., 20., top), mid),
      select(select(-13., 16., top), select(-25.5, 36., top), mid)
    );
    return FlatVertex(vec4f(rotate(local, pose.roll) / halfSpan(), 0.1, 1.), local, HOLE, 1., lensParams());
  }
  let v = vec2f(select(-1., 1., (vid & 1u) != 0u), select(-1., 1., vid > 1u));
  if (id == ${GUIDE_ID}u) {
    let extent = select(22., 27., pose.seed.w > 0.) * seedScale();
    let local = v * select(extent, EXTENT, pose.fold.x > 0.);
    return FlatVertex(vec4f(local / halfSpan(), 0., 1.), local, 4u, 1., vec4f(0.));
  }
  let o = dustVertex(v, id);
  return FlatVertex(o.clip, o.local, o.layer, o.stage, vec4f(0.));
}

@vertex fn vertex(@location(0) model: vec4i, @builtin(instance_index) id: u32) -> Vertex {
  let v = vec2f(model.xy) / ${SCALE}.;
  // Draw translucent drafting stages from the ground up.
  if (id >= ${POINTER_ID}u) { return dustVertex(v, id); }
  if (id == ${LENS_ID}u) { return screen(v * EXTENT, rotate(v * EXTENT, -pose.roll), 0.1, HOLE, 1.); }
  let liquid = id == ${LIQUID_ID}u;
  let layer = select(2u - id / ${BLADE_COUNT}u, max(3u, id - ${LIQUID_ID - 3}u), id >= ${CORE_ID}u);
  let part = min(layer, 3u);
  let blade = id % ${BLADE_COUNT}u;
  let order = f32(blade);
  let size = pose.size[part];
  // Exploit four-fold rotational symmetry with exact quarter-turn swaps.
  let q = select(select(v, vec2f(v.y, -v.x), blade == 1u), select(-v, vec2f(-v.y, v.x), blade == 3u), blade >= 2u);
  var xy = rotate(q, pose.spin);
  var z = pose.height[part];
  if (layer == 3u) {
    xy = v;
  } else if (layer == 4u) {
    return screen(v * EXTENT, v * EXTENT, 0.99, layer, 0.);
  } else if (layer == 5u) {
    xy = 36. * v;
    z = pose.height.z - 0.76;
  } else if (layer == 6u) {
    xy = EXTENT * v;
    z = pose.height.x + 0.05;
  }
  let stage = select(select(size, (pose.time - ${PAPER_START} - ${PAPER_STEP} * order) / ${PAPER_SPAN}, layer == 2u), 1., liquid);
  let thickness = THICKNESS[part];
  let frame = contour(part, stage);
  var height = thickness * extrusion(frame);
  // Extrude from the bottom plane. The initial stroke stays anchored.
  if (part != 2u && layer <= 3u && !liquid) { z -= thickness - height; }
  if (liquid) {
    let fill = reservoir(v, size, thickness);
    xy = fill.xy;
    height = fill.z;
    z -= thickness - height;
  }
  let depth = select(0., select(0.16, max(0.16, height), model.z == -2), model.z < 0);
  let follow = 1. - pose.sheet;
  let side = rotate(vec2f(xy.x, z - depth), ${ASSEMBLY_YAW} * (1. - pose.ink) - pose.yaw * follow);
  let up = rotate(vec2f(xy.y, side.y), pose.pitch * follow - pose.tilt - ${ASSEMBLY_YAW} * pose.pressure);
  let zoom = mix(1., PLAN_SCALE, pose.ink);
  let clip = vec4f(vec2f(side.x, up.x) * (zoom / halfSpan()), 0.5 - up.y / ${SPAN}., 1.);
  return Vertex(clip, xy, select(0., 1., model.z < 0), depth, layer, f32(model.w) / ${TRACE_MAX}., stage, blade);
}
`
