import { drawIsoLine, drawIsoQuad, ellipse, mix, noise, path, poly, rect, sprite, type PixelContext, type Point } from './pixels';
import { STRETCH_POSES, type StretchPose } from './stretchArms';
import { liftTypingFingers, shearSpriteBack } from './spriteTransforms';

export type OfficePose = 'typing' | StretchPose;
export type TypingFrame = 0 | 1 | 2;

const K = '#211924';
const characterPalette: Record<string, string> = {
  K: '#120f16', H: '#181616', T: '#2a2624', U: '#38322f', B: '#15151d',
  S: '#e0a274', s: '#c28459', d: '#965e3b', z: '#593d2b', Z: '#332219',
  G: '#edf6ff', g: '#a9c7e6', C: '#e6ebf2', c: '#a8b2c2',
  L: '#748456', l: '#65754b', O: '#576640', o: '#3e4b2e', q: '#29331e',
  W: '#b07146', b: '#986340', w: '#7d4c2d', n: '#4d3527', m: '#332016',
};

// Keep the supplied sprites intact; one translation seats them at the existing desk.
const CHARACTER_OFFSET = { x: -48, y: 9 };

function characterSprite(ctx: PixelContext, x: number, y: number, rows: readonly string[]) {
  sprite(ctx, x + CHARACTER_OFFSET.x, y + CHARACTER_OFFSET.y, rows, characterPalette);
}

const bodyRows = [
  '.............KK....KKK................',
  '...........KKHHKKKKHHHKK..KKK.........',
  '........KKKHHUUTTHHHUUTTKKHHHKK.......',
  '......KKHHHTTHHHHTTHHHHTTHHTTHK.......',
  '.....KHHTTHHHUUTTHHHHTTHHHUUTTHKK.....',
  '...KKHHUTTHHHHHHHTTHHHUUTTHHHHTHK.....',
  '..KHHHTTHHHTTHHHHHHHTTHHHHHTTHHHKK....',
  '...KKHHTTHHHUUTTHHHTTHHHUUTTHHTTHK....',
  '.KKHHUUTTHHHHHHHTTHHHHHHHHTTHHHHK.....',
  'KHHHTTHHHTTHHHUUTTHHHTTHHHUUTTHHKK....',
  '.KKHHHTTHHHHHHHHHTTHHHHTTHHHHHTTHHK...',
  '..KHHHUUTTHHHTTHHHHHHHTTHHHUUTTHHHK...',
  'KKHHTTHHHHTTHHHUUTTHHHHHTTHHHHHTTHK...',
  '.KHHHTTHHHHHHHHHTTHHHUUTTHHHTTHHK.....',
  '..KKKKKHHTTHHHTTHHHHHHHTTHHHHHTTHKK...',
  '....KKdKKHHHTTHHHTTHHHHTTHHUUTTHHHK...',
  '.....KdSKKHHHTTHHHHHHHTTHHHHHHTTHK....',
  '....KSSsdKHHHHHHHTTHHHUUTTHHHTTHK.....',
  '...KKKKKKKHHHHHHHHHHTTHHHHHHTTHKK.....',
  '..KKGGKKKKKKKKKHHHTTHHHTTHHHHTTHK.....',
  '..KKGGKdsdKKKKKKHHTTHHUUTTHHHHTK......',
  '..KKggKSsdKdzSSKHHTTHHHHHHHTTHK.......',
  '...KKKKSSsdKdSSKHHTTHHHTTHHHHK........',
  '....KKSSSSsdKSSKHHTTHHUUTTHHHKK.......',
  '....KKSSSSsdKssKHHTTHHHHHHHTTHK.......',
  '....KKSSSSsdKssKHHTTHHHUUTTHHK........',
  '....KKSSSSsdKdsKHHHTTHHTTHHHHK........',
  '....KKzSSssddsdKHHHTTHHHHHHHK.........',
  '.....KZzsszddsdKHHHTTHHUUTTHK.........',
  '.....KZZzszddsdKHHTTHHHTTHHK..........',
  '.....KZZzzzddsdKKHHTTHHHHHK...........',
  '......KZZzzKdsdKKKHHHTTHHHK...........',
  '.......KKKKKdsSsdKKKHHTKKKKKK.........',
  '..........KKdsSSsdssKKKBBBBBBK........',
  '..........KKdsSSSssssdKcBBBBBBK.......',
  '..........KKdsSSSSsssdKCCBBBBBBK......',
  '..........KKdSSsdCCCCKCCBBBBBBBBKK....',
  '.........KKKCCCCKBBBBBBBBBBBBBBBBBK...',
  '........KBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '.......KBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '......KBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '.....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '...KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  ...Array<string>(12).fill('.KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..'),
  '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '...KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '.....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '.....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '.....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '...KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '...KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '..KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '...KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '...KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '.....KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '......KBBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '.......KBBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '........KBBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '.........KBBBBBBBBBBBBBBBBBBBBBBBBBK..',
  '..........KKKKKKKKKKKKKKKKKKKKKKKKK...',
];

