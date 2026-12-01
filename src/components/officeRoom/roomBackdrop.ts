import {
  drawIsoLine, INK, makeCanvas, mix, noise, path, poly, rect,
  WORLD_ROOM_H, WORLD_ROOM_W, type PixelContext, type Point,
} from './pixels';

export const FLOOR = { width: 0, height: 0, apexX: 215, apexY: 95 };

const leftBottom = (x: number) => 148 - (x - 35) * 0.391;
const rightBottom = (x: number) => 126 + (x - 357) * 0.435;

function cloud(ctx: PixelContext, x: number, y: number, w: number, height: number, seed: number) {
  const puffs = [
    [-0.39, 0.57, 0.19, 0.30], [-0.24, 0.28, 0.23, 0.44],
    [-0.04, 0.02, 0.22, 0.68], [0.12, 0.27, 0.25, 0.45],
    [0.29, 0.47, 0.22, 0.34], [0.48, 0.56, 0.15, 0.24],
  ];
  for (let dy = -Math.ceil(height * 0.85); dy < height; dy++) {
    for (let dx = -Math.ceil(w * 0.65); dx <= w * 0.7; dx++) {
      const nx = dx / w;
      const ny = dy / height;
      const grain = noise(Math.floor((x + dx) / 2), Math.floor((y + dy) / 2), seed);
      let d = 4;
      for (const [cx, cy, rx, ry] of puffs) {
        d = Math.min(d, ((nx - cx) / rx) ** 2 + ((ny - cy) / ry) ** 2);
      }
      if (d > 0.77 + grain * 0.31 || ny > 0.67 + grain * 0.11) continue;
      const shade = ny < 0.3 + grain * 0.2 ? '#fdffff' : ny < 0.58 + grain * 0.13 ? '#eaf8fb' : '#c9e7fb';
      rect(ctx, x + dx, y + dy, 1, 1, shade);
    }
  }
}

function building(ctx: PixelContext, x: number, y: number, w: number, h: number, seed: number, far: boolean) {
  const side = Math.round(w * 0.35);
  const front = far ? '#83a6d6' : '#6584bb';
  const bright = far ? '#a4c2e6' : '#91acd8';
  const dark = far ? '#7296c8' : '#5877af';
  poly(ctx, [[x, y + 2], [x + side, y - 1], [x + w, y + 1], [x + w, y + h], [x + side, y + h + 2], [x, y + h]], front);
  poly(ctx, [[x + side, y], [x + w, y + 2], [x + w, y + h], [x + side, y + h + 2]], dark);
  poly(ctx, [[x, y + 2], [x + side, y - 2], [x + w, y], [x + side, y + 4]], bright);
  if (w > 10) {
    rect(ctx, x + 3, y - 2, Math.max(2, side - 2), 3, front);
    rect(ctx, x + 4, y - 3, Math.max(1, side - 4), 1, bright);
    rect(ctx, x + side + 2, y, 2, h - 1, mix(dark, bright, 0.2));
  }
  for (let row = 4; row < h - 1; row += 4) {
    for (let col = 1; col < w - 1; col += 3) {
      const n = noise(col, row, seed);
      const wy = y + row + (col < side ? 0 : 1);
      if (n < 0.11) continue;
      rect(ctx, x + col, wy, n > 0.45 ? 2 : 1, n > 0.6 ? 2 : 1,
        n > 0.29 ? bright : mix(dark, bright, 0.24));
      if (n > 0.62) rect(ctx, x + col, wy + 2, 2, 1, mix(front, dark, 0.69));
      if (w > 12 && n > 0.88 && col < w - 3) rect(ctx, x + col + 2, wy, 1, 1, bright);
    }
  }
}

const canopy = [
  ['#699e73', '#85b77a', '#a5ce84', '#c0df94', '#d8eaa2'],
  ['#589344', '#71b54c', '#91cb53', '#b3df67', '#d1ed83'],
  ['#447f37', '#60a742', '#81bb46', '#a3d65b', '#c7e777'],
];

