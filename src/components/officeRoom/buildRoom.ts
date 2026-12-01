// Compatibility facade for the portfolio's office room.
// The artwork + animation modules live in the sibling files copied from the
// standalone pixel-office setup; this file keeps the old import surface intact.

export {
  buildStaticOfficeRoomCanvas,
  createOfficeRoomRenderer,
  drawIsoLine,
  drawIsoQuad,
  WORLD_ROOM_H,
  WORLD_ROOM_W,
} from './officeRoom';
export { FLOOR, paintRoomBackdrop } from './roomBackdrop';
export { SHELF_POS, SHELF_VIEW } from './shelves';
export type { OfficePose } from './officeRoom';

// Kept from the previous room so the whole scene can still be nudged right.
// + = right, - = left, 0 = exactly where the new artwork was authored.
export const ROOM_SHIFT_X = 12;