const nearArmRows = [
  '......KKKK..................................',
  '....KKsSSsKK.......................KKKKK....',
  '...KsSdSSSSsK....................KKBBBBBB...',
  '..KsSSsSSSSSsK..................KBBBBBBBBB..',
  '.KsSdSSSSSSSSK.................KBBBBBBBBBBB.',
  'KsSSKSSSSSSSSK................KBBBBBBBBBBBBB',
  'KdsKKdSSSSSSSsKK.............KBBBBBBBBBBBBBB',
  '.KK..KdSSSSSSSSsKK..........KBBBBBBBBBBBBBBB',
  '.....KddSSSSSSSSSsKK........KBBBBBBBBBBBBBBB',
  '.....KKddSSSSSSSSSSsKK.....KBBBBBBBBBBBBBBBB',
  '.......KdddSSSSSSSSSSsKK...KBBBBBBBBBBBBBBBB',
  '........KKdddSSSSSSSSSSsKKKBBBBBBBBBBBBBBBBB',
  '..........KdddSSSSSSSSSSsKKBBBBBBBBBBBBBBBBB',
  '...........KKdddSSSSSSSSSsKKBBBBBBBBBBBBBBBB',
  '.............KdddSSSSSSSsSsKKBBBBBBBBBBBBBBB',
  '..............KKdddSSSSSSSssKKBBBBBBBBBBBBBB',
  '................KdddSSSSSSSssKKBBBBBBBBBBBBB',
  '.................KKdddSSSSSSSssKKBBBBBBBBBBB',
  '...................KdddSSSSSSSsdKKBBBBBBBBBB',
  '....................KKdddSSSSSssddKKBBBBBBBB',
  '......................KdddSSSsssdddKBBBBBBB.',
  '.......................KKddddsssdddK........',
  '.........................KKdddddddK.........',
  '...........................KKKKKKK..........',
];
const liftedNearArmRows = liftTypingFingers(nearArmRows);

const farHandRows = [
  '.....KKKKKKK...', '...KKsSSdSSsKK.', '.KKsSSSSSSSSSsK', 'KsSSSSsSSSSSSsK',
  '.KKKKKKsdSSSSsK', '....KKsSSSSSSdK', '....KddsSSSSsdK', '.....KKKKKKKKK.',
];

