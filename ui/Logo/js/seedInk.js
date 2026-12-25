export default /* wgsl */ `
fn seedScale() -> f32 {
  return max(1., pose.pixel * 1.45);
}

fn seedBall(q: vec2f) -> vec3f {
  return mix(vec3f(0.06, 0.65, 0.96), vec3f(0.09, 0.29, 0.85), saturate(0.5 + (q.x - q.y) / 2.6));
}

// 3px solid 2D dot grows crosshair axes, pops into a hollow circle, hatches,
// extrudes, and fills with liquid before breathing steadily in place.
fn seedInk(p: vec2f, aa: f32) -> vec4f {
  let t = pose.fold.x;
  let u = mix(pose.fold.y, 1., t);
  let small = seedScale();
  let popping = pose.seed_draft.x <= 0. && t == 0.;
  let axes = smoothstep(0.05, 0.42, u);
  let pop = clamp((u - 0.36) / 0.64, 0., 1.);
  let bloom = select(1., 1. - exp(-4.2 * pop) * cos(7.2 * pop), popping && pop > 0.);
  let hollow = select(1., smoothstep(0.4, 0.76, u), popping);
  let q = abs(p);
  let r = length(p);
  let min_core = 1.5 * pose.pixel;
  let full_core = 4.25 * small * pose.seed.x;
  let core = mix(mix(min_core, full_core, select(bloom, 0., popping && pop <= 0.)), 0.82, t);
  let ring_bloom = mix(0.28 + 0.72 * smoothstep(0.36, 0.86, u), 1., t);
  let radius = mix(7.15 * pose.seed.y * ring_bloom * small, PLAN_RADIUS * PLAN_SCALE, t);
  let draft = pose.seed_draft;
  let ext = extrusion(draft.z) * (1. - smoothstep(0.85, 1., draft.w)) * (1. - t);
  let shift = vec2f(0.16, -0.34) * core * ext;
  let d_low = length(p - shift);
  var inner_col = vec4f(0.);
  if (ext > 0.01 && d_low < core + aa) {
    let low_rim = pen(d_low - core, max(0.16, core * 0.045), aa);
    let low_in = 1. - smoothstep(core - aa, core + aa, d_low);
    let wall_col = mix(vec3f(0.84, 0.93, 1.), vec3f(0.08, 0.34, 0.86), draft.w);
    let wall_a = max(low_rim, low_in * 0.72);
    inner_col = vec4f(mix(wall_col, INK, low_rim * 0.85), 1.) * wall_a;
  }
  if (r < core + aa) {
    if (popping) {
      // Continuously expand and hollow the 3px solid 2D dot into a crisp ring.
      let w_ring = max(0.18, core * 0.065);
      let outer_a = 1. - smoothstep(core - aa, core + aa, r);
      let inner_r = max(0., (core - w_ring) * hollow);
      let inner_a = select(0., 1. - smoothstep(inner_r - aa, inner_r + aa, r), hollow > 0.001);
      let ring_a = max(0., outer_a - inner_a);
      inner_col = vec4f(mix(seedBall(p / max(core, 0.001)), INK, hollow), 1.) * ring_a;
    } else {
      let pitch = max(0.85, core * 0.28);
      let disc = draftDisc(p, core, vec2f(0., 1.), draft, INK, vec3f(0.93, 0.97, 1.), seedBall(p / core), vec3f(0.28, 0.84, 1.), pitch, aa, aa / pitch);
      inner_col = disc + inner_col * (1. - disc.a);
    }
    if (inner_col.a >= 0.99) { return inner_col; }
  }

  let horizontal = q.x > q.y;
  let dir = select(q.yx, q, horizontal);
  let base_start = radius + 1.65 * small;
  let start = select(base_start, mix(min_core, base_start, smoothstep(0.36, 0.72, u)), popping);
  let gap = start * (1. - smoothstep(0., 0.5, t));
  let extent = base_start + 3.65 * pose.seed.z * small;
  let tip = mix(extent, select(39., 43., horizontal), smoothstep(0., 0.54, t));
  let tip_draw = select(tip, mix(min_core, tip, axes), popping);
  let w = mix(0.28 * small, 0.115, t);
  let tick_vis = select(1., smoothstep(0.03, 0.12, u), popping);
  let tick = pen(length(vec2f(dir.x - clamp(dir.x, gap, tip_draw), dir.y)), w, aa) * tick_vis;
  let dash = step(0.38, fract((q.x + q.y) / 2.6 + 0.5));
  let axis = tick * mix(0.9, 0.57 * dash, smoothstep(0.15, 0.8, t));

  let edge = r - radius;
  let width = mix(0.19 * small, 0.135, t);
  let ring_vis = select(1., smoothstep(0.42, 0.88, u), popping);
  let rim = pen(edge, width, aa) * ring_vis;
  var colour = INK;
  var alpha = max(rim, axis);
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
