import { drawIsoLine, drawIsoQuad, ellipse, INK, mix, noise, path, poly, rect, sprite, type PixelContext, type Point } from './pixels';

const deskAlong = [1, -0.46] as const;
const deskDepth = [1, 0.48] as const;

function cable(ctx: PixelContext, points: Point[], color: string) {
  path(ctx, points.map(([x, y]) => [x, y + 1]), '#292138');
  path(ctx, points, color);
}

function headphones(ctx: PixelContext, x: number, y: number, hanging: boolean) {
  const p = (dx: number, dy: number): Point => [x + dx, y + dy];
  if (!hanging) ellipse(ctx, x + 10, y + 14, 11, 3, '#50313a');
  const band: Point[] = hanging
    ? [p(1, 13), p(1, 8), p(3, 3), p(6, 0), p(10, 0), p(14, 3), p(16, 8), p(16, 13)]
    : [p(1, 9), p(1, 6), p(3, 3), p(6, 1), p(12, 0), p(16, 2), p(18, 5), p(19, 9)];
  for (const offset of [-1, 0, 1, 2]) path(ctx, band.map(([xx, yy]) => [xx, yy + offset]), INK);
  path(ctx, band, '#536185');
  path(ctx, band.slice(1, -1).map(([xx, yy]) => [xx, yy - 1]), '#a6b9d8');
  path(ctx, band.slice(2, 5), '#839bc2');
  if (hanging) rect(ctx, x + 7, y + 2, 2, 2, '#e3edfc');

  const cups = hanging ? [[2, 14], [14, 14]] : [[5, 12], [15, 11]];
  for (let i = 0; i < cups.length; i++) {
    const [dx, dy] = cups[i];
    const cx = x + dx;
    const cy = y + dy;
    rect(ctx, cx - 1, cy - 5, 3, 3, '#a2b5d6');
    ellipse(ctx, cx, cy, hanging ? 3 : 3.6, 4, '#1a182c');
    ellipse(ctx, cx - 0.5, cy, 2.7, 3, i === 0 ? '#4c5d88' : '#655877');
    rect(ctx, cx - 2, cy - 2, 3, 4, i === 0 ? '#718bb3' : '#9483af');
    rect(ctx, cx - 1, cy - 2, 2, 3, '#44527c');
    rect(ctx, cx - 1, cy - 1, 1, hanging ? 2 : 1, '#dde6f7');
  }
  if (!hanging) cable(ctx, [p(8, 15), p(10, 16), p(14, 15), p(19, 14), p(21, 12)], '#332637');
}

