import { noise, type Point } from './pixels';

export type StretchPose = 'lift' | 'reach' | 'stretch' | 'peak';
export type SpriteLayer = { x: number; y: number; rows: readonly string[] };

export type StretchPoseSprites = {
  farArm: SpriteLayer;
  body: SpriteLayer | null; // null = keep sheared bodyRows (used for 'lift')
  nearArm: SpriteLayer;
  claspedHands: SpriteLayer | null;
};

// All coordinates in this file are authored in WORLD room pixels (384 x 216),
// aligned pixel-for-pixel to the chair backrest, pink armrest, yellow lamp, and desk.

// Pixel-exact peak overhead stretch sprite (clasped hands, interlocked fingers, both thumbs,
// thick curved arms, tilted-back curly afro, curved white collar, and reclining black t-shirt).
const PEAK_STRETCH_ROWS: readonly string[] = [
  '.........................................KKKKKKK',
  '.........................................KdzdSdzK',
  '.........................................KKzdSdK',
  '........................................KsSszsdKK',
  '........................................KdsssdK.KK',
  '.................................KzzK....KsssszK.KK',
  '................................KzdsK....KKddsszzKKKK',
  '...............................KKzSdK...KSzzddsSszKKK',
  '.............................KKdssszzKKKddssdddSSSSdKK',
  '.............................KsSsdzKKSSSzzzsSSsSSSSSsK',
  '............................KdsSsdzzzsdsdssSSSdddSSSsKK',
  '...........................KsSSSSssssssssSSdddsSzSSSSzK',
  '..........................KdSSSSSSSSSSSdssddddsszSSSszK',
  '..........................zSSSSSSSSSSsdzdssszdzssSSsszK',
  '.........................zsSSSSSSSSSSzSSSSdddsSszsddszK',
  '.........................zsSSSSSSSSSsdsdddsssssszzdsszK',
  '........................KdSSSSSSSssdszzzSszKKKKzdddsszK',
  '.......................KzsSSSSSSssszzzddddKKzKKKdddssKK',
  '......................KzsSSSSSKKKKK...KKKK..KSzdsssssK',
  '......................KsSSSSSK...............KKssssssK',
  '.....................KzsSSSKK.................zssssssK',
  '.....................KsSSSSK..................zSsssssK',
  '....................KzsSSSK..................zdSsssssK',
  '....................KsSSSSK..................zsSSssssKK',
  '...................KzsSSSK...................zsSsssssK',
  '..................KKSSSSSK..................KdsSsssssK',
  '..................KzSSSSK...................KsSSsssssK',
  '.................KKsSSSSK...................zsSSsssssK',
  '.................KzsSSSSK...................zSSssssssK',
  '................KKsSSSSSK..................KsSSssssssK',
  '................KzsSSSSSK...................KSSssssssK',
  '...............KKdSSSSSSSK.................KSSSsssKKK',
  '...............KKsSSSSSSSK..KKKKK.K........KSSSsssK',
  '..............KKdSSSSSSSSK.KHHHHHKHKK.....KHsSssssK',
  '..............KzdSSSSSSSSKKHHHHHKKKHHK.K..KHHdssssK',
  '..............KzSSSSSSSSsKKHHHHKKHKHHHKHKK.KHKssssK',
  '.............KzsSSSSSSSSszHKHHHHKHHKKHHHHHKHHKdsssK',
  '.............KzSSsSSSSSsdKHHKHHKKHHHHHHHKKKKHHKUssK',
  '.............KdSSdSSSSSsUKHHHHKHKKKHHKKHKKKKHTHHssKK',
  '.............KdSSdSSSSSsKKHKHKKKKKHHHHHHKKKTTTTHHKHTK',
  '.............zsSSdSSSSSsKKKKHHKKKKHHHHHKHHHTTHHHHHTK',
  '............KdsSdsSSSSdTUHKKKHKKHHKKHHKKHHHHTTTTTTHHK',
  '............KsSSsSSSSsdKdTKKHKKKKHHKKHKHHHHHTHHHHHHHKK',
  '............KsSSsSSSsszKdHHKKKKKKHHKKKHHHTHHTHHHHHHHHUK',
  '............KsSSSSSSSSdKHzHKHHHHHHHHHHHHHHHHHHTTHHHHHKK',
  '............KsSSSSSSSSzKKTHKKHHKHHHKKHHHHHHHHHTHHHHHKKK',
  '............KSSSSSSSSSzKHKHKKKHHKHHKKHTHHHHHHHTHHHHHHHK',
  '............KSSSSSSSSSzKUKKKHKKKKKKKKHHTTTTHHTHHHHHHHHK',
  '............KSSSSSSSSSzKUKKKKKKKKHHKHHHHTTHHHTTHTHHUKUK',
  '............KSSSSSSSSSzKUUUTKHKKKHHKHHHHTTHHHHHTHHHHTKK',
  '............KSSSSSSSSSdKTTdsdKKKKKKKHHTTHHHHHHHHHHHKHKK',
  '............KSSSSSSSSSdKKdSSsKKKHHKHHTTHHHHTHHHHTHHHTKK',
  '............KSSSSSSSSsdKKsSsKKKHHHKKHHHTHHHTTTTTHUTKK.K',
  '............KSSSSSSSSszKKSszKKKHHHKKHHTHHHHHHHTTHHHK',
  '............KSSSSSSSSsdKdsdKHHHHHHKKHTTHHHHHTTTHHHHK',
  '............KSSSSSSSsszHddTKHKHHHKKKKTTHHHTTTHTHKHUK',
  '............KSSSSSSsssKKddKKKKHHKKTTTHHHHHHTHHHKTKK',
  '..........KKKSSSSSSsdHKKKdKKKKHHKKKHHHHHHTHTHHHKK',
  '.........KBBBSSSSsdsBBBBKdKKKHHHKKKKKTHHHHKHHKKKK',
  '........KBBBssssdsBBBBBBKdKKKHHHKKHHHHHHKKKKKHKHK',
  '.......KBBBKddddBBBBBBBBKdHKHHHKKHHHHHHHHKKKKKKKK',
  '.......KBBBKssBBBBBBBBBBHsUKHKKKHHKKKKKHHKKKKHKK',
  '.......KBBBBBBBBBBBBBBBBHsdKKHHKKHHHKKKKKKKKHKKK',
  '......KBBBBBBBBBBBBBBBBBHdsdKHKHKHHKHHKKKKKKHKKK',
  '......KBBBBBBBBBBBBBBBBBHssssKHHKHHHHKKKKKKKHHKHK',
  '......KBBBBBBBBBBBBBBBBBKKSsszKKHKKKHHKKKKKKHHKsKK',
  '.......KBBBBBBBBBBBBBBBBKKKcCCCCcKHKKKKKKKKKKKKsKH',
  '.......KBBBBBBBBBBBBBBBBBBBBcCCCcBBBBBBBBBBBBBBBBBK',
  '.......KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK',
  '........KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK',
  '........KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK',
  '........KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK',
  '........KBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBK',
  '........KBBBBBBBBBBBBBBBBBBBBBBBBBBBK',
  '.......KBBBBBBBBBBBBBBBBBBBBBBBBBBBK',
  '.......KBBBBBBBBBBBBBBBBBBBBBBBBK',
  '.......KBBBBBBBBBBBBBBBBBBBBBBK',
  '.....KKBBBBBBBBBBBBBBBBBBBBBK',
  '....KBBBBBBBBBBBBBBBBBBBBBK',
  '....KBBBBBBBBBBBBBBBBBBBK',
  '....KBBBBBBBBBBBBBBBBBBB',
  '....KBBBBBBBBBBBBBBBBBBB',
  '....KBBBBBBBBBBBBBBBBBBB',
  '....KBBBBBBBBBBBBBBBBBBB',
  '...KBBBBBBBBBBBBBBBBBBBB',
  '...KBBBBBBBBBBBBBBBBBBBB',
  '...KBBBBBBBBBBBBBBBBBBBB',
  '..KBBBBBBBBBBBBBBBBBBBBB',
  '.KBBBBBBBBBBBBBBBBBBBBBB',
  '.KBBBBBBBBBBBBBBBBBBBBBB',
  '.KBBBBBBBBBBBBBBBBBBBBBB',
  '..KBBBBBBBBBBBBBBBBBBBBB',
  '.KBBBBBBBBBBBBBBBBBBBBBB',
  '.KBBBBBBBBBBBBBBBBBBBBBB',
  '.KBBBBBBBBBBBBBBBBBBBBBB',
  '.KBBBBBBBBBBBBBBBBBBBBBB',
  '.KBBBBBBBBBBBBBBBBBBBBBB',
  '..KKKKKKKBBBBBBBBBBBBBBB',
  '..KdSSssddKKKKKBBBBBBBBB',
  '...KSSSSSssssddKKKKKBBBB',
  '....KSSSSSSsssssddKKKBBB',
  '.....KSSSSSSSssssssddKKB',
  '......KSSSSSSSsssssssddK',
  '.......KKSSSSSSsssssssdd',
  '.........KKSSSSSssssssdd',
  '...........KKSSSSsssssdd',
  '.............KKSSSssssdd',
  '...............KKddsssdd',
  '.................KKKKKKK',
  '',
];

