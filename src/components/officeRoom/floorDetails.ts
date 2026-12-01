import { ellipse, mix, noise, rect, sprite, type PixelContext } from './pixels';

export function mandalaRug(ctx: PixelContext) {
  const cx = 238;
  const cy = 190;
  const rx = 55;
  const ry = 25;
  ellipse(ctx, cx + 1, cy + 2, rx + 2, ry + 1, '#292232');
  for (let y = cy - ry - 2; y < 218; y++) {
    for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
      const u = (x - cx) / rx;
      const v = (y - cy + u * 1.2) / ry;
      const distance = Math.hypot(u, v);
      if (distance > 1.03) continue;
      const n = noise(x, y, 7);
      const darken = Math.max(0, (u + 0.1) * 0.31 - v * 0.17);
      let col = '#231b2a';
      if (distance < 0.989) col = mix('#a84b58', '#723146', darken + (n > 0.84 ? 0.19 : 0));
      if (distance < 0.954 && distance > 0.79) {
        const angle = Math.atan2(v, u) + Math.PI;
        const f = angle * 21 / (2 * Math.PI);
        const s = (f - Math.floor(f) - 0.5) * 2;
        const r = (distance - 0.876) * 13.8;
        const flower = Math.hypot(s * 1.12, r);
        const gold = mix('#f6c476', '#d28363', darken + (n > 0.81 ? 0.23 : 0));
        if ((flower > 0.47 && flower < 0.74) || (Math.abs(s) < 0.18 && Math.abs(r) < 0.28)) col = gold;
        if (Math.abs(s) > 0.88 && Math.abs(r) < 0.32) col = mix('#df9a65', '#a95954', darken);
        if (Math.abs(r) > 0.71 && Math.abs(s) > 0.37 && Math.abs(s) < 0.64) col = gold;
      }
      if (distance < 0.799 && distance > 0.749) col = mix('#f3b96c', '#b86553', darken + (n > 0.7 ? 0.13 : 0));
      if (distance < 0.75) {
        const thread = (x + Math.floor(y * 1.39)) % 6;
        const weave = (thread === 0 || thread === 1) && n > 0.29;
        col = mix(weave ? '#9c3e50' : '#793046', '#53263b', darken + (n < 0.16 ? 0.18 : 0));
        if (distance > 0.69 && distance < 0.73 && (x + y) % 3 !== 0) col = '#ba6460';
      }
      rect(ctx, x, y, 1, 1, col);
    }
  }
}

const paper = { K: '#352737', C: '#686787', S: '#9ba5c4', L: '#dce4f3', W: '#fffffa' };
const wads = [
  ['..KKK...', '.KWWLK..', 'KWLCSLK.', 'KSCWLSCK', '.KSSCCK.'],
  ['..KKK....', '.KWWWLK..', 'KWCLLWSK.', 'KLLCWCSK.', 'KSSCLLSCK', '.KCSSSSK.'],
  ['..KKKK..', '.KWLWWK.', 'KWWCSLSK', 'KSCWLCCK', '.KSSSCK.'],
  ['.KK.KKK..', 'KWWKWWLK.', 'KLCSLCWSK', '.KSSCSSK.'],
  ['..KKKK...', '.KWWCLWK.', 'KWLSCLSSK', '.KCSCSSK.'],
];

export function wastebasket(ctx: PixelContext) {
  const x0 = 100;
  const y0 = 186;
  ellipse(ctx, x0 + 1, 208, 13, 3, '#392739');
  ellipse(ctx, x0, 208, 10, 2, '#2d2230');
  for (let r = 0; r < 23; r++) {
    const w = Math.round(13 - r * 0.14 - Math.max(0, r - 19) * 0.49);
    rect(ctx, x0 - w - 1, y0 + r, w * 2 + 2, 1, '#31212b');
    for (let dx = -w; dx < w; dx++) {
      const n = noise(dx, r, 3);
      const light = (dx + w) / (w * 2);
      const weave = ((dx + r * (r % 2 ? 3 : 2)) % 4 + 4) % 4 > 1;
      const col = mix(weave ? '#92543f' : '#ba7954', '#f3b078', light * 0.61 + (n > 0.86 ? 0.14 : 0));
      rect(ctx, x0 + dx, y0 + r, 1, 1, r > 20 && Math.abs(dx) > w - 2 ? '#9b5846' : col);
    }
  }
  ellipse(ctx, x0, y0, 14, 5, '#352230');
  ellipse(ctx, x0, y0, 12, 4, '#f0a96d');
  ellipse(ctx, x0, y0, 10, 3, '#58373d');
  sprite(ctx, x0 - 9, y0 - 4, wads[0], paper);
  sprite(ctx, x0 - 4, y0 - 6, wads[1], paper);
  sprite(ctx, x0 + 2, y0 - 4, wads[2], paper);
  sprite(ctx, x0 - 7, y0 - 1, wads[3], paper);
  sprite(ctx, x0, y0 - 1, wads[4], paper);
  ellipse(ctx, 120, 203, 4, 2, '#372937');
  ellipse(ctx, 127, 200, 3, 1, '#332532');
  sprite(ctx, 116, 197, ['...KKK..', '..KWWLK.', '.KWSWWWK', 'KWCLSCWK', 'KSSSLSSK', '.KKKKKK.'], paper);
  sprite(ctx, 124, 196, ['.KKK..', 'KWWLKK', 'KWLWSK', 'KSCSSK', '.KKKK.'], paper);
}

const catRows = [
  '.............KKKKKKKKKK..........',
  '..........KKKLLGGSLLGGLKK........',
  '........KKGLGOGGGSGGLLGLLKK......',
  '.......KGLKKKKGGGSGGSGGLLLLK.....',
  '..KKK..KKKpPPKOGGSGGSGGLLGLLK....',
  '..KGLKKGGKpPPKOGOSGGSGGGLLLLGK...',
  '..KppKGGSGpPGKOGOSGOGGGGSLLLLGK..',
  '..KppKGGGSGGGKGOOGOGGGSGGGLLLLOK.',
  '...KOGGGGGGGGKOGGGGKGGOGGGLLGGOK.',
  '...KOGGGGGGGGKOGGGKOGGGGGGOGGOGK.',
  '...KOGKKGGKKGKOGGKOGGGGOOOGGGOSK.',
  '...KOGGGGGGGGKOGGKOGGGGOOOGGOGSK.',
  '...KOGCCDCGGGKOGGKOGGGGOOOOOOGSK.',
  '....KOCCDCGKKOGGGKOGGGGGOGGKKOSK.',
  '....KKKOOKKOOGGGGKOOGGGKKKSKGGSK.',
  '...KOGKKGKOOGGGGKKOGKKKGOOGOGGLK.',
  '...KOGGGKOGGKKGGKOGKWWOGGGGOOGK..',
  '....KKKKKOGGKKKKKKKWWWGGSGGOSK...',
  '.........KKKK.....KWWWGGSGGKK....',
  '...................KKKKKKKK......',
];
const catColors = {
  K: '#382430', D: '#86424a', S: '#ba6239', O: '#d77b40', G: '#e89549', L: '#f7b461',
  C: '#f7d0a3', W: '#ffe7c1', p: '#f8b1b5', P: '#d7828d',
};

export function sleepingCat(ctx: PixelContext, breath = false) {
  ellipse(ctx, 290, 178, 16, 2, '#352639');
  ellipse(ctx, 292, 178, 12, 1, '#2a212d');
  const rows = breath ? [catRows[0], ...catRows] : catRows;
  sprite(ctx, 272, breath ? 158 : 159, rows, catColors);
}