import { drawIsoLine, ellipse, INK, mix, noise, poly, rect, type PixelContext, type Point } from './pixels';

function vineLeaf(ctx: PixelContext, x: number, y: number, direction: number, size: number, lit: boolean) {
  const p = (u: number, v: number): Point => [x + u * direction * size, y + v * size];
  poly(ctx, [p(0, 0), p(0.4, -1.9), p(2.3, -2.3), p(4.9, -1.1), p(4, 0.1), p(4.1, 1.1), p(2.2, 2), p(0.2, 1.4)],
    lit ? '#6c9e36' : '#416b31', '#253629');
  poly(ctx, [p(0.65, 0), p(1.25, -1.5), p(2.6, -1.7), p(4.2, -1), p(2.8, 0.4), p(1.8, 1)], lit ? '#aacb50' : '#679947');
  if (lit) rect(ctx, p(2, -0.6)[0], p(2, -0.6)[1], 1, 1, '#d8e880');
}

export function hangingPlant(ctx: PixelContext) {
  ellipse(ctx, 118, 10, 9, 4, '#4a2c2b');
  poly(ctx, [[110, 6], [125, 5], [123, 12], [114, 15]], '#744449', '#3d2a34');

  const trails: [number, number, number, number][] = [
    [118, 5, 20, 4], [121, 4, 33, 6], [127, 5, 18, 4], [122, 11, 42, 4], [118, 10, 33, 2],
  ];
  for (const [x0, y0, length, sway] of trails) {
    const vineX = (dy: number) => x0 + Math.sin(dy * 0.23 + x0) * sway * (1 - dy / (length + 9));
    for (let y = 0; y < length; y++) drawIsoLine(ctx, vineX(y), y0 + y, vineX(y + 1), y0 + y + 1, '#33422a');
    for (let y = 0; y < length; y += 3) {
      const sign = (y / 3 + x0) % 2 === 0 ? 1 : -1;
      vineLeaf(ctx, vineX(y), y0 + y, sign, Math.max(0.58, 1.18 - y / length * 0.63), sign === 1 || y > 18);
    }
  }
  for (let i = 0; i < 23; i++) {
    const x = 117 + Math.floor((noise(i, 38) - 0.48) * 21);
    const y = Math.floor((noise(i, 52) - 0.07) * 8);
    vineLeaf(ctx, x, y, i % 2 === 0 ? 1 : -1, 1.04 + noise(i, 91) * 0.7, i % 3 !== 1);
  }
  vineLeaf(ctx, 121, 51, 1, 0.62, true);
}

export function shelfPlant(ctx: PixelContext, x: number, y: number, ceramic: 'pink' | 'white') {
  const pal = ceramic === 'pink'
    ? ['#6c475f', '#ae6c87', '#e9a6ab', '#f9c3b0']
    : ['#6c577f', '#aa90b9', '#e2cfe0', '#f7e8e4'];
  ellipse(ctx, x + 1, y + 3, 7, 2, '#231827');
  poly(ctx, [[x - 5, y - 6], [x + 6, y - 4], [x + 5, y + 2], [x + 1, y + 4], [x - 4, y + 2]], pal[1], INK);
  poly(ctx, [[x - 5, y - 6], [x + 2, y - 5], [x + 2, y + 3], [x - 4, y + 2]], pal[2]);
  rect(ctx, x - 4, y - 3, 2, 4, pal[3]);
  rect(ctx, x + 3, y, 2, 2, pal[0]);
  ellipse(ctx, x, y - 6, 5, 2, '#4f3c46');
  const tips: Point[] = [[x - 8, y - 11], [x - 6, y - 15], [x - 2, y - 18], [x + 3, y - 17], [x + 7, y - 14], [x + 7, y - 9], [x - 3, y - 9]];
  tips.forEach((tip, i) => bigLeaf(ctx, {
    root: [x + (i < 3 ? -1 : 1), y - 6], tip, curve: i < 3 ? -1.8 : 1.4, width: i === 6 ? 1.45 : 1.93, lit: i < 5 ? 0.65 : 0.35,
  }, i + x));
}

type Leaf = { root: Point; tip: Point; curve: number; width: number; lit: number };

