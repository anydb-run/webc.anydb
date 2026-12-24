// Instance ranges shared by the draw pass and vertex shader.
export const BLADE_COUNT = 4,
  CORE_ID = 3 * BLADE_COUNT,
  LIQUID_ID = CORE_ID + 1,
  GUIDE_ID = LIQUID_ID + 1,
  FLOW_ID = GUIDE_ID + 2,
  LENS_ID = FLOW_ID + 1,
  POINTER_ID = LENS_ID + 1,
  DUST_ID = POINTER_ID + 1,
  RING_COUNT = 30,
  DUST_COUNT = 164,
  QUAD = 4
