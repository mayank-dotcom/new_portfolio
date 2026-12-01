import { drawIsoLine, drawIsoQuad, ellipse, INK, mix, noise, path, poly, rect, sprite, type PixelContext, type Point } from './pixels';
import { hangingPlant, shelfPlant } from './plants';

const slope = -0.383;
const along = [1, slope] as const;
const outward = [1, 0.48] as const;

function hangingShelf(ctx: PixelContext, y: number) {
  const bx = 14;
  const length = 83;
  const depth = 16;
  const sx = bx + depth;
  const sy = y + depth * outward[1];
  const endY = y + length * slope;
  poly(ctx, [[bx, y + 2], [bx + length, endY + 1], [bx + length, endY + 11], [bx, y + 22]], '#61425745');

  for (const u of [7, 75]) {
    const x = bx + u + 1;
    const top = y + Math.floor(u * slope);
    poly(ctx, [[x - 1, top], [x + 8, top + 2], [x + 7, top + 16], [x + 4, top + 19], [x + 1, top + 17]], '#402637', INK);
    poly(ctx, [[x, top + 1], [x + 5, top + 5], [x + 5, top + 16], [x + 2, top + 17]], '#995a49');
    drawIsoLine(ctx, x + 3, top + 10, x + 3, top + 16, '#c88a6a');
  }

  poly(ctx, [[bx, y], [sx, sy], [sx, sy + 4], [bx, y + 4]], '#82433d', INK);
  poly(ctx, [[sx, sy], [sx + length, endY + depth * outward[1]], [sx + length, endY + depth * outward[1] + 4], [sx, sy + 4]], '#ad5d3c', INK);
  drawIsoQuad(ctx, bx, y, length, depth, along, outward, '#bc6d46');
  for (let v = 2; v < depth - 1; v++) {
    for (let u = 1; u < length - 1; u++) {
      const n = noise(Math.floor(u / 6), Math.floor(v / 2), y);
      if (n > 0.76 || (v % 5 === 0 && n > 0.38)) {
        rect(ctx, bx + u + v, y + u * slope + v * outward[1], 1, 1, n > 0.76 ? '#c8794d' : '#ad5c42');
      }
    }
  }
  path(ctx, [[bx, y], [bx + length, endY], [sx + length, endY + depth * outward[1]]], '#623438');
  drawIsoLine(ctx, bx, y, sx, sy, '#783c37');
  drawIsoLine(ctx, sx + 1, sy, sx + length - 1, endY + depth * outward[1], '#e59158');
  drawIsoLine(ctx, sx + 1, sy + 1, sx + length - 1, endY + depth * outward[1] + 1, '#c47345');
}

type Book = [number, number, number, number, number, string, string, string, string?];

function wallBook(ctx: PixelContext, [x, base, width, height, depth, cover, spine, hi, label]: Book) {
  const backX = x - depth;
  const backBase = base - Math.round(depth * 0.45);
  poly(ctx, [[backX, backBase - height], [x, base - height], [x + width, base - height - 2], [x + width, base - 2], [x, base], [backX, backBase]], cover, INK);
  poly(ctx, [[backX, backBase - height], [backX + width, backBase - height - 2], [x + width, base - height - 2], [x, base - height]], '#ece2db', INK);
  if (depth > 5) {
    drawIsoLine(ctx, backX + 1, backBase - height + 2, backX + 1, backBase - 1, mix(cover, hi, 0.36));
    drawIsoLine(ctx, backX + 2, backBase - height + 2, x - 1, base - height + 1, mix(cover, hi, 0.39));
  }
  poly(ctx, [[x, base - height], [x + width, base - height - 2], [x + width, base - 2], [x, base]], spine, INK);
  drawIsoLine(ctx, x + 1, base - height + 1, x + 1, base - 1, hi);
  drawIsoLine(ctx, x + 1, base - height + 1, x + width - 1, base - height, hi);
  if (label) {
    rect(ctx, x + 2, base - height + 5, Math.max(1, width - 2), 3, label);
    rect(ctx, x + 2, base - 7, Math.max(1, width - 2), 2, label);
    if (depth > 6) rect(ctx, x - depth + 2, backBase - height + 8, 2, 2, mix(cover, label, 0.35));
  } else {
    drawIsoLine(ctx, x + 1, base - height + 3, x + width - 1, base - height + 2, '#e8e6d5');
    drawIsoLine(ctx, x + 1, base - 4, x + width - 1, base - 5, '#e5d4bf');
  }
}

