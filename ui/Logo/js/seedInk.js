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
  let core = mix(4.25 * small * pose.seed.x, 0.82, t);
  let radius = mix((7.15 * pose.seed.y + 1.32 * lift) * small, PLAN_RADIUS * PLAN_SCALE, t);
  let center = (1.95 * pose.fold.yz + vec2f(0., 0.52 * lift)) * small;
  let ball = p - center;
  let d = length(ball);
  if (d < core + aa) {
    let ink = seedBall(ball / core, lift);
    return vec4f(ink, 1.) * (1. - smoothstep(core - aa, core + aa, d));
  }

  let horizontal = q.x > q.y;
  let dir = select(q.yx, q, horizontal);
  let start = radius + (1.65 + 0.85 * lift) * small;
  let gap = start * (1. - smoothstep(0., 0.5, t));
  let reach = select(sign(plane.y) * pose.fold.z, sign(plane.x) * pose.fold.y, horizontal);
  let extent = start + (3.65 * pose.seed.z + 0.98 * reach) * small;
  let tip = mix(extent, select(39., 43., horizontal), smoothstep(0., 0.54, t));
  let w = mix(0.28 * small, 0.115, t);
  let tick = pen(length(vec2f(dir.x - clamp(dir.x, gap, tip), dir.y)), w, aa);
  let dash = step(0.38, fract((q.x + q.y) / 2.6 + 0.5));
  let axis = tick * mix(0.9, 0.57 * dash, smoothstep(0.15, 0.8, t));

  let edge = r - radius;
  let width = mix((0.19 + 0.07 * lift) * small, 0.135, t);
  let rim = pen(edge, width, aa);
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
  return vec4f(colour, 1.) * alpha;
}
`
