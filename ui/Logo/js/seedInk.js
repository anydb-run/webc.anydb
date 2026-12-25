export default /* wgsl */ `
fn seedScale() -> f32 {
  return max(1., pose.pixel * 1.45);
}

// A diffuse sky and a blue lower hemisphere give the ball volume without a glint.
fn seedBall(q: vec2f, lift: f32) -> vec3f {
  let flat = mix(vec3f(0.06, 0.65, 0.96), vec3f(0.09, 0.29, 0.85), saturate(0.5 + (q.x - q.y) / 2.6));
  if (lift == 0.) { return flat; }
  let n = vec3f(q, sqrt(saturate(1. - dot(q, q))));
  let light = dot(n, vec3f(-0.48, 0.65, 0.59));
  let blue = mix(vec3f(0.014, 0.085, 0.46), vec3f(0.08, 0.38, 0.95), smoothstep(-0.55, 0.65, light));
  let sky = mix(blue, vec3f(0.15, 0.79, 1.), smoothstep(0.48, 1.1, light));
  let bounce = (1. - n.z) * (1. - n.z) * (0.5 - 0.5 * n.y);
  return mix(flat, sky + vec3f(0.05, 0.34, 0.48) * bounce, lift);
}

// The rim, ticks and wave share a tilted plane. The spherical core stays round.
fn seedInk(p: vec2f, aa: f32) -> vec4f {
  let t = pose.fold.x;
  let small = seedScale();
  let normal = pose.plane.xy;
  let lift = pose.plane.w;
  let plane = p + normal * (dot(p, normal) * pose.plane.z);
  let q = abs(plane);
  let r = length(plane);
  let life = pose.seed_life;
  let bloom = mix(life.x, 1., t);
  let glow = life.y * (1. - t);
  let core = mix(4.25 * small * pose.seed.x * max(0.08, bloom), 0.82, t);
  let ring_bloom = mix(0.28 + 0.72 * smoothstep(0.15, 0.95, life.x), 1., t);
  let radius = mix((7.15 * pose.seed.y * ring_bloom + 1.32 * lift) * small, PLAN_RADIUS * PLAN_SCALE, t);
  let center = (1.95 * (pose.fold.yz + life.zw * (1. - t)) + vec2f(0., 0.52 * lift)) * small;
  let ball = p - center;
  let vel = pose.seed_vel.xy * (1. - t);
  let spd = length(vel);
  // Area-preserving 2D squash/stretch along the instantaneous hop velocity.
  var shape = ball;
  if (spd > 0.05) {
    let dir = vel / spd;
    let s = min(0.14, spd * 0.055);
    let perp = vec2f(-dir.y, dir.x);
    shape = vec2f(dot(ball, dir) / (1. + s), dot(ball, perp) * (1. + s));
  }
  let d = length(shape);
  let draft = pose.seed_draft;
  let ext = extrusion(draft.z) * (1. - smoothstep(0.85, 1., draft.w)) * (1. - t);
  let shift = vec2f(0.16, -0.34) * core * ext;
  let d_low = length(shape - shift);
  var inner_col = vec4f(0.);
  if (ext > 0.01 && d_low < core + aa) {
    let low_rim = pen(d_low - core, max(0.16, core * 0.045), aa);
    let low_in = 1. - smoothstep(core - aa, core + aa, d_low);
    let wall_col = mix(vec3f(0.84, 0.93, 1.), vec3f(0.08, 0.34, 0.86), draft.w);
    let wall_a = max(low_rim, low_in * 0.72);
    inner_col = vec4f(mix(wall_col, INK, low_rim * 0.85), 1.) * wall_a;
  }
  if (d < core + aa) {
    let ink = seedBall(shape / core, max(lift, 0.55 * ext));
    let lit = mix(ink, vec3f(0.68, 0.94, 1.), saturate(glow * 0.65));
    let pitch = max(0.85, core * 0.28);
    let disc = draftDisc(shape, core, vec2f(0., 1.), draft, INK, vec3f(0.93, 0.97, 1.), lit, vec3f(0.28, 0.84, 1.), pitch, aa, aa / pitch);
    inner_col = disc + inner_col * (1. - disc.a);
    // Keep the luminous singularity core crisp before drafting begins.
    if (glow > 0.02 && draft.x < 0.15) {
      let pt = (1. - smoothstep(core * 0.65 - aa, core + aa, d)) * max(0.75, glow);
      let pt_col = vec4f(mix(vec3f(0.08, 0.55, 1.), vec3f(0.88, 0.98, 1.), 1. - smoothstep(0., core * 0.8, d)), 1.) * pt;
      inner_col = pt_col + inner_col * (1. - pt_col.a);
    }
    if (inner_col.a >= 0.99) { return inner_col; }
  }
  if (glow > 0.04 && d < core * 3.8) {
    let halo = exp(-(d * d) / max(0.01, core * core * 2.2)) * glow * 0.48;
    let halo_col = vec4f(0.28, 0.78, 1., 1.) * halo;
    inner_col = inner_col + halo_col * (1. - inner_col.a);
  }

  let horizontal = q.x > q.y;
  let dir = select(q.yx, q, horizontal);
  let start = radius + (1.65 + 0.85 * lift) * small;
  let gap = start * (1. - smoothstep(0., 0.5, t));
  let reach = select(sign(plane.y) * pose.fold.z, sign(plane.x) * pose.fold.y, horizontal);
  let extent = start + (3.65 * pose.seed.z + 0.98 * reach) * small;
  let tip = mix(extent, select(39., 43., horizontal), smoothstep(0., 0.54, t));
  let drafting = draft.x < 1. && t == 0.;
  let tip_draw = select(tip, mix(start, tip, smoothstep(0.15, 0.95, draft.x)), drafting);
  let w = mix(0.28 * small, 0.115, t);
  let tick_vis = select(1., smoothstep(0.12, 0.25, draft.x), drafting);
  let tick = pen(length(vec2f(dir.x - clamp(dir.x, gap, tip_draw), dir.y)), w, aa) * tick_vis;
  let dash = step(0.38, fract((q.x + q.y) / 2.6 + 0.5));
  let axis = tick * mix(0.9, 0.57 * dash, smoothstep(0.15, 0.8, t));

  let edge = r - radius;
  let width = mix((0.19 + 0.07 * lift) * small, 0.135, t);
  let ring_turn = fract(0.25 - atan2(plane.y, plane.x) / TAU);
  let ring_vis = select(1., step(ring_turn, draft.x) * smoothstep(0., 0.04, draft.x), drafting);
  let rim = pen(edge, width, aa) * ring_vis;
  var colour = INK;
  var alpha = max(rim, axis);
  if (lift > 0.) {
    // Sweep the rim down its projected normal to expose the cut edge.
    let base = length(plane - normal * (1.6 * small)) - radius;
    let side = pen(0.5 * (edge + base), width + 0.5 * abs(edge - base), aa);
    let face = mix(INK, vec3f(0.07, 0.66, 1.), saturate(0.48 + (plane.y - plane.x) / (2.5 * radius)));
    colour = mix(INK, mix(vec3f(0.025, 0.13, 0.54), face, rim), lift * side);
    alpha = max(alpha, side);
  }
  let wave = pose.seed.w;
  if (wave > 0.) {
    let front = edge - 16. * (1. - (1. - wave) * (1. - wave)) * small;
    let echo = pen(front, 0.14 * small, aa);
    let fade = smoothstep(0., 0.19, wave) * (1. - smoothstep(0.19, 1., wave)) * (1. - smoothstep(0., 0.22, t));
    let ripple = 0.31 * echo * fade;
    colour = mix(colour, vec3f(0.06, 0.55, 1.), saturate(ripple - alpha) * 2.);
    alpha = max(alpha, ripple);
  }
  let bg = vec4f(colour, 1.) * alpha;
  return inner_col + bg * (1. - inner_col.a);
}
`
