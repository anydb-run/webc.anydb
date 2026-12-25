import { expect, test } from 'bun:test'
import { EXTRUDE_START, EXTRUDE_END } from '../ext/webc/wgpu/draft/_.js'
import field from '../ui/Logo/js/field.js'
import mesh from '../ui/Logo/js/mesh.js'
import { acceleration, brakeTime } from '../ui/Logo/js/spin.js'
import motion, { BUSY, GROW, STOP } from '../ui/Logo/js/motion.js'
import {
  ACCEL,
  BRAKE,
  BREATH,
  INTRO,
  UNDO,
  START,
  RELEASE,
  SEED_DRAFT,
  SINGULARITY,
  WAKE,
  FOLD,
  DRAW_END,
  CLOSED
} from '../ui/Logo/js/timing.js'
import { HEIGHT, WIDTH, IMPACT, rayTable } from '../ui/Logo/js/ray.js'
import {
  BOUNDS,
  CORE,
  RING,
  TICK,
  WAVE,
  EXPAND,
  REVEAL,
  SEED_OUTLINE,
  SEED_HATCH,
  SEED_EXTRUDE,
  SEED_FILL,
  SEED_BLOOM,
  TITLE_AGE,
  BLUR,
  DRAW,
  DRIFT,
  PRESSURE,
  PULSE,
  LENS,
  TIP_X,
  HOVER,
  PULL,
  SPIN,
  YAW,
  COVER,
  ICE,
  PAPER,
  HUB,
  IMPACT as IMPACT_PULSE,
  SIGHT,
  ICE_WIRE,
  COVER_WIRE,
  HUB_WIRE,
  RULE,
  BASE,
  MIDDLE,
  TOP,
  HEIGHT as Z_HUB,
  INK,
  SHEET,
  OPEN,
  TILT,
  poseMake
} from '../ui/Logo/js/pose.js'

test('the blade and hub strips fit aligned WebGPU uploads', () => {
  const [data, index_li, split] = mesh(),
    guide = data.length / 4 - 4
  expect(data.buffer).toBe(index_li.buffer)
  expect(data.byteLength).toBe(index_li.byteOffset)
  expect(index_li.byteLength % 4).toBe(0)
  expect(split % 2).toBe(0)
  expect(index_li.every((i) => i < guide)).toBe(true)
})

test('the drawing precedes extrusion and clears before rotation', () => {
  const pose = poseMake(),
    [step, , , action] = motion(pose)
  let plan = false,
    raised = false
  for (let i = 0; i < 240; ++i) {
    step(INTRO / 240, false)
    if (!pose[PAPER]) expect(pose[COVER] + pose[ICE] + pose[HUB]).toBe(0)
    if (pose[PAPER] === 1 && !pose[ICE]) plan = true
    if (pose[ICE] || pose[COVER] || pose[HUB]) {
      expect(pose[ICE_WIRE]).toBe(1)
      expect(pose[COVER_WIRE]).toBe(1)
      expect(pose[HUB_WIRE]).toBe(1)
    }
    if (pose[HUB] === 1 && pose[RULE] === 1) {
      expect(pose[BASE]).toBeLessThan(pose[MIDDLE])
      expect(pose[MIDDLE]).toBeLessThan(pose[TOP])
      expect(pose[TOP]).toBeLessThan(pose[Z_HUB])
      raised = true
    }
  }
  step(0.01, false)
  expect(plan && raised && action() === STOP).toBe(true)
  expect(pose[RULE] + pose[SHEET]).toBe(0)
})

test('the substrate, middle, cover and hub appear in order only once', () => {
  const pose = poseMake(),
    [step] = motion(pose),
    order = []
  for (let i = 0; i <= 64; ++i) {
    step(i ? INTRO / 64 : 0, false)
    for (const part of [COVER, ICE, PAPER, HUB]) {
      if (pose[part] && !order.includes(part)) order.push(part)
    }
  }
  expect(order).toEqual([PAPER, ICE, COVER, HUB])
  const locked = pose.slice(TILT, BLUR)
  let previous = 0,
    speed = 0
  for (let i = 0; i < 120; ++i) {
    expect(step(ACCEL / 80, false)).toBe(true)
    const delta = (previous - pose[SPIN] + 2 * Math.PI) % (2 * Math.PI)
    if (i < 80) expect(delta).toBeGreaterThan(speed)
    if (i > 80) expect(delta).toBeCloseTo(speed, 5)
    expect(pose.slice(TILT, BLUR)).toEqual(locked)
    previous = pose[SPIN]
    speed = delta
  }
})