function shelfBox(ctx: PixelContext, x: number, y: number, u: number, v: number, height: number, colors: readonly [string, string, string, string]) {
  const corner: Point = [x + v, y + v * 0.48];
  const far: Point = [x + v + u, y + v * 0.48 - u * 0.383];
  poly(ctx, [[x, y], corner, [corner[0], corner[1] + height], [x, y + height]], colors[2], INK);
  poly(ctx, [corner, far, [far[0], far[1] + height], [corner[0], corner[1] + height]], colors[1], INK);
  drawIsoQuad(ctx, x, y, u, v, along, outward, colors[0]);
  path(ctx, [[x, y], [x + u, y - u * 0.383], far, corner, [x, y]], INK);
  drawIsoLine(ctx, x + 1, y, corner[0] - 1, corner[1] - 1, colors[3]);
  drawIsoLine(ctx, corner[0] + 1, corner[1], far[0] - 1, far[1], colors[3]);
}

const fighter = [
  '....KKKK....', '...KLLGGK...', '...KGLLGGK..', '..KGEGEGK...', '..KGPPPGK...',
  '..KPRRPK....', '.KGRRRRGK...', 'KGKRRRRKGK..', 'KPKRRRRKPK..', '.KKKRRKKK...',
  '...KBBBK....', '..KBBKBBK...', '..KBBKKBK...', '..KWWKWWK...', '..KwWKwwK...', '..KKK.KKK...',
];

const hero = [
  '....KKKKK....', '...KYYOOK....', '...KOOOPK....', '...KPPEPK....', '...KPPPPK....',
  '..KKGPKGGK...', '.KGLGPPGGGK..', 'KGGKGPGGKGGK.', 'KPK.KLLK.KPK.', '.KK.KBBK.KK..',
  '...KBBKBBK...', '...KBBK.KBBK.', '...KbbK..KbbK', '...KBBK..KBBK', '...KDDK..KDDK', '...KKKK..KKKK',
];

