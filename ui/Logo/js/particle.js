import { DUST_COUNT, DUST_ID, POINTER_ID, RING_COUNT } from './layer.js'

export default /* wgsl */ `
fn random(seed: f32) -> f32 {
  return fract(sin(seed * 12.9898) * 43758.5453);
}

// Signed distance in CSS pixels to the nearest visible edge, with Y pointing up.
fn clearance(p: vec2f) -> f32 {
  let center = p / pose.pixel;
  let edge = min(pose.bounds.xy + center, pose.bounds.zw - center);
  return min(edge.x, edge.y);
}

fn grain(v: vec2f, center: vec2f, axis: vec2f, size: vec2f, alpha: f32, z: f32) -> Vertex {
  if (alpha <= 0.001) { return Vertex(vec4f(2., 2., 0., 1.), v, 0., 0., DUST, 0., 0., 0u); }
  let offset = axis * size.x * v.x + vec2f(-axis.y, axis.x) * size.y * v.y;
  return screen(center + offset * pose.pixel, v, z, DUST, alpha);
}

// Distribute the outer grains by the golden angle to avoid visible spokes.
fn orbitGrain(v: vec2f, index: f32, seed: f32, center: vec2f, radius: f32) -> Vertex {
  let phase = 2.39996323 * index - TAU * pose.clock * 0.25;
  let axis = vec2f(cos(phase), sin(phase));
  let beat = sin(3. * phase + 9. * seed);
  let orbit = axis * (radius + 0.85 * beat) * pose.pixel;
  let tangent = vec2f(axis.y, -axis.x);
  let size = (1.45 + 1.24 * seed) * vec2f(1.98 + 0.85 * beat, 1.);
  // Fade the whole orbit together, reserving space for the longest tangent.
  let fade = smoothstep(radius + 12., radius + 36., clearance(center)) * smoothstep(0., 0.12, pose.pull);
  return grain(v, center + orbit, tangent, size, fade * (0.78 + 0.21 * beat), 0.024 - index * 0.0004);
}

fn dustVertex(v: vec2f, id: u32) -> Vertex {
  if (id == ${POINTER_ID}u) {
    let local = v * 14. + vec2f(6., -8.);
    return screen(pose.tip + local * pose.pixel, local, 0.001, CURSOR, 1.);
  }
  let slot = f32(id - ${DUST_ID}u);
  let seed = random(slot + 3.);
  let bias = vec2f(3., -5.) * pose.pixel;
  let radius = 16. + 4. * pose.pull;
  if (slot < ${RING_COUNT}.) {
    return orbitGrain(v, slot, seed, pose.tip + bias, radius);
  }
  let index = slot - ${RING_COUNT}.;
  let lane = random(index + 71.);
  let t = fract(pose.clock * (1. + floor(lane * 3.) * 0.25) + seed);
  let origin = mix(pose.tip, pose.trail, smoothstep(0., 0.42, t)) + bias;
  // Square-root sampling gives uniform area density inside the pointer ring.
  let bearing = TAU * (lane - 0.25 * pose.clock);
  let offset = vec2f(cos(bearing), sin(bearing)) * sqrt(random(index + 41.)) * radius * pose.pixel;
  let source = origin + offset;
  // A logarithmic spiral keeps the angle between velocity and radius constant.
  let scale = max(0.02, 1. - t * t);
  let curl = 1.1 + 1.05 * lane + 0.42 * pose.pull;
  let position = rotate(source, curl * log(scale)) * scale;
  let axis = normalize(position + vec2f(0.001));
  let tangent = normalize(-axis + vec2f(axis.y, -axis.x) * curl);
  let width = 1.45 + 1.06 * seed;
  let stretch = 1. + 4.4 * t * t;
  let weight = smoothstep(0., 8., pose.pull * ${DUST_COUNT}. - index);
  let fade = smoothstep(0., 0.12, t) * (1. - smoothstep(0.65, 0.96, t));
  let swallowed = 1. - smoothstep(0.22, 0.76, t) * (1. - smoothstep(3., 12., length(position)));
  let alpha = weight * fade * swallowed * (0.66 + 0.34 * lane) * smoothstep(0., 0.16, pose.pull);
  let size = width * vec2f(stretch, 1.);
  let margin = clearance(position) - size.x;
  let sourceFade = smoothstep(16., 48., clearance(origin));
  return grain(v, position, tangent, size,
    alpha * sourceFade * smoothstep(5., 28., margin), 0.09 - 0.06 * index / ${DUST_COUNT}.);
}

// An opaque ink core and a luminous edge preserve contrast on light and dark surfaces.
fn dustColour(p: vec2f, stage: f32) -> vec4f {
  let r2 = dot(p, p);
  if (r2 >= 1.) { return vec4f(0.); }
  let r = sqrt(r2);
  let ink = 1. - smoothstep(0.24, 0.54, length(p + vec2f(0.12, 0.09)));
  let light = 1. - smoothstep(0.13, 0.56, length(p - vec2f(0.29, 0.16)));
  let glow = 1. - smoothstep(0.24, 1., r);
  let blue = mix(vec3f(0.02, 0.44, 1.), vec3f(0.78, 0.99, 1.), light);
  let tint = mix(blue, vec3f(0.005, 0.017, 0.056), ink * (1. - light));
  let alpha = max(max(ink, light), 0.82 * glow) * stage;
  return vec4f(tint, 1.) * alpha;
}
`