test('the wake replaces the blades before the pressure wave peaks', () => {
  const pose = poseMake(),
    [step] = motion(pose)
  step(INTRO, false)
  expect(pose[BLUR]).toBe(0)
  step(ACCEL * 0.67, false)
  expect(pose[BLUR]).toBe(1)
  expect(pose[PRESSURE]).toBeLessThan(1)
  step(ACCEL, false)
  expect(pose[PRESSURE]).toBe(1)
  expect(pose[LENS]).toBe(1)
  const drift = pose[DRIFT],
    phase = pose[PULSE]
  step(0.1, false)
  expect(pose[DRIFT]).not.toBe(drift)
  expect(pose[PULSE]).not.toBe(phase)
  step(0, true)
  expect(pose[LENS]).toBe(0)
  expect(pose.slice(BLUR, DRAW).every((x) => x === 0)).toBe(true)
})

test('every stopping angle converges on the same top view before folding', () => {
  const pose = poseMake(),
    [step, , replay, action] = motion(pose)
  step(START, false)
  const drawing = pose.slice(0, TITLE_AGE)
  for (const elapsed of [1, 2, 4, 6, 9]) {
    step(INTRO - START + elapsed)
    expect(replay()).toBe(STOP)
    step(brakeTime(acceleration(elapsed)) + FOLD - 0.1)
    expect(pose.slice(SPIN, BLUR)).toEqual(drawing.slice(SPIN, BLUR))
    expect(pose[DRAW] + pose[RULE] + pose[TILT]).toBeCloseTo(0, 6)
    expect(action()).toBe(BUSY)
    step(UNDO - FOLD + 0.2)
    expect(action()).toBe(GROW)
    step(2 * INTRO)
    expect(action()).toBe(GROW)
    expect(replay()).toBe(GROW)
    step(RELEASE)
    expect(pose.slice(0, TITLE_AGE)).toEqual(drawing)
    expect(pose[TITLE_AGE]).toBeCloseTo(RELEASE)
  }
})

test('replay brakes at the current speed before stripping and rebuilding', () => {
  for (const elapsed of [ACCEL / 2, ACCEL * 2]) {
    const pose = poseMake(),
      [step, , replay] = motion(pose)
    step(INTRO + elapsed, false)
    const start = pose.slice(),
      locked = pose.slice(TILT, BLUR)
    replay()
    step(0, false)
    expect(pose).toEqual(start)
    step(BRAKE / 2, false)
    const mid = pose[SPIN]
    expect(pose[BLUR]).toBeLessThan(start[BLUR])
    replay()
    step(BRAKE / 2, false)
    expect(pose[BLUR]).toBe(0)
    expect(pose[PRESSURE]).toBe(0)
    expect(mid).not.toBe(pose[SPIN])
    expect(pose.slice(TILT, BLUR)).toEqual(locked)
    step(UNDO / 4, false)
    expect(pose[OPEN]).toBeGreaterThan(0.9)
    step((3 * UNDO) / 4, false)
    expect(pose[COVER] + pose[ICE] + pose[HUB]).toBe(0)
    step(1)
    expect(pose[CORE]).toBeGreaterThan(0)
    replay()
    step(INTRO - WAKE + 0.001)
    expect(pose.slice(TILT, BLUR)).toEqual(locked)
    step(ACCEL / 2, false)
    expect(pose[SPIN]).toBeLessThan(0)
  }
})

test('reduced motion skips assembly and clears pointer tilt', () => {
  const pose = poseMake(),
    [step, aim] = motion(pose)
  expect(step(0, true)).toBe(false)
  const closed = pose.slice()
  aim(0.1, -0.2, false)
  step(0.2, false)
  expect(pose[YAW]).toBeGreaterThan(0)
  expect(step(0, true)).toBe(false)
  expect(pose).toEqual(closed)
})

test('rays on opposite sides of the critical impact parameter diverge', () => {
  const data = rayTable(),
    sample = (impact) => {
      const row = Math.round((impact * (HEIGHT - 1)) / IMPACT),
        offset = 4 * (row + 1) * WIDTH - 2
      return (data[offset] << 8) + data[offset + 1]
    }
  expect(sample(2.5)).toBe(65535)
  expect(sample(2.7)).toBe(0)
})