function underDesk(ctx: PixelContext) {
  poly(ctx, [[106, 173], [145, 188], [181, 178], [201, 169], [196, 184], [148, 198], [109, 182]], '#30243182');
  poly(ctx, [[250, 86], [263, 85], [261, 130], [248, 136]], '#733f48', '#372739');
  poly(ctx, [[169, 116], [243, 88], [241, 149], [184, 170], [169, 171]], '#3b2a3c');
  poly(ctx, [[172, 136], [232, 108], [233, 130], [184, 151]], '#231d30');
  poly(ctx, [[111, 128], [148, 145], [148, 195], [111, 177]], '#4b3457', INK);

  for (let u = 1; u < 37; u++) {
    const top = 128 + Math.round(u * 0.473);
    const end = 177 + Math.round(u * 0.473);
    const n = noise(Math.floor(u / 4), 11);
    for (let y = top + 1; y < end; y++) {
      const light = Math.max(0, 1 - u / 31 - (y - top) / 120);
      const grain = noise(Math.floor(u / 3), Math.floor(y / 4), 28);
      const color = mix('#432f51', '#69436d', 0.11 + light * 0.52 + n * 0.09 + (grain > 0.86 ? 0.1 : 0));
      rect(ctx, 111 + u, y, 1, 1, color);
    }
  }
  path(ctx, [[113, 129], [113, 176], [146, 192]], '#623d64');
  drawIsoLine(ctx, 112, 127, 112, 175, '#ad7b91');
  poly(ctx, [[112, 129], [147, 145], [147, 149], [112, 133]], '#34233896');
  poly(ctx, [[148, 145], [167, 136], [167, 185], [148, 195]], '#8051a0', INK);
  for (let u = 0; u < 17; u++) {
    const x = 149 + u;
    const top = 147 - Math.round(u * 0.47);
    rect(ctx, x, top, 1, 46, mix('#a168ba', '#8054a2', u / 20));
    rect(ctx, x, top, 1, 3, '#bd87ca');
    rect(ctx, x, top + 19, 1, 2, '#34213f');
    rect(ctx, x, top + 21, 1, 1, '#c28bca');
  }
  drawIsoLine(ctx, 149, 193, 166, 185, '#6b448d');
  for (const y of [153, 172]) {
    rect(ctx, 155, y, 4, 4, '#281d31');
    rect(ctx, 156, y + 1, 2, 2, '#c4a4c8');
    rect(ctx, 156, y + 1, 1, 1, '#fcf1ec');
  }
  headphones(ctx, 125, 145, true);

  cable(ctx, [[186, 140], [191, 142], [193, 142], [196, 139], [202, 136]], '#4e957f');
  cable(ctx, [[187, 146], [191, 148], [194, 148], [199, 144], [203, 140]], '#5ba88c');
  cable(ctx, [[187, 138], [192, 136], [197, 134], [201, 129]], '#b9587d');

  poly(ctx, [[167, 138], [170, 135], [170, 182], [167, 184]], '#252136', '#241b2c');
  poly(ctx, [[169, 138], [187, 129], [187, 175], [169, 184]], '#45567e', '#1b1b2c');
  for (let x = 170; x < 187; x++) {
    const top = 139 - Math.round((x - 169) * 0.47);
    rect(ctx, x, top, 1, 43, mix('#5c72a0', '#303a59', x < 174 ? 0.05 : 0.5 + (x - 174) / 38));
    rect(ctx, x, top, 1, 1, '#7387ad');
    rect(ctx, x, top + 42, 1, 1, '#34354e');
  }
  drawIsoLine(ctx, 170, 139, 170, 182, '#7e8eb6');
  drawIsoLine(ctx, 185, 131, 185, 174, '#364366');
  for (const y of [144, 150, 156, 159, 162, 165, 168]) {
    drawIsoLine(ctx, 172, y, 184, y - 5.6, '#23263e');
    drawIsoLine(ctx, 172, y + 1, 184, y - 4.6, '#657ba4');
  }
  rect(ctx, 176, 169, 2, 2, '#55df93');
  rect(ctx, 176, 173, 2, 2, '#38bc78');
  rect(ctx, 182, 166, 1, 2, '#5fe4d3');
}

