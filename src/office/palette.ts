export const COLORS = {
  // Status indicators — vibrant against dark backgrounds
  statusIdle       : 0x3a4f6a,
  statusWorking    : 0x0099ff,
  statusDone       : 0x00e676,
  statusCheckpoint : 0xffb300,

  // Name badge
  nameCardBg   : 0x060d1a,
  nameCardText : 0xdce8ff,

  // Canvas background (outside the room)
  background : 0x060a12,

  // Floor — deep slate
  floor    : 0x161d2e,
  floorAlt : 0x131929,

  // Walls — near-black blue
  wall     : 0x0b1120,
  wallTrim : 0x080e1a,
} as const;

export const TILE   = 32;
export const CELL_W = 3 * TILE;
export const CELL_H = 3 * TILE;
export const MARGIN = 3 * TILE;
export const WALL_H = 3 * TILE;