export function wallShelves(ctx: PixelContext) {
  hangingShelf(ctx, 38);
  ellipse(ctx, 61, 24, 6, 2, '#703639');
  poly(ctx, [[54, 4], [57, 3], [63, 6], [67, 25], [61, 26], [57, 22]], '#bc4a4e', INK);
  poly(ctx, [[56, 4], [62, 6], [66, 24], [63, 25], [59, 7]], '#f4c673', '#7e4637');
  drawIsoLine(ctx, 61, 7, 65, 23, '#ffe28a');
  const topBooks: Book[] = [
    [52, 32, 5, 23, 5, '#252e52', '#466eb4', '#80a8de', '#f4ce71'],
    [47, 34, 5, 21, 5, '#682b3b', '#ce4252', '#f1847a'],
    [42, 36, 5, 21, 5, '#3c5737', '#599959', '#aee185'],
    [37, 39, 5, 21, 8, '#295f68', '#499c67', '#9ddc88', '#deaa63'],
  ];
  topBooks.forEach((book) => wallBook(ctx, book));
  ellipse(ctx, 74, 18, 4, 1, '#5e2d31');
  sprite(ctx, 68, 3, fighter, { K: INK, L: '#9ac868', G: '#5ca956', E: '#191528', R: '#d65450', P: '#e9ac89', B: '#334568', W: '#d5e0e5', w: '#8d9bb7' });
  shelfBox(ctx, 84, 7, 12, 9, 4, ['#425579', '#3c4e78', '#273750', '#6176a3']);
  drawIsoQuad(ctx, 87, 7, 8, 5, along, outward, '#344362');
  drawIsoLine(ctx, 89, 6, 95, 4, '#28374f');
  drawIsoLine(ctx, 98, 12, 103, 10, '#6d81a7');

  hangingShelf(ctx, 70);
  const bottomBooks: Book[] = [
    [58, 63, 5, 21, 5, '#21345f', '#387fb9', '#6ecbdf', '#b4fff0'],
    [53, 66, 5, 21, 4, '#882f45', '#da5261', '#f78f80'],
    [48, 68, 5, 20, 5, '#9b5839', '#e49a50', '#ffe0a1'],
    [40, 71, 6, 21, 8, '#7753a9', '#9060c1', '#cda6e8', '#f7c46c'],
  ];
  bottomBooks.forEach((book) => wallBook(ctx, book));
  poly(ctx, [[24, 69], [34, 72], [33, 74], [25, 72]], '#694332', INK);
  poly(ctx, [[24, 58], [33, 62], [33, 73], [24, 69]], '#b57f37', INK);
  poly(ctx, [[26, 60], [31, 62], [31, 70], [26, 68]], '#35466c', '#3c293d');
  poly(ctx, [[26, 65], [30, 65], [31, 69], [26, 67]], '#83a9d5');
  rect(ctx, 27, 65, 2, 1, '#e4ca76');
  drawIsoLine(ctx, 25, 59, 32, 62, '#ffd783');
  drawIsoLine(ctx, 25, 60, 25, 69, '#ebbb67');

  ellipse(ctx, 71, 54, 5, 1, '#71363b');
  sprite(ctx, 65, 39, hero, { K: INK, Y: '#ffd177', O: '#c97b40', P: '#fcc596', E: '#272134', G: '#447753', L: '#79bb65', B: '#426cae', b: '#283e69', D: '#764336' });
  shelfBox(ctx, 80, 39, 15, 12, 5, ['#bdb5d9', '#7d75a4', '#8d82ae', '#e0d5f0']);
  drawIsoQuad(ctx, 84, 39, 10, 7, along, outward, '#e2d6ee');
  drawIsoQuad(ctx, 86, 38, 7, 5, along, outward, '#263d39');
  drawIsoQuad(ctx, 87, 38, 5, 3, along, outward, '#79ab68');
  rect(ctx, 98, 44, 2, 1, '#4a416e');
  rect(ctx, 100, 43, 2, 1, '#4c416c');
  rect(ctx, 104, 43, 1, 1, '#b4f6c3');
  hangingPlant(ctx);
}

function picture(ctx: PixelContext, x: number, y: number, w: number, h: number, edge: string, light: string, bottom: string, mat: string) {
  poly(ctx, [[x - 1, y], [x + w, y + w * slope], [x + w + 1, y + w * slope + h], [x, y + h + 1]], '#3d273a91');
  for (let u = 0; u < w; u++) {
    const tx = x + u;
    const ty = y + Math.round(u * slope);
    rect(ctx, tx, ty, 1, h, edge);
    rect(ctx, tx, ty, 1, 1, light);
    rect(ctx, tx, ty + h - 2, 1, 2, bottom);
    if (u > 2 && u < w - 3) rect(ctx, tx, ty + 2, 1, h - 5, mat);
  }
  path(ctx, [[x - 1, y], [x + w, y + w * slope], [x + w, y + w * slope + h], [x - 1, y + h]], '#24182c', true);
  drawIsoLine(ctx, x + 1, y + 1, x + 1, y + h - 2, light);
}