function tabletop(ctx: PixelContext) {
  const [x, y] = [108, 125];
  const [uLen, vLen] = [121, 36];
  const top = (u: number, v: number): Point => [x + u + v, y + u * deskAlong[1] + v * deskDepth[1]];
  const a = top(0, 0);
  const b = top(uLen, 0);
  const c = top(uLen, vLen);
  const d = top(0, vLen);
  const below = (p: Point, h = 5): Point => [p[0], p[1] + h];
  poly(ctx, [a, d, below(d), below(a)], '#834838', '#312230');
  poly(ctx, [d, c, below(c), below(d)], '#813f3c', '#2f1f2b');
  poly(ctx, [a, b, c, d], '#b66d49', '#432638');
  for (let v = 1; v < vLen; v++) {
    for (let u = 1; u < uLen; u++) {
      const [px, py] = top(u, v);
      const lamp = Math.hypot((px - 247) * 0.83, (py - 85) * 1.13);
      const n = noise(Math.floor((u + 2) / 4), v, 55);
      const grain = v % 8 === 0 && n > 0.22;
      const color = mix('#ad6045', '#f3a452', Math.max(0, 1 - lamp / 66) * 0.9 + (n - 0.4) * 0.2);
      rect(ctx, px, py, 1, 1, grain ? mix(color, '#783b38', 0.3) : color);
    }
  }
  drawIsoLine(ctx, a[0] + 1, a[1], d[0], d[1], '#d48a5b');
  drawIsoLine(ctx, d[0] + 1, d[1], c[0] - 1, c[1], '#e5a26a');
  drawIsoLine(ctx, d[0] - 1, d[1] + 1, d[0] - 1, d[1] + 4, '#bc7754');
  path(ctx, [below(a, 5), below(d, 5), below(c, 5)], '#2b1b2b');

  const mu = 63;
  const mv = 23;
  const matX = 154;
  const matY = 117;
  drawIsoQuad(ctx, matX, matY + 1, mu, mv, deskAlong, deskDepth, '#342130');
  drawIsoQuad(ctx, matX, matY, mu, mv, deskAlong, deskDepth, '#503048');
  for (let v = 1; v < mv - 1; v++) {
    for (let u = 1; u < mu - 1; u++) {
      const grain = Math.sin(u * 0.25 + v * 0.35) + Math.cos(u * 0.18 - v * 0.4);
      const n = noise(u, v, 72);
      const color = n > 0.94 ? '#9f5b6d' : mix('#432940', '#81506b', (grain + 2) * 0.17 + n * 0.13);
      rect(ctx, matX + u + v, matY + u * deskAlong[1] + v * deskDepth[1], 1, 1, color);
    }
  }
  drawIsoLine(ctx, matX + mv, matY + mv * deskDepth[1], matX + mu + mv, matY + mu * deskAlong[1] + mv * deskDepth[1], '#6c4157');
}

function speaker(ctx: PixelContext, x: number, y: number, height = 24, small = false) {
  const body = small ? 7 : 11;
  const deep = small ? 6 : 9;
  const ox = x + deep;
  const oy = y + Math.round(deep * 0.48);
  const end = oy - Math.round(body * 0.4);
  poly(ctx, [[x - 1, y + height], [ox, oy + height + 2], [ox + body + 2, end + height + 2], [ox + body + 3, end + height - 1]], '#4e2c34');
  poly(ctx, [[x, y], [ox, oy], [ox, oy + height], [x, y + height]], small ? '#73564d' : '#333a57', INK);
  poly(ctx, [[ox, oy], [ox + body, end], [ox + body, end + height], [ox, oy + height]], small ? '#be926b' : '#515c82', INK);
  poly(ctx, [[x, y], [x + body, y - body * 0.4], [ox + body, end], [ox, oy]], small ? '#b88665' : '#4b597e', INK);
  path(ctx, [[x + 1, y], [ox, oy], [ox + body - 1, end]], small ? '#e2b290' : '#8699c4');
  drawIsoLine(ctx, ox, oy + 1, ox, oy + height - 1, small ? '#ddad82' : '#889ac3');
  drawIsoLine(ctx, x + 1, y + 1, x + 1, y + height - 1, small ? '#9a7865' : '#545c7c');
  drawIsoLine(ctx, ox + 1, oy + height - 1, ox + body - 1, end + height - 1, '#26263a');

  const driver = (cx: number, cy: number, radius: number) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const d = Math.hypot(dx * 1.13, dy * 0.97);
        if (d > radius + 0.28) continue;
        let color = '#232638';
        if (d < radius - 0.5) color = dx + dy < 0 ? '#8b9ac0' : '#656f96';
        if (d < radius - 1.65) color = '#464f72';
        if (d < radius * 0.43) color = '#23263b';
        rect(ctx, cx + dx, cy + dy, 1, 1, color);
      }
    }
    rect(ctx, cx, cy - 1, 1, 1, small ? '#f6d9be' : '#d9e6fc');
  };
  driver(ox + Math.floor(body / 2), oy + (small ? 1 : 4), 2);
  driver(ox + Math.floor(body / 2), oy + (small ? 8 : 13), small ? 2 : 4);
  rect(ctx, ox + body - 2, oy + height - Math.round(body * 0.4) - 2, 1, 1, small ? '#ffce81' : '#59baae');
}

