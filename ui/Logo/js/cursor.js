export default /* wgsl */ `
// A short, flexible pointer tip. The actual system pointer is never moved.
fn cursorColour(local: vec2f) -> vec4f {
  let p = vec2f(local.x, -local.y);
  let body = max(max(-p.x, p.x * 1.12 - p.y), min(p.y + p.x - 14., p.y + 0.06 * p.x - 11.));
  let stem = max(abs(p.x - 0.44 * p.y + 0.6) - 1.48, abs(p.y - 12.6) - 4.4);
  let d = min(body, stem);
  let tint = mix(vec3f(0.02, 0.07, 0.19), vec3f(0.95, 0.99, 1.), smoothstep(-0.5, 0.35, d));
  let cell = floor(p * 0.75);
  let grain = random(dot(cell, vec2f(13., 1.)));
  let chip = smoothstep(0.47, 1., sin(13. * pose.clock + 6.28 * grain));
  let tip = pose.pull * (1. - smoothstep(2., 7., length(p))) * chip;
  let colour = mix(tint, vec3f(0.24, 0.78, 1.), tip);
  return vec4f(colour, 1.) * (1. - 0.85 * tip) * (1. - smoothstep(0.5, 1.43, d));
}
`
