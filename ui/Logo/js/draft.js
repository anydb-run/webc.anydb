import {
  AXIS_ALPHA,
  AXIS_DASH,
  AXIS_X,
  AXIS_Y,
  DIM_BAR_END,
  DIM_X,
  DIM_Y0,
  DIM_Y1,
  DIM_Y2,
  DIM_Y3,
  GRID_ALPHA,
  GRID_EXTENT,
  GRID_INNER,
  GRID_STEP,
  HUB_RADIUS,
  LEADER_X0,
  LEADER_X1,
  LEADER_X2,
  LEADER_X3,
  LEADER_Y,
  LINE_AXIS,
  LINE_GRID,
  LINE_INNER,
  LINE_RIM
} from './const.js'

export default /* wgsl */ `
// Distances are measured on the drawing plane, independent of display density.
fn dimension(p: vec2f, left: f32, y: f32, t: f32, aa: f32) -> f32 {
  let bar = segment(p, vec2f(left, y), vec2f(${DIM_BAR_END}., y), t, ${LINE_AXIS}, aa);
  let q = abs(p - vec2f(${DIM_X}., y));
  let arrow = (1. - smoothstep(1.6 - aa, 1.6 + aa, q.y))
    * (1. - smoothstep(-aa, aa, q.x - 0.34 * q.y));
  let inside = step(${DIM_Y0}, p.y) * step(p.y, ${DIM_Y3}.);
  return max(bar, arrow * inside * smoothstep(0.82, 1., t));
}

// The screen-aligned drawing stays square as the model tilts into elevation.
// Matches seedInk() axes at pose.sheet = 1; blueprint grid draws in smoothly on pose.time.
fn elevation(p: vec2f, aa: f32) -> f32 {
  let t = pose.time;
  let sheet_t = smoothstep(0.28, 1., pose.sheet);
  let grid_t = smoothstep(0.05, 1.35, t) * sheet_t;
  let paper = 1. - smoothstep(${GRID_INNER}., ${GRID_EXTENT}., length(p));
  let gridInk = gridDraft(p, ${GRID_STEP}., ${GRID_EXTENT}., grid_t, ${LINE_GRID}, aa) * ${GRID_ALPHA} * paper;
  let axes = axesDraft(p, ${AXIS_X}., ${AXIS_Y}., smoothstep(0., 0.92, pose.sheet), smoothstep(0.08, 1., pose.sheet), ${LINE_AXIS}, ${AXIS_DASH}, aa) * ${AXIS_ALPHA};
  let sheet = axes + gridInk;
  let q = abs(p);
  if (pose.rise < 0.65) {
    let bound = PLAN_RADIUS * PLAN_SCALE;
    let retract = 1. - smoothstep(0., 0.65, pose.rise);
    let guide = segment(q, vec2f(bound, 0.), vec2f(bound, 35.), smoothstep(0.22, 1.24, t) * retract, ${LINE_AXIS}, aa);
    let cross = segment(q.yx, vec2f(bound, 0.), vec2f(bound, 35.), smoothstep(0.34, 1.42, t) * retract, ${LINE_AXIS}, aa);
    return saturate(sheet + max(guide, cross) * 0.32);
  }
  if (pose.rule <= 0.) { return saturate(sheet); }
  var measure = 0.;
  var frame = 0.;
  if (p.x > 10.) {
    let grid_y = abs(fract(p.y / 5. + 0.5) - 0.5) * 5.;
    let rail = segment(p, vec2f(${DIM_X}., ${DIM_Y0}), vec2f(${DIM_X}., ${DIM_Y3}.), pose.rule, ${LINE_AXIS}, aa);
    let tick = pen(grid_y, 0.11, aa) * step(${DIM_X - 1.1}, p.x) * step(p.x, ${DIM_X}.);
    let graduations = tick * step(${DIM_Y0}, p.y) * step(p.y, ${DIM_Y0} + pose.rule * ${DIM_Y3 - DIM_Y0});
    // Reverse the leader and dimensions in drafting order, then retract the axes.
    let mark = min(t, 2.8 + 3.6 * pose.rule);
    let base = dimension(p, 29., ${DIM_Y0}, smoothstep(0.65, 1., pose.rise) * smoothstep(2.8, 3.9, mark), aa);
    let middle = dimension(p, 29., ${DIM_Y1}, smoothstep(3.56, 4.18, mark), aa);
    let top = dimension(p, 29., ${DIM_Y2}, smoothstep(4.35, 5.02, mark), aa);
    let cap = dimension(p, 11., ${DIM_Y3}., smoothstep(5.31, 6.01, mark), aa);
    let ruler = max(max(base, middle), max(top, cap));
    measure = max(max(rail, graduations), ruler);
  } else if (p.x < -9. && p.y > 30.) {
    let mark = min(t, 2.8 + 3.6 * pose.rule);
    let a = vec2f(${LEADER_X0}., ${DIM_Y3}.);
    let b = vec2f(${LEADER_X1}., ${DIM_Y3}.);
    let c = vec2f(${LEADER_X2}., ${LEADER_Y}.);
    measure = segment(p, a, b, smoothstep(5.56, 5.92, mark), ${LINE_AXIS}, aa)
      + segment(p, b, c, smoothstep(5.92, 6.14, mark), ${LINE_AXIS}, aa)
      + segment(p, c, vec2f(${LEADER_X3}., ${LEADER_Y}.), smoothstep(6.14, 6.4, mark), ${LINE_AXIS}, aa);
  }
  if (q.x > 7.5 && q.x < 31. && p.y > -16.5 && p.y < 32.) {
    let upright = segment(vec2f(q.x, p.y), vec2f(30., ${DIM_Y0}), vec2f(30., ${DIM_Y2}), pose.rule, ${LINE_AXIS}, aa);
    let shaft = segment(vec2f(q.x, p.y), vec2f(8.42, ${DIM_Y0}), vec2f(8.42, ${DIM_Y3}.), pose.rule, ${LINE_AXIS}, aa);
    frame = max(shaft, upright) * step(0.43, fract(p.y / 2.)) * 0.52;
  }
  return saturate(sheet + frame + measure);
}

fn plan(p: vec2f, r: f32, aa: f32) -> f32 {
  if (abs(r - PLAN_RADIUS) > 2. && abs(r - ${HUB_RADIUS}.) > 1.) { return 0.; }
  let turn = fract(0.25 - atan2(p.y, p.x) / TAU);
  let arc = step(turn, smoothstep(0.43, 1.58, pose.time) * pose.ink) * step(0.43, pose.time);
  let inner = step(turn, smoothstep(0.87, 1.65, pose.time) * pose.ink) * step(0.87, pose.time);
  let dash = step(0.44, fract(turn * 92.));
  let rim = pen(r - PLAN_RADIUS, ${LINE_RIM}, aa) + arc * 0.55 * pen(r - (PLAN_RADIUS - 1.2), 0.1, aa) * dash;
  return saturate(rim + inner * pen(r - ${HUB_RADIUS}., ${LINE_INNER}, aa)) * pose.ink;
}
`