// Pixel-exact clasped palms-up hands extracted from the peak sprite so 'reach' and 'stretch'
// transition seamlessly into 'peak' with the exact same hands and interlocked fingers.
// Left wrist attaches at local col 4 (row 19); right wrist attaches at local col 26 (row 19).
const CLASPED_HANDS_EXACT: readonly string[] = [
  '...................KKKKKKK',
  '...................KdzdSdzK',
  '...................KKzdSdK',
  '..................KsSszsdKK',
  '..................KdsssdK.KK',
  '...........KzzK....KsssszK.KK',
  '..........KzdsK....KKddsszzKKKK',
  '.........KKzSdK...KSzzddsSszKKK',
  '.......KKdssszzKKKddssdddSSSSdKK',
  '.......KsSsdzKKSSSzzzsSSsSSSSSsK',
  '......KdsSsdzzzsdsdssSSSdddSSSsKK',
  '.....KsSSSSssssssssSSdddsSzSSSSzK',
  '....KdSSSSSSSSSSSdssddddsszSSSszK',
  '....zSSSSSSSSSSsdzdssszdzssSSsszK',
  '...zsSSSSSSSSSSzSSSSdddsSszsddszK',
  '...zsSSSSSSSSSsdsdddsssssszzdsszK',
  '..KdSSSSSSSssdszzzSszKKKKzdddsszK',
  '.KzsSSSSSSssszzzddddKKzKKKdddssKK',
  'KzsSSSSSKKKKK...KKKK..KSzdsssssK',
  '.sSSSSS..................ssssss',
];