export function wallPictures(ctx: PixelContext) {
  picture(ctx, 164, 28, 27, 20, '#9959a1', '#d397d7', '#572d73', '#25273f');
  sprite(ctx, 168, 29, [
    '11111112222222333333', '111111122qqqq233a333', '11111112qqqqqq333333',
    '111LL112qqGqq233HHH3', '11LLLL122GPGGB3HhHhH', '11LpPL122PpPPB3HPPP3',
    '11PPPL122PePeB3HPpP3', '11PePL122PPPBB3PPPp3', '11ppp112CcrCCB33pp33',
    '1cCCCc12BBBLLB3oOOoo', '1CCcCc12BBBLLB3oOOOo', '1CCCCC12BBLLLB3oOOOo',
    '1CCCCC12BBLLLB3ooooo', '1CCCCC12BBLLLB3ooooo',
  ], { '1': '#433250', '2': '#263c82', '3': '#584371', q: '#e3f2ff', G: '#b0d4f2', L: '#493143', B: '#346bd6', P: '#f6b674', p: '#d98f59', e: '#282038', r: '#db5554', H: '#653d39', h: '#a35c42', C: '#f7af55', c: '#ce7046', o: '#d88954', O: '#ffba6e', a: '#afb6dc' }, slope);

  picture(ctx, 193, 19, 17, 19, '#eee2e5', '#fffcf2', '#9a88a2', '#29223e');
  sprite(ctx, 196, 21, [
    'nsnnnnnnnsn', 'nnnnnnnnnnn', 'nnnnnYnnnnn', 'nnnnnYOnnnn', 'nnnnYYOOnnn',
    'nnnOYYOnnnn', 'nnnOYOOOnnn', 'nnOOYOOOnnn', 'nnOWWOOnnnn', 'nnWWWWnnnnn', 'nnnnnnnnnnn',
  ], { n: '#29213b', s: '#f1e4f7', Y: '#ffd364', O: '#dc5d42', W: '#ffffb7' }, slope);

  picture(ctx, 222, 12, 22, 19, '#9962ac', '#ce83c1', '#d65a7e', '#303a74');
  sprite(ctx, 226, 13, [
    '111111111111111', '111111DDDD11111', '11111DKKKKD1111', '1111DKKRDKD1111',
    '1111DKKYDKD1111', '222DKKKKDKD2222', '222DKKYDKDK2222', '22DKKKKDDKD2222',
    '22DKKDKDDKKD222', '2DKKKDKDDKKD222', '2DKKDKDDD KDD22', '2DKDDDDDKKKKD22', '2DDDDDDDKKKKD22',
  ], { '1': '#3b62cc', '2': '#426fd8', D: '#33305a', K: '#211a37', R: '#f27c67', Y: '#f6c776' }, slope);

  picture(ctx, 228, 36, 23, 11, '#99614e', '#cf865b', '#6d3c3c', '#774540');
  for (let x = 4; x < 19; x++) {
    const n = noise(x, 6, 32);
    if (n < 0.26) continue;
    const y = 36 + Math.round(x * slope) + 3 + Math.floor(n * 4);
    rect(ctx, 228 + x, y, n > 0.6 ? 2 : 1, 1, n > 0.52 ? '#e2a562' : '#bd7956');
    if (n > 0.77) rect(ctx, 228 + x, y - 2, 1, 1, '#f0b17a');
  }
}

export const SHELF_POS = { x: 0, y: 0, z: 0 };
export const SHELF_VIEW = { zoom: 1, x: 0, y: 0 };

const bookX = 258;
const bookY = -6;
const width = 69;
const height = 132;
const rightSlope = 0.444;
const shelfY = (x: number) => bookY + Math.round(x * rightSlope);

function spine(ctx: PixelContext, j: number, off: number, w: number, h: number, col: string, light: string, stripe = '#f1e9dc') {
  const x = bookX + off;
  const y = shelfY(off) + j - 1;
  const skew = Math.round(w * rightSlope);
  const shape: Point[] = [[x, y - h], [x + w, y - h + skew], [x + w, y + skew], [x, y]];
  poly(ctx, [[x, y - h], [x + 3, y - h - 2], [x + w + 4, y - h + skew - 2], [x + w, y - h + skew]], '#f3ead8', '#3d2839');
  poly(ctx, [[x + w, y - h + skew], [x + w + 4, y - h + skew - 2], [x + w + 4, y + skew - 1], [x + w, y + skew]], mix(col, '#33263c', 0.56), '#302236');
  poly(ctx, shape, col, '#302536');
  drawIsoLine(ctx, x + 1, y - h + 1, x + 1, y - 1, light);
  drawIsoLine(ctx, x + 1, y - h + 1, x + w - 1, y - h + skew, light);
  drawIsoLine(ctx, x + 1, y - h + 4, x + w - 1, y - h + 4 + skew, stripe);
}