function treeCrown(ctx: PixelContext, x: number, y: number, w: number, h: number, layer: number, seed: number) {
  const colors = canopy[layer];
  for (let dy = -h; dy <= h; dy++) {
    for (let dx = -w; dx <= w; dx++) {
      const a = dx / w;
      const b = dy / h;
      const n = noise(Math.floor((x + dx) / 2), Math.floor((y + dy) / 2), seed);
      if (a * a + b * b > 0.77 + n * 0.42) continue;
      const lobe = Math.sin(dx * 0.86 + dy * 0.43) * 0.68 + Math.cos(dy * 0.65) * 0.42;
      const level = Math.floor(2.12 - b * 1.15 - a * 0.8 + lobe + n * 1.7 - 0.68);
      rect(ctx, x + dx, y + dy, 1, 1, colors[Math.max(0, Math.min(4, level))]);
    }
  }
}

function outdoors() {
  const { canvas, ctx } = makeCanvas();
  for (let y = 0; y < 156; y++) {
    rect(ctx, 0, y, WORLD_ROOM_W, 1, mix('#8cbbf5', '#c3e7f8', Math.floor(y / 6) / 23));
  }
  for (const [x, y, w, h, seed] of [
    [31, 85, 52, 12, 5], [52, 91, 30, 17, 7], [84, 61, 62, 15, 1],
    [116, 47, 36, 17, 8], [135, 45, 58, 10, 2], [151, 15, 29, 13, 11],
    [182, 35, 53, 9, 2], [205, 7, 33, 8, 9],
    [368, 69, 43, 9, 4], [381, 26, 28, 10, 1], [388, 56, 34, 13, 6],
  ]) cloud(ctx, x, y, w, h, seed);

  for (const [x, y, w, h, seed, far] of [
    [34, 118, 8, 38, 4, 1], [41, 116, 10, 38, 8, 1], [46, 107, 15, 42, 2, 0],
    [59, 113, 9, 43, 3, 1], [66, 101, 10, 43, 5, 1], [78, 80, 14, 54, 3, 0],
    [88, 92, 12, 48, 4, 0], [105, 83, 9, 42, 3, 1], [115, 56, 18, 59, 8, 0],
    [132, 66, 8, 45, 1, 1], [143, 55, 9, 50, 6, 1], [149, 51, 17, 45, 6, 1],
    [169, 50, 14, 45, 2, 1], [184, 41, 14, 45, 5, 1], [369, 71, 12, 51, 6, 0],
    [361, 84, 7, 42, 4, 1], [383, 80, 8, 48, 3, 1],
  ]) building(ctx, x, y, w, h, seed, Boolean(far));

  for (let layer = 0; layer < 3; layer++) {
    for (let x = 28 + layer; x < 223; x += 3 + Math.floor(noise(x, layer, 6) * 3)) {
      const n = noise(x, layer, 24);
      const bank = Math.sin(x * 0.105 + layer) * 4 + Math.sin(x * 0.051 + 1.3) * 4;
      const hillside = 12 * Math.exp(-(((x - 130) / 24) ** 2));
      const ground = leftBottom(x) - 11 + layer * 5 + bank - hillside - Math.max(0, x - 96) * 0.12;
      const y = Math.round(ground + (n - 0.57) * (layer === 0 ? 14 : 12));
      treeCrown(ctx, x, y + 9, 3 + Math.floor(n * 4), 9 + Math.floor(n * 9), layer, x + layer * 69);
      rect(ctx, x - 1, y + 19, 5, 25, canopy[layer][1]);
      if (n > 0.49) treeCrown(ctx, x - 1, y + 4, 2 + Math.floor(n * 2), 4 + Math.floor(n * 5), layer, x);
    }
    for (let x = 350; x < 391; x += 3) {
      const n = noise(x, layer, 12);
      const y = 121 - (x - 356) * 0.37 + layer * 4 - n * 11 + Math.sin(x * 0.3) * 3;
      treeCrown(ctx, x, Math.round(y + 4), 3 + Math.floor(n * 3), 9 + Math.floor(n * 8), layer, x);
      rect(ctx, x - 1, y + 14, 5, 36, canopy[layer][0]);
    }
  }
  return canvas;
}

