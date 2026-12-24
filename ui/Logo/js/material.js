export default /* wgsl */ `
fn lineWidth(d: f32, width: f32, aa: f32) -> f32 {
  let w = max(0.001, aa);
  return 1. - smoothstep(width - w * 0.5, width + w * 0.5, abs(d));
}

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
    let center = (1. - smoothstep(0.82 - pixel, 0.82 + pixel, r)) * (1. - pose.rise) * (1. - pose.fold.w * pose.wire.z);
    return vec4f(INK, 1.) * max(paper, center);
  }
  if (v.layer == 5u) { return vec4f(INK, 1.) * plan(p, r, pixel); }

  // The colour field stays fixed in the studio as the plates turn through it.
  let t = saturate(0.5 + (p.x - p.y) / 82.);
  let blue = mix(vec3f(0.035, 0.69, 0.98), vec3f(0.12, 0.29, 0.89), t);
  let cobalt = mix(vec3f(0.12, 0.49, 0.97), vec3f(0.04, 0.18, 0.61), t);
  let rim = v.edge * v.edge;
  var guide = 0.;
  var face = mix(blue, cobalt, 0.76 * pose.open);
  var wall = face * vec3f(0.52, 0.62, 0.78);
  // The drawing distinguishes cut surfaces, solid faces and the section below.
  if (v.layer == 1u) {
    let ice = mix(vec3f(0.94, 0.98, 1.), vec3f(0.54, 0.75, 1.), t);
    face = mix(wall, ice, pose.ink);
    wall = mix(wall, vec3f(0.28, 0.53, 0.91), pose.ink);
  } else if (v.layer == 2u) {
    let slopeX = select(0.56, -0.56, v.blade % 2u == 1u);
    let n = vec2f(slopeX, 0.83);
    let hatch = dot(p, n) / pose.spacing;
    let aa = clamp((abs(dot(n, dx)) + abs(dot(n, dy))) / pose.spacing, 0.001, 0.5);
    var stroke = 1. - smoothstep(0.09 - aa * 0.5, 0.09 + aa * 0.5, abs(fract(hatch) - 0.5));
    if (pose.fold.w > 0.) {
      // Neighbouring hatch lines retract in order, along their tangents.
      let row = floor(hatch) * pose.spacing;
      let along = dot(p, vec2f(n.y, -n.x));
      stroke *= smoothstep(-pixel, pixel, (pose.time - 2.72) * 115. - row - 0.53 * along);
    }
    let paper = mix(vec3f(0.93, 0.97, 1.), INK, stroke * 0.84);
    face = mix(wall, paper, pose.ink);
    wall = mix(wall, INK, pose.ink);
  } else if (v.layer == 3u) {
    let disc = mix(vec3f(0.22, 0.59, 1.), vec3f(0.035, 0.22, 0.72), saturate(0.5 - p.y / 18.));
    let axis = max(lineWidth(p.x, 0.145, abs(dx.x) + abs(dy.x)), lineWidth(p.y, 0.145, abs(dx.y) + abs(dy.y)));
    let hubAa = (abs(dot(p, dx)) + abs(dot(p, dy))) / max(r, 0.0001);
    let hub = lineWidth(r - 7.2, 0.105, hubAa);
    let reach = pose.wire.z * mix(2.6, 1.55, smoothstep(0.6, 1., pose.size.w));
    let crosshair = axis * pose.wire.z * (1. - smoothstep(reach - 0.18, reach + 0.18, r));
    let mark = crosshair + 0.64 * hub * smoothstep(0.34, 0.88, pose.wire.w);
    guide = mark;
    if (v.stage < 1. && pose.fold.w == 0.) { return hubWire(v, mark, pixel); }
    face = mix(disc, MARK_INK, pose.hub * step(1., pose.size.w) * mark);
    wall = vec3f(0.04, 0.18, 0.53);
    let liquid = (1. - pose.fold.w) * (1. - smoothstep(0.78, 1., pose.size.w));
    face = mix(face, vec3f(0.11, 0.72, 1.), liquid * (0.26 + 0.7 * rim));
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
