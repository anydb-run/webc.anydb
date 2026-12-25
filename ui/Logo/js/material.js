import { vec3 } from '../../../ext/webc/wgpu/draft/_.js'
import {
  BLADE_BOT,
  BLADE_TOP,
  COBALT_BOT,
  COBALT_TOP,
  DOT_RADIUS,
  HATCH_WEIGHT,
  HUB_BOT,
  HUB_LIQUID,
  HUB_TOP,
  HUB_WALL,
  LINE_AXIS,
  PAPER,
  SPACER_TINT,
  WALL_TINT
} from './const.js'
import { HATCH_CUT } from './timing.js'

export default /* wgsl */ `
@fragment fn flatFragment(v: FlatVertex) -> @location(0) vec4f {
  let aa = max(0.06, 0.65 * fwidth(v.local.x));
  if (v.layer == 4u) { return seedInk(v.local, aa); }
  if (v.layer == HOLE) { return blackHoleCore(v.local, v.param); }
  if (v.layer == CURSOR) { return cursorColour(v.local); }
  return dustColour(v.local, v.stage);
}

@fragment fn fragment(v: Vertex) -> @location(0) vec4f {
  let p = v.local;
  let dx = dpdx(p);
  let dy = dpdy(p);
  let slope = dpdx(v.depth);
  let pixel = max(0.06, 0.65 * (abs(dx.x) + abs(dy.x)));
  if (v.layer == CURSOR) { return cursorColour(p); }
  if (v.layer == DUST) { return dustColour(p, v.stage); }
  if (v.layer == HOLE) { return blackHole(p); }
  let r = length(p);
  if (v.layer == 6u) { return vortex(p, r) * (1. - pose.lens); }
  if (v.layer == 4u) {
    let paper = elevation(p, pixel);
    let center = (1. - smoothstep(${DOT_RADIUS} - pixel, ${DOT_RADIUS} + pixel, r)) * (1. - pose.rise) * (1. - pose.fold.w * pose.wire.z);
    return vec4f(INK, 1.) * max(paper, center);
  }
  if (v.layer == 5u) { return vec4f(INK, 1.) * plan(p, r, pixel); }

  // The colour field stays fixed in the studio as the plates turn through it.
  let t = saturate(0.5 + (p.x - p.y) / 82.);
  let blue = mix(${vec3(BLADE_TOP)}, ${vec3(BLADE_BOT)}, t);
  let cobalt = mix(${vec3(COBALT_TOP)}, ${vec3(COBALT_BOT)}, t);
  let rim = v.edge * v.edge;
  var guide = 0.;
  var face = mix(blue, cobalt, 0.76 * pose.open);
  var wall = face * ${vec3(WALL_TINT)};
  // The drawing distinguishes cut surfaces, solid faces and the section below.
  let gap_upper = clamp((pose.height.x - pose.height.y - 3.22) / 13.1, 0., 1.);
  let gap_lower = clamp((pose.height.y - pose.height.z - 1.42) / 14.9, 0., 1.);
  if (v.layer == 1u) {
    let tint = ${vec3(SPACER_TINT)};
    let ao = mix(1., contactShadow(gap_upper, 0.34), smoothstep(0., 0.35, pose.size.x));
    face = mix(wall, spacerColor(tint, t, 0.) * ao, pose.ink);
    wall = mix(wall, spacerColor(tint, t, 1.), pose.ink);
  } else if (v.layer == 2u) {
    let n = hatchNormal(v.blade % 2u == 1u);
    let hatch = dot(p, n) / pose.spacing;
    let aa = (abs(dot(n, dx)) + abs(dot(n, dy))) / pose.spacing;
    var stroke = hatchLine(hatch, aa, ${HATCH_WEIGHT});
    if (pose.fold.w > 0.) {
      // Neighbouring hatch lines retract in order, along their tangents.
      let row = floor(hatch) * pose.spacing;
      let along = dot(p, vec2f(n.y, -n.x));
      stroke *= smoothstep(-pixel, pixel, (pose.time - ${HATCH_CUT}) * 115. - row - 0.53 * along);
    }
    let ao = mix(1., contactShadow(gap_lower, 0.38), smoothstep(0., 0.35, pose.size.y));
    let paper = mix(${vec3(PAPER)}, INK, stroke * 0.84) * ao;
    face = mix(wall, paper, pose.ink);
    wall = mix(wall, INK, pose.ink);
  } else if (v.layer == 3u) {
    let disc = mix(${vec3(HUB_TOP)}, ${vec3(HUB_BOT)}, saturate(0.5 - p.y / 18.));
    let axis = max(pen(p.x, ${LINE_AXIS}, max(0.001, (abs(dx.x) + abs(dy.x)) * 0.5)), pen(p.y, ${LINE_AXIS}, max(0.001, (abs(dx.y) + abs(dy.y)) * 0.5)));
    let hubAa = max(0.001, (abs(dot(p, dx)) + abs(dot(p, dy))) / max(r, 0.0001) * 0.5);
    let hub = pen(r - 7.2, 0.105, hubAa);
    let reach = pose.wire.z * mix(2.6, 1.55, smoothstep(0.6, 1., pose.size.w));
    let crosshair = axis * pose.wire.z * (1. - smoothstep(reach - 0.18, reach + 0.18, r));
    let mark = crosshair + 0.64 * hub * smoothstep(0.34, 0.88, pose.wire.w);
    guide = mark;
    if (v.stage < 1. && pose.fold.w == 0.) { return hubWire(v, mark, pixel); }
    face = mix(disc, MARK_INK, pose.hub * step(1., pose.size.w) * mark);
    wall = ${vec3(HUB_WALL)};
    let liquid = (1. - pose.fold.w) * (1. - smoothstep(0.78, 1., pose.size.w));
    face = mix(face, ${vec3(HUB_LIQUID)}, liquid * (0.26 + 0.7 * rim));
    let collapse = 1. - smoothstep(0., 0.82, pose.lens);
    face *= collapse;
    wall *= collapse;
  }
  // Soft directional shading on the milled sidewalls.
  wall *= 1. - 0.18 * slope / (0.2 + abs(slope));
  let side = smoothstep(0., 0.16, v.depth);
  let solid = mix(face, wall, max(side, rim * 0.8));
  if (pose.fold.w > 0.) { return stripMaterial(v, solid, pixel, guide); }
  if (v.stage < 1.) { return injection(v, solid, THICKNESS[v.layer], pixel); }
  return vec4f(solid, 1.) * select(1. - pose.blur, 1., v.layer == 3u);
}
`