function windowBank(ctx: PixelContext, scene: HTMLCanvasElement, a: number, b: number, bottom: (x: number) => number, span: number, rails: number[], mullions: number[]) {
  for (let x = a - 2; x <= Math.min(b + 2, WORLD_ROOM_W - 1); x++) {
    const y = Math.floor(bottom(x));
    rect(ctx, x, y - span - 2, 1, span + 7, '#9d809b');
    rect(ctx, x, y - span - 2, 1, span + 3, '#392b43');
    rect(ctx, x, y + 1, 1, 2, '#f0dfdf');
    if (x < a + 2 || x > b - 2) continue;
    const first = Math.max(0, y - span + 2);
    if (y > first) ctx.drawImage(scene, x, first, 1, y - first, x, first, 1, y - first);
    for (const rail of rails) {
      const ry = y - rail;
      rect(ctx, x, ry - 2, 1, 1, '#d7bfbc');
      rect(ctx, x, ry - 1, 1, 1, '#826370');
      rect(ctx, x, ry, 1, 2, '#493747');
      rect(ctx, x, ry + 2, 1, 1, '#342535');
    }
  }
  for (const x of mullions) {
    const y = Math.floor(bottom(x));
    rect(ctx, x, y - span - 1, 4, span + 2, '#322638');
    rect(ctx, x + 1, y - span - 1, 1, span + 1, '#735767');
    if (x > a + 5) rect(ctx, x - 1, y - span, 1, span - 1, '#493546');
    rect(ctx, x + 4, y - span, 1, span - 1, x < a + 5 ? '#dbc1be' : '#c9b5bc');
  }
}

const leftSun: Point[][] = [
  [[10, 187], [37, 176], [53, 184], [26, 196]],
  [[41, 174], [67, 163], [82, 170], [56, 183]],
  [[71, 161], [97, 150], [112, 157], [86, 169]],
  [[29, 198], [56, 186], [73, 194], [45, 206]],
  [[60, 184], [86, 173], [102, 180], [76, 192]],
  [[91, 171], [118, 159], [133, 167], [106, 178]],
  [[48, 209], [75, 197], [91, 204], [64, 216]],
  [[79, 195], [107, 183], [122, 190], [95, 203]],
];
const rightSun: Point[][] = [
  [[264, 145], [277, 139], [290, 144], [276, 152]],
  [[281, 154], [295, 147], [308, 152], [293, 161]],
  [[315, 170], [332, 162], [347, 169], [329, 179]],
  [[333, 181], [351, 172], [367, 180], [347, 190]],
  [[351, 192], [370, 183], [385, 191], [365, 201]],
  [[297, 178], [314, 171], [326, 177], [309, 185]],
  [[315, 190], [332, 182], [345, 189], [327, 197]],
];

function includesPoint(points: Point[], x: number, y: number) {
  let direction = 0;
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % points.length];
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (cross === 0) continue;
    if (direction && Math.sign(cross) !== direction) return false;
    direction = Math.sign(cross);
  }
  return true;
}

