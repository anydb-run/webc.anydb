import { WIDTH, HEIGHT, SHADOW, OUTER } from './ray.js'

export default /* wgsl */ `
@group(0) @binding(1) var geodesic: texture_2d<f32>;
@group(0) @binding(2) var linearFilter: sampler;

const TAU = 6.28318530718;
const SHADOW = ${SHADOW};
const CORE = vec4f(0.004, 0.012, 0.046, 1.);

const DISK_MIN_U = 0.10638;
const DISK_MAX_U = 0.33671;

fn inverseRadius(impact: f32, phi: f32) -> vec2f {
  let uv = vec2f(2. * phi / TAU, impact);
  let size = vec2f(${WIDTH}, ${HEIGHT});
  let ray = textureSampleLevel(geodesic, linearFilter, (uv * (size - 1.) + 0.5) / size, 0.);
  return (ray.rb * 256. + ray.ga) / 257.;
}

// A thin disk with a dark inner edge and differential angular motion.
fn accretion(u: f32, azimuth: f32, side: f32, indirect: bool) -> vec4f {
  if (u <= DISK_MIN_U || u >= DISK_MAX_U) { return vec4f(0.); }
  let distance = 1. / u;
  let radial = (distance - 3.) / 6.3;
  let angle = azimuth + pose.drift;
  let shear = sin(3.7 * distance - azimuth - pose.pulse);
  let bend = 0.62 * sin(2. * angle + 1.4 * distance + 0.6 * shear);
  let filament = sin(9. * distance + 2. * angle + bend + 0.52 * shear);
  let eddy = sin(3. * distance + 3. * azimuth + pose.pulse + 0.62 * filament);
  let fine = sin(26. * distance + 5. * angle + 1.4 * eddy + shear);
  let gas = 0.51 + 0.16 * filament + 0.18 * eddy + 0.13 * fine;
  let edge = smoothstep(2.97, 3.25, distance) * (1. - smoothstep(6., 9.4, distance));
  let beam = clamp(0.64 - 0.33 * side - 0.33 * radial, 0., 1.);
  let heat = saturate(0.56 * gas + 0.71 * beam - 0.09 * radial);
  let navy = vec3f(0.018, 0.062, 0.23);
  let cobalt = vec3f(0.04, 0.29, 0.94);
  let cyan = vec3f(0.11, 0.78, 1.);
  var tint = mix(navy, cobalt, smoothstep(0.04, 0.67, heat));
  tint = mix(tint, cyan, smoothstep(0.58, 0.93, heat));
  tint = mix(tint, vec3f(0.86, 0.98, 1.), smoothstep(0.87, 1.04, heat));
  tint = mix(tint, vec3f(0.19, 0.46, 0.98), 0.63 * smoothstep(0.47, 1., radial));
  let alpha = saturate(edge * (1. - radial * (1. - gas) * 0.96));
  return vec4f(tint, 1.) * alpha * select(1., 0.83, indirect);
}

fn lensParams() -> vec4f {
  let elevation = mix(1.02, pose.incline, pose.lens);
  let radius = SHADOW + 0.75 * pose.pull;
  return vec4f(sin(elevation), cos(elevation), radius, (SHADOW / ${OUTER}.) / radius);
}

fn blackHoleCore(p: vec2f, param: vec4f) -> vec4f {
  let r = length(p);
  if (r > ${OUTER}.) { return vec4f(0.); }
  if (r < 0.01) { return CORE * smoothstep(0., 0.52, pose.lens); }
  let sinE = param.x;
  let cosE = param.y;
  let radius = param.z;
  let impact = r * param.w;
  let dir = p / r;
  // The disk intersects each ray plane twice, half an orbit apart.
  let phi = atan2(sinE, -dir.y * cosE);
  let ray = inverseRadius(impact, phi);
  let edge = r - radius;
  let hitNear = ray.x > DISK_MIN_U && ray.x < DISK_MAX_U;
  let hitFar = ray.y > DISK_MIN_U && ray.y < DISK_MAX_U;
  // Shadow reach is strictly bounded above by 9.0 + 0.42.
  let hitBg = edge < 9.5;
  if (!hitNear && !hitFar && !hitBg) { return vec4f(0.); }
  var background = vec4f(0.);
  if (hitBg) {
    let ring = band(edge - 0.12, max(0.39, 0.52 * pose.pixel));
    let rim = band(edge - 0.32, 1.8);
    let dusk = mix(CORE, vec4f(0.033, 0.124, 0.45, 1.), 0.8 * rim);
    let shadow = mix(dusk, vec4f(0.51, 0.91, 1., 1.), ring);
    let reach = mix(4.1, 9., smoothstep(-0.62, 0.22, dir.y));
    let limb = smoothstep(1.2, reach, edge);
    let tint = mix(shadow, vec4f(0.045, 0.26, 0.78, 1.), 0.76 * limb);
    background = tint * (1. - smoothstep(reach - 0.9, reach + 0.42, edge));
  }
  var image = background;
  if (hitNear || hitFar) {
    let angle = atan2(dir.y, dir.x * sinE);
    let side = dir.x * cosE;
    if (hitFar) {
      let far = accretion(ray.y, angle + TAU * 0.5, -side, true);
      image = far + (1. - far.a) * image;
    }
    if (hitNear) {
      let near = accretion(ray.x, angle, side, false);
      image = near + (1. - near.a) * image;
    }
  }
  // Expand the shadow continuously from the hub before replacing the wake.
  let cover = 1. - smoothstep(1., 5., edge + 3. * (1. - pose.lens));
  let opacity = mix(pose.lens, smoothstep(0., 0.52, pose.lens), cover);
  return image * opacity * (1. - smoothstep(39., ${OUTER}., r));
}

fn blackHole(p: vec2f) -> vec4f {
  return blackHoleCore(p, lensParams());
}
`