test('the first two seconds barely turn, then the lens pulls the pointer inward', () => {
  const pose = poseMake(),
    [step, aim, replay] = motion(pose)
  aim(0.4, 0, true)
  step(INTRO + 2, false)
  expect(Math.abs(pose[SPIN])).toBeLessThan(0.12)
  expect(pose[HOVER]).toBe(0)
  step(ACCEL, false)
  expect(pose[HOVER]).toBe(1)
  expect(pose[TIP_X]).toBeLessThan(0.4 * 64)
  expect(pose[PULL]).toBeGreaterThan(0.5)
  replay()
  step(BRAKE, false)
  expect(pose[LENS] + pose[HOVER] + pose[PULL]).toBe(0)
})

test('particle bounds follow a panned viewport and preserve the canvas margin', () => {
  const pose = poseMake(),
    rect = { left: 370, top: 94, width: 200, height: 200 },
    view = { offsetLeft: 40, offsetTop: 80, width: 500, height: 600 },
    point = { clientX: 470, clientY: 194 },
    bounds = () => Array.from(pose.subarray(BOUNDS, BOUNDS + 4))
  expect(field(pose, rect, view, point)).toBe(true)
  expect(bounds()).toEqual([300, 300, 70, 114])
  view.offsetLeft = 450
  view.offsetTop = 180
  expect(field(pose, rect, view, point)).toBe(false)
  expect(bounds()).toEqual([20, 300, 300, 14])
  rect.top = 650
  field(pose, rect, view)
  expect(bounds()).toEqual([20, 30, 300, 300])
})

test('particle density increases outside the button and peaks at the centre', () => {
  const pose = poseMake(),
    [step, aim] = motion(pose)
  step(INTRO + ACCEL, false)
  let previous = 0
  for (const radius of [1.2, 1.1, 0.98, 0.85, 0.62, 0.42, 0.2, 0]) {
    aim(radius, 0, true)
    step(1, false)
    expect(pose[HOVER]).toBe(+(radius <= 0.5))
    expect(pose[PULL]).toBeGreaterThan(previous)
    previous = pose[PULL]
  }
  expect(previous).toBeCloseTo(1, 2)
  aim(1.25, 0, true)
  step(0.05, false)
  expect(pose[HOVER]).toBe(0)
  expect(pose[PULL]).toBeLessThan(previous)
  step(2, false)
  expect(pose[PULL]).toBe(0)
})

test('a click during the first slow turn starts disassembly without a long idle pause', () => {
  const pose = poseMake(),
    [step, , replay] = motion(pose)
  step(INTRO + 0.5, false)
  replay()
  step(3, false)
  expect(pose[OPEN]).toBeGreaterThan(0)
})

test('the drafting circle faces the camera through the entire flat drawing', () => {
  const pose = poseMake(),
    [step, aim] = motion(pose)
  aim(0.3, -0.25, true)
  step(START)
  for (let i = 0; i < 98; ++i) {
    step(0.05, false)
    expect(pose[TILT]).toBe(0)
    expect(pose[SHEET]).toBe(1)
    expect(pose[INK]).toBe(1)
  }
  step(1, false)
  expect(pose[TILT]).toBeGreaterThan(0)
})

test('both ray channels meet at pi without a seam', () => {
  const table = rayTable()
  expect(table.byteLength).toBe(WIDTH * HEIGHT * 4)
  for (let row = 0; row < HEIGHT; ++row) {
    const start = row * WIDTH * 4,
      end = start + WIDTH * 4 - 4
    expect(table[start + 2]).toBe(table[end])
    expect(table[start + 3]).toBe(table[end + 1])
  }
})

test('adjacent wireframes gain thickness together in both directions', () => {
  const pose = poseMake(),
    [step, , replay] = motion(pose),
    rising = (part) => pose[part] > EXTRUDE_START && pose[part] < EXTRUDE_END,
    overlap = (duration) => {
      let lower = 0,
        upper = 0
      for (let i = 0; i < 600; ++i) {
        step(duration / 600, false)
        if (!rising(COVER_WIRE)) continue
        if (rising(ICE_WIRE)) ++lower
        if (rising(HUB_WIRE)) ++upper
      }
      expect(lower).toBeGreaterThan(8)
      expect(upper).toBeGreaterThan(8)
    }
  step(START)
  overlap(INTRO - START)
  step(ACCEL, false)
  replay()
  step(BRAKE, false)
  overlap(UNDO)
})

