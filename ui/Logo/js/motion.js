import assemble from './assemble.js'
import disassemble from './disassemble.js'
import gravity from './gravity.js'
import seed from './seed.js'
import { ramp } from '../../../ext/webc/ease/_.js'
import { EXPAND, SHEET, INK, TITLE_AGE } from './pose.js'
import {
  acceleration,
  brakeDistance,
  brakeTime,
  distance,
  spin,
  velocity
} from './spin.js'
import {
  INTRO,
  UNDO,
  WAKE,
  RELEASE,
  START,
  FOLD,
  TITLE_DRAW
} from './timing.js'

export const BUSY = 0,
  GROW = 1,
  STOP = 2

const FIRST = 0,
  WAIT = 1,
  LAUNCH = 2,
  BUILD = 3,
  RUN = 4,
  BRAKING = 5,
  RETURN = 6,
  FOLDING = 7

export default (pose) => {
  let state = FIRST,
    age = 0,
    title_age = 0,
    duration = 0,
    speed = 0,
    angle = 0,
    held = false,
    since_fold = -1,
    sleep = 0,
    reduced = false
  const [update, look] = gravity(pose),
    [seedDraw, sense, reset] = seed(pose),
    action = () =>
      reduced ? BUSY : state <= WAIT ? GROW : state === RUN ? STOP : BUSY,
    aim = (x, y, tracking, hover = tracking, fresh = true, safe = true) => {
      const distance = Math.hypot(x, y),
        inside = tracking && hover && Math.max(Math.abs(x), Math.abs(y)) <= 0.5
      look(x, y, distance, tracking, inside && safe)
      if (state <= WAIT) sense(tracking, inside, fresh)
    },
    press = (down) => {
      if (action() !== GROW) return
      held = down
    },
    replay = () => {
      const command = action()
      sleep = 0
      if (command === STOP) {
        const u = acceleration(age)
        speed = velocity(u)
        duration = brakeTime(u)
        state = BRAKING
        age = 0
      } else if (command === GROW) {
        held = false
        age = 0
        if (state === WAIT) title_age = 0
        state = LAUNCH
      }
      return command
    },
    advance = (dt) => {
      if (state !== FIRST || !held) age += dt
      if (since_fold >= 0) since_fold += dt
      sleep = 0
      if (state === BRAKING) {
        const u = Math.max(0, 1 - age / duration),
          end = angle + brakeDistance(speed, duration, u)
        if (age <= duration) return spin(pose, end, speed * velocity(u))
        angle = end
        age -= duration
        state = RETURN
      }
      if (state === RETURN) {
        if (age < FOLD) return disassemble(pose, age, angle)
        assemble(pose, START)
        reset()
        state = FOLDING
      }
      if (state === FOLDING) {
        if (age < UNDO) {
          seedDraw(0, false, -1, age - UNDO)
          pose[EXPAND] = 1 - ramp(age, FOLD, UNDO - 0.16)
          return
        }
        age -= UNDO
        dt = age
        state = WAIT
        since_fold = age
      }
      if (state === FIRST && !held && age >= WAKE) {
        age -= WAKE
        state = LAUNCH
      }
      if (state <= WAIT) {
        pose[SHEET] = pose[INK] = 1
        sleep = seedDraw(dt, held, -1, since_fold)
        return
      }
      if (state === LAUNCH) {
        if (age < RELEASE) {
          seedDraw(dt, false, age, since_fold)
          return
        }
        reset()
        since_fold = -1
        age -= RELEASE
        state = BUILD
      }
      if (state === BUILD) {
        if (age < INTRO - START) return assemble(pose, START + age)
        assemble(pose, INTRO)
        age -= INTRO - START
        state = RUN
      }
      const u = acceleration(age)
      angle = distance(age, u)
      spin(pose, angle, velocity(u))
    },
    step = (dt, reduce = false) => {
      reduced = reduce
      if (reduced) {
        held = false
        sleep = 0
        reset(state === FIRST ? age : -1)
        aim(0, 0, false)
        assemble(pose, INTRO)
      } else advance(dt)
      title_age = reduced ? TITLE_DRAW : Math.min(TITLE_DRAW, title_age + dt)
      pose[TITLE_AGE] = title_age
      update(dt, reduced)
      return !reduced
    }
  return [step, aim, replay, action, press, () => sleep]
}
