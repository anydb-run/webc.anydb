import { ASSEMBLY_TILT } from '../../../ext/webc/wgpu/draft/_.js'

// Durations in seconds. Drawing cues run on their own elastic timeline.
export const PLAN = 11.2,
  JOIN = 9.6,
  WAKE = 4.4,
  SINGULARITY = 0.68,
  SEED_DRAFT = SINGULARITY + 1.95,
  BREATH = 4.8,
  RELEASE = 1.08,
  START = WAKE + RELEASE,
  TITLE_DRAW = START,
  DRAW_END = START + 15.8,
  CLOSED = DRAW_END + 3.6,
  INTRO = CLOSED + 1.4,
  ACCEL = 11,
  BRAKE = 5.8,
  MIN_BRAKE = 1.25,
  FOLD = 7.78,
  UNDO = 15 - BRAKE,
  ASSEMBLY_ANGLE = ASSEMBLY_TILT

// Drawing units, independent of wall-clock seconds during disassembly.
// All wireframes finish and settle into place before slow staggered injection.
export const PAPER_START = 0.98,
  PAPER_STEP = 0.17,
  PAPER_SPAN = 1.5,
  PAPER_FLOW_START = 0.49,
  PAPER_END = 3,
  RISE_END = 3.95,
  HATCH_CUT = 2.72,
  ICE_FRAME = 2.95,
  ICE_RIM = 4.05,
  COVER_FRAME = 3.6,
  COVER_RIM = 4.75,
  HUB_FRAME = 4.2,
  HUB_RIM = 5.2,
  ICE_START = 5.4,
  ICE_END = 7.75,
  COVER_START = 6,
  COVER_END = 8.65,
  HUB_START = 6.65,
  HUB_END = 9.35,
  drawingTime = (age) => START + ((DRAW_END - START) * age) / JOIN