test('all wireframes complete in place before staggered simultaneous injection', () => {
  const pose = poseMake(),
    [step] = motion(pose)
  step(START)
  let overlap_ice_cover = 0,
    overlap_cover_hub = 0,
    empty = 0
  for (let i = 0; i < 1600; ++i) {
    step(0.01, false)
    if (pose[ICE] > 0 || pose[COVER] > 0 || pose[HUB] > 0) {
      expect(pose[ICE_WIRE]).toBe(1)
      expect(pose[COVER_WIRE]).toBe(1)
      expect(pose[HUB_WIRE]).toBe(1)
      expect(pose[SIGHT]).toBe(1)
    }
    if (pose[ICE] > 0 && pose[ICE] < 1 && pose[COVER] > 0 && pose[COVER] < 1)
      ++overlap_ice_cover
    if (pose[COVER] > 0 && pose[COVER] < 1 && pose[HUB] > 0 && pose[HUB] < 1)
      ++overlap_cover_hub
    if (pose[HUB_WIRE] === 1 && pose[SIGHT] === 1 && pose[ICE] === 0) ++empty
  }
  expect(overlap_ice_cover).toBeGreaterThan(100)
  expect(overlap_cover_hub).toBeGreaterThan(100)
  expect(empty).toBeGreaterThan(20)
})

test('the ruler retracts before the axes and the camera settles before rotation', () => {
  const pose = poseMake(),
    [step, , , action] = motion(pose)
  step(DRAW_END, false)
  expect(pose[RULE]).toBe(1)
  const closing = CLOSED - DRAW_END
  step(closing * 0.2, false)
  expect(pose[RULE]).toBeGreaterThan(0)
  expect(pose[RULE]).toBeLessThan(1)
  expect(pose[SHEET]).toBe(1)
  step(closing * 0.4, false)
  expect(pose[RULE]).toBe(0)
  expect(pose[SHEET]).toBeGreaterThan(0)
  expect(pose[SHEET]).toBeLessThan(1)
  step(closing * 0.4 + 0.01, false)
  const tilt = pose[TILT]
  expect(pose[OPEN] + pose[SHEET] + pose[SPIN]).toBe(0)
  expect(action() === STOP).toBe(false)
  step(INTRO - CLOSED, false)
  expect(action() === STOP).toBe(true)
  expect(pose[TILT]).toBeLessThan(tilt)
})

test('two even breaths lead into autoplay without an extra press', () => {
  for (const hover of [false, true]) {
    const pose = poseMake(),
      [step, aim, , action, , delay] = motion(pose)
    aim(0.25, 0, true, hover)
    step(0)
    for (let cycle = 0; cycle < 2; ++cycle) {
      for (let i = 0; i < 120; ++i) {
        const before = pose[CORE]
        step(WAKE / 240)
        const delta = pose[CORE] - before
        expect(i < 60 ? -delta : delta).toBeGreaterThan(0)
        expect(Math.abs(delta)).toBeLessThan(0.008)
        expect(delay()).toBe(0)
      }
      expect(pose[CORE]).toBeCloseTo(1, 5)
    }
    step(0.05)
    expect(action()).toBe(BUSY)
    expect(pose[CORE]).toBeCloseTo(1, 5)
    step(0.1)
    expect(pose[EXPAND]).toBeGreaterThan(0)
  }
})

test('reduced motion pauses the opening without losing its remaining breaths', () => {
  const pose = poseMake(),
    [step] = motion(pose),
    reference = poseMake(),
    [advance] = motion(reference)
  step(WAKE * 0.62)
  step(2, true)
  expect(pose[CORE]).toBe(0)
  advance(WAKE * 0.62)
  for (let i = 0; i < 60; ++i) {
    step(1 / 60)
    advance(1 / 60)
    expect(pose[CORE]).toBeCloseTo(reference[CORE], 5)
  }
})