// Relaxed lifting hands used only for the quick 'lift' bridge off the keyboard.
const LIFT_HAND_LEFT: readonly string[] = [
  '...KKKK....',
  '..KSSsSK...',
  '.KSSsSsSK..',
  '.KSSdSsSK..',
  '.KSSSSSsK..',
  '.KSSdSSsdK.',
  '..KKSSSsdK.',
  '..KSSSSsdK.',
  '...KSSSsdK.',
  '....KSSsdK.',
  '.....SSsd..',
];

const LIFT_HAND_RIGHT: readonly string[] = [
  '...KKKK....',
  '..KSSssK...',
  '.KSSsSssK..',
  '.KSSdSssK..',
  '.KSSssssK..',
  '.KSSdsssdK.',
  '..KKSSssdK.',
  '..KSSsssdK.',
  '...KSSssdK.',
  '....KSSsdK.',
  '.....SSsd..',
];

function segmentProjection(x: number, y: number, start: Point, end: Point) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const lenSq = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - start[0]) * dx + (y - start[1]) * dy) / lenSq));
  const cx = start[0] + dx * t;
  const cy = start[1] + dy * t;
  const distance = Math.hypot(x - cx, y - cy);
  const sideX = x - cx;
  return { distance, sideX, t };
}

function pointInPoly(px: number, py: number, pts: readonly Point[]) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function addOutline(grid: string[][]) {
  const h = grid.length;
  const w = grid[0].length;
  const outline: [number, number][] = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (grid[r][c] !== '.') continue;
      const touchesFill =
        (r > 0 && grid[r - 1][c] !== '.' && grid[r - 1][c] !== 'K') ||
        (r + 1 < h && grid[r + 1][c] !== '.' && grid[r + 1][c] !== 'K') ||
        (c > 0 && grid[r][c - 1] !== '.' && grid[r][c - 1] !== 'K') ||
        (c + 1 < w && grid[r][c + 1] !== '.' && grid[r][c + 1] !== 'K');
      if (touchesFill) outline.push([r, c]);
    }
  }
  for (const [r, c] of outline) grid[r][c] = 'K';
}