function leaningBook(ctx: PixelContext, shelf: number, off: number, hue: 'blue' | 'red') {
  const x = bookX + off;
  const y = shelfY(off) + shelf;
  const colors = hue === 'blue' ? ['#3161a5', '#65bbe7', '#254880'] : ['#a33148', '#f07587', '#74304a'];
  poly(ctx, [[x, y - 18], [x + 9, y - 18], [x + 12, y - 1], [x + 4, y + 2]], colors[0], '#241d32');
  path(ctx, [[x + 1, y - 17], [x + 2, y - 12], [x + 3, y - 7], [x + 5, y + 1]], colors[1]);
  path(ctx, [[x + 9, y - 17], [x + 11, y - 7], [x + 11, y - 1]], colors[2]);
  drawIsoLine(ctx, x + 1, y - 18, x + 8, y - 18, '#e9e4e0');
}

function storageChest(ctx: PixelContext, x: number, y: number) {
  const front: Point[] = [[x, y - 7], [x + 12, y - 2], [x + 12, y + 6], [x, y + 1]];
  poly(ctx, front, '#9c5f4e', '#302336');
  poly(ctx, [[x + 12, y - 2], [x + 16, y - 4], [x + 16, y + 3], [x + 12, y + 6]], '#72444b', '#302336');
  poly(ctx, [[x - 1, y - 8], [x + 4, y - 11], [x + 17, y - 5], [x + 12, y - 1]], '#a7a1b8', '#3a2a40');
  drawIsoLine(ctx, x, y - 7, x + 11, y - 2, '#c8c0d1');
  drawIsoLine(ctx, x + 2, y - 5, x + 2, y + 1, '#d5905d');
  rect(ctx, x + 6, y - 8, 3, 3, '#fac777');
  rect(ctx, x + 7, y - 7, 1, 1, '#63394a');
  rect(ctx, x + 6, y - 2, 3, 2, '#f5b86d');
}