function display(ctx: PixelContext) {
  const mx = 151;
  const my = 58;
  const mw = 59;
  const mh = 46;
  const screenSlope = -0.362;
  const tilt = (u: number) => Math.round(u * screenSlope);
  drawIsoQuad(ctx, 173, 98, 17, 8, deskAlong, deskDepth, '#532c43');
  drawIsoQuad(ctx, 174, 96, 17, 7, deskAlong, deskDepth, '#bf6a98');
  drawIsoQuad(ctx, 175, 96, 14, 5, deskAlong, deskDepth, '#e89cbb');
  poly(ctx, [[178, 94], [190, 89], [192, 94], [179, 99]], '#a15f88', '#513248');
  drawIsoLine(ctx, 179, 97, 191, 92, '#eca8c2');

  const rightY = my + tilt(mw);
  poly(ctx, [[mx - 2, my + 1], [mx, my], [mx + mw, rightY], [mx + mw + 1, rightY + mh], [mx, my + mh + 1], [mx - 2, my + mh - 1]], '#77466f', '#261a2c');
  for (let u = 0; u < mw; u++) {
    const ty = my + tilt(u);
    rect(ctx, mx + u, ty, 1, mh, mix('#da7eaf', '#f2a3ad', u / (mw + 2)));
    rect(ctx, mx + u, ty, 1, 1, u < mw - 5 ? '#f5afc9' : '#f5d1a3');
    rect(ctx, mx + u, ty + mh - 2, 1, 1, '#f1a1bf');
    rect(ctx, mx + u, ty + mh - 1, 1, 1, '#9b587c');
  }
  drawIsoLine(ctx, mx + 1, my + 1, mx + 1, my + mh - 2, '#f2abc6');

  const sw = 53;
  const sh = 36;
  const pines = [
    [1, 28, 2], [5, 26, 2], [9, 27, 2], [13, 25, 3], [17, 27, 2],
    [21, 25, 2], [25, 24, 3], [30, 25, 3], [35, 22, 3], [40, 21, 3],
    [44, 19, 3], [49, 20, 3], [52, 20, 2],
  ];
  for (let u = 0; u < sw; u++) {
    const px = mx + 4 + u;
    const ty = my + 2 + tilt(u + 4);
    rect(ctx, px, ty, 1, sh + 1, '#312744');
    const near = 5 + Math.floor(Math.abs(u - 27) * (u <= 27 ? 0.93 : 0.95));
    const far = 11 + Math.floor(Math.abs(u - 41) * 0.62);
    const peak = Math.min(near, far);
    for (let row = 1; row < sh; row++) {
      const n = noise(Math.floor(u / 2), row, 41);
      let color = row < 7 ? '#347cd7' : row < 13 ? '#55a1ec' : row < 22 ? '#7fc3f1' : '#c2e6f1';
      if ((u > 11 && u < 21 && row > 5 + Math.abs(u - 16) * 0.34 && row < 9 + n * 1.65) || (u > 8 && u < 12 && row === 9)) color = '#f2fbff';
      if (row >= peak) {
        const light = u <= 27;
        const snow = light ? (11 - Math.abs(u - 27) * 0.2) : near < far ? 5 : 4;
        if (row < peak + snow + n * 2) color = light ? '#f2f5fc' : '#d6bef1';
        else color = light ? (n > 0.56 ? '#b6badf' : '#9295c4') : (n > 0.62 ? '#b493d6' : '#9c75bd');
      }
      if (row >= sh - 3) color = n > 0.59 ? '#356338' : '#294f35';
      for (const [cx, treetop, size] of pines) {
        const rise = row - treetop;
        const dx = u - cx;
        if (rise < 0 || Math.abs(dx) > Math.min(size, Math.floor((rise + (rise % 4 === 3 ? 1 : 0)) / 2))) continue;
        color = rise < 3 ? (dx <= 0 ? '#a4da56' : '#7fb841')
          : rise < 6 ? (dx <= 0 || n > 0.86 ? '#82bd49' : '#609c3b')
            : dx < 0 && n > 0.48 ? '#568d3c' : rise < 11 ? '#3d7335' : '#2a5732';
      }
      rect(ctx, px, ty + row, 1, 1, color);
    }
  }
  rect(ctx, 182, my + mh - 4 + tilt(31), 2, 2, '#39263e');
  rect(ctx, 183, my + mh - 4 + tilt(31), 1, 1, '#623f5d');

  for (const [x, y, col, shade] of [
    [159, 97, '#ffe07a', '#c99c5d'], [168, 92, '#78e2ed', '#53aebd'],
    [192, 84, '#f584a6', '#bf5478'], [200, 80, '#bae37e', '#79a350'],
  ] as const) {
    rect(ctx, x, y, 7, 8, '#392639');
    rect(ctx, x + 1, y + 1, 5, 6, col);
    rect(ctx, x + 1, y + 6, 5, 1, shade);
    rect(ctx, x + 2, y + 3, 4, 1, '#59404d');
    rect(ctx, x + 2, y + 5, 3, 1, '#59404d');
  }
}