type ArmSpec = {
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  shoulderR: number;
  elbowR: number;
  wristR: number;
  hasSleeve: boolean;
  sleeveRatio?: number;
  near: boolean;
  hand?: { rows: readonly string[]; anchorX: number; anchorY: number };
};

function makeArm({
  shoulder,
  elbow,
  wrist,
  shoulderR,
  elbowR,
  wristR,
  hasSleeve,
  sleeveRatio = 0.22,
  near,
  hand,
}: ArmSpec): SpriteLayer {
  const handW = hand ? Math.max(...hand.rows.map((r) => r.length)) : 0;
  const handH = hand ? hand.rows.length : 0;
  const handLeft = hand ? wrist[0] - hand.anchorX : wrist[0];
  const handTop = hand ? wrist[1] - hand.anchorY : wrist[1];

  const minX = Math.floor(Math.min(shoulder[0], elbow[0], wrist[0], handLeft) - 8);
  const minY = Math.floor(Math.min(shoulder[1], elbow[1], wrist[1], handTop) - 6);
  const maxX = Math.ceil(Math.max(shoulder[0], elbow[0], wrist[0], handLeft + handW) + 8);
  const maxY = Math.ceil(Math.max(shoulder[1], elbow[1], wrist[1], handTop + handH) + 8);

  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  const grid = Array.from({ length: height }, () => Array<string>(width).fill('.'));

  const cuff: Point = [
    shoulder[0] + (elbow[0] - shoulder[0]) * sleeveRatio,
    shoulder[1] + (elbow[1] - shoulder[1]) * sleeveRatio,
  ];

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const px = minX + c;
      const py = minY + r;

      const upper = segmentProjection(px, py, shoulder, elbow);
      const lower = segmentProjection(px, py, elbow, wrist);
      const upperR = shoulderR + (elbowR - shoulderR) * upper.t;
      const lowerR = elbowR + (wristR - elbowR) * lower.t;

      const useUpper = upper.distance - upperR < lower.distance - lowerR;
      const bone = useUpper ? upper : lower;
      const radius = useUpper ? upperR : lowerR;

      if (hasSleeve) {
        const cuffBias = elbow[1] < shoulder[1] ? (px - cuff[0]) * -0.35 : 0;
        const sleeve = segmentProjection(px, py + cuffBias, shoulder, cuff);
        const sleeveR = shoulderR + 1.1 - sleeve.t * 0.2;
        if (sleeve.distance <= sleeveR) {
          grid[r][c] = 'B';
          continue;
        }
        if (sleeve.distance <= sleeveR + 0.95 && sleeve.t >= 0.12) {
          grid[r][c] = 'K';
          continue;
        }
      }

      if (bone.distance > radius + 0.95) continue;

      if (bone.distance <= radius) {
        const side = bone.sideX / Math.max(1, radius);
        if (near) {
          grid[r][c] = side > 0.55 ? 'd' : side > 0.14 ? 's' : 'S';
        } else {
          grid[r][c] = side > 0.45 ? 'd' : side > -0.12 ? 's' : 'S';
        }
      } else {
        if (!hand && !useUpper && bone.t > 0.85 && py < wrist[1] + 1) continue;
        grid[r][c] = 'K';
      }
    }
  }

  if (hand) {
    hand.rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        const tx = handLeft - minX + c;
        const ty = handTop - minY + r;
        if (ty >= 0 && ty < height && tx >= 0 && tx < width) grid[ty][tx] = ch;
      }
    });
  }

  return { x: minX, y: minY, rows: grid.map((row) => row.join('').replace(/\.+$/, '')) };
}

/**
 * Smooth transitional reclining torso & tilted curly head used for 'reach' and 'stretch'
 * leading directly into the pixel-exact PEAK_STRETCH_ROWS silhouette.
 */