export function paintRoomBackdrop(ctx: PixelContext, width = WORLD_ROOM_W, height = WORLD_ROOM_H) {
  for (let x = 0; x < width; x++) {
    const color = x < FLOOR.apexX
      ? mix('#e3ceda', '#d3bdd2', Math.floor(x / 7) / 34)
      : mix('#b59fba', '#c4b1c8', Math.floor((x - FLOOR.apexX) / 9) / 17);
    rect(ctx, x, 0, 1, height, color);
  }
  // Sunlight that falls below the window shares the floor grid's direction.
  poly(ctx, [[0, 0], [14, 0], [13, 42], [9, 67], [10, 163], [0, 183]], '#cdb7ce');
  poly(ctx, [[0, 26], [7, 21], [11, 25], [10, 40], [4, 46], [0, 43]], '#edd8db');
  poly(ctx, [[10, 101], [35, 84], [35, 98], [10, 112]], '#fbe1c4');
  poly(ctx, [[10, 132], [35, 114], [35, 128], [10, 150]], '#ffe9ca');
  poly(ctx, [[10, 157], [30, 149], [10, 179]], '#fce4ca');
  poly(ctx, [[18, 183], [30, 159], [30, 174]], '#fae0c1');
  poly(ctx, [[34, 148], [143, 107], [145, 135], [35, 174]], '#f5d9bc');
  for (const [x0, x1] of [[35, 57], [64, 84], [91, 111], [118, 140]]) {
    poly(ctx, [[x0, leftBottom(x0)], [x1, leftBottom(x1)], [x1, 180 - x1 * 0.42], [x0, 180 - x0 * 0.42]], '#ffe9ca');
  }
  poly(ctx, [[0, 6], [26, 11], [114, 14], [91, 49], [23, 84], [14, 93], [14, 48]], '#aa8faf35');
  poly(ctx, [[214, 0], [218, 0], [218, 97], [215, 101]], '#f6dcce');
  for (let y = 26; y < 101; y++) {
    for (let x = 218; x < 274; x++) {
      const d = Math.hypot((x - 246) * 1.18, (y - 67) * 0.85);
      const light = Math.max(0, 1 - d / 34) * (y < 54 ? 0.82 : 1);
      if (light > 0.12) rect(ctx, x, y, 1, 1, mix('#b9a4bd', '#ffd7a2', Math.floor(light * 9) / 9));
    }
  }
  poly(ctx, [[342, 22], [355, 37], [355, 144], [342, 145]], '#ad96b4');

  const outside = outdoors();
  windowBank(ctx, outside, 34, 214, leftBottom, 128, [4, 44, 83, 122], [34, 66, 100, 140, 174, 211]);
  windowBank(ctx, outside, 356, width + 1, rightBottom, 144, [3, 40, 70, 104], [356]);

  const floorW = FLOOR.width > 0 ? Math.min(width, FLOOR.width) : width;
  const floorH = FLOOR.height > 0 ? Math.min(height, FLOOR.height) : height;
  for (let y = FLOOR.apexY - 4; y < floorH; y++) {
    for (let x = 0; x < floorW; x++) {
      const back = x < FLOOR.apexX ? (FLOOR.apexX - x) * 0.424 : (x - FLOOR.apexX) * 0.43;
      const seam = FLOOR.apexY + Math.floor(back);
      if (y < seam - 4) continue;
      if (y < seam) {
        const sun = (x > 11 && x < 76) || (x > 78 && x < 106);
        const trim = sun ? ['#533444', '#b27c65', '#9d614e', '#533443'] : ['#483146', '#795263', '#5b3d52', '#2e2335'];
        rect(ctx, x, y, 1, 1, trim[y - seam + 4]);
        continue;
      }
      const u = y + Math.floor(x * 0.425);
      const row = Math.floor(u / 9);
      const plankX = x + Math.floor(row * 29.7);
      const tile = Math.floor(plankX / 91);
      const n = noise(tile, row, 2);
      const grain = noise(Math.floor((plankX + u * 11) / 9), u, 3);
      const seamPixel = u % 9 === 0;
      const joint = plankX % 91 === 0;
      const sun = (x < 142 && leftSun.some((points) => includesPoint(points, x, y))) ||
        (x > 255 && rightSun.some((points) => includesPoint(points, x, y)));
      const color = sun
        ? seamPixel ? '#c88d6d' : mix('#ffd088', '#d68a69', x > 255 ? 0.53 + grain * 0.14 : grain * 0.20)
        : seamPixel ? '#483346' : joint ? '#51394c' : mix('#543d50', '#825b66', 0.14 + n * 0.44 + (grain > 0.82 ? 0.19 : 0));
      rect(ctx, x, y, 1, 1, color);
    }
  }

  const sill: Point[] = [[34, 149], [77, 133], [138, 109], [215, 79]];
  path(ctx, sill, '#f9e4cf');
  drawIsoLine(ctx, 0, 190, 108, 144, INK);
}