// The two sides of each leaf share a stepped midrib, with uneven specular patches.
function bigLeaf(ctx: PixelContext, { root, tip, curve, width, lit }: Leaf, seed: number) {
  const [x, y] = root;
  const [tx, ty] = tip;
  const length = Math.hypot(tx - x, ty - y);
  const nx = (ty - y) / length;
  const ny = (x - tx) / length;
  const along = (t: number, lateral: number): Point => {
    const arc = Math.sin(t * Math.PI) * curve + lateral;
    return [x + (tx - x) * t + nx * arc, y + (ty - y) * t + ny * arc];
  };
  const stations = [0, 0.13, 0.24, 0.36, 0.46, 0.57, 0.66, 0.76, 0.85, 0.94, 1];
  const profile = [0, 0.42, 0.60, 0.83, 0.96, 1, 0.90, 0.72, 0.49, 0.22, 0];
  const top = stations.map((t, i) => along(t, profile[i] * width));
  const lower = stations.map((t, i) => along(t, -profile[i] * width * 0.84));
  const axis = stations.map((t) => along(t, 0));
  const outline = [...top, ...lower.slice(1, -1).reverse()];
  poly(ctx, outline, mix('#315936', '#4a7739', lit), '#233126');
  const up = tx < x ? -1 : 1;
  const ribbon = up === 1 ? top : lower;
  poly(ctx, [...ribbon.slice(1, -1).map((point, i) => [Math.round(point[0] * 0.72 + axis[i + 1][0] * 0.28), Math.round(point[1] * 0.72 + axis[i + 1][1] * 0.28)] as Point), ...axis.slice(1, -1).reverse()], mix('#5b913e', '#9ac44b', lit));
  poly(ctx, [along(0.19, 0), along(0.39, up * width * 0.29), along(0.57, up * width * 0.48), along(0.74, up * width * 0.32), along(0.87, up * width * 0.08), along(0.68, -up * width * 0.12), along(0.46, -up * width * 0.34)],
    mix('#71a044', '#bdde60', lit));
  for (let k = 2; k < 12; k++) {
    const t = k / 14;
    const n = noise(k, seed, 8);
    if (n < 0.34) continue;
    const [hx, hy] = along(t, (n - 0.46) * width * 1.0 * up);
    rect(ctx, hx, hy, n > 0.83 ? 2 : 1, 1, mix('#7eaa4c', '#cde775', lit));
  }
}

export function floorPlant(ctx: PixelContext) {
  ellipse(ctx, 349, 156, 14, 4, '#352536');
  ellipse(ctx, 349, 155, 10, 3, '#231b2c');
  const pot: Point[] = [[338, 138], [360, 138], [359, 145], [358, 151], [356, 156], [352, 158], [345, 158], [342, 156], [340, 153]];
  poly(ctx, pot, '#a4523c', '#33202a');
  poly(ctx, [[340, 142], [347, 143], [349, 156], [345, 157], [343, 155]], '#bc6747');
  poly(ctx, [[341, 143], [343, 143], [345, 155], [343, 154]], '#d68054');
  poly(ctx, [[356, 143], [359, 142], [357, 153], [355, 156], [353, 156], [355, 153]], '#773e37');
  ellipse(ctx, 349, 139, 11, 5, '#3c252c');
  ellipse(ctx, 349, 138, 11, 5, '#d98d5b');
  ellipse(ctx, 349, 137, 9, 3, '#6d3c32');
  ellipse(ctx, 349, 137, 7, 2, '#382431');
  drawIsoLine(ctx, 340, 141, 354, 143, '#eea569');

  for (let i = 0; i < 7; i++) {
    const x = 345 + i;
    const tip = 337 + i * 4 + (i % 2) * 3;
    const y = 96 + noise(i, 9) * 18;
    drawIsoLine(ctx, x, 139, tip, y, '#382c2b');
    drawIsoLine(ctx, x + 1, 138, tip + 1, y, i % 3 === 0 ? '#a36649' : '#73513e');
  }

  const leaves: Leaf[] = [
    { root: [345, 117], tip: [339, 128], curve: -4.8, width: 4, lit: 0.15 },
    { root: [350, 117], tip: [359, 131], curve: 4.6, width: 4, lit: 0.2 },
    { root: [348, 113], tip: [330, 127], curve: -6.2, width: 4.6, lit: 0.32 },
    { root: [350, 113], tip: [366, 127], curve: 5.1, width: 4.3, lit: 0.43 },
    { root: [345, 109], tip: [326, 119], curve: -5.5, width: 4.7, lit: 0.26 },
    { root: [351, 110], tip: [368, 119], curve: 4.2, width: 4.8, lit: 0.57 },
    { root: [348, 104], tip: [325, 106], curve: -5.3, width: 4.9, lit: 0.63 },
    { root: [350, 105], tip: [372, 106], curve: 5.6, width: 4.9, lit: 0.83 },
    { root: [347, 104], tip: [328, 94], curve: -4.8, width: 4.5, lit: 0.52 },
    { root: [349, 105], tip: [336, 82], curve: -3.4, width: 4.5, lit: 0.62 },
    { root: [345, 94], tip: [330, 81], curve: -2.4, width: 4, lit: 0.87 },
    { root: [351, 98], tip: [345, 79], curve: -3.2, width: 4.3, lit: 0.94 },
    { root: [351, 99], tip: [369, 86], curve: 4, width: 4.1, lit: 0.79 },
    { root: [348, 95], tip: [344, 106], curve: 4.5, width: 4.5, lit: 0.82 },
    { root: [348, 103], tip: [347, 120], curve: -3.3, width: 5.25, lit: 1 },
    { root: [350, 114], tip: [347, 130], curve: -2.1, width: 2.9, lit: 0.23 },
  ];
  leaves.forEach((leaf, index) => bigLeaf(ctx, leaf, index));
}