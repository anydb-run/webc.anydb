// Durations in seconds. Drawing cues run on their own elastic timeline.
export const PLAN = 10.6,
  JOIN = 9.02,
  WAKE = 4.4,
  BREATH = 4.8,
  RELEASE = 1.08,
  START = WAKE + RELEASE,
  DRAW_END = START + 14.46,
  CLOSED = DRAW_END + 3.74,
  INTRO = CLOSED + 1.6,
  ACCEL = 11,
  BRAKE = 5.8,
  MIN_BRAKE = 1.25,
  FOLD = 7.78,
  UNDO = 15 - BRAKE,
  ASSEMBLY_ANGLE = 0.72

// Fraction of a wire track spent raising the upper rim.
export const EXTRUDE_START = 0.12,
  EXTRUDE_END = 0.93
