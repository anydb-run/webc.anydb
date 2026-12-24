import { expect, test } from 'bun:test'
import {
  DENSITY,
  DEPTH,
  HATCH,
  FORM,
  PULL,
  SWEEP,
  paramsMake
} from '../ext/webc/Word3d/js/cue.js'
import motion from '../ui/Logo/js/motion.js'
import { COVER, HUB, WAVE, poseMake } from '../ui/Logo/js/pose.js'
import { ACCEL, BRAKE, INTRO, START, UNDO, WAKE } from '../ui/Logo/js/timing.js'
import track from '../ui/Logo/js/word.js'

test('the wordmark follows the seed, cover, hub and braking on the same clock', () => {
  const pose = poseMake(),
    out = paramsMake(),
    [step, , replay] = motion(pose),
    advance = (dt) => {
      step(dt)
      return track(out, pose)
    }
  const pulse = WAKE * 0.375
  expect(advance(0)).toBe(0)
  expect(out[FORM]).toBe(0)
  const caption = advance(pulse)
  expect(caption).toBeGreaterThan(0)
  expect(caption).toBeLessThan(1)
  expect(out[FORM]).toBeGreaterThan(caption)
  expect(out[SWEEP]).toBe(pose[WAVE])
  expect(out[SWEEP]).toBeGreaterThan(0)
  expect(out[DEPTH]).toBeLessThan(0)
  advance(START + 10 - pulse)
  expect(out[HATCH]).toBe(1)
  expect(out[SWEEP]).toBe(pose[COVER])
  expect(out[SWEEP]).toBeGreaterThan(0)
  expect(out[SWEEP]).toBeLessThan(1)
  expect(advance(3)).toBe(1)
  expect(out[FORM]).toBe(1)
  expect(pose[HUB]).toBeGreaterThan(0)
  expect(pose[HUB]).toBeLessThan(1)
  advance(INTRO + ACCEL * 0.82 - START - 13)
  expect(out[PULL]).toBeGreaterThan(0)
  advance(ACCEL * 0.18 + 0.1)
  expect(out[PULL]).toBe(0)
  expect(out[DENSITY]).toBe(1)
  const still = out.slice()
  advance(1)
  expect(out).toEqual(still)
  replay()
  advance(BRAKE + 2)
  expect(out[DENSITY]).toBe(0)
  expect(out[SWEEP]).toBeLessThan(1)
  expect(advance(UNDO - 2 + 0.1)).toBe(1)
  expect(out[HATCH]).toBe(0)
  expect(out[SWEEP]).toBe(0)
  replay()
  expect(advance(0.3)).toBe(0)
  expect(out[FORM]).toBeLessThan(0.2)
})
