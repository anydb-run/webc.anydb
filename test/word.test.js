import { expect, test } from 'bun:test'
import {
  DENSITY,
  DEPTH,
  FRAME,
  LAYER,
  SPACER,
  GAP,
  FILL,
  HATCH,
  FACE_HATCH,
  FORM,
  PULL,
  SWEEP,
  paramsMake
} from '../ext/webc/wgpu/letter.js'
import motion from '../ui/Logo/js/motion.js'
import {
  COVER,
  HUB,
  ICE,
  LOWER,
  OPEN,
  WAVE,
  poseMake
} from '../ui/Logo/js/pose.js'
import {
  ACCEL,
  BRAKE,
  INTRO,
  START,
  UNDO,
  WAKE,
  drawingTime,
  ICE_FRAME,
  HUB_FRAME,
  COVER_START,
  COVER_END
} from '../ui/Logo/js/timing.js'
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
  expect(out[FORM]).toBe(caption)
  expect(out[SWEEP]).toBe(pose[WAVE])
  expect(out[SWEEP]).toBeGreaterThan(0)
  expect(out[DEPTH]).toBeLessThan(0)
  expect(out[HATCH]).toBe(0)
  const hatched = drawingTime(2.5),
    paper = drawingTime(ICE_FRAME),
    raised = drawingTime(HUB_FRAME),
    ruled = drawingTime((HUB_FRAME + COVER_START) / 2),
    liquid = drawingTime((COVER_START + COVER_END) / 2)
  advance(hatched - pulse)
  expect(out[HATCH]).toBeGreaterThan(0)
  expect(out[HATCH]).toBeLessThan(1)
  expect(out[FILL]).toBe(0)
  advance(paper - hatched)
  expect(out[HATCH]).toBe(1)
  expect(out[FORM]).toBe(1)
  expect(out[FRAME]).toBe(0)
  expect(out[FILL]).toBe(0)
  advance(raised - paper)
  expect(out[FRAME]).toBe(1)
  expect(out[LAYER]).toBe(pose[OPEN])
  expect(out[LAYER]).toBeGreaterThan(0.85)
  expect(out[GAP]).toBe(pose[LOWER])
  expect(out[GAP]).toBe(1)
  expect(out[SPACER]).toBe(pose[ICE])
  expect(out[SPACER]).toBeGreaterThan(0)
  expect(out[SPACER]).toBeLessThan(1)
  expect(out[HATCH]).toBe(1)
  expect(out[FACE_HATCH]).toBeCloseTo(0)
  advance(ruled - raised)
  expect(out[HATCH]).toBe(1)
  expect(out[FACE_HATCH]).toBeCloseTo(0.5)
  expect(out[FILL]).toBe(0)
  advance(liquid - ruled)
  expect(out[SPACER]).toBe(1)
  expect(out[FACE_HATCH]).toBe(1)
  expect(out[FILL]).toBe(pose[COVER])
  expect(out[FILL]).toBeCloseTo(0.5)
  expect(out[FRAME]).toBe(1)
  expect(out[LAYER]).toBe(1)
  expect(out[SWEEP]).toBe(pose[COVER])
  expect(out[SWEEP]).toBeGreaterThan(0)
  expect(out[SWEEP]).toBeLessThan(1)
  expect(advance(START + 13 - liquid)).toBe(1)
  expect(out[FORM]).toBe(1)
  expect(pose[HUB]).toBeGreaterThan(0)
  expect(pose[HUB]).toBeLessThan(1)
  advance(INTRO + ACCEL * 0.82 - START - 13)
  expect(out[PULL]).toBeGreaterThan(0)
  advance(ACCEL * 0.18 + 0.1)
  expect(out[PULL]).toBe(0)
  expect(out[DENSITY]).toBe(1)
  expect(out[GAP]).toBe(0)
  expect(out[LAYER]).toBe(0)
  const still = out.slice()
  advance(1)
  expect(out).toEqual(still)
  replay()
  advance(BRAKE + 2)
  expect(out[GAP]).toBe(pose[LOWER])
  expect(out[SPACER]).toBe(pose[ICE])
  expect(out[FILL]).toBe(pose[COVER])
  expect(out[FILL]).toBeGreaterThan(0)
  expect(out[FILL]).toBeLessThan(1)
  expect(out[DENSITY]).toBe(0)
  expect(out[SWEEP]).toBeLessThan(1)
  expect(advance(UNDO - 2 + 0.1)).toBe(1)
  expect(out[FRAME]).toBe(0)
  expect(out[SWEEP]).toBe(0)
  replay()
  expect(advance(0.3)).toBe(out[FORM])
  expect(out[FORM]).toBeLessThan(0.2)
})
