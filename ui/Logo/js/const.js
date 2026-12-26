import { wordTheme } from '../../../ext/webc/wgpu/draft/letter.js'

// Single source of truth for AnyDB 3D drafting colours and line weights.
export const INK = [0.086, 0.314, 0.761], // #1650c2
  MARK_INK = [0.86, 0.96, 1],
  PAPER = [0.935, 0.968, 1], // #eef7ff
  RIM = [0.32, 0.84, 1],
  SPACER_TINT = [0.12, 0.5, 1],
  BLADE_TOP = [0.035, 0.69, 0.98],
  BLADE_BOT = [0.12, 0.29, 0.89],
  COBALT_TOP = [0.12, 0.49, 0.97],
  COBALT_BOT = [0.04, 0.18, 0.61],
  HUB_TOP = [0.22, 0.59, 1],
  HUB_BOT = [0.035, 0.22, 0.72],
  HUB_WALL = [0.04, 0.18, 0.53],
  HUB_LIQUID = [0.11, 0.72, 1],
  WALL_TINT = [0.52, 0.62, 0.78],
  RIPPLE_COL = [0.06, 0.55, 1],
  // Shared drafting sheet geometry so seed expansion hands off to elevation seamlessly.
  AXIS_X = 43,
  AXIS_Y = 39,
  AXIS_DASH = 2.6,
  AXIS_ALPHA = 0.57,
  GRID_STEP = 5,
  GRID_EXTENT = 45,
  GRID_INNER = 29,
  GRID_ALPHA = 0.17,
  DOT_RADIUS = 0.82,
  // Dimension rail & leader geometry shared between WGSL draft lines and Dim3d callouts.
  DIM_X = 38,
  DIM_BAR_END = 42,
  DIM_Y0 = -15.5,
  DIM_Y1 = -1.65,
  DIM_Y2 = 12.2,
  DIM_Y3 = 31,
  LEADER_Y = 35,
  LEADER_X0 = -10,
  LEADER_X1 = -24,
  LEADER_X2 = -28,
  LEADER_X3 = -40,
  HUB_RADIUS = 9,
  // Unified drafting stroke weights (half-widths in MARK=64 space; ratios for text).
  // At 200px desktop mark (3.125 CSS px/unit), 0.165 half-width renders ~1.03px.
  LINE_AXIS = 0.165,
  LINE_GRID = 0.085,
  LINE_RIM = 0.165,
  LINE_INNER = 0.14,
  LINE_WIRE_UPPER = 0.175,
  LINE_WIRE_LOWER = 0.155,
  LINE_RIB = 0.11,
  HATCH_WEIGHT = 0.095,
  // Assembly tilt keyframes specific to the AnyDB 3D mark.
  TILT_BASE = 0.24,
  TILT_SPAN = 0.85,
  TILT_SETTLE = 0.04,
  TILT_BACK = +(TILT_SPAN + TILT_SETTLE).toFixed(4),
  WORD_THEME = /*#__PURE__*/ wordTheme(INK, PAPER, RIM, SPACER_TINT)
