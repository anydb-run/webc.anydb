import { expect, test } from 'bun:test'
import { EXTRUDE_START, EXTRUDE_END } from '../ext/webc/wgpu/draft.js'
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
  BEND_X,
  BEND_Y,
  LIFT,
  SEED_OUTLINE,
  SEED_HATCH,
  SEED_EXTRUDE,
  SEED_FILL,
  SEED_BLOOM,
  SEED_GLOW,
  SEED_OFF_X,
  SEED_OFF_Y,
  SEED_VEL_X,
  SEED_VEL_Y,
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
    if (pose[HUB]) expect(pose[COVER]).toBe(1)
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
  for (let i = 0; i < 100; ++i) {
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

test('the next wireframe leads its own pour while the lower layer is filling', () => {
  const pose = poseMake(),
    [step] = motion(pose)
  step(START)
  let overlap = false,
    lead = 0,
    empty = 0
  for (let i = 0; i < 1440; ++i) {
    step(0.01, false)
    if (
      pose[ICE] > 0 &&
      pose[ICE] < 1 &&
      pose[COVER_WIRE] > 0 &&
      pose[COVER_WIRE] < 1
    )
      overlap = true
    if (
      pose[COVER] > 0 &&
      pose[COVER] < 1 &&
      pose[HUB_WIRE] > 0 &&
      pose[HUB_WIRE] < 1
    )
      ++lead
    if (pose[HUB_WIRE] === 1 && pose[SIGHT] === 1 && pose[HUB] === 0) ++empty
    if (pose[ICE] > 0.2) expect(pose[ICE_WIRE]).toBeGreaterThan(EXTRUDE_END)
    if (pose[COVER] > 0.1) expect(pose[COVER_WIRE]).toBe(1)
    if (pose[HUB] > 0) expect(pose[SIGHT]).toBe(1)
  }
  expect(overlap).toBe(true)
  expect(lead).toBeGreaterThan(90)
  expect(empty).toBeGreaterThan(150)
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
  expect(pose[BEND_X]).toBe(0)
  expect(pose[RING]).toBeLessThan(full * 0.8)
  const core = pose[CORE],
    tick = pose[TICK]
  expect(core).toBeLessThan(0.85)
  expect(tick).toBeLessThan(0.8)
  aim(0.1, 0, true, true, true)
  step(BREATH / 2)
  expect(pose[BEND_X]).toBeGreaterThan(0)
  expect(pose[CORE]).toBeCloseTo(1, 5)
  expect(delay()).toBeGreaterThan(0)
  step(delay() + BREATH / 2)
  expect(pose[CORE]).toBeCloseTo(core, 5)
  aim(1.2, 0, true, false, false)
  step(0.6)
  expect(pose[BEND_X] / pose[RING]).toBeGreaterThan(0.9)
  expect(pose[LIFT]).toBeLessThan(0.01)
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

test('the flat seed tracks distant motion before and after entering the logo', () => {
  for (const start of [motion, restingMotion]) {
    const pose = poseMake(),
      [step, aim] = start(pose)
    aim(-8, 6, true, false)
    step(0.4)
    expect(pose[BEND_X]).toBeLessThan(-0.65)
    expect(pose[BEND_Y]).toBeLessThan(-0.45)
    expect(pose[LIFT]).toBe(0)
    aim(0, 0, true)
    step(0.45)
    expect(pose[LIFT]).toBeGreaterThan(0.95)
    aim(6, -8, true, false)
    step(0.75)
    expect(pose[BEND_X]).toBeGreaterThan(0.45)
    expect(pose[BEND_Y]).toBeGreaterThan(0.6)
    expect(pose[LIFT]).toBeLessThan(0.01)
    aim(0, 0, false)
    step(0.8)
    expect(Math.hypot(pose[BEND_X], pose[BEND_Y])).toBeLessThan(0.001)
  }
})

test('the seed moves inside its rim, springs back and only tilts on hover', () => {
  const pose = poseMake(),
    [step, aim, replay] = restingMotion(pose)
  aim(0.58, -0.1, true)
  step(0.3)
  expect(pose[BEND_X]).toBeGreaterThan(0.5)
  expect(pose[LIFT]).toBe(0)
  aim(0.3, -0.2, true)
  step(0.4)
  expect(pose[LIFT]).toBeGreaterThan(0.9)
  expect(pose[BEND_Y]).toBeGreaterThan(0)
  aim(-0.46, 0.46, true)
  step(0.01)
  expect(pose[BEND_X]).toBeGreaterThan(0)
  for (let i = 0; i < 30; ++i) {
    step(1 / 60)
    expect(Math.hypot(pose[BEND_X], pose[BEND_Y])).toBeLessThan(1.00001)
  }
  expect(pose[BEND_X]).toBeLessThan(0)
  expect(pose[BEND_Y]).toBeLessThan(0)
  aim(0, 0, false)
  step(1)
  expect(Math.hypot(pose[BEND_X], pose[BEND_Y], pose[LIFT])).toBeLessThan(0.001)
  aim(0.2, 0.1, true)
  step(0.4)
  replay()
  step(RELEASE)
  expect(pose[LIFT] + Math.hypot(pose[BEND_X], pose[BEND_Y])).toBe(0)
})

test('only the black hole arrow needs the screen edge margin', () => {
  const pose = poseMake(),
    [step, aim, replay] = restingMotion(pose)
  aim(0.2, 0, true, true, true, false)
  step(0.5)
  expect(pose[LIFT]).toBeGreaterThan(0.9)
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

test('the seed circle drafts outline, hatch, extrude and fill over SEED_DRAFT and completes on early launch', () => {
  const pose = poseMake(),
    [step, , replay] = motion(pose)
  step(0)
  expect(pose[SEED_OUTLINE]).toBe(0)
  expect(pose[SEED_HATCH]).toBe(0)
  expect(pose[SEED_EXTRUDE]).toBe(0)
  expect(pose[SEED_FILL]).toBe(0)
  let prev = [0, 0, 0, 0]
  for (let i = 1; i <= 20; ++i) {
    step(SEED_DRAFT / 20)
    const cur = [
      pose[SEED_OUTLINE],
      pose[SEED_HATCH],
      pose[SEED_EXTRUDE],
      pose[SEED_FILL]
    ]
    for (let j = 0; j < 4; ++j) {
      expect(cur[j]).toBeGreaterThanOrEqual(prev[j])
      expect(cur[j]).toBeLessThanOrEqual(1)
    }
    prev = cur
  }
  expect(prev).toEqual([1, 1, 1, 1])

  // Fold back into WAIT keeps seed_draft solid.
  const waiting = poseMake(),
    [waitStep] = restingMotion(waiting)
  waitStep(0)
  expect([
    waiting[SEED_OUTLINE],
    waiting[SEED_HATCH],
    waiting[SEED_EXTRUDE],
    waiting[SEED_FILL]
  ]).toEqual([1, 1, 1, 1])

  // Early tap launch finishes drafting smoothly before the blades appear.
  const early = poseMake(),
    [earlyStep, , earlyReplay] = motion(early)
  earlyStep(0.1)
  expect(earlyReplay()).toBe(GROW)
  earlyStep(RELEASE * 0.6)
  expect(early[SEED_FILL]).toBe(1)
  expect(early[SEED_OUTLINE]).toBe(1)
  replay()
})

test('singularity blooms with overshoot, hops organically, and yields to pointer', () => {
  const pose = poseMake(),
    [step, aim] = motion(pose)
  step(0)
  expect(pose[SEED_BLOOM]).toBeLessThan(0.25)
  expect(pose[SEED_GLOW]).toBe(1)
  expect(pose[SEED_OUTLINE]).toBe(0)

  let max_bloom = 0
  for (let i = 1; i <= 25; ++i) {
    step(SINGULARITY / 25)
    max_bloom = Math.max(max_bloom, pose[SEED_BLOOM])
  }
  expect(max_bloom).toBeGreaterThan(1)
  expect(pose[SEED_BLOOM]).toBeCloseTo(1, 1)
  expect(pose[SEED_GLOW]).toBeLessThan(0.05)

  // Step past SEED_DRAFT to verify autonomous micro-hop and non-zero velocity stretch.
  let max_vel = 0,
    max_off = 0
  for (let i = 0; i < 60; ++i) {
    step(0.05)
    max_vel = Math.max(max_vel, Math.hypot(pose[SEED_VEL_X], pose[SEED_VEL_Y]))
    max_off = Math.max(max_off, Math.hypot(pose[SEED_OFF_X], pose[SEED_OFF_Y]))
  }
  expect(max_vel).toBeGreaterThan(0.5)
  expect(max_off).toBeGreaterThan(0.12)

  // Pointer hover smoothly yields autonomous offset to the user.
  aim(0.2, 0, true, true, true)
  for (let i = 0; i < 40; ++i) step(1 / 60)
  expect(Math.hypot(pose[SEED_OFF_X], pose[SEED_OFF_Y])).toBeLessThan(0.02)
})
