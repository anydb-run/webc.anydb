export default /* wgsl */ `
// Project the wake in the blade plane. Slow angular harmonics survive the blur.
fn vortex(p: vec2f, r: f32) -> vec4f {
  if (r < 11.5 || r > 45.) { return vec4f(0.); }
  let a = atan2(p.y, p.x);
  let spin = a + pose.drift;
  let power = pose.pressure;
  let spiral = 2. * spin - 0.48 * r + 0.7 * sin(spin + 0.15 * r);
  let curve = sin(spiral);
  let curl = sin(3. * spin - 0.38 * r + 0.35 * curve);
  let radius = r - power * (1.1 * curve + 0.58 * curl);
  let opening = smoothstep(11.5, 12.4, r);
  let density = 1. - smoothstep(24.5, 31.8, radius);
  let light = saturate(0.48 + (p.y - p.x) / 85. + 0.19 * curve);
  let blue = mix(vec3f(0.075, 0.21, 0.8), vec3f(0.02, 0.69, 1.), light);
  let deep = vec3f(0.025, 0.15, 0.59);
  let seam = band(radius - 13., 3.5);
  let stripe = sin(2.3 * radius - 3. * spin + 0.55 * curl);
  let stream = (0.5 + 0.5 * stripe) * (0.5 + 0.5 * curl);
  let pigment = mix(blue, deep, 0.54 * seam + 0.27 * stream);
  let colour = mix(pigment, vec3f(0.32, 0.84, 1.), 0.46 * stream * power);
  let twist = band(curve - 0.93, 0.085) * smoothstep(12., 23., r);
  let blade = sin(4. * (a - pose.spin - 0.04 * r));
  let trail = (1. - pose.blur) * (0.5 + 0.5 * blade);
  let body = density * (1. - 0.36 * trail - power * (0.28 * stream + 0.34 * twist));

  // Taper each crest and split its leading edge from the low pressure trough.
  let swell = sin(2. * spin - 0.14 * r);
  let wave = (r - 25.) * 0.88 - pose.pulse + 0.95 * curl + 0.66 * swell;
  let crest = sin(wave);
  let fall = smoothstep(20., 29., r) * (1. - smoothstep(29., 45., r));
  let edge = band(1. - crest, 0.055) + 0.48 * band(1. - sin(wave - 0.72), 0.019);
  let ripple = fall * power * (0.62 + 0.38 * swell) * (0.12 + 0.15 * crest + 0.48 * edge);
  let air = mix(vec3f(0.09, 0.42, 0.96), vec3f(0.23, 0.75, 1.), 0.5 + 0.5 * curl);
  // A single pressure front breaks away as the last visible tips merge.
  let front = r - 24. - 32. * power + 0.5 * swell;
  let surge = fall * smoothstep(0., 0.17, power)
    * (0.48 * band(front, 0.58) + 0.24 * band(front + 1.5, 1.15));
  let wake = vec4f(air, 1.) * saturate(ripple + surge) * (1. - body);
  return (vec4f(colour, 1.) * body + wake) * opening * smoothstep(0., 0.84, pose.blur);
}
`