function makeRecliningBody(recline: number): SpriteLayer {
  const minX = 212;
  const minY = 50;
  const maxX = 270;
  const maxY = 132;
  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  const grid = Array.from({ length: height }, () => Array<string>(width).fill('.'));
  const lerp = (a: number, b: number) => a + (b - a) * recline;

  const torsoPoly: Point[] = [
    [lerp(217, 218), 120],
    [lerp(217, 218), 107],
    [lerp(220, 222), 95],
    [lerp(221, 222), lerp(86, 83)],
    [lerp(227, 229), lerp(82, 79)],
    [lerp(236, 238), lerp(81, 79)],
    [lerp(244, 246), lerp(84, 86)],
    [lerp(256, 261), lerp(79, 77)],
    [lerp(259, 264), lerp(85, 83)],
    [lerp(250, 255), 98],
    [243, 129],
    [232, lerp(126, 129)],
  ];

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (pointInPoly(minX + c + 0.5, minY + r + 0.5, torsoPoly)) grid[r][c] = 'B';
    }
  }
  addOutline(grid);

  // Progressive lifted-shirt waist skin peek covering the upper green hip area during stretch.
  const hemLiftY = lerp(121, 118.5);
  for (let r = 0; r < height; r++) {
    const wy = minY + r;
    if (wy < 117 || wy > 129) continue;
    for (let c = 0; c < width; c++) {
      const wx = minX + c;
      if (grid[r][c] !== 'B') continue;
      if (wx > 239) continue;
      const hemY = hemLiftY + Math.max(0, wx - 220) * 0.3;
      const bottomY = 122 + Math.max(0, wx - 218) * 0.48;
      if (wy >= hemY && wy <= Math.min(128.5, bottomY)) {
        if (wy < hemY + 0.9) grid[r][c] = 'K';
        else if (wy < hemY + 1.8) grid[r][c] = 'd';
        else grid[r][c] = wx > 232 ? 'd' : wx > 226 ? 's' : 'S';
      }
    }
  }

  const collarCx = lerp(240, 245);
  const collarCy = lerp(85.5, 87);
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const wx = minX + c;
      const wy = minY + r;
      const curveY = collarCy - (wx - collarCx) * 0.12;
      const dx = (wx - collarCx) / 5.4;
      const dy = (wy - curveY) / 1.8;
      if (dx * dx + dy * dy <= 1 && wy >= curveY - 0.5) {
        grid[r][c] = wy > curveY + 0.7 ? 'c' : 'C';
      }
    }
  }

  const neckCx = lerp(239, 243);
  const neckCy = lerp(79, 80.5);
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const wx = minX + c;
      const wy = minY + r;
      const ndx = (wx - neckCx) / 3.8;
      const ndy = (wy - neckCy) / 6.2;
      const cdx = (wx - (neckCx - 2.3)) / 3.2;
      const cdy = (wy - (neckCy - 4.8)) / 4.8;
      if (ndx * ndx + ndy * ndy <= 1 || cdx * cdx + cdy * cdy <= 1) {
        grid[r][c] = wx > neckCx + 1.2 ? 'd' : wx > neckCx - 1.3 ? 's' : 'S';
      }
    }
  }

  const skinOutline: [number, number][] = [];
  for (let r = 1; r < height - 1; r++) {
    for (let c = 1; c < width - 1; c++) {
      if (grid[r][c] !== '.' && grid[r][c] !== 'B') continue;
      const nearSkin =
        grid[r - 1][c] === 'S' || grid[r - 1][c] === 's' || grid[r - 1][c] === 'd' ||
        grid[r + 1][c] === 'S' || grid[r + 1][c] === 's' || grid[r + 1][c] === 'd' ||
        grid[r][c - 1] === 'S' || grid[r][c - 1] === 's' || grid[r][c - 1] === 'd' ||
        grid[r][c + 1] === 'S' || grid[r][c + 1] === 's' || grid[r][c + 1] === 'd';
      if (nearSkin) skinOutline.push([r, c]);
    }
  }
  for (const [r, c] of skinOutline) grid[r][c] = 'K';

  const hairMask = Array.from({ length: height }, () => Array<boolean>(width).fill(false));
  const crownX = lerp(244, 249.5);
  const crownY = lerp(65, 67.5);
  const bunX = lerp(251, 258);
  const bunY = lerp(70, 72.5);
  const napeX = lerp(245, 250);
  const napeY = lerp(78, 80.5);

  for (let r = 1; r < height - 1; r++) {
    for (let c = 1; c < width - 1; c++) {
      const wx = minX + c;
      const wy = minY + r;
      const bump = (noise(wx * 0.45, wy * 0.45, 19) - 0.5) * 0.24;
      const inCrown = ((wx - crownX) / 11.2) ** 2 + ((wy - crownY) / 11.4) ** 2 <= 1 + bump;
      const inBun = ((wx - bunX) / 9.5) ** 2 + ((wy - bunY) / 9.6) ** 2 <= 1 + bump;
      const inNape = ((wx - napeX) / 6.4) ** 2 + ((wy - napeY) / 5.5) ** 2 <= 1 + bump * 0.6;
      if (inCrown || inBun || inNape) hairMask[r][c] = true;
    }
  }

  for (let r = 1; r < height - 1; r++) {
    for (let c = 1; c < width - 1; c++) {
      if (!hairMask[r][c]) continue;
      const wx = minX + c;
      const wy = minY + r;
      const edge = !hairMask[r - 1][c] || !hairMask[r + 1][c] || !hairMask[r][c - 1] || !hairMask[r][c + 1];
      if (edge) {
        grid[r][c] = 'K';
        continue;
      }
      const curl = noise(Math.floor(wx / 2), Math.floor(wy / 2), 7);
      const fine = noise(wx, wy, 31);
      const litBias = wy < crownY + 2 ? 0.06 : -0.05;
      if (curl + litBias > 0.78 && fine > 0.35) grid[r][c] = 'U';
      else if (curl + litBias > 0.46) grid[r][c] = 'T';
      else grid[r][c] = 'H';
    }
  }

  return { x: minX, y: minY, rows: grid.map((row) => row.join('').replace(/\.+$/, '')) };
}