const pants = [
  '.........................KKKKKKKKKKK',
  '......................KKKOooooooooooKK',
  '....................KKOOllllooooooooooKK',
  '..................KKOlllllloooooooooooooKK',
  '................KKOOoOOLLLLoooooooooooooooKK',
  '.............KKKOOOOOOOloqooooooooooooooooooKK',
  '...........KKOOOOllLOOoqoOOoooooooooooooooooooK',
  '........KKKOlllllOOOqqOOoooooooooooooooooooooooK',
  '......KKOOllLLllOOOooooOOOooooooooooooooooooooooK',
  '....KKOOllLLLllOOOooooOOOOoooooooooooooooooooooooK',
  '...KOOOlLLLLlllOOqoooOOOOOoooooooooooooooooooooooK',
  '..KOOllLLLLKqqqqqOOoOOOooqqOOOOooooooooooooooooooK',
  '.KOOllLLLLKqooOOOOooOOOooqqOOOOooooooooooooooooooK',
  '.KollLLLqKqOllOOqoooOOooqqOOlOOOOooooooooooooooooK',
  '.KollLLLKqOlllOOqoqoOlOOqqOOlOOOOOoooooooooooooooK',
  '.KollLLqKOOlOOOqoOqoOlOOqqOOOOOOOOOooooooooooooooK',
  '.KollLOqKOOllOOqooqoOlOOOOOqOOOOOOOooooooooooooooK',
  '.KolllOoqKoOOoqqooqqOOlKqqOoOOOoOOOooooooooooooooK',
  '.KqlllOOqqKKOoOOOOKqOllKqOOqoOOOooOOoooooooooooooK',
  '.KoKqqOOOqqKKKqooOKqOOOKqOKqOOOoOOOooooooooooooooK',
  '.KolKqqoOOOqKqOooqKqOOqKKK.KKOooOOOOOOOOOOOOOooooK',
  '..KoOoKKqOOOqOoqqoOqoKKK.....KolOOOOOOllOOOOOOoooK',
  '..KollOqKKqOqOooOOKKK.........KoOlOOOOOlllOOOOOooK',
  '..KKqllOOqKKOOooKK............KoOOOOOOOOlllOOOOooK',
  '...KKqOOoKqOOqqK...............KoOOOoooooooooOOooK',
  '...KqKqqqKqOOooK................KKoOOOOoOOOOooooK',
  '...KlLLlOqKOOoooK.................KKoooOOOOOOOOoK',
  '...KlOOlOqKOOoooK...................KKKooOOOOOoK',
  '...KlOOlOKqOOooooK.....................KKKoooOOK',
  '....KOOlOKqOOoooooK.......................KKKKKK',
  '....KqOKKKqOOoooooK',
  '....KoooOOOloOOooooK',
  '....KoOOOllOOOlOOOooK',
  '....KoOOOlOOOoLLLOOooK',
  '....KoOOOOOOOLLLlooooK',
  '....KoOlOOOOlLLLlooooK',
  '....KoOllOOlLLLLoOoooK',
  '.....KOlllLLLLLloOOooK',
  '.....KOolLLLLlloOOoooK',
  '.....KoOOlLLlloOOOOooK',
  '......KoOOOllOooOLlOoK',
  '......KlOOOOOOOLLloooK',
  '.......KlOOOOOLLlloooK',
  '.......KoOlLLLLLloOooK',
  '........KOllLLlloOOooK',
  '........KooOllOOOOOooK',
  '.........KoolLOOlllOoK',
  '..........KoOlLLllOooK',
  '..........KOqoooooOOoK',
  '...........KKqooooooK',
  '.............KKKKKKK',
];

const boot = [
  '..KKKKK', '.KbWbbWwK', 'KbWWbWwWWK', 'KbWWnWWbWWK', 'KwbbWWnWWbbnK',
  'KwbbWbWWbWWbbbwwwwwwnnKK', 'KwbbbWWWWnwWWbbbbwwnnnnK', '.KwbbWWWWWWWbbbbwwnnnnnK',
  '.KwbbbWWWWWbbbbwwnnnnnnK', '..KwwbbbbbbbbbwwnnnnnnnK', '...KwbbbbbbwwwwnnnnnnnnK',
  '.....KKwwwwnnnnnnnnnnK', '.......KKmmmmmmmmmmmmK', '..........KKKKKKKKKKKK',
];

const backBoot = [
  '..KKKK', '.KbWwK', '.KbbwwK', '.KwWbwnK', '.KnwbbnK', '..KwbwnK',
  '..KwbwnnK', '..KwwnnnK', '...KnnnnmK', '...KnnnnmKK', '....KmmmmmnK', '.....KKKKKKK',
];