const lampRows = [
  '......KKWWWKK........', '....KBDYYYYYDBK......', '....KWYYYYYYYWK......', '....KBWYYYYYWBK......',
  '....KBDWWWWWDBK......', '...KBOOROOOROOBK.....', '...KOYLYOYLYOYOK.....', '...KOYLYOYLYOYOK.....',
  '..KOYLLYOLLYOLLOK....', '..KOYLLYOLLYOLLOK....', '..KOYLRYOLLYORLOK....', '..KOYLLYOLLYOLLOK....',
  '.KOYLLLYOLLYOLYLOK...', '.KOYLLLYOLLYOLYLOK...', '.KOYLRYYOLLYOYRLYOK..', '.KOYLLYYOLLYOYLLYOK..',
  '.KOYLLYYOLLYOYLLYOK..', '.KBOYYYYOLLYOYLYOBK..', 'KBDKBBBBBBBBBBBBKDBK.', 'KWWBWWWWWWWWWWWWBWWK.',
  '.KBBKBBBWWWWBBBKBBK..', '...KKBBKKKKKKBBKK....', '.......KBBBBK........', '.......KBMmBK........',
  '......KWBMMBWK.......', '.......KWWWWK........', '........KMMK.........', '........KMMK.........',
  '.......KWWWWK........', '......KBWWWWBK.......', '.....KBBWWWWBBK......', '.....KBBLLLLBBK......',
  '....KBBBBLLBBBBK.....', '....KBBBBBBBBBBK.....', '...KKBBBBBBBBBBKK....', '...KBKBBBBBBBBKBK....',
  '...KBBKKBBBBKKBBK....', '..KBBYBBKKKKBBYBBK...', '..KBLYYBBBBBBYYLBK...', '..KBLLLYYYYYYLLLBK...',
  '...KBBBBBBBBBBBBK....', '....KDDKKKKKKDDK.....', '......KKKKKKKK.......',
];

function lamp(ctx: PixelContext) {
  ellipse(ctx, 248, 85, 9, 2, '#a65a46');
  sprite(ctx, 238, 43, lampRows, {
    K: '#60382d', D: '#8a4730', B: '#ae6330', M: '#c98344', m: '#ea9a4c',
    O: '#eda34d', Y: '#ffc779', L: '#ffe29b', W: '#fff8de', R: '#da8049',
  });
  rect(ctx, 246, 43, 4, 1, '#fffce8');
}

