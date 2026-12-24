export default /* wgsl */ `
// Distances are measured on the drawing plane, independent of display density.
fn pen(d: f32, width: f32, aa: f32) -> f32 {
  return (1. - smoothstep(width - aa, width + aa, abs(d))) * min(1., 1.8 * width / aa);
}

fn segment(p: vec2f, a: vec2f, b: vec2f, t: f32, aa: f32) -> f32 {
  let v = b - a;
  let u = clamp(dot(p - a, v) / dot(v, v), 0., t);
  return pen(length(p - a - u * v), 0.115, aa) * smoothstep(0., 0.045, t);
}

fn dimension(p: vec2f, left: f32, y: f32, t: f32, aa: f32) -> f32 {
  let bar = segment(p, vec2f(left, y), vec2f(42., y), t, aa);
  let q = abs(p - vec2f(38., y));
  let arrow = (1. - smoothstep(1.6 - aa, 1.6 + aa, q.y))
    * (1. - smoothstep(-aa, aa, q.x - 0.34 * q.y));
  let inside = step(-15.5, p.y) * step(p.y, 31.);
  return max(bar, arrow * inside * smoothstep(0.82, 1., t));
}

// The screen-aligned drawing stays square as the model tilts into elevation.
fn elevation(p: vec2f, aa: f32) -> f32 {
  let t = pose.time;
  let grid = abs(fract(p / 5. + 0.5) - 0.5) * 5.;
  let extent = 50. * smoothstep(0.19, 1.5, t) * smoothstep(0.28, 1., pose.sheet);
  let paper = (1. - smoothstep(29., 45., length(p)))
    * (1. - smoothstep(extent - 6., extent, length(p)));
  let gridInk = pen(min(grid.x, grid.y), 0.085, aa) * 0.17;
  // Reflect the first quadrant so both ends leave the origin together.
  let q = abs(p);
  let horizontal = segment(q, vec2f(0.), vec2f(43., 0.), smoothstep(0., 0.92, pose.sheet), aa);
  let vertical = segment(q, vec2f(0.), vec2f(0., 39.), smoothstep(0.08, 1., pose.sheet), aa);
  let dash = step(0.38, fract((q.x + q.y) / 2.6 + 0.5));
  let axes = max(horizontal, vertical) * dash * 0.57;
  let sheet = axes + gridInk * paper;
  if (pose.rise < 0.65) {
    let bound = PLAN_RADIUS * PLAN_SCALE;
    let retract = 1. - smoothstep(0., 0.65, pose.rise);
    let guide = segment(q, vec2f(bound, 0.), vec2f(bound, 35.), smoothstep(0.22, 1.24, t) * retract, aa);
    let cross = segment(q.yx, vec2f(bound, 0.), vec2f(bound, 35.), smoothstep(0.34, 1.42, t) * retract, aa);
    return saturate(sheet + max(guide, cross) * 0.32);
  }
  if (pose.rule <= 0.) { return saturate(sheet); }
  var measure = 0.;
  var frame = 0.;
  if (p.x > 10.) {
    let rail = segment(p, vec2f(38., -15.5), vec2f(38., 31.), pose.rule, aa);
    let tick = pen(grid.y, 0.11, aa) * step(36.9, p.x) * step(p.x, 38.);
    let graduations = tick * step(-15.5, p.y) * step(p.y, -15.5 + pose.rule * 46.5);
    // Reverse the leader and dimensions in drafting order, then retract the axes.
    let mark = min(t, 2.8 + 3.6 * pose.rule);
    let base = dimension(p, 29., -15.5, smoothstep(0.65, 1., pose.rise) * smoothstep(2.8, 3.9, mark), aa);
    let middle = dimension(p, 29., -1.65, smoothstep(3.56, 4.18, mark), aa);
    let top = dimension(p, 29., 12.2, smoothstep(4.35, 5.02, mark), aa);
    let cap = dimension(p, 11., 31., smoothstep(5.31, 6.01, mark), aa);
    let ruler = max(max(base, middle), max(top, cap));
    measure = max(max(rail, graduations), ruler);
  } else if (p.x < -9. && p.y > 30.) {
    let mark = min(t, 2.8 + 3.6 * pose.rule);
    let a = vec2f(-10., 31.);
    let b = vec2f(-24., 31.);
    let c = vec2f(-28., 35.);
    measure = segment(p, a, b, smoothstep(5.56, 5.92, mark), aa)
      + segment(p, b, c, smoothstep(5.92, 6.14, mark), aa)
      + segment(p, c, vec2f(-40., 35.), smoothstep(6.14, 6.4, mark), aa);
  }
  if (q.x > 7.5 && q.x < 31. && p.y > -16.5 && p.y < 32.) {
    let upright = segment(vec2f(q.x, p.y), vec2f(30., -15.5), vec2f(30., 12.2), pose.rule, aa);
    let shaft = segment(vec2f(q.x, p.y), vec2f(8.42, -15.5), vec2f(8.42, 31.), pose.rule, aa);
    frame = max(shaft, upright) * step(0.43, fract(p.y / 2.)) * 0.52;
  }
  return saturate(sheet + frame + measure);
}

fn plan(p: vec2f, r: f32, aa: f32) -> f32 {
  if (abs(r - PLAN_RADIUS) > 2. && abs(r - 9.) > 1.) { return 0.; }
  let turn = fract(0.25 - atan2(p.y, p.x) / TAU);
  let arc = step(turn, smoothstep(0.43, 1.58, pose.time) * pose.ink) * step(0.43, pose.time);
  let inner = step(turn, smoothstep(0.87, 1.65, pose.time) * pose.ink) * step(0.87, pose.time);
  let dash = step(0.44, fract(turn * 92.));
  let rim = pen(r - PLAN_RADIUS, 0.135, aa) + arc * 0.55 * pen(r - (PLAN_RADIUS - 1.2), 0.1, aa) * dash;
  return saturate(rim + inner * pen(r - 9., 0.14, aa)) * pose.ink;
}
`
