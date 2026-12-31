import {
  BAND,
  CLOCK_ARC,
  ROTATE,
  TAU
} from '../../../ext/webc/wgpu/draft/wgsl.js'
import {
  AXES,
  CONTACT_SHADOW,
  GRID,
  HATCH,
  PEN,
  SEGMENT,
  SPACER,
  vec3
} from '../../../ext/webc/wgpu/draft/_.js'
import { INK, MARK_INK } from './const.js'
import seedInk from './seedInk.js'
import strip from './strip.js'
import material from './material.js'
import draft from './draft.js'
import forming from './forming.js'
import flow from './flow.js'
import lens from './lens.js'
import cursor from './cursor.js'
import particle from './particle.js'
import projection from './projection.js'
import { FIELD, SPAN } from './pose.js'

export default /* wgsl */ `
struct Pose {
  yaw: f32,
  pitch: f32,
  spin: f32,
  tilt: f32,
  open: f32,
  hub: f32,
  ink: f32,
  spacing: f32,
  size: vec4f,
  height: vec4f,
  blur: f32,
  pressure: f32,
  drift: f32,
  pulse: f32,
  time: f32,
  rise: f32,
  rule: f32,
  sheet: f32,
  lens: f32,
  orbit: f32,
  incline: f32,
  roll: f32,
  tip: vec2f,
  pull: f32,
  clock: f32,
  trail: vec2f,
  hover: f32,
  pixel: f32,
  wire: vec4f,
  bounds: vec4f,
  seed: vec4f,
  fold: vec4f,
}

struct Vertex {
  @builtin(position) clip: vec4f,
  @location(0) local: vec2f,
  @location(1) edge: f32,
  @location(2) depth: f32,
  @location(3) @interpolate(flat) layer: u32,
  @location(4) trace: f32,
  @location(5) @interpolate(flat) stage: f32,
  @location(6) @interpolate(flat) blade: u32,
}

struct FlatVertex {
  @builtin(position) clip: vec4f,
  @location(0) local: vec2f,
  @location(1) @interpolate(flat) layer: u32,
  @location(2) @interpolate(flat) stage: f32,
  @location(3) @interpolate(flat) param: vec4f,
}

@group(0) @binding(0) var<uniform> pose: Pose;

fn halfSpan() -> f32 {
  return select(${SPAN / 2}., ${FIELD / 2}., pose.pull > 0.);
}

const MARK_INK = ${vec3(MARK_INK)};
const INK = ${vec3(INK)};
const EXTENT = 46.;
const PLAN_RADIUS = 34.;
const PLAN_SCALE = 0.935;
const ALPHA_EPS = 0.002;
const THICKNESS = vec4f(3.2, 1.4, 0.48, 5.8);
const HOLE = 7u;
const CURSOR = 8u;
const DUST = 9u;

fn screen(p: vec2f, local: vec2f, z: f32, layer: u32, stage: f32) -> Vertex {
  return Vertex(vec4f(p / halfSpan(), z, 1.), local, 0., 0., layer, 0., stage, 0u);
}

${TAU}
${CLOCK_ARC}
${ROTATE}
${BAND}

${PEN}
${SEGMENT}
${AXES}
${GRID}
${draft}
${forming}
${HATCH}
${CONTACT_SHADOW}
${SPACER}
${seedInk}
${strip}
${flow}
${lens}
${particle}
${cursor}
${projection}

${material}
`