function mug(ctx: PixelContext) {
  ellipse(ctx, 125, 125, 7, 2, '#67353c');
  poly(ctx, [[119, 106], [132, 106], [131, 124], [129, 126], [122, 126], [119, 124]], '#2f406b', '#252236');
  rect(ctx, 120, 108, 3, 15, '#3f588a');
  rect(ctx, 121, 109, 1, 15, '#5d75a4');
  rect(ctx, 128, 108, 2, 15, '#df89a7');
  rect(ctx, 130, 108, 1, 15, '#7a7194');
  ellipse(ctx, 125, 107, 7, 4, '#34283d');
  ellipse(ctx, 125, 107, 6, 3, '#f2f2e2');
  ellipse(ctx, 125, 107, 4, 2, '#4f7043');
  rect(ctx, 122, 106, 4, 1, '#a9c575');
  rect(ctx, 123, 108, 5, 1, '#72955a');
  path(ctx, [[124, 103], [123, 101], [124, 99], [126, 99], [127, 100], [126, 103]], '#263037');
  drawIsoLine(ctx, 125, 100, 125, 102, '#ced0c2');
}

function keyboard(ctx: PixelContext, x: number, y: number, width: number, white: boolean) {
  const depth = white ? 7 : 10;
  drawIsoQuad(ctx, x - 1, y + 2, width + 1, depth + 1, deskAlong, deskDepth, '#302437');
  drawIsoQuad(ctx, x, y, width, depth, deskAlong, deskDepth, white ? '#9e76b2' : '#354567');
  drawIsoLine(ctx, x + depth, y + depth * deskDepth[1], x + width + depth - 1, y + width * deskAlong[1] + depth * deskDepth[1], white ? '#d4a7cc' : '#647ba2');
  for (let r = 0; r < (white ? 3 : 4); r++) {
    for (let c = 0; c < Math.floor(width / 2.3) - 1; c++) {
      const px = x + 2 + c * 2.3 + r * 2.15;
      const py = y - c * 1.06 + r * 1.14;
      const color = white ? (c % 3 === 0 ? '#d9ccea' : '#f3e5ef') : (r === 3 && c === 1) ? '#d17a80' : (c + r) % 3 === 0 ? '#859fc9' : '#657eaa';
      rect(ctx, px, py, 2, 1, color);
    }
  }
}

function stationery(ctx: PixelContext) {
  drawIsoQuad(ctx, 156, 117, 15, 12, deskAlong, deskDepth, '#302337');
  drawIsoQuad(ctx, 157, 116, 15, 11, deskAlong, deskDepth, '#b9add2');
  drawIsoQuad(ctx, 158, 115, 14, 10, deskAlong, deskDepth, '#f3edf3');
  drawIsoLine(ctx, 169, 120, 177, 116, '#e2d5eb');
  drawIsoLine(ctx, 166, 119, 174, 115, '#e6d8ef');
  path(ctx, [[166, 114], [168, 116], [169, 119]], '#302739');
  drawIsoLine(ctx, 167, 113, 169, 116, '#545476');
  rect(ctx, 169, 119, 1, 1, '#332939');
}

export function paintDesk(ctx: PixelContext) {
  underDesk(ctx);
  tabletop(ctx);
  speaker(ctx, 209, 64, 19, true);
  display(ctx);
  speaker(ctx, 134, 92);
  lamp(ctx);
  mug(ctx);
  headphones(ctx, 137, 121, false);
  stationery(ctx);
  keyboard(ctx, 175, 107, 34, false);
  keyboard(ctx, 187, 113, 24, true);
  drawIsoQuad(ctx, 214, 95, 6, 4, deskAlong, deskDepth, '#563347');
  drawIsoQuad(ctx, 214, 94, 6, 4, deskAlong, deskDepth, '#f0dde2');
  rect(ctx, 218, 94, 1, 1, '#ad8c9e');
}