export function bookcase(ctx: PixelContext) {
  ctx.save();
  ctx.translate(Math.round(SHELF_VIEW.x + SHELF_POS.x + SHELF_POS.z), Math.round(SHELF_VIEW.y + SHELF_POS.y + (SHELF_POS.x - SHELF_POS.z) * rightSlope));
  if (SHELF_VIEW.zoom !== 1) {
    ctx.translate(302, 71);
    ctx.scale(SHELF_VIEW.zoom, SHELF_VIEW.zoom);
    ctx.translate(-302, -71);
  }
  const [a, b, c, d]: Point[] = [[bookX, bookY], [bookX + width, shelfY(width)], [bookX + width, shelfY(width) + height - 3], [bookX, bookY + height - 3]];
  const back: Point = [344, 20];
  poly(ctx, [[259, 117], [332, 148], [352, 145], [345, 152], [330, 159], [271, 136]], '#3d283d83');
  poly(ctx, [b, back, [back[0], back[1] + 123], c], '#794650', '#342232');
  poly(ctx, [b, [b[0] + 3, b[1] - 1], [c[0] + 3, c[1] - 1], c], '#865057');
  poly(ctx, [a, [276, -13], back, b], '#a3564a', '#60373f');
  path(ctx, [a, b, back], '#cd845d');
  poly(ctx, [a, b, c, d], '#422b42', '#312031');
  for (let u = 0; u < width; u++) {
    const x = bookX + u;
    const y = shelfY(u);
    if (u < 4 || u >= width - 4) {
      rect(ctx, x, y, 1, height - 3, u < 4 ? ['#703d43', '#ab654f', '#e19b6a', '#9f5848'][u] : ['#60363c', '#bd7958', '#e59a69', '#a56352'][u - width + 4]);
      continue;
    }
    rect(ctx, x, y + 4, 1, height - 9, mix('#37263b', '#583449', 0.1 + u / 166));
    rect(ctx, x, y, 1, 4, '#b57258');
    rect(ctx, x, y, 1, 1, '#e29968');
    for (const s of [33, 63, 95, 126]) {
      rect(ctx, x, y + s - 22, 1, 8, '#302235');
      rect(ctx, x, y + s - 9, 1, 7, mix('#4d3143', '#543748', u / width));
      rect(ctx, x, y + s - 4, 1, 4, '#71424a');
      if (noise(Math.floor(u / 4), s) > 0.44) rect(ctx, x, y + s - 3, 1, 1, '#80504e');
      rect(ctx, x, y + s, 1, 1, '#dc915e');
      rect(ctx, x, y + s + 1, 1, 2, '#a66250');
      rect(ctx, x, y + s + 3, 1, 1, '#623649');
    }
  }

  spine(ctx, 33, 6, 4, 21, '#9284a8', '#d6c2cf', '#f2bb68');
  spine(ctx, 33, 11, 4, 22, '#d95651', '#fa9276');
  spine(ctx, 33, 16, 4, 22, '#63a056', '#9fd57e');
  leaningBook(ctx, 33, 19, 'blue');
  spine(ctx, 33, 48, 3, 9, '#3668a5', '#699ad1', '#b9c1d9');
  shelfPlant(ctx, 301, 39, 'pink');
  poly(ctx, [[311, 46], [316, 43], [321, 46], [319, 49], [315, 50]], '#3f5778', '#2c2136');
  rect(ctx, 314, 46, 2, 2, '#9faecc');
  rect(ctx, 318, 47, 2, 1, '#717fab');

  for (let i = 3; i >= 0; i--) {
    const y = 54 - i * 3;
    poly(ctx, [[265, y], [274, y + 4], [274, y + 7], [265, y + 3]], i % 2 === 0 ? '#a76b9a' : '#7b8eae', '#2f2439');
    poly(ctx, [[274, y + 4], [282, y + 1], [282, y + 3], [274, y + 7]], '#4c7c60', '#2d2c3c');
  }
  poly(ctx, [[265, 49], [274, 45], [282, 49], [274, 53]], '#69a678', '#30343e');
  poly(ctx, [[268, 49], [274, 47], [280, 49], [274, 51]], '#9fb7a5');
  rect(ctx, 273, 48, 3, 2, '#be5367');
  spine(ctx, 63, 22, 2, 10, '#ad8ec0', '#ecd4da');
  spine(ctx, 63, 25, 2, 12, '#d46f76', '#ffc1ab');
  spine(ctx, 63, 28, 2, 13, '#e7d091', '#f9e9b9');
  spine(ctx, 63, 31, 2, 14, '#587f82', '#98bca2');
  spine(ctx, 63, 34, 2, 15, '#4b8e70', '#89c99d');
  shelfPlant(ctx, 312, 75, 'white');

  spine(ctx, 95, 6, 5, 24, '#9890ad', '#ccc2da', '#f0cf8e');
  spine(ctx, 95, 13, 5, 23, '#7fb26a', '#b0e39b');
  spine(ctx, 95, 20, 4, 23, '#de6259', '#ffa47e');
  spine(ctx, 95, 25, 5, 22, '#a498c0', '#d0c7dc', '#f8df96');
  leaningBook(ctx, 95, 31, 'red');
  poly(ctx, [[305, 100], [314, 96], [320, 100], [318, 106], [313, 108], [305, 104]], '#4b78ac', '#2c293d');
  path(ctx, [[307, 101], [313, 103], [317, 102]], '#82a9d5');
  rect(ctx, 310, 99, 4, 1, '#d87574');
  drawIsoLine(ctx, 314, 103, 314, 107, '#d97d78');
  drawIsoLine(ctx, 309, 102, 309, 105, '#a45e73');

  spine(ctx, 126, 7, 5, 20, '#db625c', '#ffab84');
  spine(ctx, 126, 13, 4, 20, '#e9a750', '#ffe093');
  spine(ctx, 126, 19, 6, 21, '#996e99', '#be9abb');
  spine(ctx, 126, 28, 6, 22, '#a099c8', '#d4cee5', '#e5cd95');
  rect(ctx, 291, 115, 3, 1, '#f9ce79');
  rect(ctx, 291, 117, 3, 1, '#e5b578');
  storageChest(ctx, 300, 134);
  ctx.restore();
}