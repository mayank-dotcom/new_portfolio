import { seatedCharacter, type OfficePose, type TypingFrame } from './character';
import { paintDesk } from './desk';
import { mandalaRug, sleepingCat, wastebasket } from './floorDetails';
import { makeCanvas, rect, type PixelContext, WORLD_ROOM_H, WORLD_ROOM_W } from './pixels';
import { floorPlant } from './plants';
import { paintRoomBackdrop } from './roomBackdrop';
import { bookcase, wallPictures, wallShelves } from './shelves';

export type { OfficePose } from './character';
export { drawIsoLine, drawIsoQuad, WORLD_ROOM_H, WORLD_ROOM_W } from './pixels';
export { FLOOR, paintRoomBackdrop } from './roomBackdrop';
export { SHELF_POS, SHELF_VIEW } from './shelves';

export const ROOM_ROTATION = 0;
export const ROOM_ROTATION_Y = 0;

function roomLayers() {
  const { canvas, ctx } = makeCanvas();
  paintRoomBackdrop(ctx);
  bookcase(ctx);
  wallPictures(ctx);
  wallShelves(ctx);
  mandalaRug(ctx);
  paintDesk(ctx);
  wastebasket(ctx);
  floorPlant(ctx);
  return canvas;
}

export function buildStaticOfficeRoomCanvas(pose: OfficePose = 'typing', layers = roomLayers(), breathe = false, typingFrame: TypingFrame = 0) {
  const { canvas, ctx } = makeCanvas();
  ctx.drawImage(layers, 0, 0);
  seatedCharacter(ctx, pose, typingFrame);
  sleepingCat(ctx, breathe);
  return canvas;
}

export function createOfficeRoomRenderer(ctx: PixelContext) {
  const layers = roomLayers();
  const frames = new Map<string, HTMLCanvasElement>();
  let lastPaint = '';

  return (pose: OfficePose, time: number, animate: boolean, typingFrame: TypingFrame = 0) => {
    const breathe = animate && time % 4700 > 3450;
    const hands = animate && pose === 'typing' ? typingFrame : 0;
    const key = `${pose}:${breathe}:${hands}`;
    const tick = animate ? Math.floor(time / 260) % 18 : 0;
    const steam = tick > 2 && tick < 13 ? tick : 0;
    const led = animate && Math.floor(time / 1000) % 5 === 2;
    const paintKey = `${key}:${steam}:${led}`;
    if (lastPaint === paintKey) return;
    lastPaint = paintKey;

    let frame = frames.get(key);
    if (!frame) {
      frame = buildStaticOfficeRoomCanvas(pose, layers, breathe, hands);
      frames.set(key, frame);
    }

    ctx.clearRect(0, 0, WORLD_ROOM_W, WORLD_ROOM_H);
    ctx.save();
    ctx.translate(WORLD_ROOM_W / 2, WORLD_ROOM_H / 2);
    ctx.rotate(ROOM_ROTATION * Math.PI / 180);
    ctx.scale(Math.cos(ROOM_ROTATION_Y * Math.PI / 180), 1);
    ctx.translate(-WORLD_ROOM_W / 2, -WORLD_ROOM_H / 2);
    ctx.drawImage(frame, 0, 0);
    if (steam) {
      const y = 98 - Math.floor((steam - 2) * 0.58);
      rect(ctx, 125 + Math.round(Math.sin(steam * 0.7)), y, 1, 2, steam < 8 ? '#f6eee591' : '#f6eee54d');
    }
    if (led) rect(ctx, 182, 166, 1, 2, '#87f6dc');
    ctx.restore();
  };
}