function worldSprite(ctx: PixelContext, x: number, y: number, rows: readonly string[]) {
  sprite(ctx, x, y, rows, characterPalette);
}

function drawBody(ctx: PixelContext, pose: OfficePose) {
  if (pose === 'typing') {
    characterSprite(ctx, 260, 42, bodyRows);
    return;
  }
  const stretch = STRETCH_POSES[pose];
  if (stretch.body) {
    worldSprite(ctx, stretch.body.x, stretch.body.y, stretch.body.rows);
    return;
  }
  // Quick 'lift' bridge keeps the original sprite with a slight upright lean.
  characterSprite(ctx, 260, 41, shearSpriteBack(bodyRows, 2, 1));
}

function caster(ctx: PixelContext, x: number, y: number) {
  ellipse(ctx, x, y + 3, 4, 2, '#2f1f30');
  poly(ctx, [[x - 3, y - 3], [x + 1, y - 3], [x + 3, y - 1], [x + 3, y + 3], [x + 1, y + 4], [x - 2, y + 3], [x - 3, y + 2]], '#3d2b47', K);
  rect(ctx, x - 2, y - 1, 3, 4, '#5c416c');
  rect(ctx, x - 1, y, 1, 2, '#7d5888');
  rect(ctx, x + 2, y, 1, 3, '#251c31');
}

function chairLeg(ctx: PixelContext, bx: number, by: number, x: number, y: number) {
  caster(ctx, x, y + 2);
  const length = Math.hypot(x - bx, y - by);
  const nx = -(y - by) / length;
  const ny = (x - bx) / length;
  const mid: Point = [bx + (x - bx) * 0.43, by + (y - by) * 0.3];
  const offset = (p: Point, d: number): Point => [p[0] + nx * d, p[1] + ny * d];
  poly(ctx, [offset([bx, by], 2.4), offset(mid, 2.25), offset([x, y], 1.6), offset([x, y], -1.6), offset(mid, -2.25), offset([bx, by], -2.4)], '#473253', K);
  path(ctx, [[bx, by - 1], [mid[0], mid[1] - 1], [x, y - 1]], '#79588a');
}

function chairBase(ctx: PixelContext) {
  const hx = 236;
  const hy = 169;
  chairLeg(ctx, hx, hy, 255, 162);
  chairLeg(ctx, hx, hy - 1, 219, 169);
  poly(ctx, [[232, 152], [240, 152], [239, 174], [233, 174]], '#463251', K);
  drawIsoLine(ctx, 234, 156, 234, 171, '#725381');
  drawIsoLine(ctx, 238, 155, 238, 172, '#32253c');
  chairLeg(ctx, hx - 1, hy + 1, 216, 184);
  chairLeg(ctx, hx + 1, hy, 261, 182);
  caster(ctx, 237, 194);
  poly(ctx, [[233, 169], [238, 170], [239, 191], [234, 193]], '#4c365d', K);
  drawIsoLine(ctx, 235, 171, 236, 191, '#76518a');
  rect(ctx, 235, 193, 2, 2, '#735082');
  drawIsoLine(ctx, 233, 171, 239, 171, '#2f2037');
}

function chairSeat(ctx: PixelContext) {
  poly(ctx, [[201, 129], [225, 140], [253, 127], [254, 134], [227, 155], [203, 146]], '#694681', K);
  poly(ctx, [[202, 129], [225, 141], [252, 128], [225, 117]], '#c684a7', K);
  poly(ctx, [[202, 137], [227, 150], [251, 138], [249, 143], [227, 154], [204, 143]], '#9261ad', K);
  drawIsoLine(ctx, 204, 141, 225, 151, '#b682c6');
  drawIsoLine(ctx, 205, 135, 226, 145, '#a86fb5');
}