export const STRETCH_POSES: Record<StretchPose, StretchPoseSprites> = {
  // Stage 1: Smooth lift off the keyboard cleanly in front of the desk.
  lift: {
    farArm: makeArm({
      shoulder: [230, 92],
      elbow: [216, 94],
      wrist: [208, 81],
      shoulderR: 3.4,
      elbowR: 3.1,
      wristR: 2.7,
      hasSleeve: false,
      near: false,
      hand: { rows: LIFT_HAND_RIGHT, anchorX: 6, anchorY: 10 },
    }),
    body: null,
    nearArm: makeArm({
      shoulder: [227, 96],
      elbow: [211, 103],
      wrist: [201, 87],
      shoulderR: 4.0,
      elbowR: 3.6,
      wristR: 3.05,
      hasSleeve: true,
      sleeveRatio: 0.44,
      near: true,
      hand: { rows: LIFT_HAND_LEFT, anchorX: 6, anchorY: 10 },
    }),
    claspedHands: null,
  },

  // Stage 2: Hands clasp above forehead height as torso begins reclining.
  // CLASPED_HANDS_EXACT at (232, 34) -> left wrist (236, 53), right wrist (258, 53).
  reach: {
    farArm: makeArm({
      shoulder: [255, 81],
      elbow: [260, 68],
      wrist: [258, 53],
      shoulderR: 3.8,
      elbowR: 3.55,
      wristR: 3.25,
      hasSleeve: false,
      near: false,
    }),
    body: makeRecliningBody(0.5),
    nearArm: makeArm({
      shoulder: [227, 85],
      elbow: [226, 70],
      wrist: [236, 53],
      shoulderR: 4.5,
      elbowR: 4.2,
      wristR: 3.6,
      hasSleeve: true,
      sleeveRatio: 0.2,
      near: true,
    }),
    claspedHands: {
      x: 232,
      y: 34,
      rows: CLASPED_HANDS_EXACT,
    },
  },

  // Stage 3: Pushing clasped hands higher overhead into the stretch arch.
  // CLASPED_HANDS_EXACT at (235, 27) -> left wrist (239, 46), right wrist (261, 46).
  stretch: {
    farArm: makeArm({
      shoulder: [258, 80],
      elbow: [262, 62],
      wrist: [261, 46],
      shoulderR: 3.9,
      elbowR: 3.65,
      wristR: 3.35,
      hasSleeve: false,
      near: false,
    }),
    body: makeRecliningBody(0.82),
    nearArm: makeArm({
      shoulder: [228, 83],
      elbow: [230, 63],
      wrist: [239, 46],
      shoulderR: 4.6,
      elbowR: 4.3,
      wristR: 3.7,
      hasSleeve: true,
      sleeveRatio: 0.18,
      near: true,
    }),
    claspedHands: {
      x: 235,
      y: 27,
      rows: CLASPED_HANDS_EXACT,
    },
  },

  // Stage 4: Pixel-exact clasped-hands overhead stretch matching the reference artwork 1:1.
  peak: {
    farArm: { x: 0, y: 0, rows: [] },
    body: { x: 215, y: 21, rows: PEAK_STRETCH_ROWS },
    nearArm: { x: 0, y: 0, rows: [] },
    claspedHands: null,
  },
};