test('the first visit launches once, a held press defers it and a tap releases once', () => {
  const pose = poseMake(),
    [step, , replay, action, press] = motion(pose)
  step(0)
  expect(action()).toBe(GROW)
  press(true)
  step(WAKE + 0.1)
  expect(pose[CORE]).toBeLessThan(1)
  expect(action()).toBe(GROW)
  press(false)
  expect(replay()).toBe(GROW)
  expect(replay()).toBe(BUSY)
  step(0.3)
  expect(pose[EXPAND]).toBeGreaterThan(0)
  step(RELEASE)
  expect(pose[CORE]).toBe(0)
  expect(pose[DRAW]).toBeGreaterThan(0)
})

// Enter the waiting state through a real stop, then finish the landing.
const restingMotion = (pose) => {
  const controls = motion(pose),
    [step, , replay, , , delay] = controls
  step(INTRO + ACCEL)
  replay()
  step(BRAKE + UNDO)
  step(BREATH)
  step(delay())
  return controls
}

test('a manual stop only affects the current animation instance', () => {
  const waiting = poseMake(),
    fresh = poseMake(),
    [wait] = restingMotion(waiting),
    [start] = motion(fresh)
  wait(START)
  start(START)
  expect(waiting[CORE]).toBeGreaterThan(0)
  expect(waiting[EXPAND]).toBe(0)
  expect(fresh[CORE]).toBe(0)
  expect(fresh[SHEET]).toBe(1)
})

test('the resting seed contracts as one and keeps its rhythm on hover', () => {
  const pose = poseMake(),
    [step, aim, replay, action, press, delay] = restingMotion(pose)
  step(0)
  const full = pose[RING]
  aim(0.1, 0, true, true, false)
  step(BREATH / 2)
  expect(pose[RING]).toBeLessThan(full * 0.8)
  const core = pose[CORE],
    tick = pose[TICK]
  expect(core).toBeLessThan(0.85)
  expect(tick).toBeLessThan(0.8)
  aim(0.1, 0, true, true, true)
  step(BREATH / 2)
  expect(pose[CORE]).toBeCloseTo(1, 5)
  expect(delay()).toBeGreaterThan(0)
  step(delay() + BREATH / 2)
  expect(pose[CORE]).toBeCloseTo(core, 5)
  press(true)
  step(0.1)
  press(false)
  step(0.55)
  expect(action()).toBe(GROW)
  expect(pose[EXPAND]).toBe(0)
  replay()
  step(0.05)
  expect(pose[CORE]).toBeLessThan(1)
})

test('only the black hole arrow needs the screen edge margin', () => {
  const pose = poseMake(),
    [step, aim, replay] = restingMotion(pose)
  aim(0.2, 0, true, true, true, false)
  step(0.5)
  replay()
  step(INTRO + ACCEL)
  expect(pose[PULL]).toBeGreaterThan(0)
  expect(pose[HOVER]).toBe(0)
})

test('one ripple leaves on each outward stroke and clears before sleep', () => {
  const pose = poseMake(),
    [step, , , , , delay] = restingMotion(pose)
  for (let i = 0; i < 2; ++i) {
    step(BREATH / 2)
    expect(pose[WAVE]).toBe(0)
    step(BREATH / 4)
    expect(pose[WAVE]).toBeGreaterThan(0)
    step(BREATH / 4)
    expect(pose[WAVE]).toBe(0)
    expect(delay()).toBeGreaterThan(0)
    step(delay())
  }
})

test('the reveal leads material erosion, then the origin contracts without an empty frame', () => {
  const pose = poseMake(),
    [step, , replay, action] = motion(pose)
  step(INTRO + ACCEL)
  replay()
  step(BRAKE + 0.72)
  expect(pose[REVEAL]).toBeGreaterThan(0.5)
  expect(pose[COVER] + pose[ICE] + pose[HUB]).toBe(3)
  step(2.3)
  expect(pose[COVER]).toBe(0)
  expect(pose[HUB_WIRE]).toBe(1)
  step(FOLD - 3.02 + 0.01)
  expect(pose[EXPAND]).toBeGreaterThan(0.98)
  let previous = pose[EXPAND]
  while (action() === BUSY) {
    step(1 / 60)
    expect(pose[EXPAND]).toBeLessThanOrEqual(previous)
    expect(pose[CORE]).toBeGreaterThan(0)
    previous = pose[EXPAND]
  }
  const landing = pose[RING]
  step(0.35)
  expect(pose[RING]).toBeGreaterThan(landing)
  expect(pose[WAVE]).toBe(0)
  expect(pose[EXPAND]).toBe(0)
})