function backrest(ctx: PixelContext) {
  const yTop = 100;
  const height = 59;
  const slant = -0.465;
  const startX = (r: number) => 237 - Math.floor(r / 11.8) + (r === 0 ? 1 : 0);
  const width = (r: number) => r === 0 ? 32 : r < 43 ? 33 : r < 54 ? 32 : 31;

  for (let r = 0; r <= height; r++) {
    const x = startX(r);
    for (let u = -1; u <= width(r); u++) rect(ctx, x + u, yTop + r + u * slant - 1, 1, 3, K);
  }
  for (let r = 0; r < height; r++) {
    const x = startX(r);
    const w = width(r);
    for (let u = 0; u < w; u++) {
      const y = yTop + r + u * slant;
      const n = noise(Math.floor(u / 3), Math.floor(r / 3), 49);
      let color = mix('#563562', '#654170', u / 60 + (n > 0.9 ? 0.055 : 0));
      if (r === 0) color = '#ffd2dc';
      else if (r === 1) color = '#eda8cd';
      else if (u === 0) color = r < 40 ? '#e8a2d0' : '#c187c4';
      else if (u < 3) color = r < 41 ? '#b573b5' : '#9b65ad';
      else if (u === 3 || u >= w - 1) color = '#39243f';
      else if (r < 17 && u > 7) color = mix('#a267b8', '#b77acb', Math.max(0, 0.77 - r / 19));
      else if (r === 17 && u > 7) color = '#412947';
      else if (r < 18 && u === 7) color = '#614070';
      else if (r > 51) color = r < 54 ? '#6a417e' : r < 58 ? '#9a60ad' : '#7a4c8d';
      rect(ctx, x + u, y, 1, 1, color);
    }
  }
  drawIsoLine(ctx, 242, 99, 267, 87, '#e4a0ce');
  drawIsoLine(ctx, 244, 113, 265, 103, '#a266b6');
  drawIsoLine(ctx, 242, 154, 261, 145, '#a369b3');
}

function armrest(ctx: PixelContext) {
  poly(ctx, [[210, 135], [215, 136], [216, 151], [211, 150]], '#412e4e', K);
  drawIsoLine(ctx, 212, 138, 212, 149, '#8a5e98');
  const angle = [1, 0.48] as const;
  const cross = [1, -0.45] as const;
  drawIsoQuad(ctx, 203, 127, 25, 6, angle, cross, '#241b29');
  poly(ctx, [[203, 125], [228, 137], [234, 134], [233, 140], [228, 142], [203, 130]], '#634573', K);
  drawIsoQuad(ctx, 203, 126, 25, 6, angle, cross, '#dd8db5');
  drawIsoLine(ctx, 204, 125, 228, 137, '#faaccb');
  drawIsoLine(ctx, 207, 124, 232, 136, '#ffd0dc');
  drawIsoLine(ctx, 204, 128, 229, 140, '#9b6395');
}

export function seatedCharacter(ctx: PixelContext, pose: OfficePose, typingFrame: TypingFrame = 0) {
  chairBase(ctx);
  chairSeat(ctx);
  ellipse(ctx, 203, 174, 12, 3, '#332431');
  characterSprite(ctx, 257, 143, backBoot);
  characterSprite(ctx, 234, 151, boot);
  characterSprite(ctx, 235, 109, pants);

  if (pose === 'typing') characterSprite(ctx, 246, 84 - Number(typingFrame === 1), farHandRows);
  else {
    const far = STRETCH_POSES[pose].farArm;
    worldSprite(ctx, far.x, far.y, far.rows);
  }

  drawBody(ctx, pose);
  backrest(ctx);
  armrest(ctx);

  // Match the reference painter's order: the near arm sits in front of the chair,
  // and clasped hands bridge both wrists cleanly on top.
  if (pose === 'typing') {
    const tapping = typingFrame === 2;
    characterSprite(ctx, 229, 88 - Number(tapping), tapping ? liftedNearArmRows : nearArmRows);
  } else {
    const stretch = STRETCH_POSES[pose];
    worldSprite(ctx, stretch.nearArm.x, stretch.nearArm.y, stretch.nearArm.rows);
    if (stretch.claspedHands) {
      worldSprite(ctx, stretch.claspedHands.x, stretch.claspedHands.y, stretch.claspedHands.rows);
    }
  }
}