test('the seed draws a dot, crosshair axes, radiating grid and hollow ring over SEED_DRAFT', () => {
  const pose = poseMake(),
    [step, , replay] = motion(pose)
  step(0)
  expect(pose[SEED_OUTLINE]).toBe(0)
  expect(pose[SEED_HATCH]).toBe(0)
  expect(pose[SEED_EXTRUDE]).toBe(0)
  expect(pose[SEED_FILL]).toBe(0)
  let prev = [0, 0]
  for (let i = 1; i <= 20; ++i) {
    step(SEED_DRAFT / 20)
    const cur = [pose[SEED_HATCH], pose[SEED_OUTLINE]]
    for (let j = 0; j < 2; ++j) {
      expect(cur[j]).toBeGreaterThanOrEqual(prev[j])
      expect(cur[j]).toBeLessThanOrEqual(1)
    }
    expect(pose[SEED_EXTRUDE]).toBe(0)
    expect(pose[SEED_FILL]).toBe(0)
    prev = cur
  }
  expect(prev).toEqual([1, 1])

  // Fold back into WAIT keeps the drafted hollow ring and grid complete without a solid fill.
  const waiting = poseMake(),
    [waitStep] = restingMotion(waiting)
  waitStep(0)
  expect([
    waiting[SEED_OUTLINE],
    waiting[SEED_HATCH],
    waiting[SEED_EXTRUDE],
    waiting[SEED_FILL]
  ]).toEqual([1, 1, 0, 0])

  // Early tap launch finishes drafting smoothly before the blades appear.
  const early = poseMake(),
    [earlyStep, , earlyReplay] = motion(early)
  earlyStep(0.1)
  expect(earlyReplay()).toBe(GROW)
  earlyStep(RELEASE * 0.6)
  expect(early[SEED_HATCH]).toBe(1)
  expect(early[SEED_OUTLINE]).toBe(1)
  expect(early[SEED_FILL]).toBe(0)
  replay()
})

test('origin dot grows crosshair axes before the grid and outer ring begin', () => {
  const pose = poseMake(),
    [step] = motion(pose)
  step(0)
  expect(pose[SEED_BLOOM]).toBe(0)
  expect(pose[SEED_HATCH]).toBe(0)
  expect(pose[SEED_OUTLINE]).toBe(0)

  // Mid-axes: progress has started before grid/ring begins.
  step(SINGULARITY * 0.32)
  expect(pose[SEED_BLOOM]).toBeGreaterThan(0.2)
  expect(pose[SEED_BLOOM]).toBeLessThan(0.4)
  expect(pose[SEED_HATCH]).toBe(0)
  expect(pose[SEED_OUTLINE]).toBe(0)

  step(SINGULARITY * 0.68)
  expect(pose[SEED_BLOOM]).toBe(1)
  expect(pose[SEED_HATCH]).toBeCloseTo(0, 6)
  expect(pose[SEED_OUTLINE]).toBe(0)

  // Grid starts drawing before the outer ring closes.
  step((SEED_DRAFT - SINGULARITY) * 0.3)
  expect(pose[SEED_HATCH]).toBeGreaterThan(0)
  expect(pose[SEED_OUTLINE]).toBe(0)
})

test('top-down closing keeps ink intact until layers seat and clears impact at INTRO', () => {
  const pose = poseMake(),
    [step] = motion(pose),
    span = CLOSED - DRAW_END
  step(DRAW_END + span * 0.45, false)
  const upper_45 = (pose[TOP] - pose[MIDDLE] - 3.22) / 13.1,
    lower_45 = (pose[MIDDLE] - pose[BASE] - 1.42) / 14.9
  expect(upper_45).toBeLessThan(lower_45)
  expect(pose[INK]).toBe(1)

  step(span * 0.14, false)
  expect(pose[INK]).toBe(1)
  expect(pose[IMPACT_PULSE]).toBeGreaterThan(0)

  step(span * 0.41, false)
  expect(pose[INK]).toBe(0)
  expect(pose[SHEET]).toBe(0)

  step(INTRO - CLOSED, false)
  expect(pose[IMPACT_PULSE]).toBe(0)
})
