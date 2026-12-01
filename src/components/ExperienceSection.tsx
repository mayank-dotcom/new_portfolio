'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import NextImage from 'next/image';
import { motion } from 'framer-motion';
import OfficeRoomScene from './OfficeRoomScene';
import { LandscapePromptDialog, useIsPortraitPhone } from './LandscapeOrientation';

type Facing = 'down' | 'up' | 'left' | 'right';

// Exact 16:9 high-detail retro pixel resolution (800 x 450) matching reference proportions
const WORLD_W = 800;
const WORLD_H = 450;
const GRID_CELL = 8; // 100 x 56 collision/pathfinding grid for precise sidewalk & crosswalk navigation
const GCOLS = Math.ceil(WORLD_W / GRID_CELL); // 100
const GROWS = Math.ceil(WORLD_H / GRID_CELL); // 57

const WALK_BLOCKED = 0;
const WALK_SIDEWALK = 1; // Preferred by A*
const WALK_ROAD = 2;     // Crosswalks & streets

// Tiny 3x5 / 4x5 pixel bitmap glyphs for architectural building signs (CORP, TECH, OFFICE, HQ, FINANCE, BIZ)
const PIXEL_FONT: Record<string, string[]> = {
  A: ['0110', '1001', '1111', '1001', '1001'],
  B: ['1110', '1001', '1110', '1001', '1110'],
  C: ['0111', '1000', '1000', '1000', '0111'],
  D: ['1110', '1001', '1001', '1001', '1110'],
  E: ['1111', '1000', '1110', '1000', '1111'],
  F: ['1111', '1000', '1110', '1000', '1000'],
  G: ['0111', '1000', '1011', '1001', '0111'],
  H: ['1001', '1001', '1111', '1001', '1001'],
  I: ['111', '010', '010', '010', '111'],
  K: ['1001', '1010', '1100', '1010', '1001'],
  L: ['1000', '1000', '1000', '1000', '1111'],
  M: ['10001', '11011', '10101', '10001', '10001'],
  N: ['1001', '1101', '1011', '1001', '1001'],
  O: ['0110', '1001', '1001', '1001', '0110'],
  P: ['1110', '1001', '1110', '1000', '1000'],
  Q: ['0110', '1001', '1001', '1011', '0111'],
  R: ['1110', '1001', '1110', '1010', '1001'],
  S: ['0111', '1000', '0110', '0001', '1110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['1001', '1001', '1001', '1001', '0110'],
  V: ['10001', '10001', '10001', '01010', '00100'],
  X: ['1001', '1001', '0110', '1001', '1001'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['1111', '0001', '0110', '1000', '1111'],
};

// Ultra-crisp 3x4 micro-pixel font for secondary signboard lines ("TECHNOLOGIES", "SKYSHINE")
const MICRO_FONT: Record<string, string[]> = {
  C: ['011', '100', '100', '011'],
  E: ['111', '110', '100', '111'],
  G: ['011', '100', '101', '011'],
  H: ['101', '111', '101', '101'],
  I: ['1', '1', '1', '1'],
  K: ['101', '110', '110', '101'],
  L: ['100', '100', '100', '111'],
  N: ['101', '111', '111', '101'],
  O: ['010', '101', '101', '010'],
  S: ['011', '100', '010', '110'],
  T: ['111', '010', '010', '010'],
  Y: ['101', '101', '010', '010'],
};

function drawMicroPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  color = '#f0f7fc'
) {
  let totalW = 0;
  for (let i = 0; i < text.length; i++) {
    const g = MICRO_FONT[text[i]];
    totalW += (g ? g[0].length : 2) + (i < text.length - 1 ? 1 : 0);
  }
  let curX = Math.round(cx - totalW / 2);
  ctx.fillStyle = color;
  for (let i = 0; i < text.length; i++) {
    const g = MICRO_FONT[text[i]];
    if (!g) {
      curX += 3;
      continue;
    }
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < g[r].length; c++) {
        if (g[r][c] === '1') {
          ctx.fillRect(curX + c, y + r, 1, 1);
        }
      }
    }
    curX += g[0].length + 1;
  }
}

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function drawPixelSignText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  color = '#f4f7fa',
  scale = 1,
  letterGap = 1
) {
  let totalW = 0;
  for (let i = 0; i < text.length; i++) {
    const g = PIXEL_FONT[text[i]];
    totalW += (g ? g[0].length : 3) * scale + (i < text.length - 1 ? letterGap * scale : 0);
  }
  let curX = Math.round(cx - totalW / 2);
  ctx.fillStyle = color;
  for (let i = 0; i < text.length; i++) {
    const g = PIXEL_FONT[text[i]];
    if (!g) {
      curX += (3 + letterGap) * scale;
      continue;
    }
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < g[r].length; c++) {
        if (g[r][c] === '1') {
          ctx.fillRect(curX + c * scale, y + r * scale, scale, scale);
        }
      }
    }
    curX += (g[0].length + letterGap) * scale;
  }
}

// Bold 6x7 arcade pixel glyphs for the main CENTENNIAL INFOTECH facade signboard
const PIXEL_FONT_BOLD: Record<string, string[]> = {
  A: ['011110', '110011', '110011', '111111', '110011', '110011', '110011'],
  C: ['011110', '110011', '110000', '110000', '110000', '110011', '011110'],
  D: ['111100', '110011', '110011', '110011', '110011', '110011', '111100'],
  E: ['111111', '110000', '110000', '111110', '110000', '110000', '111111'],
  F: ['111111', '110000', '110000', '111110', '110000', '110000', '110000'],
  H: ['110011', '110011', '110011', '111111', '110011', '110011', '110011'],
  I: ['1111', '0110', '0110', '0110', '0110', '0110', '1111'],
  L: ['110000', '110000', '110000', '110000', '110000', '110000', '111111'],
  M: ['100001', '110011', '111111', '110011', '110011', '110011', '110011'],
  N: ['110011', '111011', '111111', '110111', '110011', '110011', '110011'],
  O: ['011110', '110011', '110011', '110011', '110011', '110011', '011110'],
  Q: ['011110', '110011', '110011', '110011', '110111', '110011', '011101'],
  R: ['111110', '110011', '110011', '111110', '110110', '110011', '110011'],
  T: ['111111', '001100', '001100', '001100', '001100', '001100', '001100'],
  U: ['110011', '110011', '110011', '110011', '110011', '110011', '011110'],
  '-': ['0000', '0000', '0000', '1111', '0000', '0000', '0000'],
};

function drawBoldPixelSignText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  topColor = '#edf5fc',
  bottomColor = '#cfe2f5',
  shadowColor = '#182b42'
) {
  const gap = 2;
  let totalW = 0;
  for (let i = 0; i < text.length; i++) {
    const g = PIXEL_FONT_BOLD[text[i]];
    totalW += (g ? g[0].length : 4) + (i < text.length - 1 ? gap : 0);
  }
  let curX = Math.round(cx - totalW / 2);
  for (let i = 0; i < text.length; i++) {
    const g = PIXEL_FONT_BOLD[text[i]];
    if (!g) {
      curX += 4 + gap;
      continue;
    }
    // 1px dark shadow behind glyph
    ctx.fillStyle = shadowColor;
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < g[r].length; c++) {
        if (g[r][c] === '1') {
          ctx.fillRect(curX + c + 1, y + r + 1, 1, 1);
          ctx.fillRect(curX + c, y + r + 1, 1, 1);
        }
      }
    }
    // Crisp 2-tone pixel face
    for (let r = 0; r < g.length; r++) {
      ctx.fillStyle = r < 5 ? topColor : bottomColor;
      for (let c = 0; c < g[r].length; c++) {
        if (g[r][c] === '1') {
          ctx.fillRect(curX + c, y + r, 1, 1);
        }
      }
    }
    curX += g[0].length + gap;
  }
}

interface AcFanPos {
  cx: number;
  cy: number;
}

interface TrafficCar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'bus-pink' | 'bus-mint' | 'car-blue' | 'car-white' | 'car-yellow' | 'van-white';
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
  isStopped?: boolean;
}

interface DoorSpot {
  x: number;
  y: number;
  label: string;
}

function getVehicleBox(v: TrafficCar): { hw: number; hh: number } {
  if (v.kind === 'bus-pink' || v.kind === 'bus-mint') {
    return { hw: 23, hh: 10 };
  }
  if (Math.abs(v.vx) > Math.abs(v.vy)) {
    return { hw: 13, hh: 8 };
  }
  if (v.kind === 'car-yellow' && v.vy < 0) {
    return { hw: 8.5, hh: 18 };
  }
  return { hw: 8.5, hh: 11 };
}

function drawPixelTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  seed: number,
  variant: 'green' | 'autumn' = 'green',
  treeImg?: HTMLImageElement | null
) {
  if (treeImg && treeImg.complete && treeImg.naturalWidth > 0) {
    const dw = Math.round(r * 2.3);
    const dh = Math.round((dw * 359) / 322);
    ctx.fillStyle = 'rgba(18, 22, 20, 0.28)';
    ctx.fillRect(
      Math.round(cx - dw * 0.34),
      Math.round(cy + r * 0.58),
      Math.round(dw * 0.68),
      Math.round(r * 0.42)
    );
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(
      treeImg,
      528,
      170,
      322,
      359,
      Math.round(cx - dw / 2),
      Math.round(cy - dh * 0.56),
      dw,
      dh
    );
    ctx.restore();
    return;
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 22, 20, 0.28)';
  ctx.fillRect(Math.round(cx - r * 0.85 + 2), Math.round(cy + r * 0.52), Math.round(r * 1.7), Math.round(r * 0.55));

  // Trunk peek
  ctx.fillStyle = '#241a14';
  ctx.fillRect(Math.round(cx - 3), Math.round(cy + r * 0.35), 6, Math.round(r * 0.5));
  ctx.fillStyle = '#6e492d';
  ctx.fillRect(Math.round(cx - 2), Math.round(cy + r * 0.35), 4, Math.round(r * 0.45));

  const lobes = [
    { dx: 0, dy: -r * 0.08, lr: r * 0.92 },
    { dx: -r * 0.44, dy: r * 0.16, lr: r * 0.68 },
    { dx: r * 0.44, dy: r * 0.18, lr: r * 0.66 },
    { dx: 0, dy: -r * 0.42, lr: r * 0.68 },
  ];

  // Crisp 1px #182218 outline
  ctx.fillStyle = '#192319';
  for (let py = Math.floor(cy - r * 1.2); py <= Math.ceil(cy + r * 0.95); py++) {
    for (let px = Math.floor(cx - r * 1.2); px <= Math.ceil(cx + r * 1.2); px++) {
      for (const l of lobes) {
        if (Math.hypot(px - (cx + l.dx), py - (cy + l.dy)) <= l.lr + 1.2) {
          ctx.fillRect(px, py, 1, 1);
          break;
        }
      }
    }
  }

  const pal =
    variant === 'autumn'
      ? ['#c4a84d', '#9e8536', '#7a6526', '#574719']
      : ['#8fd957', '#63ab3f', '#44802d', '#2c591f'];

  for (let py = Math.floor(cy - r * 1.15); py <= Math.ceil(cy + r * 0.9); py++) {
    for (let px = Math.floor(cx - r * 1.15); px <= Math.ceil(cx + r * 1.15); px++) {
      let inside = false;
      for (const l of lobes) {
        if (Math.hypot(px - (cx + l.dx), py - (cy + l.dy)) <= l.lr) {
          inside = true;
          break;
        }
      }
      if (!inside) continue;
      const dither = (hash2D(px + seed * 13, py) - 0.5) * 4.2;
      const light = (cx - px) * 0.35 + (cy - py) * 0.65 + dither;
      if (light > r * 0.34) ctx.fillStyle = pal[0];
      else if (light > -r * 0.04) ctx.fillStyle = pal[1];
      else if (light > -r * 0.4) ctx.fillStyle = pal[2];
      else ctx.fillStyle = pal[3];
      ctx.fillRect(px, py, 1, 1);
    }
  }
}

function drawDetailedOfficePlanter(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  pw: number,
  mounds: number,
  seed: number
) {
  // Ground shadow under cedar planter box
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(px + 1, py + 10, pw, 2);

  // Detailed cedar wood planter box (y = py + 3 .. py + 10)
  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(px, py + 3, pw, 7);
  // Dark soil recess behind top lip
  ctx.fillStyle = '#3b2619';
  ctx.fillRect(px + 1, py + 4, pw - 2, 1);
  // Warm top wood rim + front bevel
  ctx.fillStyle = '#c48a5c';
  ctx.fillRect(px + 1, py + 5, pw - 2, 1);
  ctx.fillStyle = '#99643d';
  ctx.fillRect(px + 1, py + 6, pw - 2, 2);
  ctx.fillStyle = '#75492b';
  ctx.fillRect(px + 1, py + 8, pw - 2, 1);
  // Subtle vertical wood corner posts & plank grain ticks
  ctx.fillStyle = '#633c22';
  ctx.fillRect(px + 2, py + 5, 1, 4);
  ctx.fillRect(px + pw - 3, py + 5, 1, 4);
  for (let gx = px + 6; gx < px + pw - 5; gx += 6) {
    ctx.fillStyle = '#ab7349';
    ctx.fillRect(gx, py + 6, 2, 1);
    ctx.fillStyle = '#825230';
    ctx.fillRect(gx + 2, py + 7, 2, 1);
  }

  // Organic sculpted pixel-art foliage mounds (pixel-by-pixel leaf cluster shading!)
  const innerW = pw - 4;
  const lobes: { cx: number; cy: number; rx: number; ry: number }[] = [];
  const span = innerW / mounds;
  for (let m = 0; m < mounds; m++) {
    const cx = px + 2 + span * (m + 0.5);
    const baseRx = span * 0.54;
    const baseRy = mounds === 2 ? 5.2 : 4.6;
    lobes.push({ cx, cy: py + 1.2, rx: baseRx, ry: baseRy });
    // Secondary sub-lobes for bumpy organic leaf silhouette
    lobes.push({ cx: cx - baseRx * 0.42, cy: py + 2.1, rx: baseRx * 0.58, ry: baseRy * 0.72 });
    lobes.push({ cx: cx + baseRx * 0.42, cy: py + 2.2, rx: baseRx * 0.56, ry: baseRy * 0.7 });
  }

  const yMin = Math.floor(py - 5);
  const yMax = Math.ceil(py + 5);
  const xMin = px;
  const xMax = px + pw - 1;

  const isInsideBush = (x: number, y: number, pad = 0): boolean => {
    if (y > py + 4.4) return false; // Tucks neatly inside planter box rim
    for (const l of lobes) {
      const dx = (x - l.cx) / (l.rx + pad);
      const dy = (y - l.cy) / (l.ry + pad);
      if (dx * dx + dy * dy <= 1) return true;
    }
    return false;
  };

  // 1px dark forest outline tracing the scalloped bush silhouette
  ctx.fillStyle = '#182414';
  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      if (isInsideBush(x, y, 0.85)) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // 5-tone pixel leaf cluster shading + dithered sunlit leaf tips
  const leafPal = ['#adf067', '#7ec944', '#559e32', '#377024', '#1f4719'];
  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      if (!isInsideBush(x, y, 0)) continue;
      // Find nearest primary mound center for 3D spherical lighting per bush mound
      let bestDist = Infinity;
      let localDx = 0;
      let localDy = 0;
      for (let m = 0; m < mounds; m++) {
        const l = lobes[m * 3];
        const d = Math.hypot((x - l.cx) / l.rx, (y - l.cy) / l.ry);
        if (d < bestDist) {
          bestDist = d;
          localDx = (x - l.cx) / l.rx;
          localDy = (y - l.cy) / l.ry;
        }
      }
      const n = hash2D(x * 1.7 + seed * 19, y * 2.3 + seed * 7);
      const leafBump = (n - 0.5) * 0.65;
      // Top-left sunlight + lower-rim occlusion right above cedar box
      const bottomShadow = y >= py + 3 ? -0.55 : 0;
      const shade = -localDy * 0.72 - localDx * 0.28 + bottomShadow + leafBump;
      let col = leafPal[2];
      if (shade > 0.56) col = leafPal[0];
      else if (shade > 0.2) col = leafPal[1];
      else if (shade > -0.18) col = leafPal[2];
      else if (shade > -0.5) col = leafPal[3];
      else col = leafPal[4];
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawBench(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x + 1, y + 7, 16, 2);
  ctx.fillStyle = '#22252a';
  ctx.fillRect(x, y, 16, 7);
  ctx.fillStyle = '#b87642';
  ctx.fillRect(x + 1, y + 1, 14, 2);
  ctx.fillStyle = '#965c2e';
  ctx.fillRect(x + 1, y + 4, 14, 2);
}

function drawDetailedFrontBench(ctx: CanvasRenderingContext2D, x: number, y: number, w = 24) {
  // Ground cast shadow under legs & seat
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x + 1, y + 11, w, 3);

  // Cast-iron legs extending cleanly onto pavers
  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(x + 1, y + 9, 3, 4);
  ctx.fillRect(x + w - 4, y + 9, 3, 4);
  ctx.fillStyle = '#5c6675';
  ctx.fillRect(x + 2, y + 10, 1, 2);
  ctx.fillRect(x + w - 3, y + 10, 1, 2);

  // Crisp outer silhouette frame (11px tall for clear backrest + slatted seat depth)
  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(x, y, w, 11);

  // Inner dark shadow backing behind wooden slats
  ctx.fillStyle = '#331c0f';
  ctx.fillRect(x + 2, y + 1, w - 4, 9);

  // Backrest Slat 1 (upper sunlit warm oak plank)
  ctx.fillStyle = '#d9995e';
  ctx.fillRect(x + 2, y + 1, w - 4, 2);
  ctx.fillStyle = '#ebba82';
  ctx.fillRect(x + 4, y + 1, w - 8, 1);
  // Backrest Slat 2 (lower shaded oak plank)
  ctx.fillStyle = '#b87640';
  ctx.fillRect(x + 2, y + 4, w - 4, 2);
  ctx.fillStyle = '#995c2c';
  ctx.fillRect(x + 2, y + 5, w - 4, 1);

  // Slatted Seat (protruding warm oak plank with rolled front lip)
  ctx.fillStyle = '#e0a269';
  ctx.fillRect(x + 2, y + 7, w - 4, 1);
  ctx.fillStyle = '#bd7a44';
  ctx.fillRect(x + 2, y + 8, w - 4, 1);
  ctx.fillStyle = '#854d23';
  ctx.fillRect(x + 2, y + 9, w - 4, 1);

  // Subtle wood grain streaks & iron support straps with rivets
  const strapL = x + 5;
  const strapR = x + w - 6;
  ctx.fillStyle = '#2b313a';
  ctx.fillRect(strapL, y + 1, 1, 9);
  ctx.fillRect(strapR, y + 1, 1, 9);
  ctx.fillStyle = '#6c7787';
  ctx.fillRect(strapL, y + 2, 1, 1);
  ctx.fillRect(strapR, y + 2, 1, 1);
  ctx.fillRect(strapL, y + 7, 1, 1);
  ctx.fillRect(strapR, y + 7, 1, 1);

  // Sculpted cast-iron side armrests flanking left & right ends
  ctx.fillStyle = '#2d333d';
  ctx.fillRect(x + 1, y + 1, 1, 9);
  ctx.fillRect(x + w - 2, y + 1, 1, 9);
  ctx.fillStyle = '#737f91';
  ctx.fillRect(x + 1, y + 2, 1, 4);
  ctx.fillRect(x + w - 2, y + 2, 1, 4);
}

function drawVendingMachine(ctx: CanvasRenderingContext2D, x: number, y: number, color: '#d6453d' | '#e08338') {
  const isRed = color === '#d6453d';
  const topCap = isRed ? '#f27268' : '#f7b25c';
  const sideShade = isRed ? '#9c2924' : '#a8591c';

  // Cast ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(x + 2, y + 20, 14, 3);
  // Crisp outer pixel silhouette + rubber feet
  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(x, y, 14, 21);
  ctx.fillRect(x + 1, y + 20, 3, 2);
  ctx.fillRect(x + 10, y + 20, 3, 2);
  // Painted metal cabinet body + sunlit top bevel & right depth shade
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, 12, 19);
  ctx.fillStyle = topCap;
  ctx.fillRect(x + 1, y + 1, 12, 2);
  ctx.fillStyle = sideShade;
  ctx.fillRect(x + 11, y + 2, 2, 18);
  ctx.fillRect(x + 1, y + 18, 12, 2);
  // Illuminated glass beverage display showcase
  ctx.fillStyle = '#252c36';
  ctx.fillRect(x + 2, y + 3, 8, 11);
  ctx.fillStyle = '#dff2fa';
  ctx.fillRect(x + 3, y + 4, 6, 9);
  // Fluorescent top display tube glow
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 3, y + 4, 6, 1);
  // 3 miniature shelf dividers
  ctx.fillStyle = '#7b8d99';
  ctx.fillRect(x + 3, y + 7, 6, 1);
  ctx.fillRect(x + 3, y + 10, 6, 1);
  // Row 1 drinks: green tea, cola red, sky soda
  ctx.fillStyle = '#57ba47';
  ctx.fillRect(x + 3, y + 5, 2, 2);
  ctx.fillStyle = '#e04640';
  ctx.fillRect(x + 5, y + 5, 2, 2);
  ctx.fillStyle = '#48a4de';
  ctx.fillRect(x + 7, y + 5, 2, 2);
  // Row 2 drinks: orange juice, milk white, lime soda
  ctx.fillStyle = '#f09436';
  ctx.fillRect(x + 3, y + 8, 2, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 5, y + 8, 2, 2);
  ctx.fillStyle = '#62c44d';
  ctx.fillRect(x + 7, y + 8, 2, 2);
  // Row 3 drinks: red can, golden coffee, blue bottle
  ctx.fillStyle = '#e04640';
  ctx.fillRect(x + 3, y + 11, 2, 2);
  ctx.fillStyle = '#e8be48';
  ctx.fillRect(x + 5, y + 11, 2, 2);
  ctx.fillStyle = '#48a4de';
  ctx.fillRect(x + 7, y + 11, 2, 2);
  // Coin slot & glowing status LEDs
  ctx.fillStyle = '#d4dde6';
  ctx.fillRect(x + 11, y + 4, 1, 2);
  ctx.fillStyle = '#76eb6a';
  ctx.fillRect(x + 11, y + 7, 1, 1);
  ctx.fillStyle = '#ffe375';
  ctx.fillRect(x + 11, y + 9, 1, 1);
  ctx.fillStyle = '#ff7878';
  ctx.fillRect(x + 11, y + 11, 1, 1);
  // Recessed dark bottom drink pickup chute with silver flap
  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(x + 2, y + 15, 8, 3);
  ctx.fillStyle = '#626d7a';
  ctx.fillRect(x + 3, y + 15, 6, 1);
}

interface ParkedSpriteCrop {
  img?: HTMLImageElement | null;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  w: number;
}

interface ParkedSprites {
  blueUp?: HTMLImageElement | null;
  greenUp?: HTMLImageElement | null;
  redUp?: HTMLImageElement | null;
  redLeft?: HTMLImageElement | null;
  whiteLeft?: HTMLImageElement | null;
  vanWhiteLeft?: HTMLImageElement | null;
  tree?: HTMLImageElement | null;
}

function drawParkedCarV(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  body: string,
  shade: string,
  sprite?: ParkedSpriteCrop
) {
  if (sprite?.img && sprite.img.complete && sprite.img.naturalWidth > 0) {
    const w = sprite.w;
    const h = Math.round((w * sprite.sh) / sprite.sw);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x + 2, y + 2, w - 1, h - 1);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite.img, sprite.sx, sprite.sy, sprite.sw, sprite.sh, x, y, w, h);
    ctx.restore();
    return;
  }

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x + 2, y + 2, 13, 21);
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(x + 1, y, 11, 21);
  ctx.fillRect(x, y + 2, 13, 17);
  ctx.fillStyle = shade;
  ctx.fillRect(x + 1, y + 1, 11, 19);
  ctx.fillStyle = body;
  ctx.fillRect(x + 2, y + 2, 9, 16);
  // Windshields
  ctx.fillStyle = '#2b3c4d';
  ctx.fillRect(x + 2, y + 4, 9, 4);
  ctx.fillRect(x + 2, y + 13, 9, 3);
  ctx.fillStyle = '#9ad4eb';
  ctx.fillRect(x + 3, y + 5, 3, 2);
}

function drawParkedCarH(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  body: string,
  shade: string,
  isVan = false,
  sprite?: ParkedSpriteCrop
) {
  if (sprite?.img && sprite.img.complete && sprite.img.naturalWidth > 0) {
    const w = sprite.w;
    const h = Math.round((w * sprite.sh) / sprite.sw);
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(x + 2, y + h - 3, w - 3, 3);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite.img, sprite.sx, sprite.sy, sprite.sw, sprite.sh, x, y, w, h);
    ctx.restore();
    return;
  }

  const w = isVan ? 27 : 24;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x + 2, y + 12, w, 3);
  ctx.fillStyle = '#1b1d22';
  ctx.fillRect(x + 1, y, w - 2, 14);
  ctx.fillRect(x, y + 2, w, 10);
  ctx.fillStyle = shade;
  ctx.fillRect(x + 1, y + 2, w - 2, 10);
  ctx.fillStyle = body;
  ctx.fillRect(x + 2, y + 1, w - 4, 10);
  ctx.fillStyle = '#2b3c4d';
  ctx.fillRect(x + 6, y + 2, w - 12, 8);
  ctx.fillStyle = body;
  ctx.fillRect(x + 9, y + 2, w - 17, 8);
  ctx.fillStyle = '#9ad4eb';
  ctx.fillRect(x + 7, y + 3, 1, 6);
}

interface TrafficSprites {
  busPink?: HTMLImageElement | null;
  busMint?: HTMLImageElement | null;
  blueCarDown?: HTMLImageElement | null;
  whiteCarUp?: HTMLImageElement | null;
  whiteCarDown?: HTMLImageElement | null;
  yellowCarRight?: HTMLImageElement | null;
  vanUp?: HTMLImageElement | null;
}

function drawTrafficVehicle(
  ctx: CanvasRenderingContext2D,
  car: TrafficCar,
  sprites?: TrafficSprites,
  clock = 0
) {
  const x = Math.round(car.x);
  const y = Math.round(car.y);
  const isShaking = Boolean(car.isStopped);
  // Gentle, slow engine-idle throb while stopped (for buses, cars, and vans)
  const shakeX = isShaking ? Math.sin(clock * 14) * 0.35 : 0;
  const shakeY = isShaking ? Math.sin(clock * 22) * 0.6 : 0;

  if (car.kind === 'bus-pink' || car.kind === 'bus-mint') {
    const activeSprite = car.kind === 'bus-mint' ? sprites?.busMint : sprites?.busPink;

    if (activeSprite && activeSprite.complete && activeSprite.naturalWidth > 0) {
      const w = 50;
      const h = Math.round((w * activeSprite.naturalHeight) / activeSprite.naturalWidth);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(Math.round(x - w / 2 + 3), Math.round(y + h / 2 - 4), w - 6, 4);

      if (isShaking) {
        const rearX = car.vx > 0 ? x - Math.round(w / 2) - 4 : x + Math.round(w / 2) + 2;
        const puffStep = Math.floor(clock * 4.5) % 3;
        ctx.fillStyle = '#d5dbe0';
        ctx.fillRect(rearX - Math.sign(car.vx || 1) * puffStep * 2, y + 4 - puffStep, 3, 2);
        ctx.fillStyle = '#9aa4ad';
        ctx.fillRect(rearX - Math.sign(car.vx || 1) * (puffStep * 2 + 2), y + 2 - puffStep, 2, 2);
      }

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(x + shakeX, y + shakeY);
      // bus.png and bus2.png face left by default; flip horizontally when driving right
      if (car.vx > 0) {
        ctx.scale(-1, 1);
      }
      ctx.drawImage(activeSprite, Math.round(-w / 2), Math.round(-h / 2), w, h);
      ctx.restore();
      return;
    }

    const main = car.kind === 'bus-pink' ? '#e8c4c8' : '#b8d9cf';
    const roof = '#f5f7f8';
    const stripe = car.kind === 'bus-pink' ? '#c97a86' : '#5ea391';
    const w = 44;
    const h = 16;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x - w / 2 + 2, y - h / 2 + 13, w, 4);
    ctx.fillStyle = '#1b1d22';
    ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = main;
    ctx.fillRect(x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2);
    ctx.fillStyle = roof;
    ctx.fillRect(x - w / 2 + 2, y - h / 2 + 1, w - 4, 5);
    ctx.fillStyle = stripe;
    ctx.fillRect(x - w / 2 + 1, y - h / 2 + 11, w - 2, 2);
    // Passenger windows
    ctx.fillStyle = '#2d4052';
    for (let wx = x - w / 2 + 3; wx < x + w / 2 - 5; wx += 6) {
      ctx.fillRect(wx, y - h / 2 + 6, 4, 4);
    }
    // Wheels
    ctx.fillStyle = '#181a1f';
    ctx.fillRect(x - w / 2 + 6, y - h / 2 + 14, 5, 3);
    ctx.fillRect(x + w / 2 - 11, y - h / 2 + 14, 5, 3);
    return;
  }

  if (Math.abs(car.vy) > Math.abs(car.vx)) {
    const customV =
      car.kind === 'car-blue' && car.vy > 0
        ? { img: sprites?.blueCarDown, sx: 30, sy: 69, sw: 79, sh: 104, w: 19 }
        : car.kind === 'van-white' && car.vy < 0
          ? { img: sprites?.whiteCarUp, sx: 4, sy: 10, sw: 84, sh: 116, w: 19 }
          : car.kind === 'car-white' && car.vy > 0
            ? { img: sprites?.whiteCarDown, sx: 0, sy: 16, sw: 97, sh: 128, w: 19 }
            : car.kind === 'car-yellow' && car.vy < 0
              ? { img: sprites?.vanUp, sx: 2, sy: 6, sw: 91, sh: 199, w: 19 }
              : null;

    if (customV?.img && customV.img.complete && customV.img.naturalWidth > 0) {
      const w = customV.w;
      const h = Math.round((w * customV.sh) / customV.sw);
      const dx = Math.round(x - w / 2);
      const dy = Math.round(y - h / 2);
      // Tight 1-2px right & bottom ground shadow matching drawParkedCarV (planted while chassis vibrates)
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(dx + 2, dy + 2, w - 1, h - 1);
      if (isShaking) {
        const rearY = car.vy > 0 ? dy - 2 : dy + h + 1;
        const puffStep = Math.floor(clock * 4.5) % 3;
        ctx.fillStyle = '#d5dbe0';
        ctx.fillRect(x - 2, rearY - Math.sign(car.vy || 1) * puffStep, 2, 2);
      }
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(customV.img, customV.sx, customV.sy, customV.sw, customV.sh, dx + shakeX, dy + shakeY, w, h);
      ctx.restore();
      return;
    }

    // Vertical moving car/van
    const isBusOrVan = car.kind === 'van-white';
    const w = 13;
    const h = isBusOrVan ? 24 : 19;
    const body =
      car.kind === 'car-blue'
        ? '#4d9bc4'
        : car.kind === 'car-yellow'
          ? '#e6b03c'
          : '#e8edf2';
    const shade =
      car.kind === 'car-blue'
        ? '#326f91'
        : car.kind === 'car-yellow'
          ? '#b8841f'
          : '#b8c2cc';
    drawParkedCarV(
      ctx,
      Math.round(x - Math.floor(w / 2) + shakeX),
      Math.round(y - Math.floor(h / 2) + shakeY),
      body,
      shade
    );
  } else {
    if (
      car.kind === 'car-yellow' &&
      car.vx > 0 &&
      sprites?.yellowCarRight &&
      sprites.yellowCarRight.complete &&
      sprites.yellowCarRight.naturalWidth > 0
    ) {
      const w = 28;
      const h = Math.round((w * 106) / 155);
      const dx = Math.round(x - w / 2);
      const dy = Math.round(y - h / 2);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(dx + 2, dy + h - 3, w - 4, 3);
      if (isShaking) {
        const rearX = dx - 3;
        const puffStep = Math.floor(clock * 4.5) % 3;
        ctx.fillStyle = '#d5dbe0';
        ctx.fillRect(rearX - puffStep * 2, y + 3 - puffStep, 2, 2);
      }
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprites.yellowCarRight, 41, 13, 155, 106, dx + shakeX, dy + shakeY, w, h);
      ctx.restore();
      return;
    }

    // Horizontal moving car/van
    const isVan = car.kind === 'van-white';
    const body =
      car.kind === 'car-yellow'
        ? '#e6b03c'
        : car.kind === 'car-blue'
          ? '#4d9bc4'
          : '#eef2f6';
    const shade =
      car.kind === 'car-yellow'
        ? '#b8841f'
        : car.kind === 'car-blue'
          ? '#326f91'
          : '#bac4cf';
    drawParkedCarH(ctx, Math.round(x - 11 + shakeX), Math.round(y - 6 + shakeY), body, shade, isVan);
  }
}

function drawStreetLamp(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 'left' | 'right') {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x - 1, y + 14, 5, 2);
  ctx.fillStyle = '#262a30';
  ctx.fillRect(x, y, 2, 15);
  const armX = dir === 'right' ? x : x - 5;
  ctx.fillRect(armX, y, 7, 2);
  const bulbX = dir === 'right' ? x + 5 : x - 5;
  ctx.fillStyle = '#ffe885';
  ctx.fillRect(bulbX, y + 2, 2, 2);
}

function drawTrafficLightPost(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#22262b';
  ctx.fillRect(x, y + 8, 2, 11);
  ctx.fillRect(x - 2, y, 6, 9);
  ctx.fillStyle = '#e04848';
  ctx.fillRect(x, y + 1, 2, 2);
  ctx.fillStyle = '#f2c94c';
  ctx.fillRect(x, y + 4, 2, 2);
  ctx.fillStyle = '#4cd964';
  ctx.fillRect(x, y + 7, 2, 1);
}

function drawBikeRack(ctx: CanvasRenderingContext2D, x: number, y: number, count = 3) {
  for (let i = 0; i < count; i++) {
    const bx = x + i * 7;
    ctx.fillStyle = '#24282e';
    ctx.fillRect(bx, y + 3, 5, 2);
    ctx.fillRect(bx + 1, y, 1, 7);
    ctx.fillRect(bx + 3, y + 1, 1, 6);
    ctx.fillStyle = '#6c7682';
    ctx.fillRect(bx + 1, y + 2, 3, 2);
  }
}

function buildCorporateCityScene(parkedSprites?: ParkedSprites) {
  const walkGrid = new Uint8Array(GCOLS * GROWS);
  walkGrid.fill(WALK_BLOCKED);

  const acFans: AcFanPos[] = [];
  const doors: DoorSpot[] = [];

  const markWalkRect = (px: number, py: number, pw: number, ph: number, val: number) => {
    const c0 = Math.max(0, Math.floor(px / GRID_CELL));
    const r0 = Math.max(0, Math.floor(py / GRID_CELL));
    const c1 = Math.min(GCOLS - 1, Math.floor((px + pw - 1) / GRID_CELL));
    const r1 = Math.min(GROWS - 1, Math.floor((py + ph - 1) / GRID_CELL));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        walkGrid[r * GCOLS + c] = val;
      }
    }
  };

  const off = document.createElement('canvas');
  off.width = WORLD_W;
  off.height = WORLD_H;
  const ctx = off.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // ==================== 1. BASE ASPHALT ROADS ====================
  ctx.fillStyle = '#585c63';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  for (let y = 0; y < WORLD_H; y += 3) {
    for (let x = 0; x < WORLD_W; x += 3) {
      const h = hash2D(x, y);
      if (h > 0.82) {
        ctx.fillStyle = '#61666e';
        ctx.fillRect(x, y, 2, 2);
      } else if (h < 0.14) {
        ctx.fillStyle = '#4e5259';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }

  // Subtle dark road wear / oil patches
  const patches = [
    [390, 224, 12, 8],
    [386, 308, 10, 7],
    [520, 162, 14, 6],
    [712, 240, 11, 8],
  ];
  ctx.fillStyle = '#484c52';
  for (const [px, py, pw, ph] of patches) {
    ctx.fillRect(px, py, pw, ph);
  }

  // Mark Main Roads walkable
  markWalkRect(0, 152, WORLD_W, 42, WALK_ROAD);    // Upper Horizontal Road
  markWalkRect(374, 0, 56, WORLD_H, WALK_ROAD);    // Center-Left Vertical Avenue
  markWalkRect(698, 0, 52, WORLD_H, WALK_ROAD);    // Right Vertical Avenue
  markWalkRect(430, 298, 370, 40, WALK_ROAD);      // Lower Horizontal Road (Center & East)
  markWalkRect(18, 298, 146, 40, WALK_ROAD);       // Lower-Left Horizontal Connector
  markWalkRect(18, 194, 44, 256, WALK_ROAD);       // Far-Left Vertical Street

  // Helper to draw raised stone-paver sidewalk island block
  const drawSidewalkIsland = (ix: number, iy: number, iw: number, ih: number) => {
    // Curb outer dark border
    ctx.fillStyle = '#2b2e33';
    ctx.fillRect(ix, iy, iw, ih);
    // Raised concrete curb bevel
    ctx.fillStyle = '#dedad0';
    ctx.fillRect(ix + 1, iy + 1, iw - 2, ih - 2);
    ctx.fillStyle = '#9c988e';
    ctx.fillRect(ix + 1, iy + ih - 3, iw - 2, 2);
    // Warm beige stone paver grid
    ctx.fillStyle = '#ccc5b8';
    ctx.fillRect(ix + 3, iy + 3, iw - 6, ih - 6);
    ctx.fillStyle = '#b5aea0';
    for (let gx = ix + 3; gx < ix + iw - 3; gx += 8) {
      ctx.fillRect(gx, iy + 3, 1, ih - 6);
    }
    for (let gy = iy + 3; gy < iy + ih - 3; gy += 8) {
      ctx.fillRect(ix + 3, gy, iw - 6, 1);
    }
    markWalkRect(ix + 2, iy + 2, iw - 4, ih - 4, WALK_SIDEWALK);
  };

  const drawGrassLawn = (lx: number, ly: number, lw: number, lh: number) => {
    ctx.fillStyle = '#33422b';
    ctx.fillRect(lx - 1, ly - 1, lw + 2, lh + 2);
    ctx.fillStyle = '#65a644';
    ctx.fillRect(lx, ly, lw, lh);
    for (let py = ly; py < ly + lh; py += 3) {
      for (let px = lx; px < lx + lw; px += 3) {
        const h = hash2D(px, py);
        if (h > 0.74) {
          ctx.fillStyle = '#7ac255';
          ctx.fillRect(px, py, 2, 2);
        } else if (h < 0.2) {
          ctx.fillStyle = '#4e8a32';
          ctx.fillRect(px, py, 2, 2);
        }
      }
    }
  };

  // ==================== 2. SIX CITY ISLANDS & BUILDINGS ====================

  // --- ISLAND 1 (Top-Left: Park + CORP HQ, x=0..374, y=0..152) ---
  drawSidewalkIsland(-4, -4, 378, 156);
  // Park Grass (x=0..360, y=0..136)
  drawGrassLawn(0, 0, 360, 136);
  // Park sandy walking trail + flower bed (walkable park path!)
  ctx.fillStyle = '#d9ac77';
  ctx.fillRect(10, 70, 74, 44);
  ctx.fillRect(36, 114, 24, 24);
  ctx.fillRect(84, 96, 44, 18);
  markWalkRect(12, 108, 110, 30, WALK_SIDEWALK);
  // Enhanced Rectangular Cobblestone-Bordered Flower Garden Bed (x=17..71, y=77..105)
  {
    const gx = 17, gy = 77, gw = 54, gh = 28;
    // Soft ground shadow onto sandy park trail
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(gx + 2, gy + gh, gw - 1, 3);
    ctx.fillRect(gx + gw, gy + 2, 2, gh - 1);

    // Crisp outer pixel border
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(gx, gy, gw, gh);

    // Detailed cobblestone/brick raised curb wall (3px top/sides, 5px raised front wall)
    ctx.fillStyle = '#a89685';
    ctx.fillRect(gx + 1, gy + 1, gw - 2, gh - 2);
    // Sunlit top curb stone blocks
    for (let sx = gx + 1; sx < gx + gw - 2; sx += 5) {
      const bw = Math.min(4, gx + gw - 1 - sx);
      ctx.fillStyle = (sx / 5) % 2 === 0 ? '#c4b3a3' : '#b3a190';
      ctx.fillRect(sx, gy + 1, bw, 2);
      ctx.fillStyle = '#6b5c4e';
      ctx.fillRect(sx + bw, gy + 1, 1, 2);
    }
    // Raised 3D front stone wall along bottom (y = gy + gh - 5 .. gy + gh - 1)
    ctx.fillStyle = '#877667';
    ctx.fillRect(gx + 1, gy + gh - 5, gw - 2, 4);
    for (let sx = gx + 1; sx < gx + gw - 2; sx += 6) {
      const bw = Math.min(5, gx + gw - 1 - sx);
      ctx.fillStyle = (sx / 6) % 2 === 0 ? '#a18f7f' : '#918070';
      ctx.fillRect(sx, gy + gh - 5, bw, 2);
      ctx.fillStyle = '#6e5e50';
      ctx.fillRect(sx, gy + gh - 3, bw, 2);
      ctx.fillStyle = '#4a3e34';
      ctx.fillRect(sx + bw, gy + gh - 5, 1, 4);
    }
    // Side stone borders
    ctx.fillStyle = '#998878';
    ctx.fillRect(gx + 1, gy + 3, 2, gh - 8);
    ctx.fillRect(gx + gw - 3, gy + 3, 2, gh - 8);

    // Recessed dark mulch soil bed
    ctx.fillStyle = '#332216';
    ctx.fillRect(gx + 3, gy + 3, gw - 6, gh - 8);
    ctx.fillStyle = '#523825';
    ctx.fillRect(gx + 4, gy + 4, gw - 8, gh - 10);

    // Lush sculpted multi-tone green foliage bed filling the garden
    const gardenLeafPal = ['#93de54', '#63b03b', '#3e7a29', '#244d1a'];
    for (let py = gy + 3; py <= gy + gh - 6; py++) {
      for (let px = gx + 3; px <= gx + gw - 4; px++) {
        const edgeDist = Math.min(px - (gx + 3), gx + gw - 4 - px, py - (gy + 3), gy + gh - 6 - py);
        const n = hash2D(px * 2.1, py * 2.7);
        if (edgeDist === 0 && n < 0.42) continue; // Let dark soil peek organically around rim
        const wave = Math.sin(px * 0.45) * 0.25 + Math.cos(py * 0.55) * 0.2 + (n - 0.5) * 0.7;
        ctx.fillStyle =
          wave > 0.32
            ? gardenLeafPal[0]
            : wave > -0.02
              ? gardenLeafPal[1]
              : wave > -0.32
                ? gardenLeafPal[2]
                : gardenLeafPal[3];
        ctx.fillRect(px, py, 1, 1);
      }
    }

    // Layered multi-tone 3x3 pixel flower florets (dark petals + bright cross petals + glowing center!)
    const drawGardenFloret = (fx: number, fy: number, dark: string, light: string, core: string) => {
      ctx.fillStyle = dark;
      ctx.fillRect(fx - 1, fy - 1, 3, 3);
      ctx.fillStyle = light;
      ctx.fillRect(fx, fy - 1, 1, 3);
      ctx.fillRect(fx - 1, fy, 3, 1);
      ctx.fillStyle = core;
      ctx.fillRect(fx, fy, 1, 1);
    };

    const parkBedBlooms: [number, number, string, string, string][] = [
      [24, 83, '#c74878', '#ff99c2', '#fff3ad'], // Rose-pink
      [30, 82, '#834cc4', '#d4a6ff', '#ffffff'], // Lavender
      [37, 84, '#d67a1e', '#ffd24d', '#fff8d6'], // Marigold
      [44, 82, '#9cb3cc', '#ffffff', '#f5cf42'], // White daisy
      [51, 84, '#b83535', '#ff7a70', '#ffe875'], // Poppy red
      [58, 82, '#c74878', '#ffa3ca', '#fff3ad'], // Pink
      [64, 84, '#834cc4', '#d9b0ff', '#ffffff'], // Lavender
      [23, 89, '#d67a1e', '#ffd659', '#fff8d6'], // Golden marigold
      [29, 91, '#9cb3cc', '#ffffff', '#f5cf42'], // White daisy
      [35, 89, '#b83535', '#ff8075', '#ffe875'], // Coral red
      [41, 91, '#834cc4', '#d4a6ff', '#fff5c2'], // Violet
      [48, 89, '#c74878', '#ff99c2', '#ffffff'], // Rose
      [55, 91, '#d67a1e', '#ffd24d', '#fff8d6'], // Marigold
      [62, 90, '#9cb3cc', '#ffffff', '#f5cf42'], // White daisy
      [26, 96, '#834cc4', '#d9b0ff', '#fff5c2'], // Lower lavender
      [34, 96, '#c74878', '#ffa3ca', '#fff3ad'], // Lower pink
      [43, 96, '#d67a1e', '#ffd659', '#ffffff'], // Lower marigold
      [52, 96, '#9cb3cc', '#ffffff', '#f5cf42'], // Lower daisy
      [60, 96, '#b83535', '#ff7a70', '#ffe875'], // Lower coral
    ];
    for (const [fx, fy, d, l, c] of parkBedBlooms) {
      drawGardenFloret(fx, fy, d, l, c);
    }
  }
  markWalkRect(16, 76, 56, 30, WALK_BLOCKED);
  // Wooden picket fence along front of park
  for (let fx = 4; fx < 140; fx += 5) {
    if (fx >= 36 && fx <= 58) continue; // Park gate opening!
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(fx, 127, 4, 9);
    ctx.fillStyle = '#c99762';
    ctx.fillRect(fx + 1, 128, 2, 7);
  }
  ctx.fillStyle = '#8f6238';
  ctx.fillRect(4, 130, 32, 2);
  ctx.fillRect(60, 130, 80, 2);
  markWalkRect(0, 0, 142, 126, WALK_BLOCKED);
  drawBench(ctx, 44, 44);

  // CENTENNIAL INFOTECH Glass Curtain-Wall Headquarters (procedural crisp pixel art, x=144..326, y=4..132)
  {
    const bx = 144, by = 4, bw = 182, bh = 128, roofH = 52;
    // Soft ground shadow onto pavers
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(bx + 3, by + bh, bw - 2, 5);

    // Crisp outer silhouette outline
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by, bw, bh);

    // --- 1. Parapet Roof & Metallic Cornice ---
    // Top & side parapet walls
    ctx.fillStyle = '#c5ced8';
    ctx.fillRect(bx + 1, by + 1, bw - 2, roofH);
    ctx.fillStyle = '#e5ebf2';
    ctx.fillRect(bx + 1, by + 1, bw - 2, 2); // Top sunlit rim
    ctx.fillRect(bx + 1, by + 1, 2, roofH - 8); // Left rim highlight
    ctx.fillStyle = '#9aa5b2';
    ctx.fillRect(bx + bw - 3, by + 2, 2, roofH - 9); // Right rim shade

    // Recessed roof deck
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + 5, by + 4, bw - 10, roofH - 12);
    ctx.fillStyle = '#7e8692';
    ctx.fillRect(bx + 6, by + 5, bw - 12, roofH - 14);
    // Inner parapet cast shadows on deck
    ctx.fillStyle = '#68707c';
    ctx.fillRect(bx + 6, by + 5, bw - 12, 3);
    ctx.fillStyle = '#6f7784';
    ctx.fillRect(bx + 6, by + 8, 3, roofH - 17);

    // Segmented metallic HVAC pipework helper
    const drawDuct = (px: number, py: number, pw: number, ph: number, vertical: boolean) => {
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(px, py, pw, ph);
      ctx.fillStyle = '#8b95a3';
      ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2);
      ctx.fillStyle = '#b6c0cc';
      if (vertical) {
        ctx.fillRect(px + 1, py + 1, 1, ph - 2);
        ctx.fillStyle = '#4e5663';
        for (let ry = py + 2; ry < py + ph - 1; ry += 3) ctx.fillRect(px + 1, ry, pw - 2, 1);
      } else {
        ctx.fillRect(px + 1, py + 1, pw - 2, 1);
        ctx.fillStyle = '#4e5663';
        for (let rx = px + 2; rx < px + pw - 1; rx += 3) ctx.fillRect(rx, py + 1, 1, ph - 2);
      }
    };

    // Exact HVAC pipe routing connecting the 3 rooftop AC units into the central signage shaft
    drawDuct(bx + 9, by + 13, 4, 24, true);   // Left vertical riser
    drawDuct(bx + 9, by + 13, 8, 4, false);   // Into upper-left AC
    drawDuct(bx + 9, by + 33, 8, 4, false);   // Into lower-left AC
    drawDuct(bx + 30, by + 13, 12, 4, false); // Bridge between upper-left & upper-right AC
    drawDuct(bx + 30, by + 33, 21, 4, false); // Lower-left AC right run
    drawDuct(bx + 47, by + 20, 4, 17, true);  // Up into bottom of upper-right AC
    drawDuct(bx + 56, by + 13, 17, 4, false); // Exit right from upper-right AC
    drawDuct(bx + 69, by + 13, 4, 28, true);  // Down behind CENTENNIAL INFOTECH sign

    // Detailed rooftop AC units (with front louver panels & live spinning fans!)
    const drawDetailedAc = (ax: number, ay: number) => {
      ctx.fillStyle = '#5e6570';
      ctx.fillRect(ax + 2, ay + 2, 18, 16);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax, ay, 18, 16);
      // Top deck housing
      ctx.fillStyle = '#d4dce4';
      ctx.fillRect(ax + 1, ay + 1, 16, 10);
      ctx.fillStyle = '#eef3f7';
      ctx.fillRect(ax + 1, ay + 1, 16, 1);
      // Dark front louver fascia
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax + 1, ay + 11, 16, 1);
      ctx.fillStyle = '#9ea8b3';
      ctx.fillRect(ax + 1, ay + 12, 16, 3);
      // Tiny green-grey vent grille & control gauges on front face
      ctx.fillStyle = '#3f4c49';
      ctx.fillRect(ax + 2, ay + 12, 4, 2);
      ctx.fillRect(ax + 10, ay + 12, 6, 2);
      ctx.fillStyle = '#758782';
      ctx.fillRect(ax + 3, ay + 13, 1, 1);
      ctx.fillRect(ax + 11, ay + 13, 1, 1);
      ctx.fillRect(ax + 13, ay + 13, 1, 1);
      ctx.fillRect(ax + 15, ay + 13, 1, 1);
      // Recessed dark circular fan grille
      ctx.fillStyle = '#252b33';
      ctx.fillRect(ax + 4, ay + 2, 10, 8);
      ctx.fillStyle = '#1a1f26';
      ctx.fillRect(ax + 5, ay + 3, 8, 6);
      acFans.push({ cx: ax + 9, cy: ay + 6 });
    };

    drawDetailedAc(bx + 14, by + 6);
    drawDetailedAc(bx + 14, by + 23);
    drawDetailedAc(bx + 40, by + 6);

    // Recessed Aluminum-Framed Skylight (upper right-center)
    {
      const sx = bx + 108, sy = by + 15, sw = 22, sh = 16;
      ctx.fillStyle = '#5e6570';
      ctx.fillRect(sx + 2, sy + 2, sw, sh);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = '#dde5ed';
      ctx.fillRect(sx + 1, sy + 1, sw - 2, sh - 2);
      ctx.fillStyle = '#9aa5b2';
      ctx.fillRect(sx + 1, sy + sh - 3, sw - 2, 2);
      ctx.fillRect(sx + sw - 3, sy + 2, 2, sh - 3);
      ctx.fillStyle = '#24303d';
      ctx.fillRect(sx + 3, sy + 3, sw - 6, sh - 6);
      ctx.fillStyle = '#70bce3';
      ctx.fillRect(sx + 4, sy + 4, sw - 8, sh - 8);
      // Diagonal sky reflections inside skylight
      ctx.fillStyle = '#c2ecfc';
      for (let i = 0; i < 8; i++) {
        if (sx + 5 + i < sx + sw - 5) ctx.fillRect(sx + 5 + i, sy + 11 - i, 2, 1);
        if (sx + 10 + i < sx + sw - 4) ctx.fillRect(sx + 10 + i, sy + 11 - i, 1, 1);
      }
    }

    // Wooden Barrel Water Tower on Steel Legs (top-right roof corner, peeking to top edge)
    {
      const wx = bx + bw - 35, wy = by + 1;
      // Roof shadow under tower legs
      ctx.fillStyle = '#5b626d';
      ctx.fillRect(wx + 2, wy + 34, 22, 5);
      // 4 steel support legs + horizontal tie beam
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(wx + 2, wy + 24, 4, 15);
      ctx.fillRect(wx + 19, wy + 24, 4, 15);
      ctx.fillRect(wx + 9, wy + 24, 3, 13);
      ctx.fillRect(wx + 13, wy + 24, 3, 13);
      ctx.fillRect(wx + 4, wy + 29, 17, 3);
      ctx.fillStyle = '#78828f';
      ctx.fillRect(wx + 3, wy + 25, 2, 13);
      ctx.fillRect(wx + 20, wy + 25, 2, 13);
      ctx.fillRect(wx + 10, wy + 25, 1, 11);
      ctx.fillRect(wx + 14, wy + 25, 1, 11);
      ctx.fillRect(wx + 5, wy + 30, 15, 1);
      // Rounded cylindrical wooden tank
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(wx + 2, wy + 8, 21, 18);
      ctx.fillRect(wx + 4, wy + 26, 17, 1);
      ctx.fillStyle = '#8f5b3c';
      ctx.fillRect(wx + 3, wy + 9, 19, 16);
      ctx.fillStyle = '#ab724e';
      ctx.fillRect(wx + 5, wy + 9, 8, 16);
      ctx.fillStyle = '#6b4129';
      ctx.fillRect(wx + 18, wy + 9, 4, 16);
      // Horizontal iron barrel hoops
      ctx.fillStyle = '#3b2519';
      ctx.fillRect(wx + 3, wy + 13, 19, 1);
      ctx.fillRect(wx + 3, wy + 18, 19, 1);
      ctx.fillRect(wx + 3, wy + 23, 19, 1);
      // Conical shingled roof cap
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(wx + 8, wy, 9, 2);
      ctx.fillRect(wx + 4, wy + 2, 17, 2);
      ctx.fillRect(wx + 1, wy + 4, 23, 5);
      ctx.fillRect(wx + 3, wy + 9, 19, 1);
      ctx.fillStyle = '#946d55';
      ctx.fillRect(wx + 8, wy + 1, 9, 1);
      ctx.fillRect(wx + 5, wy + 2, 15, 2);
      ctx.fillRect(wx + 2, wy + 4, 21, 4);
      ctx.fillStyle = '#b0876c';
      ctx.fillRect(wx + 6, wy + 2, 6, 6);
      ctx.fillStyle = '#704f3b';
      ctx.fillRect(wx + 16, wy + 3, 7, 5);
    }

    // Front Roof Cornice Band (y = by + 44..by + 53)
    const cy0 = by + roofH - 8;
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, cy0, bw, 1);
    ctx.fillStyle = '#e5ebf2';
    ctx.fillRect(bx + 1, cy0 + 1, bw - 2, 2);
    ctx.fillStyle = '#c4cdd6';
    ctx.fillRect(bx + 1, cy0 + 3, bw - 2, 3);
    ctx.fillStyle = '#9aa5b2';
    ctx.fillRect(bx + 1, cy0 + 6, bw - 2, 2);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, cy0 + 8, bw, 1);

    // --- 2. 12-Column x 3-Row Glossy Blue Glass Curtain Wall ---
    const wy = by + roofH + 1;
    const wh = bh - roofH - 2;
    // Left & right structural concrete/steel pilasters
    ctx.fillStyle = '#b5bfc9';
    ctx.fillRect(bx + 1, wy, 5, wh);
    ctx.fillRect(bx + bw - 6, wy, 5, wh);
    ctx.fillStyle = '#dce3eb';
    ctx.fillRect(bx + 1, wy, 2, wh);
    ctx.fillRect(bx + bw - 6, wy, 2, wh);
    ctx.fillStyle = '#85909c';
    ctx.fillRect(bx + 5, wy, 1, wh);
    ctx.fillRect(bx + bw - 2, wy, 1, wh);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + 6, wy, 1, wh);
    ctx.fillRect(bx + bw - 7, wy, 1, wh);

    // Glass wall (12 cols x 3 rows inside 168px x 74px)
    const gx0 = bx + 7;
    const gw = bw - 14; // 168px = 12 * 14px
    const gh = wh;      // 74px
    const rowHeights = [24, 24, 26];
    const rowColors = ['#5da5d1', '#549ac7', '#4b8fbd'];
    const sheenColors = ['#8ecbf0', '#83c1e8', '#78b7e0'];
    const rowTopY = [wy, wy + 24, wy + 48];

    for (let r = 0; r < 3; r++) {
      const ry = rowTopY[r];
      const rh = rowHeights[r];
      ctx.fillStyle = rowColors[r];
      ctx.fillRect(gx0, ry, gw, rh);
      // Subtle top shadow under cornice / horizontal mullion
      ctx.fillStyle = '#3b749c';
      ctx.fillRect(gx0, ry, gw, 2);
      // Crisp diagonal glossy reflection streaks sweeping bottom-left to top-right
      for (let col = 0; col < 12; col++) {
        const px0 = gx0 + col * 14;
        for (let s = 2; s < rh - 1; s++) {
          const sx1 = px0 + rh - s - 12;
          ctx.fillStyle = sheenColors[r];
          for (let k = 0; k < 4; k++) {
            const rx = sx1 + k;
            if (rx >= px0 + 1 && rx < px0 + 13) {
              ctx.fillRect(rx, ry + s, 1, 1);
            }
          }
          const sx2 = sx1 + 6;
          if (sx2 >= px0 + 1 && sx2 < px0 + 13) {
            ctx.fillStyle = '#a9dff7';
            ctx.fillRect(sx2, ry + s, 1, 1);
          }
        }
      }
    }

    // Crisp vertical & horizontal glass mullions
    ctx.fillStyle = '#1c2633';
    for (let col = 1; col < 12; col++) {
      ctx.fillRect(gx0 + col * 14, wy, 1, gh);
    }
    ctx.fillRect(gx0, wy + 24, gw, 1);
    ctx.fillRect(gx0, wy + 48, gw, 1);
    ctx.fillStyle = '#364f66';
    ctx.fillRect(gx0, wy + 25, gw, 1);
    ctx.fillRect(gx0, wy + 49, gw, 1);

    // --- 3. Large Two-Line CENTENNIAL INFOTECH Signboard ---
    {
      const sw = 92, sh = 30;
      const sx = bx + Math.round((bw - sw) / 2);
      const sy = by + 37;
      // Drop shadow onto the glass curtain wall
      ctx.fillStyle = 'rgba(18, 28, 40, 0.38)';
      ctx.fillRect(sx + 2, sy + sh, sw - 2, 3);
      // Outer crisp dark border
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sx, sy, sw, sh);
      // Beveled silver-grey metallic signboard frame
      ctx.fillStyle = '#dbe2ea';
      ctx.fillRect(sx + 1, sy + 1, sw - 2, sh - 2);
      ctx.fillStyle = '#9aa5b3';
      ctx.fillRect(sx + 1, sy + sh - 3, sw - 2, 2);
      ctx.fillRect(sx + sw - 3, sy + 2, 2, sh - 3);
      // Inner recessed dark lip
      ctx.fillStyle = '#1f334a';
      ctx.fillRect(sx + 3, sy + 3, sw - 6, sh - 6);
      // Corporate blue faceplate with subtle top sheen
      ctx.fillStyle = '#3b6a9e';
      ctx.fillRect(sx + 4, sy + 4, sw - 8, sh - 8);
      ctx.fillStyle = '#4c7fb8';
      ctx.fillRect(sx + 4, sy + 4, sw - 8, 2);
      ctx.fillStyle = '#2f5887';
      ctx.fillRect(sx + 4, sy + sh - 6, sw - 8, 2);

      drawBoldPixelSignText(ctx, 'CENTENNIAL', sx + sw / 2, sy + 6);
      drawBoldPixelSignText(ctx, 'INFOTECH', sx + sw / 2, sy + 17);
    }

    // --- 4. Curved Semicircular Glass Revolving Door Canopy ---
    {
      const dx = bx + 71, dy = by + bh - 26, dw = 40, dh = 28;
      // Ground shadow under curved entrance
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(dx + 3, dy + dh - 2, dw - 6, 4);

      // Semicircular stepped canopy profile (flat top edge, curved front lip)
      const curveRowInset = (row: number) => {
        if (row <= 3) return 0;
        if (row <= 5) return 1;
        if (row === 6) return 2;
        if (row === 7) return 4;
        if (row === 8) return 6;
        if (row === 9) return 9;
        return 13;
      };

      // Curved glass drum & open shadowed entryway floor beneath canopy
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(dx, dy + 4, dw, dh - 8);
      ctx.fillRect(dx + 2, dy + dh - 4, dw - 4, 2);
      ctx.fillRect(dx + 5, dy + dh - 2, dw - 10, 2);

      // Dark shadowed interior vestibule floor
      ctx.fillStyle = '#5a616b';
      ctx.fillRect(dx + 12, dy + 10, dw - 24, dh - 11);
      ctx.fillStyle = '#434952';
      ctx.fillRect(dx + 14, dy + 10, dw - 28, 7);

      // Left & right curved glass drum side panels
      ctx.fillStyle = '#79bee3';
      ctx.fillRect(dx + 2, dy + 8, 9, dh - 12);
      ctx.fillRect(dx + dw - 11, dy + 8, 9, dh - 12);
      ctx.fillStyle = '#b6e6fc';
      ctx.fillRect(dx + 4, dy + 10, 2, dh - 15);
      ctx.fillRect(dx + dw - 9, dy + 10, 2, dh - 15);
      // Aluminum curved drum frames
      ctx.fillStyle = '#b4bfc9';
      ctx.fillRect(dx + 1, dy + 8, 1, dh - 12);
      ctx.fillRect(dx + 11, dy + 10, 1, dh - 12);
      ctx.fillRect(dx + dw - 12, dy + 10, 1, dh - 12);
      ctx.fillRect(dx + dw - 2, dy + 8, 1, dh - 12);
      // Inner revolving glass door baffles & central pivot post
      ctx.fillStyle = '#5a9ec7';
      ctx.fillRect(dx + 13, dy + 11, 5, dh - 14);
      ctx.fillRect(dx + dw - 18, dy + 11, 5, dh - 14);
      ctx.fillStyle = '#1e2733';
      ctx.fillRect(dx + 19, dy + 10, 2, dh - 13);
      ctx.fillRect(dx + 12, dy + 10, 1, dh - 11);
      ctx.fillRect(dx + dw - 13, dy + 10, 1, dh - 11);

      // Draw curved metallic canopy roof on top (flat top, bowed front lip)
      for (let r = 0; r <= 10; r++) {
        const inset = curveRowInset(r);
        ctx.fillStyle = '#1b1e24';
        ctx.fillRect(dx + inset, dy + r, dw - inset * 2, 1);
      }
      for (let r = 1; r <= 8; r++) {
        const inset = curveRowInset(r) + 1;
        ctx.fillStyle = r <= 5 ? '#dde4ec' : r <= 7 ? '#bfc9d4' : '#96a1ad';
        ctx.fillRect(dx + inset, dy + r, dw - inset * 2, 1);
      }
      // Subtle specular highlight across curved canopy crown
      ctx.fillStyle = '#f0f5fa';
      ctx.fillRect(dx + 3, dy + 2, dw - 6, 2);
    }

    // --- 5. Left & Right Detailed Double-Mound Cedar Bush Planters + Green-Topped Recycle Bin ---
    drawDetailedOfficePlanter(ctx, bx + 23, by + bh - 8, 34, 2, 11);
    drawDetailedOfficePlanter(ctx, bx + bw - 57, by + bh - 8, 34, 2, 23);

    // Small green-topped recycling bin right beside the revolving door
    {
      const rx = bx + 115, ry = by + bh - 8;
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(rx, ry, 6, 10);
      ctx.fillStyle = '#66bf52';
      ctx.fillRect(rx + 1, ry + 1, 4, 3);
      ctx.fillStyle = '#a4ed8a';
      ctx.fillRect(rx + 2, ry + 1, 2, 1);
      ctx.fillStyle = '#59626e';
      ctx.fillRect(rx + 1, ry + 5, 4, 4);
      ctx.fillStyle = '#858f9c';
      ctx.fillRect(rx + 1, ry + 5, 1, 4);
    }

    markWalkRect(bx - 2, by - 2, bw + 4, bh + 4, WALK_BLOCKED);
    doors.push({ x: bx + 91, y: by + bh + 8, label: 'CENTENNIAL INFOTECH' });
  }

  // --- ISLAND 2 (Top-Center: SKYSHINE TECHNOLOGIES Solar Campus + Fountain Plaza, x=430..698, y=0..152) ---
  drawSidewalkIsland(430, -4, 268, 156);
  // Top green lawns flanking the building behind the iron picket fences (right lawn holds public/tree.png!)
  drawGrassLawn(446, 0, 236, 44);
  markWalkRect(452, 0, 228, 44, WALK_BLOCKED);

  // Iron picket fence segments flanking the SkyShine campus
  const drawIronFence = (fx0: number, fx1: number, fy: number) => {
    ctx.fillStyle = '#252a30';
    ctx.fillRect(fx0, fy, fx1 - fx0, 2);
    ctx.fillRect(fx0, fy + 6, fx1 - fx0, 2);
    for (let fx = fx0; fx < fx1; fx += 3) {
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(fx, fy - 1, 2, 10);
      ctx.fillStyle = '#9aa4b0';
      ctx.fillRect(fx, fy, 1, 8);
    }
  };
  drawIronFence(448, 466, 36);
  drawIronFence(654, 684, 36);

  // Sunny paved stone courtyard plaza under the right wing (walkable around fountain!)
  ctx.fillStyle = '#ccc5b8';
  ctx.fillRect(556, 94, 112, 46);
  ctx.fillStyle = '#b5aea0';
  for (let px = 556; px < 668; px += 8) ctx.fillRect(px, 94, 1, 46);
  for (let py = 94; py < 140; py += 8) ctx.fillRect(556, py, 112, 1);
  // Subtle cast shadow along left edge of courtyard from the taller left wing
  ctx.fillStyle = 'rgba(28, 32, 38, 0.14)';
  ctx.fillRect(556, 96, 5, 36);
  markWalkRect(558, 96, 108, 46, WALK_SIDEWALK);

  // SKYSHINE TECHNOLOGIES L-Shaped Solar Building (procedural crisp pixel art)
  {
    const bx = 466, by = 4;
    const leftW = 90, leftH = 128;   // x = 466..556, y = 4..132
    const rightW = 98, rightH = 92;  // x = 556..654, y = 4..96
    const roofHLeft = 46;            // y = 4..50 (2 rows of paired solar panels)
    const roofHRight = 25;           // y = 4..29 (1 row of paired solar panels + water tower)

    // Building ground drop shadows
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(bx + 3, by + leftH, leftW - 2, 4);
    ctx.fillRect(bx + leftW, by + rightH, rightW + 2, 4);
    ctx.fillRect(bx + leftW + rightW, by + 6, 4, rightH - 2);

    // Outer L-shaped silhouette border
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by, leftW + rightW, rightH);
    ctx.fillRect(bx, by, leftW, leftH);

    // --- 1. Stepped L-Shaped Parapet Roof ---
    // Parapet metallic frame
    ctx.fillStyle = '#c5ced8';
    ctx.fillRect(bx + 1, by + 1, leftW + rightW - 2, roofHRight - 1);
    ctx.fillRect(bx + 1, by + 1, leftW - 1, roofHLeft - 1);
    ctx.fillStyle = '#e5ebf2';
    ctx.fillRect(bx + 1, by + 1, leftW + rightW - 2, 2);
    ctx.fillRect(bx + 1, by + 1, 2, roofHLeft - 6);
    ctx.fillStyle = '#9aa5b2';
    ctx.fillRect(bx + leftW + rightW - 3, by + 2, 2, roofHRight - 6);

    // Recessed dark slate roof deck (L-shaped)
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + 5, by + 4, leftW + rightW - 10, roofHRight - 8);
    ctx.fillRect(bx + 5, by + 4, leftW - 10, roofHLeft - 10);
    ctx.fillStyle = '#7e8692';
    ctx.fillRect(bx + 6, by + 5, leftW + rightW - 12, roofHRight - 10);
    ctx.fillRect(bx + 6, by + 5, leftW - 12, roofHLeft - 12);
    // Inner top & left roof shadow
    ctx.fillStyle = '#68707c';
    ctx.fillRect(bx + 6, by + 5, leftW + rightW - 12, 2);
    ctx.fillRect(bx + 6, by + 7, 2, roofHLeft - 14);

    // Continuous L-stepped beveled front cornice
    // Left roof front cornice (y = by + 41..by + 47)
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + roofHLeft - 6, leftW, 1);
    ctx.fillStyle = '#e6ecf2';
    ctx.fillRect(bx + 1, by + roofHLeft - 5, leftW - 2, 2);
    ctx.fillStyle = '#c2ccd6';
    ctx.fillRect(bx + 1, by + roofHLeft - 3, leftW - 2, 2);
    ctx.fillStyle = '#9aa5b2';
    ctx.fillRect(bx + 1, by + roofHLeft - 1, leftW - 2, 1);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + roofHLeft, leftW, 1);

    // Vertical cornice return stepping up at x = bx + leftW - 5..bx + leftW
    ctx.fillStyle = '#c5ced8';
    ctx.fillRect(bx + leftW - 5, by + roofHRight - 5, 5, roofHLeft - roofHRight + 4);
    ctx.fillStyle = '#e6ecf2';
    ctx.fillRect(bx + leftW - 4, by + roofHRight - 4, 2, roofHLeft - roofHRight + 2);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + leftW - 1, by + roofHRight, 1, roofHLeft - roofHRight + 1);

    // Right roof front cornice (y = by + 20..by + 26)
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + leftW - 4, by + roofHRight - 5, rightW + 4, 1);
    ctx.fillStyle = '#e6ecf2';
    ctx.fillRect(bx + leftW - 4, by + roofHRight - 4, rightW + 3, 2);
    ctx.fillStyle = '#c2ccd6';
    ctx.fillRect(bx + leftW - 4, by + roofHRight - 2, rightW + 3, 2);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + leftW - 1, by + roofHRight, rightW + 1, 1);

    // Twin paired solar panel array helper (2 solar frames side-by-side with steel mounting feet)
    const drawSolarPair = (px: number, py: number) => {
      for (let i = 0; i < 2; i++) {
        const sx = px + i * 14;
        // Steel mounting feet + shadow
        ctx.fillStyle = '#58606b';
        ctx.fillRect(sx + 1, py + 13, 13, 3);
        ctx.fillStyle = '#242930';
        ctx.fillRect(sx + 2, py + 12, 2, 3);
        ctx.fillRect(sx + 9, py + 12, 2, 3);
        // Panel frame + blue solar cell grid
        ctx.fillStyle = '#1b1e24';
        ctx.fillRect(sx, py, 13, 13);
        ctx.fillStyle = '#d4dde6';
        ctx.fillRect(sx + 1, py + 1, 11, 11);
        ctx.fillStyle = '#2d4b82';
        ctx.fillRect(sx + 2, py + 2, 9, 9);
        // Fine crystalline solar cell grid lines
        ctx.fillStyle = '#5e82bf';
        ctx.fillRect(sx + 5, py + 2, 1, 9);
        ctx.fillRect(sx + 8, py + 2, 1, 9);
        ctx.fillRect(sx + 2, py + 5, 9, 1);
        ctx.fillRect(sx + 2, py + 8, 9, 1);
        // Subtle sky glare pixel
        ctx.fillStyle = '#8cb0e6';
        ctx.fillRect(sx + 3, py + 3, 2, 2);
      }
    };

    // 4 paired solar arrays on left deep roof (2x2) + 1 paired solar array on right roof
    drawSolarPair(bx + 10, by + 6);
    drawSolarPair(bx + 46, by + 6);
    drawSolarPair(bx + 10, by + 23);
    drawSolarPair(bx + 46, by + 23);
    drawSolarPair(bx + 98, by + 6);

    // Wooden Barrel Water Tower on right roof corner (peeking slightly above parapet)
    {
      const wx = bx + leftW + rightW - 30, wy = by - 2;
      ctx.fillStyle = '#58606b';
      ctx.fillRect(wx + 2, wy + 22, 18, 3);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(wx + 2, wy + 15, 3, 10);
      ctx.fillRect(wx + 16, wy + 15, 3, 10);
      ctx.fillRect(wx + 9, wy + 15, 3, 9);
      ctx.fillRect(wx + 3, wy + 19, 15, 2);
      ctx.fillStyle = '#78828f';
      ctx.fillRect(wx + 3, wy + 16, 1, 8);
      ctx.fillRect(wx + 17, wy + 16, 1, 8);
      ctx.fillRect(wx + 10, wy + 16, 1, 7);
      // Wooden barrel
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(wx + 2, wy + 5, 17, 12);
      ctx.fillStyle = '#8f5b3c';
      ctx.fillRect(wx + 3, wy + 6, 15, 10);
      ctx.fillStyle = '#ab724e';
      ctx.fillRect(wx + 5, wy + 6, 6, 10);
      ctx.fillStyle = '#3b2519';
      ctx.fillRect(wx + 3, wy + 9, 15, 1);
      ctx.fillRect(wx + 3, wy + 13, 15, 1);
      // Conical cap
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(wx + 6, wy, 9, 2);
      ctx.fillRect(wx + 3, wy + 2, 15, 2);
      ctx.fillRect(wx + 1, wy + 4, 19, 3);
      ctx.fillStyle = '#9c735a';
      ctx.fillRect(wx + 4, wy + 2, 13, 3);
      ctx.fillStyle = '#b58b70';
      ctx.fillRect(wx + 5, wy + 2, 5, 3);
    }

    // Crisp inset blue glass window helper
    const drawCampusWindow = (wx: number, wy: number, ww: number, wh: number) => {
      // Lower stone sill shadow
      ctx.fillStyle = '#8295a8';
      ctx.fillRect(wx, wy + wh, ww, 2);
      // Crisp dark outline
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(wx, wy, ww, wh);
      // Recessed metallic inner bezel
      ctx.fillStyle = '#40566b';
      ctx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
      // Bright sky-blue glass pane
      ctx.fillStyle = '#62a9d4';
      ctx.fillRect(wx + 1, wy + 2, ww - 2, wh - 3);
      // Diagonal sky reflection gloss
      ctx.fillStyle = '#9fd8f5';
      ctx.fillRect(wx + 2, wy + 3, Math.max(3, Math.floor(ww * 0.45)), 3);
      ctx.fillRect(wx + 3, wy + 6, Math.max(2, Math.floor(ww * 0.3)), 2);
      ctx.fillStyle = '#cbeeff';
      ctx.fillRect(wx + 2, wy + 3, 2, 2);
    };

    // Detailed cedar planter with scalloped 5-tone pixel foliage helper
    const drawCampusPlanter = (px: number, py: number, pw: number, seed = 31) => {
      drawDetailedOfficePlanter(ctx, px, py, pw, 3, seed);
    };

    // --- 2. Left Deep Wing Facade (x = 466..556, y = 51..132) ---
    ctx.fillStyle = '#aac0d4';
    ctx.fillRect(bx + 1, by + roofHLeft + 1, leftW - 2, leftH - roofHLeft - 2);
    // Subtle top shadow under roof overhang & right edge shade
    ctx.fillStyle = '#8ea5ba';
    ctx.fillRect(bx + 1, by + roofHLeft + 1, leftW - 2, 2);
    ctx.fillRect(bx + leftW - 3, by + roofHLeft + 1, 2, leftH - roofHLeft - 2);

    // 3 full rows x 5 columns of blue glass windows
    const leftWinX = [bx + 6, bx + 22, bx + 38, bx + 54, bx + 70];
    for (let row = 0; row < 3; row++) {
      const wy = by + 52 + row * 17;
      for (let col = 0; col < 5; col++) {
        drawCampusWindow(leftWinX[col], wy, 13, 11);
      }
    }
    // 4th row: two wider ground-floor windows flanking the left entrance
    drawCampusWindow(bx + 6, by + 104, 17, 11);
    drawCampusWindow(bx + 67, by + 104, 17, 11);

    // Left Wing Entrance + Green "SKYSHINE / TECHNOLOGIES" Sign Canopy
    {
      const ex = bx + 27, ey = by + 100, ew = 36;
      // Double glass door frame
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ex + 4, ey + 11, 28, 21);
      ctx.fillStyle = '#c4ced8';
      ctx.fillRect(ex + 5, ey + 12, 26, 19);
      ctx.fillStyle = '#243547';
      ctx.fillRect(ex + 7, ey + 13, 22, 18);
      ctx.fillStyle = '#6cb6de';
      ctx.fillRect(ex + 8, ey + 14, 9, 16);
      ctx.fillRect(ex + 19, ey + 14, 9, 16);
      ctx.fillStyle = '#a8dff7';
      ctx.fillRect(ex + 9, ey + 15, 3, 6);
      ctx.fillRect(ex + 20, ey + 15, 3, 6);
      // Twin door handles
      ctx.fillStyle = '#eef5fa';
      ctx.fillRect(ex + 15, ey + 21, 1, 3);
      ctx.fillRect(ex + 20, ey + 21, 1, 3);

      // Redesigned Sleek Emerald-Green SKYSHINE TECH entrance board (46x16, airy padding & crisp 1px trim)
      const ax = ex - 5, ay = ey - 2, aw = ew + 10, ah = 16;
      const aMidX = ax + aw / 2;
      // Soft drop shadow onto double doors
      ctx.fillStyle = 'rgba(14, 24, 18, 0.34)';
      ctx.fillRect(ax + 1, ay + ah, aw - 2, 2);
      // Crisp 1px outer frame
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax, ay, aw, ah);
      // Sleek bright mint-silver top highlight & deep forest-emerald faceplate
      ctx.fillStyle = '#2d6344';
      ctx.fillRect(ax + 1, ay + 1, aw - 2, ah - 2);
      ctx.fillStyle = '#a6dbb8';
      ctx.fillRect(ax + 1, ay + 1, aw - 2, 1);
      ctx.fillStyle = '#3f825b';
      ctx.fillRect(ax + 1, ay + 2, aw - 2, 2);
      ctx.fillStyle = '#1d452e';
      ctx.fillRect(ax + 1, ay + ah - 2, aw - 2, 1);
      // Tiny mint-gold corner rivets
      ctx.fillStyle = '#d4f59e';
      ctx.fillRect(ax + 2, ay + 2, 1, 1);
      ctx.fillRect(ax + aw - 3, ay + 2, 1, 1);
      ctx.fillRect(ax + 2, ay + ah - 3, 1, 1);
      ctx.fillRect(ax + aw - 3, ay + ah - 3, 1, 1);
      // Line 1: Crisp cream-lime SKYSHINE with shadow & clean top margin
      drawMicroPixelText(ctx, 'SKYSHINE', aMidX + 1, ay + 4, '#142e1f');
      drawMicroPixelText(ctx, 'SKYSHINE', aMidX, ay + 3, '#ebffc7');
      // Line 2: Balanced "— TECH —" with 2px breathing room & zero bottom collision
      ctx.fillStyle = '#8ad4a5';
      ctx.fillRect(aMidX - 15, ay + 10, 5, 1);
      ctx.fillRect(aMidX + 10, ay + 10, 5, 1);
      drawMicroPixelText(ctx, 'TECH', aMidX + 1, ay + 10, '#142e1f');
      drawMicroPixelText(ctx, 'TECH', aMidX, ay + 9, '#dcf7e6');
    }
    drawCampusPlanter(bx + 2, by + leftH - 8, 26, 31);
    drawCampusPlanter(bx + leftW - 28, by + leftH - 8, 26, 37);

    // --- 3. Right Upper Wing Facade (x = 556..654, y = 30..96) ---
    const rx0 = bx + leftW; // 556
    ctx.fillStyle = '#a4bace';
    ctx.fillRect(rx0, by + roofHRight + 1, rightW - 1, rightH - roofHRight - 2);
    // Top cornice shadow + diagonal cast shadow on left edge from deeper left wing
    ctx.fillStyle = '#899fb5';
    ctx.fillRect(rx0, by + roofHRight + 1, rightW - 1, 2);
    ctx.fillRect(rx0, by + roofHRight + 1, 5, rightH - roofHRight - 2);

    // Row 1: Two flanking windows + Redesigned Sleek Architectural "SKYSHINE / TECHNOLOGIES" Signboard!
    drawCampusWindow(rx0 + 4, by + 30, 12, 11);
    drawCampusWindow(rx0 + rightW - 16, by + 30, 12, 11);
    {
      const sw = 60, sh = 22;
      const sx = rx0 + Math.round((rightW - sw) / 2);
      const sy = by + 23;
      const midX = sx + sw / 2;
      // Soft drop shadow onto blue-grey facade
      ctx.fillStyle = 'rgba(20, 28, 38, 0.34)';
      ctx.fillRect(sx + 1, sy + sh, sw - 1, 2);
      // Outer crisp dark border
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sx, sy, sw, sh);
      // Beveled metallic silver outer frame
      ctx.fillStyle = '#dfe6ee';
      ctx.fillRect(sx + 1, sy + 1, sw - 2, sh - 2);
      ctx.fillStyle = '#8f9ba8';
      ctx.fillRect(sx + 1, sy + sh - 2, sw - 2, 1);
      // Inner dark slate recess
      ctx.fillStyle = '#1d262e';
      ctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 4);
      // Deep charcoal-teal architectural faceplate with subtle sheen
      ctx.fillStyle = '#2f3f4c';
      ctx.fillRect(sx + 3, sy + 3, sw - 6, sh - 6);
      ctx.fillStyle = '#3f5363';
      ctx.fillRect(sx + 3, sy + 3, sw - 6, 2);
      ctx.fillStyle = '#24323d';
      ctx.fillRect(sx + 3, sy + sh - 5, sw - 6, 2);
      // Tiny lime-mint corner architectural rivets
      ctx.fillStyle = '#bce884';
      ctx.fillRect(sx + 4, sy + 4, 1, 1);
      ctx.fillRect(sx + sw - 5, sy + 4, 1, 1);
      ctx.fillRect(sx + 4, sy + sh - 5, 1, 1);
      ctx.fillRect(sx + sw - 5, sy + sh - 5, 1, 1);

      // Line 1: Crisp bright lime-yellow "SKYSHINE" flanked by subtle accent bars
      ctx.fillStyle = '#141d24';
      ctx.fillRect(sx + 5, sy + 8, 4, 1);
      ctx.fillRect(sx + sw - 9, sy + 8, 4, 1);
      ctx.fillStyle = '#9ad459';
      ctx.fillRect(sx + 5, sy + 7, 4, 1);
      ctx.fillRect(sx + sw - 9, sy + 7, 4, 1);
      drawPixelSignText(ctx, 'SKYSHINE', midX + 1, sy + 6, '#141d24', 1, 1);
      drawPixelSignText(ctx, 'SKYSHINE', midX, sy + 5, '#e2fa9e', 1, 1);

      // Line 2: Cleanly padded ice-white "TECHNOLOGIES" with 2px breathing room above & below
      drawMicroPixelText(ctx, 'TECHNOLOGIES', midX + 1, sy + 14, '#141d24');
      drawMicroPixelText(ctx, 'TECHNOLOGIES', midX, sy + 13, '#eef7eb');
    }

    // Row 2: 5 evenly spaced blue glass windows
    for (let col = 0; col < 5; col++) {
      drawCampusWindow(rx0 + 6 + col * 18, by + 49, 14, 11);
    }

    // Row 3: Two wider flanking windows + Redesigned Blue "SKYSHINE TECH" Courtyard Entrance
    drawCampusWindow(rx0 + 6, by + 68, 17, 12);
    drawCampusWindow(rx0 + rightW - 23, by + 68, 17, 12);
    {
      const ex = rx0 + 33, ey = by + 64, ew = 32;
      // Double glass courtyard doors
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ex + 3, ey + 11, 26, 21);
      ctx.fillStyle = '#c4ced8';
      ctx.fillRect(ex + 4, ey + 12, 24, 19);
      ctx.fillStyle = '#243547';
      ctx.fillRect(ex + 6, ey + 13, 20, 18);
      ctx.fillStyle = '#6cb6de';
      ctx.fillRect(ex + 7, ey + 14, 8, 16);
      ctx.fillRect(ex + 17, ey + 14, 8, 16);
      ctx.fillStyle = '#a8dff7';
      ctx.fillRect(ex + 8, ey + 15, 3, 6);
      ctx.fillRect(ex + 18, ey + 15, 3, 6);
      ctx.fillStyle = '#eef5fa';
      ctx.fillRect(ex + 13, ey + 21, 1, 3);
      ctx.fillRect(ex + 18, ey + 21, 1, 3);

      // Redesigned Sleek Corporate-Blue SKYSHINE TECH canopy plaque (44x16)
      const cx = ex - 6, cy = ey - 2, cw = ew + 12, ch = 16;
      const cMidX = cx + cw / 2;
      ctx.fillStyle = 'rgba(14, 20, 30, 0.34)';
      ctx.fillRect(cx + 1, cy + ch, cw - 2, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.fillStyle = '#305b8a';
      ctx.fillRect(cx + 1, cy + 1, cw - 2, ch - 2);
      ctx.fillStyle = '#b4d0eb';
      ctx.fillRect(cx + 1, cy + 1, cw - 2, 1);
      ctx.fillStyle = '#4376ad';
      ctx.fillRect(cx + 1, cy + 2, cw - 2, 2);
      ctx.fillStyle = '#1f3f63';
      ctx.fillRect(cx + 1, cy + ch - 2, cw - 2, 1);
      ctx.fillStyle = '#cfe6ff';
      ctx.fillRect(cx + 2, cy + 2, 1, 1);
      ctx.fillRect(cx + cw - 3, cy + 2, 1, 1);
      ctx.fillRect(cx + 2, cy + ch - 3, 1, 1);
      ctx.fillRect(cx + cw - 3, cy + ch - 3, 1, 1);
      drawMicroPixelText(ctx, 'SKYSHINE', cMidX + 1, cy + 4, '#15283d');
      drawMicroPixelText(ctx, 'SKYSHINE', cMidX, cy + 3, '#f0f7ff');
      ctx.fillStyle = '#8cc2f2';
      ctx.fillRect(cMidX - 15, cy + 10, 5, 1);
      ctx.fillRect(cMidX + 10, cy + 10, 5, 1);
      drawMicroPixelText(ctx, 'TECH', cMidX + 1, cy + 10, '#15283d');
      drawMicroPixelText(ctx, 'TECH', cMidX, cy + 9, '#d1e9ff');
    }
    drawCampusPlanter(rx0 + 3, by + rightH - 8, 28, 43);
    drawCampusPlanter(rx0 + rightW - 31, by + rightH - 8, 28, 53);

    // --- 4. Tiered Circular Stone Fountain at (606, 118) + Side-Facing Wooden Benches ---
    {
      const fx = 606, fy = 118;
      // Soft ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(fx - 13, fy + 8, 26, 5);
      // Rounded octagonal stone basin outer rim
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(fx - 10, fy - 12, 20, 24);
      ctx.fillRect(fx - 13, fy - 9, 26, 18);
      ctx.fillRect(fx - 15, fy - 5, 30, 10);
      // Lower beveled stone wall + sunlit upper coping
      ctx.fillStyle = '#9aa3af';
      ctx.fillRect(fx - 9, fy - 10, 18, 21);
      ctx.fillRect(fx - 12, fy - 7, 24, 15);
      ctx.fillRect(fx - 14, fy - 4, 28, 8);
      ctx.fillStyle = '#dfe5ec';
      ctx.fillRect(fx - 9, fy - 11, 18, 18);
      ctx.fillRect(fx - 12, fy - 8, 24, 12);
      ctx.fillRect(fx - 14, fy - 4, 28, 5);
      // Bright turquoise water pool
      ctx.fillStyle = '#3899c4';
      ctx.fillRect(fx - 8, fy - 9, 16, 15);
      ctx.fillRect(fx - 11, fy - 6, 22, 9);
      ctx.fillStyle = '#5ac5eb';
      ctx.fillRect(fx - 7, fy - 8, 14, 13);
      ctx.fillRect(fx - 10, fy - 5, 20, 7);
      // Subtle shimmering water ripple arcs
      ctx.fillStyle = '#9ce8ff';
      ctx.fillRect(fx - 8, fy - 2, 3, 1);
      ctx.fillRect(fx + 5, fy - 1, 3, 1);
      ctx.fillRect(fx - 4, fy + 3, 8, 1);
      // Central tiered stone column + upper water bowl
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(fx - 4, fy - 11, 8, 13);
      ctx.fillRect(fx - 6, fy - 14, 12, 7);
      ctx.fillStyle = '#aeb8c4';
      ctx.fillRect(fx - 3, fy - 10, 6, 11);
      ctx.fillStyle = '#dce3eb';
      ctx.fillRect(fx - 5, fy - 13, 10, 5);
      ctx.fillStyle = '#6bd4fa';
      ctx.fillRect(fx - 4, fy - 13, 8, 3);
      ctx.fillStyle = '#e8fbff';
      ctx.fillRect(fx - 2, fy - 12, 4, 2);
    }

    // Two detailed 3/4-view wooden + cast-iron park benches flanking the fountain
    const drawSideBench = (sx: number, sy: number, faceRight: boolean) => {
      // Soft ground contact shadow under bench & legs
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(sx + 1, sy + 14, 10, 3);
      ctx.fillRect(sx + (faceRight ? 2 : 0), sy + 2, 9, 13);

      // Cast-iron legs peeking down onto the courtyard pavers
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sx + 1, sy + 13, 3, 4);
      ctx.fillRect(sx + 6, sy + 13, 3, 4);
      ctx.fillStyle = '#4e5663';
      ctx.fillRect(sx + 2, sy + 14, 1, 2);
      ctx.fillRect(sx + 7, sy + 14, 1, 2);

      // Outer crisp dark silhouette (backrest taller by 2px at top than seat!)
      ctx.fillStyle = '#1b1e24';
      if (faceRight) {
        ctx.fillRect(sx, sy, 5, 15);     // Backrest silhouette on left
        ctx.fillRect(sx + 4, sy + 2, 6, 13); // Seat silhouette extending right
      } else {
        ctx.fillRect(sx + 5, sy, 5, 15); // Backrest silhouette on right
        ctx.fillRect(sx, sy + 2, 6, 13); // Seat silhouette extending left
      }

      // Cast-iron end-frames & armrests (top & bottom ends)
      const armX = faceRight ? sx + 1 : sx + 1;
      ctx.fillStyle = '#3b424d';
      ctx.fillRect(armX, sy + 2, 8, 2);
      ctx.fillRect(armX, sy + 12, 8, 2);
      ctx.fillStyle = '#6c7685';
      ctx.fillRect(armX + 1, sy + 2, 6, 1);
      ctx.fillRect(armX + 1, sy + 12, 6, 1);

      if (faceRight) {
        // Tall slanted wooden backrest on left (2 vertical wood slats + sunlit top bevel)
        ctx.fillStyle = '#c98850';
        ctx.fillRect(sx + 1, sy + 1, 1, 13);
        ctx.fillStyle = '#9c5d30';
        ctx.fillRect(sx + 2, sy + 1, 1, 13);
        ctx.fillStyle = '#6b3c1b';
        ctx.fillRect(sx + 3, sy + 2, 1, 12); // Inner shadow crease between backrest & seat
        // Subtle wood grain notches on backrest
        ctx.fillStyle = '#df9f67';
        ctx.fillRect(sx + 1, sy + 3, 1, 3);
        ctx.fillRect(sx + 1, sy + 9, 1, 2);

        // Wooden slatted seat extending right toward fountain
        ctx.fillStyle = '#d99a62';
        ctx.fillRect(sx + 4, sy + 4, 2, 8); // Inner sunlit slat
        ctx.fillStyle = '#73411d';
        ctx.fillRect(sx + 6, sy + 4, 1, 8); // Slat separation seam
        ctx.fillStyle = '#ba7842';
        ctx.fillRect(sx + 7, sy + 4, 2, 8); // Front outer slat
        ctx.fillStyle = '#8f5429';
        ctx.fillRect(sx + 8, sy + 4, 1, 8); // Front rounded lip bevel
        // Iron bolts holding planks to armrests
        ctx.fillStyle = '#252a32';
        ctx.fillRect(sx + 5, sy + 4, 1, 1);
        ctx.fillRect(sx + 5, sy + 11, 1, 1);
        ctx.fillRect(sx + 7, sy + 4, 1, 1);
        ctx.fillRect(sx + 7, sy + 11, 1, 1);
      } else {
        // Wooden slatted seat extending left toward fountain
        ctx.fillStyle = '#8f5429';
        ctx.fillRect(sx + 1, sy + 4, 1, 8); // Front rounded lip bevel
        ctx.fillStyle = '#ba7842';
        ctx.fillRect(sx + 2, sy + 4, 1, 8); // Front outer slat
        ctx.fillStyle = '#73411d';
        ctx.fillRect(sx + 3, sy + 4, 1, 8); // Slat separation seam
        ctx.fillStyle = '#d99a62';
        ctx.fillRect(sx + 4, sy + 4, 2, 8); // Inner sunlit slat
        // Iron bolts holding planks to armrests
        ctx.fillStyle = '#252a32';
        ctx.fillRect(sx + 2, sy + 4, 1, 1);
        ctx.fillRect(sx + 2, sy + 11, 1, 1);
        ctx.fillRect(sx + 4, sy + 4, 1, 1);
        ctx.fillRect(sx + 4, sy + 11, 1, 1);

        // Tall slanted wooden backrest on right
        ctx.fillStyle = '#6b3c1b';
        ctx.fillRect(sx + 6, sy + 2, 1, 12); // Inner shadow crease
        ctx.fillStyle = '#9c5d30';
        ctx.fillRect(sx + 7, sy + 1, 1, 13);
        ctx.fillStyle = '#c98850';
        ctx.fillRect(sx + 8, sy + 1, 1, 13);
        // Subtle wood grain highlights on backrest
        ctx.fillStyle = '#df9f67';
        ctx.fillRect(sx + 8, sy + 3, 1, 3);
        ctx.fillRect(sx + 8, sy + 9, 1, 2);
      }
    };
    drawSideBench(572, 111, true);
    drawSideBench(630, 111, false);

    // --- 5. Left Hedge Shrubs, Vending Machine, Bike Rack + Right Colorful Flower Bed & Recycle Bin ---
    // Two lush organic pixel-shaded vertical green hedge cushions along left side of SkyShine building
    const hedgePal = ['#adf067', '#7ec944', '#559e32', '#377024', '#1f4719'];
    for (const [idx, hy] of [49, 79].entries()) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(452, hy + 24, 12, 3);
      const hLobes = [
        { cx: 457, cy: hy + 6, rx: 5.2, ry: 5.6 },
        { cx: 457, cy: hy + 13, rx: 5.5, ry: 6.2 },
        { cx: 457, cy: hy + 19, rx: 5.1, ry: 5.5 },
      ];
      const insideH = (x: number, y: number, pad = 0) =>
        hLobes.some((l) => ((x - l.cx) / (l.rx + pad)) ** 2 + ((y - l.cy) / (l.ry + pad)) ** 2 <= 1);
      ctx.fillStyle = '#182414';
      for (let y = hy - 1; y <= hy + 26; y++) {
        for (let x = 450; x <= 464; x++) {
          if (insideH(x, y, 0.85)) ctx.fillRect(x, y, 1, 1);
        }
      }
      for (let y = hy; y <= hy + 25; y++) {
        for (let x = 451; x <= 463; x++) {
          if (!insideH(x, y, 0)) continue;
          const n = (hash2D(x * 1.9 + idx * 31, y * 2.1) - 0.5) * 0.6;
          const shade = -(x - 457) * 0.08 - (y - (hy + 12)) * 0.045 + n;
          ctx.fillStyle =
            shade > 0.45
              ? hedgePal[0]
              : shade > 0.14
                ? hedgePal[1]
                : shade > -0.18
                  ? hedgePal[2]
                  : shade > -0.48
                    ? hedgePal[3]
                    : hedgePal[4];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    // Enhanced detailed red beverage vending machine at lower-left of SkyShine campus
    drawVendingMachine(ctx, 448, 113, '#d6453d');
    drawBikeRack(ctx, 438, 62, 2);

    // Green-topped recycling bin right beside the courtyard flower bed
    {
      const rbx = 656, rby = 72;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(rbx + 1, rby + 9, 7, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(rbx, rby, 7, 10);
      ctx.fillStyle = '#5cb84d';
      ctx.fillRect(rbx + 1, rby + 1, 5, 3);
      ctx.fillStyle = '#a2eb88';
      ctx.fillRect(rbx + 2, rby + 1, 3, 1);
      ctx.fillStyle = '#5c6673';
      ctx.fillRect(rbx + 1, rby + 5, 5, 4);
      ctx.fillStyle = '#8b95a3';
      ctx.fillRect(rbx + 2, rby + 5, 1, 4);
    }

    // Enhanced Tall Wooden-Rimmed Botanical Flower Garden Strip along right edge of SkyShine plaza (x=667..681, y=47..135)
    {
      const fx = 667, fy = 47, fw = 14, fh = 88;
      // Soft cast shadow onto courtyard pavers
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(fx + 2, fy + fh, fw - 1, 3);
      ctx.fillRect(fx + fw, fy + 2, 2, fh - 1);

      // Outer crisp dark border
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(fx, fy, fw, fh);

      // Warm raised cedar wood planter frame (sunlit top/left rim + shaded 4px front base)
      ctx.fillStyle = '#a6724c';
      ctx.fillRect(fx + 1, fy + 1, fw - 2, fh - 2);
      ctx.fillStyle = '#c99165';
      ctx.fillRect(fx + 1, fy + 1, fw - 2, 2);
      ctx.fillRect(fx + 1, fy + 1, 2, fh - 6);
      ctx.fillStyle = '#7d5031';
      ctx.fillRect(fx + fw - 3, fy + 2, 2, fh - 7);
      // 3D front cedar face at bottom
      ctx.fillStyle = '#99643d';
      ctx.fillRect(fx + 1, fy + fh - 5, fw - 2, 2);
      ctx.fillStyle = '#704528';
      ctx.fillRect(fx + 1, fy + fh - 3, fw - 2, 2);
      // Subtle wood joint ticks along side rails
      ctx.fillStyle = '#633c22';
      for (let ty = fy + 14; ty < fy + fh - 8; ty += 16) {
        ctx.fillRect(fx + 1, ty, 2, 1);
        ctx.fillRect(fx + fw - 3, ty, 2, 1);
      }

      // Dark inner soil trough
      ctx.fillStyle = '#382416';
      ctx.fillRect(fx + 3, fy + 3, fw - 6, fh - 8);

      // Organic sculpted 4-tone foliage mounds filling the entire garden strip
      const stripLeafPal = ['#97e356', '#65b33d', '#3e7a29', '#234a19'];
      for (let py = fy + 2; py <= fy + fh - 6; py++) {
        for (let px = fx + 2; px <= fx + fw - 3; px++) {
          const onRim = px === fx + 2 || px === fx + fw - 3 || py === fy + 2 || py === fy + fh - 6;
          const n = hash2D(px * 2.3, py * 1.9);
          // Organic scalloped leaves slightly overhanging inner wood rim
          const clump = Math.sin((py - fy) * 0.28) * 0.32 + (n - 0.5) * 0.65;
          if (onRim && clump < 0.05) continue;
          ctx.fillStyle =
            clump > 0.34
              ? stripLeafPal[0]
              : clump > 0.02
                ? stripLeafPal[1]
                : clump > -0.28
                  ? stripLeafPal[2]
                  : stripLeafPal[3];
          ctx.fillRect(px, py, 1, 1);
        }
      }

      // Rich layered 3x3 pixel flower florets matching SkyShine's lush vertical garden blooms
      const drawStripFloret = (bx0: number, by0: number, dark: string, light: string, core: string) => {
        ctx.fillStyle = dark;
        ctx.fillRect(bx0 - 1, by0 - 1, 3, 3);
        ctx.fillStyle = light;
        ctx.fillRect(bx0, by0 - 1, 1, 3);
        ctx.fillRect(bx0 - 1, by0, 3, 1);
        ctx.fillStyle = core;
        ctx.fillRect(bx0, by0, 1, 1);
      };

      const stripBlooms: [number, number, string, string, string][] = [
        [672, 53, '#d67a1e', '#ffd24d', '#fff8d6'], // Warm top marigold
        [676, 57, '#c74878', '#ff9bc4', '#fff3ad'], // Top rose-pink
        [672, 62, '#9cb3cc', '#ffffff', '#f5cf42'], // White daisy
        [676, 70, '#c74878', '#ffa3cc', '#ffffff'], // Pink bloom
        [672, 74, '#9cb3cc', '#ffffff', '#f5cf42'], // White daisy
        [676, 78, '#834cc4', '#d6a6ff', '#fff5c2'], // Lavender
        [672, 85, '#d67a1e', '#ffd659', '#fff8d6'], // Golden buttercup
        [676, 95, '#b83535', '#ff7a70', '#ffe875'], // Coral-red blossom
        [672, 100, '#d67a1e', '#ffbe4d', '#fff8d6'], // Orange marigold
        [676, 106, '#c74878', '#ff99c2', '#fff3ad'], // Rose-pink
        [672, 111, '#9cb3cc', '#ffffff', '#f5cf42'], // White daisy
        [676, 117, '#834cc4', '#d9b0ff', '#ffffff'], // Lavender
        [672, 123, '#d67a1e', '#ffd24d', '#fff8d6'], // Lower marigold
      ];
      for (const [blx, bly, d, l, c] of stripBlooms) {
        drawStripFloret(blx, bly, d, l, c);
      }
    }

    // Collision blocks: left wing, right wing, fountain basin, side bushes, right flower strip
    markWalkRect(450, 46, 108, 88, WALK_BLOCKED);
    markWalkRect(556, 4, 100, 94, WALK_BLOCKED);
    markWalkRect(590, 106, 32, 24, WALK_BLOCKED);
    markWalkRect(666, 46, 16, 90, WALK_BLOCKED);

    doors.push({ x: bx + 45, y: 140, label: 'SKYSHINE TECHNOLOGIES' });
    doors.push({ x: 605, y: 100, label: 'SKYSHINE TECHNOLOGIES' });
  }

  // --- ISLAND 3 (Top-Right Edge: East Parking Lot, x=750..804, y=-4..152) ---
  drawSidewalkIsland(750, -4, 56, 156);
  ctx.fillStyle = '#626770';
  ctx.fillRect(764, 8, 36, 130);
  ctx.fillStyle = '#e6eaed';
  for (let py = 26; py <= 122; py += 24) {
    ctx.fillRect(768, py, 28, 2);
  }
  drawParkedCarH(ctx, 766, 26, '#eef2f6', '#b8c2cc', true, {
    img: parkedSprites?.vanWhiteLeft,
    sx: 0,
    sy: 17,
    sw: 150,
    sh: 100,
    w: 27,
  });
  drawParkedCarH(ctx, 768, 51, '#4d9bc4', '#316a8a', false, {
    img: parkedSprites?.redLeft,
    sx: 8,
    sy: 9,
    sw: 140,
    sh: 91,
    w: 25,
  });
  drawParkedCarH(ctx, 768, 75, '#68b858', '#428236', false, {
    img: parkedSprites?.whiteLeft,
    sx: 18,
    sy: 15,
    sw: 147,
    sh: 106,
    w: 25,
  });
  drawParkedCarH(ctx, 768, 99, '#d97248', '#a34e2c', false, {
    img: parkedSprites?.redLeft,
    sx: 8,
    sy: 9,
    sw: 140,
    sh: 91,
    w: 25,
  });
  markWalkRect(764, 8, 36, 130, WALK_BLOCKED);

  // --- ISLAND 4 (Middle-Left + Bottom-Left: Parking + Brick OFFICE + Grand FINANCE, x=0..374, y=194..454) ---
  // Upper-Left Sub-Block (x=-4..374, y=194..298)
  drawSidewalkIsland(-4, 194, 66, 54); // Far-left tree corner
  drawGrassLawn(0, 200, 50, 38);
  markWalkRect(0, 200, 48, 36, WALK_BLOCKED);

  drawSidewalkIsland(62, 194, 312, 104);
  // Walled Car Parking Lot (x=76..222, y=206..282)
  ctx.fillStyle = '#626770';
  ctx.fillRect(76, 206, 146, 76);
  // Iron fence around parking lot
  ctx.fillStyle = '#282c33';
  ctx.fillRect(76, 206, 146, 3);
  ctx.fillRect(76, 206, 3, 76);
  ctx.fillRect(76, 279, 64, 3);
  for (let fx = 78; fx < 222; fx += 4) ctx.fillRect(fx, 204, 1, 5);
  // White parking bay lines
  ctx.fillStyle = '#e6eaed';
  for (let px = 148; px <= 216; px += 17) ctx.fillRect(px, 210, 2, 24);
  ctx.fillRect(80, 232, 26, 2);
  ctx.fillRect(80, 254, 26, 2);
  drawParkedCarH(ctx, 83, 212, '#d95b50', '#9e3930', false, {
    img: parkedSprites?.redLeft,
    sx: 8,
    sy: 9,
    sw: 140,
    sh: 91,
    w: 25,
  });
  drawParkedCarH(ctx, 83, 235, '#9eb0bf', '#708291', true, {
    img: parkedSprites?.whiteLeft,
    sx: 18,
    sy: 15,
    sw: 147,
    sh: 106,
    w: 25,
  });
  drawParkedCarV(ctx, 149, 211, '#4d9bc4', '#316a8a', {
    img: parkedSprites?.blueUp,
    sx: 9,
    sy: 19,
    sw: 67,
    sh: 97,
    w: 16,
  });
  drawParkedCarV(ctx, 166, 210, '#68b858', '#428236', {
    img: parkedSprites?.greenUp,
    sx: 7,
    sy: 15,
    sw: 65,
    sh: 102,
    w: 16,
  });
  drawParkedCarV(ctx, 184, 211, '#d96b52', '#9e4632', {
    img: parkedSprites?.redUp,
    sx: 10,
    sy: 11,
    sw: 81,
    sh: 119,
    w: 16,
  });
  drawVendingMachine(ctx, 193, 260, '#d6453d');
  markWalkRect(76, 206, 146, 76, WALK_BLOCKED);

  // Detailed Red-Brick OFFICE Building (x=226..350, y=196..284 + right side hedge planter x=352..362)
  {
    const bx = 226, by = 196, bw = 124, bh = 88, roofH = 33;
    // Soft ground shadow onto pavers
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(bx + 3, by + bh, bw - 2, 5);

    // Crisp outer silhouette border
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by, bw, bh);

    // --- 1. Warm Sandstone Parapet Roof + Cool Slate-Grey Roof Deck ---
    ctx.fillStyle = '#d4b89c';
    ctx.fillRect(bx + 1, by + 1, bw - 2, roofH);
    ctx.fillStyle = '#ebdac6';
    ctx.fillRect(bx + 1, by + 1, bw - 2, 2); // Top sunlit rim
    ctx.fillRect(bx + 1, by + 1, 2, roofH - 6); // Left rim highlight
    ctx.fillStyle = '#b59477';
    ctx.fillRect(bx + bw - 3, by + 2, 2, roofH - 7); // Right rim shade

    // Recessed slate-grey flat roof deck
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + 5, by + 4, bw - 10, roofH - 10);
    ctx.fillStyle = '#8b8d94';
    ctx.fillRect(bx + 6, by + 5, bw - 12, roofH - 12);
    // Inner parapet cast shadows on deck
    ctx.fillStyle = '#70737b';
    ctx.fillRect(bx + 6, by + 5, bw - 12, 2);
    ctx.fillRect(bx + 6, by + 7, 2, roofH - 14);

    // Front sandstone cornice ledge (y = by + 26..by + 33)
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + roofH - 7, bw, 1);
    ctx.fillStyle = '#ebdac6';
    ctx.fillRect(bx + 1, by + roofH - 6, bw - 2, 2);
    ctx.fillStyle = '#c49b7c';
    ctx.fillRect(bx + 1, by + roofH - 4, bw - 2, 2);
    ctx.fillStyle = '#8f634c';
    ctx.fillRect(bx + 1, by + roofH - 2, bw - 2, 2);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + roofH, bw, 1);

    // Rooftop Prop 1: Detailed Cell / Radio Lattice Tower (top-left roof)
    {
      const tx = bx + 19, ty = by - 5;
      // Base roof shadow
      ctx.fillStyle = '#63656e';
      ctx.fillRect(tx - 8, by + 18, 18, 4);
      // Tapered steel lattice legs & horizontal trusses
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(tx - 1, ty, 3, 25);           // Central mast peeking cleanly above parapet
      ctx.fillRect(tx - 6, by + 13, 13, 2);     // Lower truss bar
      ctx.fillRect(tx - 4, by + 8, 9, 2);       // Mid truss bar
      ctx.fillRect(tx - 7, by + 15, 3, 5);      // Left base foot
      ctx.fillRect(tx + 5, by + 15, 3, 5);      // Right base foot
      ctx.fillRect(tx - 5, by + 10, 2, 6);      // Left diagonal brace
      ctx.fillRect(tx + 4, by + 10, 2, 6);      // Right diagonal brace
      // Metallic silver highlights on mast & cross-braces
      ctx.fillStyle = '#cfd6de';
      ctx.fillRect(tx, ty + 1, 1, 22);
      ctx.fillRect(tx - 4, by + 13, 9, 1);
      ctx.fillRect(tx - 3, by + 9, 7, 1);
      ctx.fillRect(tx - 6, by + 16, 1, 3);
      ctx.fillRect(tx + 6, by + 16, 1, 3);
      // Left rectangular cellular sector antenna box
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(tx - 7, by + 1, 6, 8);
      ctx.fillStyle = '#dfe6ed';
      ctx.fillRect(tx - 6, by + 2, 4, 6);
      ctx.fillStyle = '#9aa4b0';
      ctx.fillRect(tx - 3, by + 2, 1, 6);
      // Right curved microwave feed / cable loop
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(tx + 3, by + 5, 5, 7);
      ctx.fillStyle = '#cfd6de';
      ctx.fillRect(tx + 4, by + 6, 3, 5);
      ctx.fillStyle = '#8b8d94';
      ctx.fillRect(tx + 4, by + 6, 2, 3);
    }

    // Rooftop Prop 2: Small Rectangular Roof Access Hatch / Vent (center-left)
    {
      const hx = bx + 36, hy = by + 10;
      ctx.fillStyle = '#63656e';
      ctx.fillRect(hx + 1, hy + 9, 13, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(hx, hy, 13, 9);
      ctx.fillStyle = '#d4dce4';
      ctx.fillRect(hx + 1, hy + 1, 11, 7);
      ctx.fillStyle = '#a2acb8';
      ctx.fillRect(hx + 2, hy + 2, 9, 4);
      ctx.fillStyle = '#eef3f7';
      ctx.fillRect(hx + 2, hy + 2, 9, 1);
    }

    // Rooftop Prop 3: Detailed Square AC Fan Unit (right roof, live spinning blades!)
    {
      const ax = bx + bw - 28, ay = by + 8;
      ctx.fillStyle = '#63656e';
      ctx.fillRect(ax + 2, ay + 2, 17, 15);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax, ay, 17, 15);
      ctx.fillStyle = '#dce3eb';
      ctx.fillRect(ax + 1, ay + 1, 15, 10);
      ctx.fillStyle = '#eef3f7';
      ctx.fillRect(ax + 1, ay + 1, 15, 1);
      ctx.fillStyle = '#9ca6b3';
      ctx.fillRect(ax + 1, ay + 11, 15, 3);
      ctx.fillStyle = '#252b33';
      ctx.fillRect(ax + 4, ay + 2, 9, 8);
      ctx.fillStyle = '#1a1f26';
      ctx.fillRect(ax + 5, ay + 3, 7, 6);
      acFans.push({ cx: ax + 8.5, cy: ay + 6 });
    }

    // --- 2. 4 Textured Red-Brick Pilasters + 3 Panoramic 4-Floor Glass Bays ---
    const wy = by + roofH + 1; // 230
    const wh = bh - roofH - 2; // 53px

    // Helper for textured pixel brickwork pier
    const drawBrickPier = (px: number, pw: number) => {
      ctx.fillStyle = '#9e533e';
      ctx.fillRect(px, wy, pw, wh);
      // Subtle top cornice shadow
      ctx.fillStyle = '#6e3424';
      ctx.fillRect(px, wy, pw, 2);
      for (let row = 0; row * 3 < wh; row++) {
        const ry = wy + row * 3;
        const rh = Math.min(2, wy + wh - ry);
        const offset = (row % 2) * 3;
        for (let c = 0; c < pw; c += 4) {
          const bx0 = px + ((c + offset) % pw);
          const bw0 = Math.min(3, px + pw - bx0);
          const h = hash2D(bx0 * 3.1, ry * 2.7);
          ctx.fillStyle = h > 0.65 ? '#bd6c52' : h < 0.28 ? '#874330' : '#a85a43';
          ctx.fillRect(bx0, ry, bw0, rh);
        }
        // Horizontal mortar seam
        if (ry + 2 < wy + wh) {
          ctx.fillStyle = '#693223';
          ctx.fillRect(px, ry + 2, pw, 1);
        }
      }
      // Subtle right-side shading edge for pier depth
      ctx.fillStyle = 'rgba(24, 16, 14, 0.22)';
      ctx.fillRect(px + pw - 1, wy, 1, wh);
    };

    // Exact 124px symmetrical layout: 1(border) + 8(pier) + 30(bay) + 8(pier) + 30(bay) + 8(pier) + 30(bay) + 8(pier) + 1(border)
    const pierXs = [bx + 1, bx + 39, bx + 77, bx + 115];
    for (const px of pierXs) drawBrickPier(px, 8);

    const bayXs = [bx + 9, bx + 47, bx + 85]; // Each bay = 30px wide
    for (let bIdx = 0; bIdx < 3; bIdx++) {
      const x0 = bayXs[bIdx];
      // Dark window frame outline bordering brick piers
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(x0, wy, 30, wh);

      // 4 floors of 3-pane blue glass windows (13px per floor: 10px glass + 3px charcoal spandrel)
      const floorCount = bIdx === 1 ? 3 : 4;
      for (let fl = 0; fl < floorCount; fl++) {
        const fy = wy + fl * 13;
        const paneH = fl === 3 ? wh - 39 - 1 : 10;
        // Charcoal floor spandrel divider beneath each window row
        if (fl < 3) {
          ctx.fillStyle = '#2c343e';
          ctx.fillRect(x0 + 1, fy + paneH, 28, 3);
          ctx.fillStyle = '#485463';
          ctx.fillRect(x0 + 1, fy + paneH + 1, 28, 1);
        }
        // 3 tall glass panes inside each 30px bay (each pane 8-9px wide)
        const paneDefs: [number, number][] = [
          [x0 + 1, 9],
          [x0 + 11, 8],
          [x0 + 20, 9],
        ];
        for (const [px0, pw0] of paneDefs) {
          ctx.fillStyle = '#5da8d4';
          ctx.fillRect(px0, fy + 1, pw0, paneH - 1);
          // Upper inner recess shadow
          ctx.fillStyle = '#3b7499';
          ctx.fillRect(px0, fy + 1, pw0, 1);
          // Crisp diagonal sky reflection streaks
          ctx.fillStyle = '#9cd7f5';
          for (let s = 2; s < paneH - 1; s++) {
            const rx = px0 + paneH - s - 2;
            if (rx >= px0 + 1 && rx < px0 + pw0 - 2) {
              ctx.fillRect(rx, fy + s, 2, 1);
            }
          }
          ctx.fillStyle = '#c9eeff';
          ctx.fillRect(px0 + 2, fy + 3, 2, 1);
        }
      }
    }

    // --- 3. Terracotta-Brown Bold "MAINTONIA" Signboard straddling Cornice ---
    {
      const sw = 76, sh = 17;
      const sx = bx + Math.round((bw - sw) / 2);
      const sy = by + 23;
      // Drop shadow onto upper bay windows
      ctx.fillStyle = 'rgba(20, 16, 14, 0.36)';
      ctx.fillRect(sx + 1, sy + sh, sw - 1, 2);
      // Crisp dark border
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sx, sy, sw, sh);
      // Warm terracotta signboard faceplate with sunlit top bevel
      ctx.fillStyle = '#9c5640';
      ctx.fillRect(sx + 1, sy + 1, sw - 2, sh - 2);
      ctx.fillStyle = '#cf8c6e';
      ctx.fillRect(sx + 1, sy + 1, sw - 2, 2);
      ctx.fillStyle = '#733928';
      ctx.fillRect(sx + 1, sy + sh - 3, sw - 2, 2);
      // Bold crisp white MAINTONIA lettering
      drawBoldPixelSignText(ctx, 'MAINTONIA', sx + sw / 2, sy + 5, '#f5f8fc', '#dce5f0', '#2b1610');
    }

    // --- 4. Sandstone Entrance Canopy + Double Glass Doors (Bottom Center Bay) ---
    {
      const ex = bx + 45, ey = by + bh - 20, ew = 34;
      // Double glass entrance doors inside center bay
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ex + 3, ey + 6, 28, 14);
      ctx.fillStyle = '#33404f';
      ctx.fillRect(ex + 4, ey + 7, 26, 12);
      ctx.fillStyle = '#6db6de';
      ctx.fillRect(ex + 5, ey + 7, 11, 12);
      ctx.fillRect(ex + 18, ey + 7, 11, 12);
      ctx.fillStyle = '#b0e4fc';
      ctx.fillRect(ex + 6, ey + 9, 4, 4);
      ctx.fillRect(ex + 19, ey + 9, 4, 4);
      // Twin vertical door handles
      ctx.fillStyle = '#eef5fa';
      ctx.fillRect(ex + 14, ey + 12, 1, 3);
      ctx.fillRect(ex + 19, ey + 12, 1, 3);

      // Beveled sandstone entrance canopy overhanging doors
      ctx.fillStyle = 'rgba(20, 16, 14, 0.34)';
      ctx.fillRect(ex + 2, ey + 7, ew - 4, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ex, ey, ew, 7);
      ctx.fillStyle = '#ebdac6';
      ctx.fillRect(ex + 1, ey + 1, ew - 2, 2);
      ctx.fillStyle = '#c49e7c';
      ctx.fillRect(ex + 1, ey + 3, ew - 2, 2);
      ctx.fillStyle = '#8c684b';
      ctx.fillRect(ex + 1, ey + 5, ew - 2, 1);
    }

    // --- 5. Enhanced Yellow-Topped Beverage Vending Machine (left), Detailed Double-Bush Planter (right) & Side Hedges ---
    {
      const vx = bx + 8, vy = by + bh - 19;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(vx + 2, vy + 20, 14, 3);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(vx, vy, 14, 21);
      ctx.fillRect(vx + 1, vy + 20, 3, 2);
      ctx.fillRect(vx + 10, vy + 20, 3, 2);
      // Warm golden-yellow sunlit top header
      ctx.fillStyle = '#f2cc72';
      ctx.fillRect(vx + 1, vy + 1, 12, 2);
      ctx.fillStyle = '#d9a448';
      ctx.fillRect(vx + 1, vy + 3, 12, 2);
      // Terracotta-reddish cabinet body + right depth shade
      ctx.fillStyle = '#a35143';
      ctx.fillRect(vx + 1, vy + 5, 12, 15);
      ctx.fillStyle = '#78362b';
      ctx.fillRect(vx + 11, vy + 5, 2, 15);
      // Illuminated drink/snack showcase glass with 3 stocked shelves
      ctx.fillStyle = '#252c36';
      ctx.fillRect(vx + 2, vy + 6, 8, 9);
      ctx.fillStyle = '#e0f3fa';
      ctx.fillRect(vx + 3, vy + 7, 6, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx + 3, vy + 7, 6, 1);
      ctx.fillStyle = '#7b8d99';
      ctx.fillRect(vx + 3, vy + 10, 6, 1);
      ctx.fillRect(vx + 3, vy + 13, 6, 1);
      ctx.fillStyle = '#5bb849';
      ctx.fillRect(vx + 3, vy + 8, 2, 2);
      ctx.fillStyle = '#e04c42';
      ctx.fillRect(vx + 5, vy + 8, 2, 2);
      ctx.fillStyle = '#f2c94c';
      ctx.fillRect(vx + 7, vy + 8, 2, 2);
      ctx.fillStyle = '#48a8e0';
      ctx.fillRect(vx + 3, vy + 11, 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(vx + 5, vy + 11, 2, 2);
      ctx.fillStyle = '#f09436';
      ctx.fillRect(vx + 7, vy + 11, 2, 2);
      // Coin slot & glowing status LEDs
      ctx.fillStyle = '#d4dde6';
      ctx.fillRect(vx + 11, vy + 6, 1, 2);
      ctx.fillStyle = '#76eb6a';
      ctx.fillRect(vx + 11, vy + 9, 1, 1);
      ctx.fillStyle = '#ffe375';
      ctx.fillRect(vx + 11, vy + 11, 1, 1);
      // Recessed dark bottom pickup chute with silver lip
      ctx.fillStyle = '#1d1614';
      ctx.fillRect(vx + 2, vy + 16, 8, 3);
      ctx.fillStyle = '#6b6462';
      ctx.fillRect(vx + 3, vy + 16, 6, 1);
    }

    // Detailed double-mound cedar bush planter in front of right glass bay
    drawDetailedOfficePlanter(ctx, bx + 80, by + bh - 8, 40, 2, 67);

    // Two lush organic vertical hedge cushions in wooden side planter along right brick wall (x=352..362)
    {
      const sx = bx + bw + 2; // 352
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sx, by + 32, 10, bh - 28);
      ctx.fillStyle = '#99643d';
      ctx.fillRect(sx + 1, by + 33, 8, bh - 30);
      ctx.fillStyle = '#c48a5c';
      ctx.fillRect(sx + 1, by + bh - 3, 8, 4);
      ctx.fillStyle = '#75492b';
      ctx.fillRect(sx + 1, by + bh + 1, 8, 2);

      const sPal = ['#adf067', '#7ec944', '#559e32', '#377024', '#1f4719'];
      for (const [idx, hy] of [by + 30, by + 56].entries()) {
        const hLobes = [
          { cx: sx + 5, cy: hy + 5, rx: 4.4, ry: 5.2 },
          { cx: sx + 5, cy: hy + 12, rx: 4.6, ry: 5.6 },
          { cx: sx + 5, cy: hy + 19, rx: 4.4, ry: 5.0 },
        ];
        const insideS = (x: number, y: number, pad = 0) =>
          hLobes.some((l) => ((x - l.cx) / (l.rx + pad)) ** 2 + ((y - l.cy) / (l.ry + pad)) ** 2 <= 1);
        ctx.fillStyle = '#182414';
        for (let y = hy - 1; y <= hy + 25; y++) {
          for (let x = sx - 1; x <= sx + 11; x++) {
            if (insideS(x, y, 0.85)) ctx.fillRect(x, y, 1, 1);
          }
        }
        for (let y = hy; y <= hy + 24; y++) {
          for (let x = sx; x <= sx + 10; x++) {
            if (!insideS(x, y, 0)) continue;
            const n = (hash2D(x * 1.9 + idx * 41, y * 2.1) - 0.5) * 0.6;
            const shade = -(x - (sx + 5)) * 0.09 - (y - (hy + 12)) * 0.05 + n;
            ctx.fillStyle =
              shade > 0.45
                ? sPal[0]
                : shade > 0.14
                  ? sPal[1]
                  : shade > -0.18
                    ? sPal[2]
                    : shade > -0.48
                      ? sPal[3]
                      : sPal[4];
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    markWalkRect(bx, by, bw + 12, bh + 2, WALK_BLOCKED);
    doors.push({ x: bx + 62, y: by + bh + 8, label: 'MAINTONIA' });
  }

  // Bottom-Left Island: Small Parking + Classical RUDRA-OMNIVERSE Bank (x=62..374, y=298..454)
  drawSidewalkIsland(62, 338, 312, 116);
  drawSidewalkIsland(156, 292, 218, 54);
  // Left Mini Parking Court (x=72..148, y=352..422 — leaves generous 24px front sidewalk open below!)
  ctx.fillStyle = '#626770';
  ctx.fillRect(72, 352, 76, 70);
  ctx.fillStyle = '#e6eaed';
  ctx.fillRect(74, 384, 28, 2);
  ctx.fillRect(120, 354, 2, 28);
  drawParkedCarH(ctx, 75, 384, '#eef2f6', '#b8c2cc', true, {
    img: parkedSprites?.vanWhiteLeft,
    sx: 0,
    sy: 17,
    sw: 150,
    sh: 100,
    w: 27,
  });
  drawParkedCarH(ctx, 75, 404, '#4d82a8', '#315773', false, {
    img: parkedSprites?.redLeft,
    sx: 8,
    sy: 9,
    sw: 140,
    sh: 91,
    w: 25,
  });
  drawParkedCarV(ctx, 124, 354, '#68b858', '#428236', {
    img: parkedSprites?.greenUp,
    sx: 7,
    sy: 15,
    sw: 65,
    sh: 102,
    w: 16,
  });
  markWalkRect(72, 352, 76, 70, WALK_BLOCKED);

  // Classical Neoclassical RUDRA-OMNIVERSE Building + L-Shaped Wraparound Brick Hedges (x=153..350, y=300..423)
  {
    const bx = 166, by = 300, bw = 172, bh = 122;
    const cx0 = bx + 53; // 219 (center tower left)
    const cw = 66;       // 219..285 (center tower width)

    // --- 1. Continuous L-Shaped Wraparound Brick-Bordered Lush Green Hedges (Left & Right) ---
    const drawWrapHedge = (isRight: boolean) => {
      const hY0 = by + 48;     // 348
      const hY1 = by + bh + 1; // 423
      const frontY = by + bh - 12; // 410
      // Ground shadow under brick retaining wall
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      if (!isRight) {
        ctx.fillRect(154, hY1, 66, 3);
      } else {
        ctx.fillRect(285, hY1, 66, 3);
      }

      const xOuter = isRight ? 350 : 153;
      const xInner = isRight ? 338 : 166;
      const fx0 = isRight ? 286 : 153;
      const fx1 = isRight ? 350 : 218;
      const sideX0 = Math.min(xOuter, xInner);
      const sideW = Math.abs(xOuter - xInner);

      // Outer dark pixel outline of L-shaped planter box
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sideX0, hY0, sideW, hY1 - hY0);
      ctx.fillRect(fx0, frontY, fx1 - fx0, hY1 - frontY);

      // Warm terracotta-brick retaining wall along bottom front & outer side edges
      ctx.fillStyle = '#995f42';
      ctx.fillRect(sideX0 + 1, hY0 + 1, sideW - 2, hY1 - hY0 - 2);
      ctx.fillRect(fx0 + 1, frontY + 1, fx1 - fx0 - 2, hY1 - frontY - 2);
      // Shaded lower brick front face (y = hY1 - 5 .. hY1 - 1)
      ctx.fillStyle = '#75442d';
      ctx.fillRect(fx0 + 1, hY1 - 5, fx1 - fx0 - 2, 4);
      ctx.fillStyle = '#b37556';
      for (let mx = fx0 + 2; mx < fx1 - 3; mx += 5) {
        ctx.fillRect(mx, hY1 - 5, 3, 1);
      }
      ctx.fillStyle = '#4f2c1c';
      for (let mx = fx0 + 5; mx < fx1 - 2; mx += 5) {
        ctx.fillRect(mx, hY1 - 5, 1, 4);
      }

      // Rich organic 4-tone pixel foliage filling the continuous L-shaped hedge!
      const hPal = ['#97e356', '#65b33d', '#3e7a29', '#234a19'];
      const inHedge = (px: number, py: number) => {
        const inSide = px >= sideX0 + 2 && px <= sideX0 + sideW - 3 && py >= hY0 + 1 && py <= hY1 - 6;
        const inFront = px >= fx0 + 2 && px <= fx1 - 3 && py >= frontY + 1 && py <= hY1 - 6;
        return inSide || inFront;
      };
      // Crisp forest outline along top inner rim of hedge
      ctx.fillStyle = '#1b2b16';
      ctx.fillRect(sideX0 + 1, hY0, sideW - 2, hY1 - hY0 - 5);
      ctx.fillRect(fx0 + 1, frontY, fx1 - fx0 - 2, hY1 - frontY - 5);

      for (let py = hY0 + 1; py <= hY1 - 6; py++) {
        for (let px = fx0 + 2; px <= fx1 - 3; px++) {
          if (!inHedge(px, py)) continue;
          const n = hash2D(px * 2.1 + (isRight ? 53 : 17), py * 2.3);
          const nearBottom = py >= hY1 - 8 ? -0.35 : 0;
          const nearWall =
            (!isRight && px >= 163 && py < frontY + 2) || (isRight && px <= 340 && py < frontY + 2)
              ? -0.3
              : 0;
          const shade = Math.sin(px * 0.4) * 0.18 + Math.cos(py * 0.4) * 0.18 + (n - 0.5) * 0.65 + nearBottom + nearWall;
          ctx.fillStyle =
            shade > 0.3
              ? hPal[0]
              : shade > -0.02
                ? hPal[1]
                : shade > -0.32
                  ? hPal[2]
                  : hPal[3];
          ctx.fillRect(px, py, 1, 1);
        }
      }
    };
    drawWrapHedge(false);
    drawWrapHedge(true);

    // --- 2. Lower Symmetrical Wing Roofs & Left Rooftop Industrial HVAC Duct ---
    // Wing outer silhouette (bx..bx+bw, y=by+14..by+bh-10)
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + 14, bw, bh - 23);

    // Lower wing limestone parapet walls
    ctx.fillStyle = '#d6cebe';
    ctx.fillRect(bx + 1, by + 15, bw - 2, 31);
    ctx.fillStyle = '#ede7da';
    ctx.fillRect(bx + 1, by + 15, bw - 2, 2); // Sunlit top parapet rim
    ctx.fillRect(bx + 1, by + 15, 2, 27);     // Left rim highlight
    ctx.fillStyle = '#aba393';
    ctx.fillRect(bx + bw - 3, by + 16, 2, 26);

    // Recessed cool-grey lower wing roof deck
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + 5, by + 18, bw - 10, 22);
    ctx.fillStyle = '#92969f';
    ctx.fillRect(bx + 6, by + 19, bw - 12, 20);
    ctx.fillStyle = '#787c85';
    ctx.fillRect(bx + 6, by + 19, bw - 12, 2);

    // Industrial Twin-Barrel Silver HVAC Duct emerging left from center tower roof
    {
      const dx = bx + 16, dy = by + 20;
      ctx.fillStyle = '#676b74';
      ctx.fillRect(dx + 1, dy + 11, 32, 3);
      // Horizontal double barrel duct body
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(dx + 6, dy, 28, 12);
      ctx.fillStyle = '#cfd6de';
      ctx.fillRect(dx + 7, dy + 1, 26, 4);
      ctx.fillStyle = '#e8eef5';
      ctx.fillRect(dx + 7, dy + 1, 26, 1);
      ctx.fillStyle = '#5c6470';
      ctx.fillRect(dx + 7, dy + 5, 26, 1);
      ctx.fillStyle = '#b4bdc7';
      ctx.fillRect(dx + 7, dy + 6, 26, 5);
      ctx.fillStyle = '#8b94a0';
      ctx.fillRect(dx + 7, dy + 9, 26, 2);
      // Segmented 90-degree vertical elbow intake on left end
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(dx, dy + 3, 8, 11);
      ctx.fillStyle = '#b8c1cc';
      ctx.fillRect(dx + 1, dy + 4, 6, 9);
      ctx.fillStyle = '#dce3eb';
      ctx.fillRect(dx + 1, dy + 4, 2, 9);
      ctx.fillStyle = '#4e5663';
      ctx.fillRect(dx + 1, dy + 7, 6, 1);
      ctx.fillRect(dx + 1, dy + 10, 6, 1);
    }

    // Lower wing front roof cornice band (y = by + 40..by + 46)
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + 40, bw, 1);
    ctx.fillStyle = '#ede7da';
    ctx.fillRect(bx + 1, by + 41, bw - 2, 2);
    ctx.fillStyle = '#cfc6b4';
    ctx.fillRect(bx + 1, by + 43, bw - 2, 2);
    ctx.fillStyle = '#9c9382';
    ctx.fillRect(bx + 1, by + 45, bw - 2, 1);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + 46, bw, 1);

    // --- 3. Symmetrical 3-Floor Ribbon-Window Limestone Wings (y = by + 47..by + bh - 10) ---
    const wingY = by + 47;
    const wingH = bh - 57; // 70px
    ctx.fillStyle = '#cfc6b4';
    ctx.fillRect(bx + 1, wingY, bw - 2, wingH);
    ctx.fillStyle = '#aba393';
    ctx.fillRect(bx + 1, wingY, bw - 2, 2); // Top cornice shadow

    // Helper for a wing ribbon-window floor (6 narrow sky-blue glass panes + stone ledge)
    const drawWingRibbonFloor = (wx: number, wy0: number, ww: number) => {
      // Dark window opening frame
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(wx, wy0, ww, 13);
      const panes = 6;
      const paneW = Math.floor((ww - (panes + 1)) / panes);
      for (let p = 0; p < panes; p++) {
        const px0 = wx + 1 + p * (paneW + 1);
        const pw0 = p === panes - 1 ? wx + ww - 1 - px0 : paneW;
        ctx.fillStyle = '#5ba4cf';
        ctx.fillRect(px0, wy0 + 1, pw0, 11);
        ctx.fillStyle = '#3b7399';
        ctx.fillRect(px0, wy0 + 1, pw0, 2);
        // Diagonal sky reflection gloss
        ctx.fillStyle = '#9cd7f5';
        ctx.fillRect(px0 + 1, wy0 + 3, Math.max(2, pw0 - 3), 3);
        ctx.fillStyle = '#ccf0ff';
        ctx.fillRect(px0 + 1, wy0 + 3, 2, 2);
      }
      // Classical projecting horizontal limestone belt-course ledge below windows
      ctx.fillStyle = '#ede7da';
      ctx.fillRect(wx - 3, wy0 + 13, ww + 6, 2);
      ctx.fillStyle = '#cfc6b4';
      ctx.fillRect(wx - 3, wy0 + 15, ww + 6, 3);
      ctx.fillStyle = '#99907f';
      ctx.fillRect(wx - 3, wy0 + 18, ww + 6, 2);
      ctx.fillStyle = '#5c5549';
      ctx.fillRect(wx - 3, wy0 + 20, ww + 6, 1);
    };

    for (let floor = 0; floor < 3; floor++) {
      const fy = wingY + 2 + floor * 21;
      drawWingRibbonFloor(bx + 4, fy, 46);          // Left wing (6 panes x 3 floors)
      drawWingRibbonFloor(bx + bw - 50, fy, 46);    // Right wing (6 panes x 3 floors)
    }

    // --- 4. Taller Stepped Center Roof Tower (x=208..296, y=300..342) ---
    {
      const tx = bx + 42, tw = 88, th = 31;
      // Subtle cast shadows onto wing roofs
      ctx.fillStyle = 'rgba(20, 22, 26, 0.28)';
      ctx.fillRect(tx - 2, by + 16, 2, 24);
      ctx.fillRect(tx + tw, by + 16, 3, 24);

      // Center roof outer silhouette + bright limestone parapet
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(tx, by, tw, th);
      ctx.fillStyle = '#ded7c8';
      ctx.fillRect(tx + 1, by + 1, tw - 2, th - 2);
      ctx.fillStyle = '#f2ece0';
      ctx.fillRect(tx + 1, by + 1, tw - 2, 2);
      ctx.fillRect(tx + 1, by + 1, 2, th - 4);
      ctx.fillStyle = '#b0a898';
      ctx.fillRect(tx + tw - 3, by + 2, 2, th - 4);

      // Recessed smooth slate-grey center roof deck
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(tx + 5, by + 4, tw - 10, th - 10);
      ctx.fillStyle = '#9498a1';
      ctx.fillRect(tx + 6, by + 5, tw - 12, th - 12);
      ctx.fillStyle = '#7a7e87';
      ctx.fillRect(tx + 6, by + 5, tw - 12, 2);

      // Wide Twin-Fan Horizontal AC Unit on upper-right of center roof (2 live spinning fans!)
      const ax = tx + tw - 28, ay = by + 6;
      ctx.fillStyle = '#686c75';
      ctx.fillRect(ax + 1, ay + 10, 20, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax, ay, 20, 11);
      ctx.fillStyle = '#dce3eb';
      ctx.fillRect(ax + 1, ay + 1, 18, 7);
      ctx.fillStyle = '#eef3f7';
      ctx.fillRect(ax + 1, ay + 1, 18, 1);
      ctx.fillStyle = '#9fa8b3';
      ctx.fillRect(ax + 1, ay + 8, 18, 2);
      // Twin dark circular fan cutouts
      ctx.fillStyle = '#252b33';
      ctx.fillRect(ax + 2, ay + 2, 7, 5);
      ctx.fillRect(ax + 11, ay + 2, 7, 5);
      acFans.push({ cx: ax + 5.5, cy: ay + 4.5 });
      acFans.push({ cx: ax + 14.5, cy: ay + 4.5 });

      // Flanking mezzanine clerestory windows directly under upper roof parapet
      for (const mx of [tx + 1, tx + tw - 12]) {
        ctx.fillStyle = '#1b1e24';
        ctx.fillRect(mx, by + th, 11, 10);
        ctx.fillStyle = '#5ba4cf';
        ctx.fillRect(mx + 1, by + th + 1, 9, 8);
        ctx.fillStyle = '#9cd7f5';
        ctx.fillRect(mx + 2, by + th + 2, 4, 3);
      }
    }

    // --- 5. Grand Central Limestone Tower + Bold "FINANCE" Signboard + 3-Column Glass Bays ---
    // Tower vertical limestone facade (x = cx0..cx0 + cw, y = by + 29..by + bh - 4)
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(cx0 - 1, by + 28, cw + 2, bh - 30);
    ctx.fillStyle = '#ded6c6';
    ctx.fillRect(cx0, by + 29, cw, bh - 32);
    ctx.fillStyle = '#f0eadc';
    ctx.fillRect(cx0, by + 29, 2, bh - 34); // Left sunlit stone edge
    ctx.fillStyle = '#b8b09e';
    ctx.fillRect(cx0 + cw - 2, by + 29, 2, bh - 34); // Right stone shade

    // Refined Architectural Corporate Signboard "— R U D R A — / OMNIVERSE" (66x23, balanced spacing & padding)
    {
      const sy = by + 23, sh = 23;
      const midX = cx0 + cw / 2;
      // Soft drop shadow onto limestone tower
      ctx.fillStyle = 'rgba(20, 24, 30, 0.3)';
      ctx.fillRect(cx0, sy + sh, cw, 2);
      // Crisp outer dark border
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(cx0 - 1, sy, cw + 2, sh);
      // Beveled metallic limestone outer frame
      ctx.fillStyle = '#dfe6ee';
      ctx.fillRect(cx0, sy + 1, cw, sh - 2);
      ctx.fillStyle = '#9aa6b5';
      ctx.fillRect(cx0, sy + sh - 2, cw, 1);
      // Recessed dark navy inner lip
      ctx.fillStyle = '#1b3047';
      ctx.fillRect(cx0 + 1, sy + 2, cw - 2, sh - 4);
      // Deep corporate navy-blue faceplate with subtle top sheen & bottom depth
      ctx.fillStyle = '#325d8c';
      ctx.fillRect(cx0 + 2, sy + 3, cw - 4, sh - 6);
      ctx.fillStyle = '#4373a8';
      ctx.fillRect(cx0 + 2, sy + 3, cw - 4, 2);
      ctx.fillStyle = '#264970';
      ctx.fillRect(cx0 + 2, sy + sh - 5, cw - 4, 2);
      // Subtle corner brass/gold architectural rivets
      ctx.fillStyle = '#d9b566';
      ctx.fillRect(cx0 + 3, sy + 4, 1, 1);
      ctx.fillRect(cx0 + cw - 4, sy + 4, 1, 1);
      ctx.fillRect(cx0 + 3, sy + sh - 5, 1, 1);
      ctx.fillRect(cx0 + cw - 4, sy + sh - 5, 1, 1);

      // Line 1: Wide-tracked warm-gold "R U D R A" flanked by sleek architectural rules
      ctx.fillStyle = '#172a40';
      ctx.fillRect(midX - 23, sy + 8, 6, 1);
      ctx.fillRect(midX + 17, sy + 8, 6, 1);
      ctx.fillStyle = '#e0be6e';
      ctx.fillRect(midX - 23, sy + 7, 6, 1);
      ctx.fillRect(midX + 17, sy + 7, 6, 1);
      drawPixelSignText(ctx, 'RUDRA', midX + 1, sy + 6, '#172a40', 1, 2);
      drawPixelSignText(ctx, 'RUDRA', midX, sy + 5, '#fff3cf', 1, 2);

      // Line 2: Cleanly padded ice-white "OMNIVERSE" with 2px breathing room above & below
      drawPixelSignText(ctx, 'OMNIVERSE', midX + 1, sy + 14, '#172a40', 1, 1);
      drawPixelSignText(ctx, 'OMNIVERSE', midX, sy + 13, '#eef6ff', 1, 1);
    }

    // Symmetrical 3-Bay Tall Glass Curtain Windows in Central Tower (y = by + 48..by + 82)
    {
      const ty0 = by + 48, th0 = 34;
      // Left narrow vertical bay (10px), Wide center double bay (22px), Right narrow vertical bay (10px)
      const towerBays: [number, number, boolean][] = [
        [cx0 + 6, 10, false],
        [cx0 + 22, 22, true],
        [cx0 + 50, 10, false],
      ];
      for (const [bx0, bw0, isDouble] of towerBays) {
        ctx.fillStyle = '#1b1e24';
        ctx.fillRect(bx0, ty0, bw0, th0);
        // 4 vertical glass tiers separated by crisp dark mullions
        const tierY = [ty0 + 1, ty0 + 10, ty0 + 19, ty0 + 27];
        const tierH = [8, 8, 7, 7];
        for (let t = 0; t < 4; t++) {
          if (isDouble) {
            for (const subX of [bx0 + 1, bx0 + 12]) {
              ctx.fillStyle = '#5ea8d4';
              ctx.fillRect(subX, tierY[t], 9, tierH[t]);
              ctx.fillStyle = '#3b7399';
              ctx.fillRect(subX, tierY[t], 9, 1);
              ctx.fillStyle = '#a2dcf7';
              ctx.fillRect(subX + 1, tierY[t] + 2, 4, 3);
            }
          } else {
            ctx.fillStyle = '#5ea8d4';
            ctx.fillRect(bx0 + 1, tierY[t], bw0 - 2, tierH[t]);
            ctx.fillStyle = '#3b7399';
            ctx.fillRect(bx0 + 1, tierY[t], bw0 - 2, 1);
            ctx.fillStyle = '#a2dcf7';
            ctx.fillRect(bx0 + 2, tierY[t] + 2, 4, 3);
          }
        }
      }
    }

    // --- 6. Classical Dentil-Molded Portico, 2 Stout Marble Columns, Double Doors & Wide Stone Steps ---
    {
      const py0 = by + 84; // 384
      // Stepped limestone portico entablature cap protruding 2px wider than tower
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(cx0 - 2, py0, cw + 4, 15);
      ctx.fillStyle = '#f0eadc';
      ctx.fillRect(cx0 - 1, py0 + 1, cw + 2, 3); // Bright upper cornice overhang
      ctx.fillStyle = '#cfc6b4';
      ctx.fillRect(cx0 - 1, py0 + 4, cw + 2, 3);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(cx0 - 1, py0 + 7, cw + 2, 1);
      // Classical carved stone dentil molding teeth row (y = py0 + 8..py0 + 11)
      ctx.fillStyle = '#877d6d';
      ctx.fillRect(cx0, py0 + 8, cw, 4);
      ctx.fillStyle = '#ede7da';
      for (let dx = cx0 + 2; dx < cx0 + cw - 2; dx += 4) {
        ctx.fillRect(dx, py0 + 8, 2, 3);
      }
      ctx.fillStyle = '#c4bba9';
      ctx.fillRect(cx0, py0 + 12, cw, 2);

      // Deep shadowed portico recess behind columns (y = py0 + 15..by + bh - 8)
      const vestY = py0 + 15; // 399
      const vestH = 15;
      ctx.fillStyle = '#4a4640';
      ctx.fillRect(cx0 + 1, vestY, cw - 2, vestH);
      ctx.fillStyle = '#33302c';
      ctx.fillRect(cx0 + 1, vestY, cw - 2, 3); // Deep underside portico shadow

      // Centered Double Sky-Blue Glass Bank Doors
      const doorX = cx0 + 19, doorW = 28;
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(doorX, vestY + 1, doorW, vestH - 1);
      ctx.fillStyle = '#344150';
      ctx.fillRect(doorX + 1, vestY + 2, doorW - 2, vestH - 2);
      ctx.fillStyle = '#6db6de';
      ctx.fillRect(doorX + 2, vestY + 2, 11, vestH - 3);
      ctx.fillRect(doorX + 15, vestY + 2, 11, vestH - 3);
      ctx.fillStyle = '#b4e6fc';
      ctx.fillRect(doorX + 3, vestY + 4, 4, 5);
      ctx.fillRect(doorX + 16, vestY + 4, 4, 5);
      // Twin vertical door handles
      ctx.fillStyle = '#eef5fa';
      ctx.fillRect(doorX + 11, vestY + 8, 1, 3);
      ctx.fillRect(doorX + 16, vestY + 8, 1, 3);

      // 2 Stout Classical Fluted Limestone Columns flanking the entrance (left & right!)
      for (const colX of [cx0 + 6, cx0 + cw - 15]) {
        // Column capital + shaft + square base pedestal
        ctx.fillStyle = '#1b1e24';
        ctx.fillRect(colX - 1, vestY, 11, 23);
        // Molded stone capital (top 2px)
        ctx.fillStyle = '#ede7da';
        ctx.fillRect(colX, vestY + 1, 9, 2);
        // Rounded cylindrical marble column shaft (shading left -> sunlit center -> shaded right)
        ctx.fillStyle = '#b8b09e';
        ctx.fillRect(colX + 1, vestY + 3, 2, 14);
        ctx.fillStyle = '#f2ece0';
        ctx.fillRect(colX + 3, vestY + 3, 3, 14);
        ctx.fillStyle = '#9e9584';
        ctx.fillRect(colX + 6, vestY + 3, 2, 14);
        // Molded column plinth base & stone cheek block
        ctx.fillStyle = '#ded7c8';
        ctx.fillRect(colX, vestY + 17, 9, 3);
        ctx.fillStyle = '#aba393';
        ctx.fillRect(colX, vestY + 20, 9, 2);
      }

      // Wide 4-Tread Limestone Entrance Staircase (between the 2 column pedestals!)
      const stX = cx0 + 16, stY = vestY + 14, stW = 34;
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(stX - 1, stY, stW + 2, 11);
      for (let tread = 0; tread < 3; tread++) {
        const ty = stY + tread * 3;
        ctx.fillStyle = '#ede7da';
        ctx.fillRect(stX, ty, stW, 2);
        ctx.fillStyle = '#a8a091';
        ctx.fillRect(stX, ty + 2, stW, 1);
      }
      // Stepped cheek walls flanking the staircase
      ctx.fillStyle = '#ded7c8';
      ctx.fillRect(cx0 + 4, stY + 5, 11, 5);
      ctx.fillRect(cx0 + cw - 15, stY + 5, 11, 5);
      ctx.fillStyle = '#9e9584';
      ctx.fillRect(cx0 + 4, stY + 9, 11, 2);
      ctx.fillRect(cx0 + cw - 15, stY + 9, 11, 2);
    }

    // Collision: wraparound hedges + wings + stepped upper roof (leaves generous 24px front & 22px right sidewalk!)
    markWalkRect(153, by + 14, 197, bh - 14, WALK_BLOCKED);
    markWalkRect(bx + 42, by, 88, 16, WALK_BLOCKED);
    doors.push({ x: cx0 + cw / 2, y: by + bh + 8, label: 'RUDRA-OMNIVERSE' });
  }

  // --- ISLAND 5 (Middle-Center: Detailed HQ Modern Office + Glass Atrium + Pocket Park, x=430..698, y=194..298) ---
  drawSidewalkIsland(430, 194, 268, 104);

  // Lush Pocket Park on right half (x=606..684, y=204..276 — full green lawn with detailed flowers & benches!)
  drawGrassLawn(606, 204, 78, 72);

  // Detailed botanical wildflower & daisy tuft helper (green blades + 3x3 cross florets with golden centers!)
  const drawFlowerTuft = (tx: number, ty: number, petal: string, center: string, accentPetal?: string) => {
    // Leafy stem base
    ctx.fillStyle = '#2d5c1e';
    ctx.fillRect(tx - 2, ty + 1, 6, 2);
    ctx.fillStyle = '#4e9132';
    ctx.fillRect(tx - 3, ty, 3, 2);
    ctx.fillRect(tx + 1, ty, 3, 2);
    // Primary 3x3 cross blossom
    ctx.fillStyle = petal;
    ctx.fillRect(tx, ty - 2, 1, 3);
    ctx.fillRect(tx - 1, ty - 1, 3, 1);
    ctx.fillStyle = center;
    ctx.fillRect(tx, ty - 1, 1, 1);
    // Companion secondary bud
    if (accentPetal) {
      ctx.fillStyle = accentPetal;
      ctx.fillRect(tx + 3, ty - 1, 2, 2);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(tx + 3, ty - 1, 1, 1);
    }
  };

  drawFlowerTuft(614, 245, '#ffffff', '#f5cf42', '#ffd1e3');
  drawFlowerTuft(620, 264, '#fff7c2', '#f0a630');
  drawFlowerTuft(660, 244, '#ffffff', '#f5cf42', '#e0b3ff');
  drawFlowerTuft(654, 259, '#ffebf5', '#f5cf42', '#ffffff');
  drawFlowerTuft(636, 237, '#ffe885', '#e08b26');
  drawFlowerTuft(666, 261, '#ffffff', '#f5cf42');

  // Ornamental upright pixel-art shrub helper (used for atrium cypress + center park sapling)
  const drawUprightShrub = (cx: number, cy: number, rx: number, ry: number, seed: number) => {
    // Trunk + ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(Math.round(cx - rx * 0.8), Math.round(cy + ry - 1), Math.round(rx * 1.6), 3);
    ctx.fillStyle = '#261a12';
    ctx.fillRect(Math.round(cx - 2), Math.round(cy + ry - 3), 4, 5);
    ctx.fillStyle = '#6b4428';
    ctx.fillRect(Math.round(cx - 1), Math.round(cy + ry - 3), 2, 4);

    const pal = ['#a8eb63', '#7bc744', '#529932', '#356e24', '#1f4519'];
    const inside = (x: number, y: number, pad = 0) => {
      const taper = y < cy ? 0.85 : 1.05;
      const dx = (x - cx) / (rx * taper + pad);
      const dy = (y - cy) / (ry + pad);
      return dx * dx + dy * dy <= 1;
    };
    ctx.fillStyle = '#182414';
    for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 1); y++) {
      for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
        if (inside(x, y, 0.9)) ctx.fillRect(x, y, 1, 1);
      }
    }
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
        if (!inside(x, y, 0)) continue;
        const n = (hash2D(x * 1.9 + seed * 17, y * 2.1) - 0.5) * 0.55;
        const shade = -(x - cx) / (rx * 1.6) - (y - cy) / (ry * 1.3) + n;
        ctx.fillStyle =
          shade > 0.45
            ? pal[0]
            : shade > 0.14
              ? pal[1]
              : shade > -0.18
                ? pal[2]
                : shade > -0.48
                  ? pal[3]
                  : pal[4];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  };

  // Center-right park sapling + rich multi-layered blooming hydrangea flower mound!
  drawUprightShrub(648, 241, 5.5, 8.2, 83);
  {
    const fx = 631, fy = 256;
    // Soft ground shadow beneath blooming bush
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(fx - 9, fy + 5, 19, 3);

    // Organic sculpted leafy shrub base (pixel-by-pixel scalloped 4-tone foliage!)
    const fLobes = [
      { cx: fx, cy: fy, rx: 8.2, ry: 6.2 },
      { cx: fx - 5, cy: fy + 1.5, rx: 4.8, ry: 4.4 },
      { cx: fx + 5, cy: fy + 1.5, rx: 4.8, ry: 4.4 },
      { cx: fx, cy: fy - 3, rx: 5.5, ry: 4.0 },
    ];
    const insideF = (x: number, y: number, pad = 0) =>
      fLobes.some((l) => ((x - l.cx) / (l.rx + pad)) ** 2 + ((y - l.cy) / (l.ry + pad)) ** 2 <= 1);

    ctx.fillStyle = '#182414';
    for (let y = fy - 8; y <= fy + 7; y++) {
      for (let x = fx - 11; x <= fx + 11; x++) {
        if (insideF(x, y, 0.9)) ctx.fillRect(x, y, 1, 1);
      }
    }
    const fLeafPal = ['#8fd955', '#5aa636', '#3a7525', '#214a18'];
    for (let y = fy - 7; y <= fy + 6; y++) {
      for (let x = fx - 10; x <= fx + 10; x++) {
        if (!insideF(x, y, 0)) continue;
        const n = (hash2D(x * 2.1, y * 2.3) - 0.5) * 0.6;
        const shade = -(y - fy) * 0.12 - (x - fx) * 0.04 + n;
        ctx.fillStyle =
          shade > 0.35
            ? fLeafPal[0]
            : shade > 0.0
              ? fLeafPal[1]
              : shade > -0.35
                ? fLeafPal[2]
                : fLeafPal[3];
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Layered multi-tone pixel flower florets (dark petal base + bright petals + glowing pollen center!)
    const drawFloret = (px: number, py: number, dark: string, light: string, core: string) => {
      ctx.fillStyle = dark;
      ctx.fillRect(px - 1, py - 1, 3, 3);
      ctx.fillStyle = light;
      ctx.fillRect(px, py - 1, 1, 3);
      ctx.fillRect(px - 1, py, 3, 1);
      ctx.fillStyle = core;
      ctx.fillRect(px, py, 1, 1);
    };

    drawFloret(fx - 4, fy - 3, '#8f4ec4', '#d89eff', '#fff5c2'); // Lavender
    drawFloret(fx, fy - 5, '#c74c8e', '#ff9ed2', '#fff7cc');     // Rose-pink crown
    drawFloret(fx + 4, fy - 3, '#527cd4', '#9ec7ff', '#ffffff'); // Periwinkle blue
    drawFloret(fx - 6, fy, '#527cd4', '#a8ceff', '#fff5c2');     // Left blue cluster
    drawFloret(fx - 2, fy - 1, '#c74c8e', '#ffb3dc', '#ffe878'); // Center pink
    drawFloret(fx + 2, fy - 1, '#8f4ec4', '#e0b0ff', '#ffffff'); // Center lavender
    drawFloret(fx + 6, fy, '#c74c8e', '#ffa3d4', '#fff5c2');     // Right pink
    drawFloret(fx - 3, fy + 2, '#9eb4d4', '#ffffff', '#ffe570'); // Lower white
    drawFloret(fx + 2, fy + 2, '#527cd4', '#a6ccff', '#fff5c2'); // Lower periwinkle
  }

  // Park benches: 2 enhanced front-facing benches along bottom curb + 1 enhanced vertical bench on right edge
  drawDetailedFrontBench(ctx, 608, 269, 24);
  drawDetailedFrontBench(ctx, 646, 269, 24);
  {
    // Enhanced right-edge side-facing bench (facing left into the pocket park)
    const sx = 673, sy = 242;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(sx + 1, sy + 18, 10, 3);
    ctx.fillRect(sx, sy + 2, 10, 16);
    // Sturdy cast-iron legs
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(sx + 1, sy + 16, 3, 4);
    ctx.fillRect(sx + 7, sy + 16, 3, 4);
    ctx.fillStyle = '#5c6675';
    ctx.fillRect(sx + 2, sy + 17, 1, 2);
    ctx.fillRect(sx + 8, sy + 17, 1, 2);
    // Crisp dark silhouette
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(sx + 6, sy, 5, 18);     // Taller backrest on right
    ctx.fillRect(sx, sy + 2, 7, 15);     // Seat extending left
    // Sculpted cast-iron armrests (top & bottom)
    ctx.fillStyle = '#333a45';
    ctx.fillRect(sx + 1, sy + 2, 9, 2);
    ctx.fillRect(sx + 1, sy + 15, 9, 2);
    ctx.fillStyle = '#737f91';
    ctx.fillRect(sx + 2, sy + 2, 7, 1);
    ctx.fillRect(sx + 2, sy + 15, 7, 1);
    // Wooden slatted seat extending left (2 oak slats + seam + front lip)
    ctx.fillStyle = '#854d23';
    ctx.fillRect(sx + 1, sy + 4, 1, 11);
    ctx.fillStyle = '#bd7a44';
    ctx.fillRect(sx + 2, sy + 4, 2, 11);
    ctx.fillStyle = '#3d2212';
    ctx.fillRect(sx + 4, sy + 4, 1, 11);
    ctx.fillStyle = '#e0a269';
    ctx.fillRect(sx + 5, sy + 4, 1, 11);
    // Iron bolts on seat slats
    ctx.fillStyle = '#252a32';
    ctx.fillRect(sx + 2, sy + 5, 1, 1);
    ctx.fillRect(sx + 2, sy + 13, 1, 1);
    ctx.fillRect(sx + 5, sy + 5, 1, 1);
    ctx.fillRect(sx + 5, sy + 13, 1, 1);
    // Tall slanted wooden backrest on right (2 shaded oak slats + highlight)
    ctx.fillStyle = '#5c3216';
    ctx.fillRect(sx + 6, sy + 2, 1, 14);
    ctx.fillStyle = '#a86836';
    ctx.fillRect(sx + 7, sy + 1, 1, 16);
    ctx.fillStyle = '#d9995e';
    ctx.fillRect(sx + 8, sy + 1, 2, 16);
    ctx.fillStyle = '#ebba82';
    ctx.fillRect(sx + 9, sy + 3, 1, 4);
    ctx.fillRect(sx + 9, sy + 10, 1, 4);
  }
  markWalkRect(606, 204, 78, 74, WALK_BLOCKED);

  // Detailed HQ Modern Office + Stepped Glass Atrium Wing (x=470..606, y=195..281)
  {
    const bx = 470, by = 195, bw = 104, bh = 86, roofH = 38;

    // --- 1. Stepped Right Sloped Glass Atrium Wing (x=573..606, y=211..278) ---
    {
      const ax = bx + bw - 1; // 573
      const ay = by + 16;     // 211
      const aw = 34, ah = 67;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(ax + 2, ay + ah, aw, 4);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax, ay, aw, ah);
      // Outer metallic skylight parapet frame
      ctx.fillStyle = '#dce3eb';
      ctx.fillRect(ax, ay + 1, aw - 1, 35);
      ctx.fillStyle = '#b4bfc9';
      ctx.fillRect(ax + aw - 3, ay + 2, 2, 34);
      // 3-tier sloped sky-blue glass skylight roof
      ctx.fillStyle = '#1f2e3d';
      ctx.fillRect(ax + 1, ay + 3, aw - 4, 31);
      for (let tier = 0; tier < 3; tier++) {
        const ty = ay + 4 + tier * 10;
        const th = tier === 2 ? 9 : 9;
        // Left shadowed sky-blue glass (cast shadow from taller HQ main block)
        ctx.fillStyle = '#4f91bd';
        ctx.fillRect(ax + 1, ty, 11, th);
        // Right bright sunlit glass with diagonal reflection sheen
        ctx.fillStyle = '#73bde6';
        ctx.fillRect(ax + 12, ty, aw - 16, th);
        ctx.fillStyle = '#b8e8fc';
        ctx.fillRect(ax + 14, ty + 1, aw - 20, 4);
        ctx.fillStyle = '#e0f6ff';
        ctx.fillRect(ax + 17, ty + 2, 7, 2);
      }
      // Crisp horizontal aluminum skylight mullions
      ctx.fillStyle = '#243447';
      ctx.fillRect(ax + 1, ay + 13, aw - 4, 1);
      ctx.fillRect(ax + 1, ay + 23, aw - 4, 1);

      // Lower mezzanine fascia + dark ribbon window + concrete base wall
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax, ay + 36, aw, 1);
      ctx.fillStyle = '#c5cdd6';
      ctx.fillRect(ax, ay + 37, aw - 1, 6);
      ctx.fillStyle = '#9aa3ad';
      ctx.fillRect(ax, ay + 37, 10, 6); // Main-building cast shadow
      // Horizontal dark-tinted glass mezzanine window
      ctx.fillStyle = '#1f2b38';
      ctx.fillRect(ax, ay + 43, aw - 1, 1);
      ctx.fillStyle = '#5e7e99';
      ctx.fillRect(ax, ay + 44, aw - 1, 10);
      ctx.fillStyle = '#89aec9';
      ctx.fillRect(ax + 12, ay + 45, aw - 14, 4);
      ctx.fillStyle = '#253240';
      ctx.fillRect(ax, ay + 54, aw - 1, 1);
      // Lower concrete base wall
      ctx.fillStyle = '#aeb6bf';
      ctx.fillRect(ax, ay + 55, aw - 1, ah - 56);
      ctx.fillStyle = '#8f98a3';
      ctx.fillRect(ax, ay + 55, 11, ah - 56);

      // Small green-accented utility/water kiosk on right corner of atrium + upright cypress shrub
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax + aw - 10, ay + ah - 15, 9, 15);
      ctx.fillStyle = '#c2ccd6';
      ctx.fillRect(ax + aw - 9, ay + ah - 14, 7, 13);
      ctx.fillStyle = '#5aa897';
      ctx.fillRect(ax + aw - 9, ay + ah - 9, 7, 5);
      drawUprightShrub(ax + 12, ay + ah - 8, 5, 7.5, 91);
    }

    // --- 2. Main HQ Parapet Roof + 2 AC Units + Corporate Blue "HQ" Roof Badge ---
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(bx + 3, by + bh, bw - 2, 5);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by, bw, bh);

    // Metallic cool-grey parapet walls
    ctx.fillStyle = '#c6ced6';
    ctx.fillRect(bx + 1, by + 1, bw - 2, roofH);
    ctx.fillStyle = '#e6ecf2';
    ctx.fillRect(bx + 1, by + 1, bw - 2, 2);
    ctx.fillRect(bx + 1, by + 1, 2, roofH - 6);
    ctx.fillStyle = '#9ea7b2';
    ctx.fillRect(bx + bw - 3, by + 2, 2, roofH - 7);

    // Recessed cool-grey roof deck
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + 5, by + 4, bw - 10, roofH - 11);
    ctx.fillStyle = '#9298a2';
    ctx.fillRect(bx + 6, by + 5, bw - 12, roofH - 13);
    ctx.fillStyle = '#787e88';
    ctx.fillRect(bx + 6, by + 5, bw - 12, 2);
    ctx.fillRect(bx + 6, by + 7, 2, roofH - 15);

    // Front roof cornice band (y = by + 31..by + 38)
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + roofH - 7, bw, 1);
    ctx.fillStyle = '#e6ecf2';
    ctx.fillRect(bx + 1, by + roofH - 6, bw - 2, 2);
    ctx.fillStyle = '#c3ccd5';
    ctx.fillRect(bx + 1, by + roofH - 4, bw - 2, 3);
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(bx + 1, by + roofH - 1, bw - 2, 1);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + roofH, bw, 1);

    // 2 Detailed AC fan units side-by-side on top-left roof (live spinning fans!)
    for (const ax of [bx + 11, bx + 30]) {
      const ay = by + 7;
      ctx.fillStyle = '#676d77';
      ctx.fillRect(ax + 2, ay + 2, 16, 14);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax, ay, 16, 14);
      ctx.fillStyle = '#dce3eb';
      ctx.fillRect(ax + 1, ay + 1, 14, 9);
      ctx.fillStyle = '#eef3f7';
      ctx.fillRect(ax + 1, ay + 1, 14, 1);
      ctx.fillStyle = '#9fa8b3';
      ctx.fillRect(ax + 1, ay + 10, 14, 3);
      ctx.fillStyle = '#252b33';
      ctx.fillRect(ax + 4, ay + 2, 8, 7);
      ctx.fillStyle = '#1a1f26';
      ctx.fillRect(ax + 5, ay + 3, 6, 5);
      acFans.push({ cx: ax + 8, cy: ay + 5.5 });
    }

    // Bold Corporate-Blue "RUDRANEX" Roof Plaque (lower-right roof deck)
    {
      const qx = bx + bw - 53, qy = by + 17, qw = 47, qh = 14;
      ctx.fillStyle = '#606670';
      ctx.fillRect(qx + 2, qy + 2, qw, qh);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(qx, qy, qw, qh);
      ctx.fillStyle = '#4b7ca8';
      ctx.fillRect(qx + 1, qy + 1, qw - 2, qh - 2);
      ctx.fillStyle = '#79a8d4';
      ctx.fillRect(qx + 1, qy + 1, qw - 2, 2);
      ctx.fillStyle = '#365f85';
      ctx.fillRect(qx + 1, qy + qh - 3, qw - 2, 2);
      drawPixelSignText(ctx, 'RUDRANEX', qx + qw / 2 + 1, qy + 6, '#1b2f45', 1);
      drawPixelSignText(ctx, 'RUDRANEX', qx + qw / 2, qy + 5, '#f2f7fc', 1);
    }

    // --- 3. 7-Column x 2-Row Tall Glass Curtain Wall + Right Architectural Concrete Pylon ---
    const wy = by + roofH + 1; // 234
    const wh = bh - roofH - 2; // 46px
    // Light metallic border trim around facade
    ctx.fillStyle = '#c5cdd6';
    ctx.fillRect(bx + 1, wy, bw - 2, wh);
    // Sleek concrete architectural pylon on right 18px of facade
    const pylonX = bx + bw - 18;
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(pylonX - 1, wy, 1, wh);
    ctx.fillStyle = '#b4bcc4';
    ctx.fillRect(pylonX, wy, 17, wh);
    ctx.fillStyle = '#d3dae2';
    ctx.fillRect(pylonX, wy, 2, wh);
    ctx.fillStyle = '#8e96a0';
    ctx.fillRect(pylonX, wy, 17, 2);
    ctx.fillRect(pylonX + 15, wy, 2, wh);
    // Tiny twin recessed wall switches / plaques near lower right pylon
    ctx.fillStyle = '#6c747e';
    ctx.fillRect(pylonX + 3, by + bh - 12, 3, 4);
    ctx.fillRect(pylonX + 8, by + bh - 12, 3, 4);
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(pylonX + 4, by + bh - 11, 1, 2);
    ctx.fillRect(pylonX + 9, by + bh - 11, 1, 2);

    // 7-column x 2-row sky-blue vertical curtain-wall glass (x = bx + 3 .. pylonX - 2, 81px wide)
    const gx0 = bx + 3;
    const gw = pylonX - 2 - gx0; // 81px = 7 cols * 11px + 4px
    const gh = wh - 3;
    ctx.fillStyle = '#1f2933';
    ctx.fillRect(gx0, wy, gw, gh);

    const row1H = 20;
    const row2Y = wy + row1H + 3;
    const row2H = gh - row1H - 4;
    // Horizontal steel spandrel beam between floor 1 & floor 2
    ctx.fillStyle = '#2a333d';
    ctx.fillRect(gx0, wy + row1H, gw, 3);
    ctx.fillStyle = '#536170';
    ctx.fillRect(gx0, wy + row1H + 1, gw, 1);

    for (let col = 0; col < 7; col++) {
      const px0 = gx0 + 1 + col * 11;
      const pw0 = col === 6 ? gw - 1 - col * 11 - 1 : 9;
      for (const [ry, rh] of [
        [wy + 1, row1H - 1],
        [row2Y, row2H],
      ]) {
        ctx.fillStyle = '#5da8d4';
        ctx.fillRect(px0, ry, pw0, rh);
        ctx.fillStyle = '#3b7499';
        ctx.fillRect(px0, ry, pw0, 2);
        // Glossy diagonal sky reflections sweeping across vertical glass panes
        ctx.fillStyle = '#9dd9f5';
        for (let s = 2; s < rh - 1; s++) {
          const rx = px0 + rh - s - 7;
          if (rx >= px0 + 1 && rx < px0 + pw0 - 2) {
            ctx.fillRect(rx, ry + s, 3, 1);
          }
        }
        ctx.fillStyle = '#d1f0ff';
        ctx.fillRect(px0 + 2, ry + 3, 2, 3);
      }
    }

    // --- 4. Cantilevered Modern "HQ" Portico Entrance + Double Glass Doors ---
    {
      const ex = bx + 48, ey = by + bh - 23, ew = 34;
      // Double glass doors recessed beneath portico
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ex + 4, ey + 10, 26, 15);
      ctx.fillStyle = '#344150';
      ctx.fillRect(ex + 5, ey + 11, 24, 13);
      ctx.fillStyle = '#6db6de';
      ctx.fillRect(ex + 6, ey + 11, 10, 13);
      ctx.fillRect(ex + 18, ey + 11, 10, 13);
      ctx.fillStyle = '#b4e6fc';
      ctx.fillRect(ex + 7, ey + 13, 3, 5);
      ctx.fillRect(ex + 19, ey + 13, 3, 5);
      // Twin vertical door handles
      ctx.fillStyle = '#eef5fa';
      ctx.fillRect(ex + 14, ey + 16, 1, 3);
      ctx.fillRect(ex + 19, ey + 16, 1, 3);

      // Sleek left & right steel canopy support columns extending to sidewalk
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ex + 1, ey + 10, 4, 16);
      ctx.fillRect(ex + ew - 5, ey + 10, 4, 16);
      ctx.fillStyle = '#cfd6de';
      ctx.fillRect(ex + 2, ey + 11, 2, 14);
      ctx.fillRect(ex + ew - 4, ey + 11, 2, 14);

      // Beveled silver-white portico lintel canopy
      ctx.fillStyle = 'rgba(18, 24, 30, 0.34)';
      ctx.fillRect(ex + 4, ey + 11, ew - 8, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ex, ey + 6, ew, 5);
      ctx.fillStyle = '#e8eef5';
      ctx.fillRect(ex + 1, ey + 7, ew - 2, 2);
      ctx.fillStyle = '#a7b2bd';
      ctx.fillRect(ex + 1, ey + 9, ew - 2, 1);

      // Corporate-blue "RUDRANEX" entrance plaque mounted on top of portico canopy
      const hw = 45, hh = 11;
      const hx = ex + Math.round((ew - hw) / 2), hy = ey - 3;
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(hx, hy, hw, hh);
      ctx.fillStyle = '#4b7ca8';
      ctx.fillRect(hx + 1, hy + 1, hw - 2, hh - 2);
      ctx.fillStyle = '#79a8d4';
      ctx.fillRect(hx + 1, hy + 1, hw - 2, 1);
      drawPixelSignText(ctx, 'RUDRANEX', hx + hw / 2 + 1, hy + 4, '#1b2f45', 1);
      drawPixelSignText(ctx, 'RUDRANEX', hx + hw / 2, hy + 3, '#f2f7fc', 1);
    }

    // --- 5. Left Front Bench, Concrete Directory Monument Sign & Left Bike Rack ---
    drawDetailedFrontBench(ctx, bx + 5, by + bh - 7, 25);
    // Grey concrete directory monument sign right of HQ entrance
    {
      const mx = bx + bw - 17, my = by + bh - 3;
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(mx + 1, my + 10, 18, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(mx + 2, my + 9, 2, 3);
      ctx.fillRect(mx + 14, my + 9, 2, 3);
      ctx.fillRect(mx, my, 18, 10);
      ctx.fillStyle = '#d4dce4';
      ctx.fillRect(mx + 1, my + 1, 16, 8);
      ctx.fillStyle = '#5a6673';
      ctx.fillRect(mx + 2, my + 2, 14, 6);
      // Tiny pixel directory lettering lines
      ctx.fillStyle = '#dce6f0';
      ctx.fillRect(mx + 4, my + 3, 10, 1);
      ctx.fillRect(mx + 4, my + 5, 7, 1);
      ctx.fillRect(mx + 12, my + 5, 2, 1);
    }
    drawBikeRack(ctx, 444, 276, 3);

    markWalkRect(bx, by, bw + 36, bh, WALK_BLOCKED);
    doors.push({ x: bx + 65, y: by + bh + 8, label: 'RUDRANEX' });
  }

  // --- ISLAND 6 (Bottom-Center: Grand 16-Bit Retro SHOPPING MALL + Promenade, x=430..698, y=338..454) ---
  drawSidewalkIsland(430, 338, 268, 116);

  // Flanking ornamental grass planter strips on left & right edges of the mall plaza
  drawGrassLawn(444, 354, 24, 50);
  drawGrassLawn(668, 354, 20, 44);
  // Colorful botanical wildflower tufts on the flanking lawns
  const mallFlowerTufts: [number, number, string, string][] = [
    [452, 396, '#ff99c2', '#fff3ad'],
    [460, 399, '#ffffff', '#f5cf42'],
    [674, 389, '#ffd24d', '#fff8d6'],
    [681, 393, '#d4a6ff', '#ffffff'],
  ];
  for (const [tx, ty, petal, core] of mallFlowerTufts) {
    ctx.fillStyle = '#366e24';
    ctx.fillRect(tx - 1, ty + 1, 3, 2);
    ctx.fillStyle = petal;
    ctx.fillRect(tx, ty - 1, 1, 3);
    ctx.fillRect(tx - 1, ty, 3, 1);
    ctx.fillStyle = core;
    ctx.fillRect(tx, ty, 1, 1);
  }

  // Grand Retro Pixel-Art SHOPPING MALL (x=472..664, y=338..424 — 24px open shopping promenade below!)
  {
    const bx = 472, by = 338, bw = 192, bh = 86, roofH = 31;
    const midX = bx + bw / 2; // 568

    // Soft ground shadow onto shopping promenade pavers
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(bx + 3, by + bh, bw - 2, 5);

    // Crisp outer building silhouette border
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by, bw, bh);

    // --- 1. Champagne-Limestone Parapet Roof + Central Barrel-Vaulted Glass Skylight Dome ---
    ctx.fillStyle = '#d9cfc0';
    ctx.fillRect(bx + 1, by + 1, bw - 2, roofH);
    ctx.fillStyle = '#f2ebe0';
    ctx.fillRect(bx + 1, by + 1, bw - 2, 2); // Sunlit top rim
    ctx.fillRect(bx + 1, by + 1, 2, roofH - 6);
    ctx.fillStyle = '#b0a594';
    ctx.fillRect(bx + bw - 3, by + 2, 2, roofH - 7);

    // Recessed slate-grey roof deck
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx + 5, by + 4, bw - 10, roofH - 10);
    ctx.fillStyle = '#858b96';
    ctx.fillRect(bx + 6, by + 5, bw - 12, roofH - 12);
    ctx.fillStyle = '#6d737d';
    ctx.fillRect(bx + 6, by + 5, bw - 12, 2);

    // Left Roof Wing: 2 Detailed Spinning AC Units
    for (const ax of [bx + 9, bx + 28]) {
      const ay = by + 7;
      ctx.fillStyle = '#5e646e';
      ctx.fillRect(ax + 2, ay + 2, 16, 13);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(ax, ay, 16, 13);
      ctx.fillStyle = '#dce3eb';
      ctx.fillRect(ax + 1, ay + 1, 14, 8);
      ctx.fillStyle = '#eef3f7';
      ctx.fillRect(ax + 1, ay + 1, 14, 1);
      ctx.fillStyle = '#9fa8b3';
      ctx.fillRect(ax + 1, ay + 9, 14, 3);
      ctx.fillStyle = '#252b33';
      ctx.fillRect(ax + 4, ay + 2, 8, 6);
      acFans.push({ cx: ax + 8, cy: ay + 5 });
    }

    // Right Roof Wing: Twin Solar Panel + Compact Elevator Headhouse
    {
      const spx = bx + 143, spy = by + 7;
      ctx.fillStyle = '#5e646e';
      ctx.fillRect(spx + 1, spy + 12, 20, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(spx, spy, 20, 12);
      ctx.fillStyle = '#d4dde6';
      ctx.fillRect(spx + 1, spy + 1, 18, 10);
      ctx.fillStyle = '#2d4b82';
      ctx.fillRect(spx + 2, spy + 2, 16, 8);
      ctx.fillStyle = '#6389c7';
      ctx.fillRect(spx + 7, spy + 2, 1, 8);
      ctx.fillRect(spx + 12, spy + 2, 1, 8);
      ctx.fillRect(spx + 2, spy + 6, 16, 1);

      // Rooftop elevator penthouse
      const phx = bx + 168, phy = by + 6;
      ctx.fillStyle = '#5e646e';
      ctx.fillRect(phx + 2, phy + 2, 15, 14);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(phx, phy, 15, 14);
      ctx.fillStyle = '#cfd6de';
      ctx.fillRect(phx + 1, phy + 1, 13, 8);
      ctx.fillStyle = '#e8eef5';
      ctx.fillRect(phx + 1, phy + 1, 13, 2);
      ctx.fillStyle = '#9ea7b3';
      ctx.fillRect(phx + 1, phy + 9, 13, 4);
      ctx.fillStyle = '#3d4652';
      ctx.fillRect(phx + 4, phy + 10, 7, 2);
    }

    // Center Signature Barrel-Vaulted Glass Skylight Dome (x = bx + 53..bx + 139, 86x20)
    {
      const dx = bx + 53, dy = by + 3, dw = 86, dh = 20;
      ctx.fillStyle = '#5e646e';
      ctx.fillRect(dx + 2, dy + dh, dw - 2, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(dx, dy, dw, dh);
      // Curved barrel-vault glass gradient (rear shade -> bright sunlit crown -> front slope)
      ctx.fillStyle = '#488bb5';
      ctx.fillRect(dx + 2, dy + 1, dw - 4, 4);
      ctx.fillStyle = '#6ab7e0';
      ctx.fillRect(dx + 2, dy + 5, dw - 4, 4);
      ctx.fillStyle = '#b4e7fc';
      ctx.fillRect(dx + 2, dy + 9, dw - 4, 3); // Sunlit glass crown ridge
      ctx.fillStyle = '#e3f8ff';
      ctx.fillRect(dx + 4, dy + 9, dw - 8, 1); // Specular glint
      ctx.fillStyle = '#62add6';
      ctx.fillRect(dx + 2, dy + 12, dw - 4, 4);
      ctx.fillStyle = '#4687b0';
      ctx.fillRect(dx + 2, dy + 16, dw - 4, 3);
      // Curved metallic structural arch ribs across the skylight
      for (let rx = dx + 2; rx <= dx + dw - 3; rx += 12) {
        ctx.fillStyle = '#253445';
        ctx.fillRect(rx, dy + 1, 2, dh - 2);
        ctx.fillStyle = '#dce5ee';
        ctx.fillRect(rx, dy + 2, 1, dh - 4);
      }
      // End steel arch caps
      ctx.fillStyle = '#cfd8e0';
      ctx.fillRect(dx + 1, dy + 1, 2, dh - 2);
      ctx.fillRect(dx + dw - 3, dy + 1, 2, dh - 2);
    }

    // Front Roof Cornice Band with Coral-Rose Mall Accent Stripe (y = by + 24..by + 31)
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + 24, bw, 1);
    ctx.fillStyle = '#f2ebe0';
    ctx.fillRect(bx + 1, by + 25, bw - 2, 2);
    ctx.fillStyle = '#d4555e';
    ctx.fillRect(bx + 1, by + 27, bw - 2, 2); // Signature vibrant mall cornice stripe
    ctx.fillStyle = '#99343c';
    ctx.fillRect(bx + 1, by + 29, bw - 2, 1);
    ctx.fillStyle = '#1b1e24';
    ctx.fillRect(bx, by + 30, bw, 1);

    // --- 2. Two-Story Retail Mall Facade (y = by + 31..by + 85) ---
    const wy = by + roofH; // 369
    const wh = bh - roofH - 1; // 54px
    // Warm cream-limestone main facade wall
    ctx.fillStyle = '#e3dbcd';
    ctx.fillRect(bx + 1, wy, bw - 2, wh);
    ctx.fillStyle = '#bfb6a6';
    ctx.fillRect(bx + 1, wy, bw - 2, 2); // Top cornice shadow

    // Upper 2nd-Floor Gallery Windows (left & right wings, y = wy + 3..wy + 18)
    for (const [wx0, ww0] of [
      [bx + 6, 52],
      [bx + bw - 58, 52],
    ]) {
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(wx0, wy + 3, ww0, 15);
      // 4 sunlit panoramic upper-floor gallery panes with warm mall interior glow
      for (let p = 0; p < 4; p++) {
        const px0 = wx0 + 1 + p * 13;
        const pw0 = p === 3 ? wx0 + ww0 - 1 - px0 : 12;
        ctx.fillStyle = '#62add6';
        ctx.fillRect(px0, wy + 4, pw0, 13);
        // Subtle warm indoor mall ceiling lights peeking behind glass
        ctx.fillStyle = '#92d1ed';
        ctx.fillRect(px0 + 1, wy + 5, pw0 - 2, 6);
        ctx.fillStyle = '#fff0b8';
        ctx.fillRect(px0 + 3, wy + 6, 4, 2);
        ctx.fillStyle = '#d4f3ff';
        ctx.fillRect(px0 + 1, wy + 5, 2, 3);
      }
      // Cream horizontal window sill ledge
      ctx.fillStyle = '#f2ebe0';
      ctx.fillRect(wx0 - 1, wy + 18, ww0 + 2, 2);
      ctx.fillStyle = '#aba191';
      ctx.fillRect(wx0 - 1, wy + 20, ww0 + 2, 1);
    }

    // Center Double-Height Glass Atrium Backdrop (x = bx + 62..bx + 130, y = wy..by + bh - 1)
    {
      const gx0 = bx + 62, gw = 68;
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(gx0, wy, gw, wh);
      ctx.fillStyle = '#5ba4cf';
      ctx.fillRect(gx0 + 1, wy + 1, gw - 2, 25);
      // Diagonal sky reflections across upper atrium curtain glass
      ctx.fillStyle = '#9dd9f5';
      for (let d = 0; d < gw - 6; d += 14) {
        for (let s = 0; s < 22; s++) {
          const rx = gx0 + 2 + d + Math.floor((22 - s) * 0.5);
          if (rx >= gx0 + 2 && rx < gx0 + gw - 3) ctx.fillRect(rx, wy + 2 + s, 3, 1);
        }
      }
      ctx.fillStyle = '#243547';
      for (let mx = gx0 + 17; mx < gx0 + gw - 4; mx += 17) ctx.fillRect(mx, wy + 1, 1, 25);
      ctx.fillRect(gx0 + 1, wy + 13, gw - 2, 1);

      // Warm illuminated interior mall lobby floor & grand automatic glass sliding doors
      ctx.fillStyle = '#f2dea8';
      ctx.fillRect(gx0 + 12, wy + 30, gw - 24, wh - 30);
      ctx.fillStyle = '#d9bc7a';
      ctx.fillRect(gx0 + 12, wy + 30, gw - 24, 5);

      // 4-panel automatic sliding glass doors (bx + 76..bx + 116)
      const doorX = gx0 + 14, doorY = wy + 30, doorW = 40, doorH = wh - 30;
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(doorX, doorY, doorW, doorH);
      for (let dp = 0; dp < 4; dp++) {
        const px0 = doorX + 1 + dp * 10;
        const pw0 = dp === 3 ? doorX + doorW - 1 - px0 : 9;
        ctx.fillStyle = dp === 1 || dp === 2 ? '#8ed4f5' : '#65b0db';
        ctx.fillRect(px0, doorY + 1, pw0, doorH - 2);
        // Warm mall glow peeking through bottom of glass doors
        ctx.fillStyle = '#fae8b6';
        ctx.fillRect(px0 + 1, doorY + doorH - 9, pw0 - 2, 7);
        ctx.fillStyle = '#d9f4ff';
        ctx.fillRect(px0 + 1, doorY + 3, 3, 6);
        // Silver horizontal push-bar across doors
        ctx.fillStyle = '#edf3f7';
        ctx.fillRect(px0 + 1, doorY + 11, pw0 - 2, 1);
      }

      // Glowing Left & Right Mall Promotional Poster Lightboxes flanking the entrance!
      // Left: Coral-red & gold SALE display box
      ctx.fillStyle = '#d4dde6';
      ctx.fillRect(gx0 + 2, doorY + 2, 10, 18);
      ctx.fillStyle = '#d94552';
      ctx.fillRect(gx0 + 3, doorY + 3, 8, 16);
      ctx.fillStyle = '#ffe575';
      ctx.fillRect(gx0 + 4, doorY + 5, 6, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx0 + 4, doorY + 10, 6, 2);
      ctx.fillRect(gx0 + 5, doorY + 14, 4, 2);
      // Right: Teal & cream promo display box
      ctx.fillStyle = '#d4dde6';
      ctx.fillRect(gx0 + gw - 12, doorY + 2, 10, 18);
      ctx.fillStyle = '#2d948a';
      ctx.fillRect(gx0 + gw - 11, doorY + 3, 8, 16);
      ctx.fillStyle = '#ffe575';
      ctx.fillRect(gx0 + gw - 10, doorY + 5, 6, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gx0 + gw - 10, doorY + 10, 6, 4);

      // Sleek Cantilevered Glass & Champagne Mall Entrance Canopy
      ctx.fillStyle = 'rgba(20, 22, 26, 0.32)';
      ctx.fillRect(gx0 + 1, wy + 30, gw - 2, 2);
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(gx0 - 2, wy + 24, gw + 4, 6);
      ctx.fillStyle = '#f2ebe0';
      ctx.fillRect(gx0 - 1, wy + 25, gw + 2, 2);
      ctx.fillStyle = '#d4555e';
      ctx.fillRect(gx0 - 1, wy + 27, gw + 2, 2);
    }

    // --- 3. Ground-Level Boutique Storefronts with Striped Fabric Awnings & Glowing Displays ---
    const drawBoutiqueWing = (sx: number, sw: number, stripeA: string, stripeShadeA: string, isRight: boolean) => {
      const ay = wy + 22; // Awning top
      const sy = ay + 7;  // Display window top
      const sh = by + bh - 3 - sy;

      // Glowing warm boutique display showcase window
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sx, sy, sw, sh);
      // Warm cream/amber illuminated shop interior
      ctx.fillStyle = '#fae8ba';
      ctx.fillRect(sx + 1, sy + 1, sw - 2, sh - 2);
      ctx.fillStyle = '#e8cf94';
      ctx.fillRect(sx + 1, sy + sh - 6, sw - 2, 5);
      // Subtle top shadow cast by fabric awning
      ctx.fillStyle = 'rgba(30, 22, 16, 0.24)';
      ctx.fillRect(sx + 1, sy + 1, sw - 2, 2);

      if (!isRight) {
        // Left Fashion Boutique: tiny colorful pixel mannequins & clothing rack + shop door
        // Mannequin 1 (coral dress)
        ctx.fillStyle = '#2e2926';
        ctx.fillRect(sx + 7, sy + 5, 2, 12);
        ctx.fillStyle = '#e65568';
        ctx.fillRect(sx + 5, sy + 7, 6, 8);
        ctx.fillStyle = '#ff99a8';
        ctx.fillRect(sx + 6, sy + 8, 2, 5);
        // Mannequin 2 (sky-blue jacket)
        ctx.fillStyle = '#2e2926';
        ctx.fillRect(sx + 17, sy + 5, 2, 12);
        ctx.fillStyle = '#4898d4';
        ctx.fillRect(sx + 15, sy + 7, 6, 7);
        ctx.fillStyle = '#99d4ff';
        ctx.fillRect(sx + 16, sy + 8, 2, 4);
        // Clothing rack (warm gold rail + colorful hanging tops)
        ctx.fillStyle = '#8f7245';
        ctx.fillRect(sx + 25, sy + 6, 13, 1);
        ctx.fillStyle = '#f2c14e';
        ctx.fillRect(sx + 26, sy + 7, 3, 7);
        ctx.fillStyle = '#62b858';
        ctx.fillRect(sx + 30, sy + 7, 3, 7);
        ctx.fillStyle = '#c47cf0';
        ctx.fillRect(sx + 34, sy + 7, 3, 7);
        // Boutique side glass door
        ctx.fillStyle = '#2b3947';
        ctx.fillRect(sx + sw - 12, sy + 2, 11, sh - 3);
        ctx.fillStyle = '#79bfe3';
        ctx.fillRect(sx + sw - 11, sy + 3, 9, sh - 5);
      } else {
        // Right Cafe & Gadget Boutique: glowing display shelves, espresso counter & shop door
        ctx.fillStyle = '#2b3947';
        ctx.fillRect(sx + 1, sy + 2, 11, sh - 3);
        ctx.fillStyle = '#79bfe3';
        ctx.fillRect(sx + 2, sy + 3, 9, sh - 5);
        // Display shelves & glowing tech screens / cafe cups
        ctx.fillStyle = '#7d5a3c';
        ctx.fillRect(sx + 15, sy + 13, 33, 5); // Warm wood counter
        ctx.fillStyle = '#a87b54';
        ctx.fillRect(sx + 15, sy + 12, 33, 1);
        // Glowing cyan tech screens & colorful product boxes on shelves
        ctx.fillStyle = '#24303d';
        ctx.fillRect(sx + 17, sy + 5, 9, 6);
        ctx.fillStyle = '#7ae4ff';
        ctx.fillRect(sx + 18, sy + 6, 7, 4);
        ctx.fillStyle = '#e86858';
        ctx.fillRect(sx + 29, sy + 7, 5, 5);
        ctx.fillStyle = '#52b88a';
        ctx.fillRect(sx + 35, sy + 6, 5, 6);
        ctx.fillStyle = '#f2c14e';
        ctx.fillRect(sx + 42, sy + 8, 5, 4);
      }
      // Subtle glossy diagonal glass shine across storefront window
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(sx + 4, sy + 3, 3, 10);
      ctx.fillRect(sx + 26, sy + 3, 2, 10);

      // Vibrant Striped Scalloped Fabric Awning (y = ay..ay + 7)
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sx - 1, ay, sw + 2, 8);
      for (let ax = sx; ax < sx + sw; ax += 5) {
        const aw0 = Math.min(5, sx + sw - ax);
        const isColor = Math.floor((ax - sx) / 5) % 2 === 0;
        ctx.fillStyle = isColor ? stripeA : '#fff5e6';
        ctx.fillRect(ax, ay + 1, aw0, 4);
        ctx.fillStyle = isColor ? stripeShadeA : '#d9cbb6';
        ctx.fillRect(ax, ay + 5, aw0, 2);
      }
    };

    drawBoutiqueWing(bx + 5, 53, '#d94343', '#9e2828', false);        // Left Red/Cream Fashion Boutique
    drawBoutiqueWing(bx + bw - 58, 53, '#2f968a', '#1d6960', true);   // Right Teal/Cream Cafe & Tech Shop

    // --- 4. Hero Burgundy & Champagne-Gold "— SHOPPING — / ★ MALL ★" Marquee Signboard (64x23) ---
    {
      const sw = 64, sh = 23;
      const sx = midX - sw / 2;
      const sy = by + 17;
      // Drop shadow onto upper glass atrium
      ctx.fillStyle = 'rgba(20, 14, 18, 0.38)';
      ctx.fillRect(sx + 1, sy + sh, sw - 1, 2);
      // Crisp outer dark border
      ctx.fillStyle = '#1b1e24';
      ctx.fillRect(sx, sy, sw, sh);
      // Gleaming champagne-gold beveled outer frame
      ctx.fillStyle = '#f5deb3';
      ctx.fillRect(sx + 1, sy + 1, sw - 2, sh - 2);
      ctx.fillStyle = '#bd9248';
      ctx.fillRect(sx + 1, sy + sh - 2, sw - 2, 1);
      ctx.fillRect(sx + sw - 2, sy + 2, 1, sh - 3);
      // Inner dark crimson recess
      ctx.fillStyle = '#4f141d';
      ctx.fillRect(sx + 2, sy + 2, sw - 4, sh - 4);
      // Rich burgundy-crimson marquee faceplate with sunlit sheen
      ctx.fillStyle = '#992b3a';
      ctx.fillRect(sx + 3, sy + 3, sw - 6, sh - 6);
      ctx.fillStyle = '#bd3e4f';
      ctx.fillRect(sx + 3, sy + 3, sw - 6, 2);
      ctx.fillStyle = '#731d29';
      ctx.fillRect(sx + 3, sy + sh - 5, sw - 6, 2);
      // Glowing warm marquee corner bulbs
      ctx.fillStyle = '#fff099';
      ctx.fillRect(sx + 4, sy + 4, 1, 1);
      ctx.fillRect(sx + sw - 5, sy + 4, 1, 1);
      ctx.fillRect(sx + 4, sy + sh - 5, 1, 1);
      ctx.fillRect(sx + sw - 5, sy + sh - 5, 1, 1);

      // Line 1: Warm gold "— SHOPPING —"
      ctx.fillStyle = '#47121a';
      ctx.fillRect(sx + 5, sy + 7, 5, 1);
      ctx.fillRect(sx + sw - 10, sy + 7, 5, 1);
      ctx.fillStyle = '#f2cf7e';
      ctx.fillRect(sx + 5, sy + 6, 5, 1);
      ctx.fillRect(sx + sw - 10, sy + 6, 5, 1);
      drawPixelSignText(ctx, 'SHOPPING', midX + 1, sy + 5, '#47121a', 1, 1);
      drawPixelSignText(ctx, 'SHOPPING', midX, sy + 4, '#fff0c4', 1, 1);

      // Line 2: Gleaming snow-white bold "MALL" flanked by golden pixel stars
      ctx.fillStyle = '#ffe575';
      ctx.fillRect(midX - 22, sy + 14, 3, 1);
      ctx.fillRect(midX - 21, sy + 13, 1, 3);
      ctx.fillRect(midX + 19, sy + 14, 3, 1);
      ctx.fillRect(midX + 20, sy + 13, 1, 3);
      drawBoldPixelSignText(ctx, 'MALL', midX, sy + 11, '#ffffff', '#e8edf5', '#421018');
    }

    // --- 5. Mall Promenade Props (Detailed Planters, Bench, Vending Machine & Bike Racks) ---
    drawDetailedOfficePlanter(ctx, bx + 6, by + bh - 7, 26, 2, 71);
    drawDetailedOfficePlanter(ctx, bx + bw - 32, by + bh - 7, 26, 2, 79);
    drawDetailedFrontBench(ctx, 442, 412, 24);
    drawVendingMachine(ctx, 671, 403, '#e08338');
    drawBikeRack(ctx, 444, 344, 3);

    // Collision: mall footprint + flanking lawn pockets (keeps 24px front shopping promenade 100% open!)
    markWalkRect(bx, by, bw, bh, WALK_BLOCKED);
    markWalkRect(444, 354, 24, 52, WALK_BLOCKED);
    markWalkRect(668, 354, 20, 68, WALK_BLOCKED);
  }

  // --- RIGHT EDGE BLOCKS (x=750..804, y=194..298 and y=338..454) ---
  drawSidewalkIsland(750, 194, 56, 104);
  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(768, 202, 34, 82);
  ctx.fillStyle = '#d4cec2';
  ctx.fillRect(770, 204, 32, 46);
  ctx.fillStyle = '#b5ae9e';
  ctx.fillRect(770, 252, 32, 30);
  drawVendingMachine(ctx, 754, 264, '#d6453d');
  markWalkRect(766, 200, 36, 86, WALK_BLOCKED);

  drawSidewalkIsland(750, 338, 56, 116);
  ctx.fillStyle = '#1b1e24';
  ctx.fillRect(770, 408, 32, 44);
  ctx.fillStyle = '#cfd6dc';
  ctx.fillRect(772, 410, 30, 40);
  markWalkRect(768, 406, 34, 46, WALK_BLOCKED);

  // ==================== 3. ROAD WHITE EDGE LINES, LANE DASHES & ZEBRA CROSSWALKS ====================
  // Solid crisp white edge lines along BOTH sides (edges) of every road, stopping cleanly at intersections!
  ctx.fillStyle = '#e6eaed';
  // Horizontal Road 1 (y = 152..194) — top edge y = 154, bottom edge y = 190
  for (const [x0, x1] of [
    [0, 60],
    [78, 358],
    [445, 682],
    [765, WORLD_W],
  ]) {
    ctx.fillRect(x0, 154, x1 - x0, 2);
    if (x0 >= 78 || x1 <= 60) {
      ctx.fillRect(x0, 190, x1 - x0, 2);
    }
  }
  // Horizontal Road 2 (y = 298..338) — top edge y = 300, bottom edge y = 334
  for (const [x0, x1] of [
    [78, 152],
    [445, 682],
    [765, WORLD_W],
  ]) {
    ctx.fillRect(x0, 300, x1 - x0, 2);
    ctx.fillRect(x0, 334, x1 - x0, 2);
  }
  // Vertical Avenue 1 (x = 374..430) — left edge x = 376, right edge x = 426
  for (const [y0, y1] of [
    [0, 136],
    [211, 278],
    [353, WORLD_H],
  ]) {
    ctx.fillRect(376, y0, 2, y1 - y0);
    ctx.fillRect(426, y0, 2, y1 - y0);
  }
  // Vertical Avenue 2 (x = 698..750) — left edge x = 700, right edge x = 746
  for (const [y0, y1] of [
    [0, 136],
    [211, 278],
    [353, WORLD_H],
  ]) {
    ctx.fillRect(700, y0, 2, y1 - y0);
    ctx.fillRect(746, y0, 2, y1 - y0);
  }
  // Far-Left Vertical Street (x = 18..62) — left edge x = 20, right edge x = 58
  for (const [y0, y1] of [
    [250, 278],
    [353, WORLD_H],
  ]) {
    ctx.fillRect(20, y0, 2, y1 - y0);
    ctx.fillRect(58, y0, 2, y1 - y0);
  }

  // Center lane dashes
  ctx.fillStyle = '#e6eaed';
  // Vertical Road 1 center dashes (x = 401)
  for (let y = 8; y < WORLD_H; y += 16) {
    if ((y > 136 && y < 210) || (y > 278 && y < 354)) continue;
    ctx.fillRect(401, y, 2, 8);
  }
  // Vertical Road 2 center dashes (x = 723)
  for (let y = 8; y < WORLD_H; y += 16) {
    if ((y > 136 && y < 210) || (y > 278 && y < 354)) continue;
    ctx.fillRect(723, y, 2, 8);
  }
  // Far-left vertical road dashes (x = 39)
  for (let y = 212; y < WORLD_H; y += 16) {
    if (y > 282 && y < 350) continue;
    ctx.fillRect(39, y, 2, 8);
  }
  // Horizontal Road 1 dashes (y = 173)
  for (let x = 12; x < WORLD_W; x += 18) {
    if ((x > 356 && x < 446) || (x > 682 && x < 766) || (x > 46 && x < 76)) continue;
    ctx.fillRect(x, 173, 9, 2);
  }
  // Horizontal Road 2 dashes (y = 315)
  for (let x = 448; x < WORLD_W; x += 18) {
    if (x > 682 && x < 766) continue;
    ctx.fillRect(x, 315, 9, 2);
  }
  for (let x = 76; x < 146; x += 16) {
    ctx.fillRect(x, 315, 8, 2);
  }

  // Crisp White Zebra Crosswalks at every intersection!
  const drawZebraH = (x0: number, y0: number, w: number) => {
    ctx.fillStyle = '#edf1f5';
    for (let sx = x0 + 4; sx < x0 + w - 3; sx += 6) {
      ctx.fillRect(sx, y0, 3, 11);
    }
    markWalkRect(x0, y0 - 2, w, 15, WALK_SIDEWALK);
  };
  const drawZebraV = (x0: number, y0: number, h: number) => {
    ctx.fillStyle = '#edf1f5';
    for (let sy = y0 + 4; sy < y0 + h - 3; sy += 6) {
      ctx.fillRect(x0, sy, 11, 3);
    }
    markWalkRect(x0 - 2, y0, 15, h, WALK_SIDEWALK);
  };

  // Intersection 1 (x=374..430, y=152..196)
  drawZebraH(376, 139, 52);
  drawZebraH(376, 198, 52);
  drawZebraV(361, 154, 40);
  drawZebraV(432, 154, 40);

  // Intersection 2 (x=698..750, y=152..196)
  drawZebraH(700, 139, 48);
  drawZebraH(700, 198, 48);
  drawZebraV(685, 154, 40);
  drawZebraV(752, 154, 40);

  // Intersection 3 (x=374..430, y=294..338)
  drawZebraH(376, 281, 52);
  drawZebraH(376, 340, 52);
  drawZebraV(361, 296, 40);
  drawZebraV(432, 296, 40);

  // Intersection 4 (x=698..750, y=294..338)
  drawZebraH(700, 281, 48);
  drawZebraH(700, 340, 48);
  drawZebraV(685, 296, 40);
  drawZebraV(752, 296, 40);

  // Far-left crosswalks
  drawZebraV(64, 154, 40);
  drawZebraV(64, 296, 40);
  drawZebraH(20, 281, 40);
  drawZebraH(20, 340, 40);

  // ==================== 4. TREES Across Parks & Sidewalks ====================
  const cityTrees: [number, number, number, number, 'green' | 'autumn'][] = [
    // NW Park lush canopy (including golden-olive tree on top-left!)
    [22, 16, 16, 1, 'green'],
    [54, 12, 15, 2, 'green'],
    [88, 14, 16, 3, 'green'],
    [122, 18, 15, 4, 'green'],
    [32, 42, 17, 5, 'autumn'],
    [76, 44, 16, 6, 'green'],
    [114, 52, 15, 7, 'green'],
    [98, 82, 15, 8, 'green'],
    [126, 102, 14, 9, 'green'],
    // Right of CORP
    [340, 24, 14, 10, 'green'],
    [344, 58, 13, 11, 'green'],
    [342, 92, 13, 12, 'green'],
    // Right of SKYSHINE TECHNOLOGIES (uses public/tree.png!)
    [670, 22, 16, 13, 'green'],
    // Far-left mid corner
    [18, 214, 14, 14, 'green'],
    [40, 222, 13, 15, 'green'],
    // Left of HQ + HQ Pocket Park (uses public/tree.png!)
    [452, 224, 12, 16, 'green'],
    [452, 250, 12, 17, 'green'],
    [624, 219, 14, 18, 'green'],
    [664, 219, 14, 19, 'green'],
    // Around RUDRA-OMNIVERSE & SHOPPING MALL (uses public/tree.png!)
    [354, 326, 12, 22, 'green'],
    [456, 376, 13, 23, 'green'],
    [678, 370, 13, 26, 'green'],
  ];
  for (const [tx, ty, tr, ts, tv] of cityTrees) {
    drawPixelTree(ctx, tx, ty, tr, ts, tv, parkedSprites?.tree);
  }

  // ==================== 5. STREETLIGHTS & TRAFFIC SIGNALS ====================
  const streetLamps: [number, number, 'left' | 'right'][] = [
    [368, 42, 'right'],
    [434, 42, 'left'],
    [692, 42, 'right'],
    [754, 42, 'left'],
    [368, 228, 'right'],
    [434, 228, 'left'],
    [692, 228, 'right'],
    [754, 228, 'left'],
    [368, 376, 'right'],
    [434, 376, 'left'],
    [692, 376, 'right'],
    [754, 376, 'left'],
  ];
  for (const [lx, ly, dir] of streetLamps) {
    drawStreetLamp(ctx, lx, ly, dir);
  }

  drawTrafficLightPost(ctx, 368, 128);
  drawTrafficLightPost(ctx, 434, 128);
  drawTrafficLightPost(ctx, 692, 128);
  drawTrafficLightPost(ctx, 60, 274);

  return { mapCanvas: off, walkGrid, acFans, doors };
}

function isPointWalkable(grid: Uint8Array, px: number, py: number): boolean {
  const r = 4.2;
  const checks = [
    [px - r, py - r],
    [px + r, py - r],
    [px - r, py + r],
    [px + r, py + r],
  ];
  for (const [cx, cy] of checks) {
    if (cx < 2 || cy < 2 || cx >= WORLD_W - 2 || cy >= WORLD_H - 2) return false;
    const gc = Math.floor(cx / GRID_CELL);
    const gr = Math.floor(cy / GRID_CELL);
    if (grid[gr * GCOLS + gc] === WALK_BLOCKED) return false;
  }
  return true;
}

function findCityPath(
  grid: Uint8Array,
  startPx: number,
  startPy: number,
  goalPx: number,
  goalPy: number
): { x: number; y: number }[] {
  const sc = Math.max(0, Math.min(GCOLS - 1, Math.floor(startPx / GRID_CELL)));
  const sr = Math.max(0, Math.min(GROWS - 1, Math.floor(startPy / GRID_CELL)));
  let gc = Math.max(0, Math.min(GCOLS - 1, Math.floor(goalPx / GRID_CELL)));
  let gr = Math.max(0, Math.min(GROWS - 1, Math.floor(goalPy / GRID_CELL)));

  if (grid[gr * GCOLS + gc] === WALK_BLOCKED) {
    let bestD = Infinity;
    let bestC = sc;
    let bestR = sr;
    for (let r = 1; r < GROWS - 1; r++) {
      for (let c = 1; c < GCOLS - 1; c++) {
        if (grid[r * GCOLS + c] === WALK_BLOCKED) continue;
        const cx = c * GRID_CELL + GRID_CELL * 0.5;
        const cy = r * GRID_CELL + GRID_CELL * 0.5;
        const d = Math.hypot(cx - goalPx, cy - goalPy);
        if (d < bestD) {
          bestD = d;
          bestC = c;
          bestR = r;
        }
      }
    }
    gc = bestC;
    gr = bestR;
  }

  const startKey = sr * GCOLS + sc;
  const goalKey = gr * GCOLS + gc;
  if (startKey === goalKey) {
    return [{ x: gc * GRID_CELL + 4, y: gr * GRID_CELL + 4 }];
  }

  const total = GCOLS * GROWS;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int16Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const open: number[] = [startKey];

  gScore[startKey] = 0;
  fScore[startKey] = Math.hypot(gc - sc, gr - sr);

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ];

  while (open.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (fScore[open[i]] < fScore[open[bestIdx]]) bestIdx = i;
    }
    const cur = open[bestIdx];
    open.splice(bestIdx, 1);

    if (cur === goalKey) break;
    if (closed[cur]) continue;
    closed[cur] = 1;

    const cc = cur % GCOLS;
    const cr = Math.floor(cur / GCOLS);

    for (const [dc, dr, baseCost] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nr < 0 || nc >= GCOLS || nr >= GROWS) continue;
      const nKey = nr * GCOLS + nc;
      const cellKind = grid[nKey];
      if (cellKind === WALK_BLOCKED || closed[nKey]) continue;

      if (dc !== 0 && dr !== 0) {
        if (
          grid[cr * GCOLS + (cc + dc)] === WALK_BLOCKED ||
          grid[(cr + dr) * GCOLS + cc] === WALK_BLOCKED
        ) {
          continue;
        }
      }

      // Sports bike rides smoothly on both avenues and wide sidewalks/plazas
      const tentG = gScore[cur] + baseCost;
      if (tentG < gScore[nKey]) {
        cameFrom[nKey] = cur;
        gScore[nKey] = tentG;
        fScore[nKey] = tentG + Math.hypot(gc - nc, gr - nr);
        open.push(nKey);
      }
    }
  }

  const out: { x: number; y: number }[] = [];
  let cur = goalKey;
  if (cameFrom[cur] === -1 && cur !== startKey) return out;
  while (cur !== -1 && cur !== startKey) {
    const cc = cur % GCOLS;
    const cr = Math.floor(cur / GCOLS);
    out.push({ x: cc * GRID_CELL + 4, y: cr * GRID_CELL + 4 });
    cur = cameFrom[cur];
  }
  out.reverse();
  return out;
}

function drawMayankOnSportsBike(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  facing: Facing,
  ridePhase: number,
  isMoving: boolean,
  blink: boolean,
  clock: number
) {
  // Subtle suspension bounce when riding + light engine-idle throb when parked
  const rideBob = isMoving ? Math.round(Math.sin(ridePhase * Math.PI * 4) * 0.65) : 0;
  const idleThrob = isMoving ? 0 : Math.sin(clock * 22) * 0.45;
  const bodyYOff = rideBob + idleThrob;
  const spokeFrame = Math.floor(ridePhase * 4) % 4;
  const puffStep = Math.floor(clock * (isMoving ? 10 : 4.5)) % 3;

  ctx.save();
  if (facing === 'right') {
    ctx.translate(Math.round(cx) * 2, 0);
    ctx.scale(-1, 1);
  }

  if (facing === 'down') {
    const x = Math.round(cx - 8);
    const y = Math.round(cy - 23);
    const by = Math.round(y + bodyYOff);

    // Ground shadow + warm LED headlight beam on asphalt when riding
    ctx.fillStyle = 'rgba(16, 18, 22, 0.44)';
    ctx.fillRect(x + 1, Math.round(cy - 3), 14, 4);
    if (isMoving) {
      ctx.fillStyle = 'rgba(255, 246, 184, 0.22)';
      ctx.fillRect(x + 2, Math.round(cy + 1), 12, 6);
      ctx.fillStyle = 'rgba(255, 246, 184, 0.12)';
      ctx.fillRect(x, Math.round(cy + 7), 16, 5);
    }

    // Centered fat front sport tire (planted on ground!)
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 6, y + 15, 4, 8);
    ctx.fillStyle = '#383e47';
    ctx.fillRect(x + 7, y + 16 + (spokeFrame % 3), 2, 2);
    ctx.fillRect(x + 7, y + 20 - (spokeFrame % 2), 2, 1);

    // Twin gold inverted front suspension forks
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 4, by + 13, 2, 7);
    ctx.fillRect(x + 10, by + 13, 2, 7);
    ctx.fillStyle = '#deb759';
    ctx.fillRect(x + 5, by + 14, 1, 5);
    ctx.fillRect(x + 10, by + 14, 1, 5);

    // Rider's olive knees & brown boots tucked cleanly against sides of bike
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 1, by + 12, 4, 7);
    ctx.fillRect(x + 11, by + 12, 4, 7);
    ctx.fillStyle = '#5b6a44';
    ctx.fillRect(x + 2, by + 13, 2, 3);
    ctx.fillRect(x + 12, by + 13, 2, 3);
    ctx.fillStyle = '#8f5b39';
    ctx.fillRect(x + 2, by + 16, 2, 2);
    ctx.fillRect(x + 12, by + 16, 2, 2);

    // Wide sculpted crimson aerodynamic front superbike fairing
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 2, by + 9, 12, 8);
    ctx.fillRect(x + 3, by + 16, 10, 2);
    ctx.fillStyle = '#e0343e';
    ctx.fillRect(x + 3, by + 10, 10, 6);
    ctx.fillStyle = '#ff737a';
    ctx.fillRect(x + 4, by + 10, 8, 2); // Sunlit nose ridge
    ctx.fillStyle = '#991a24';
    ctx.fillRect(x + 4, by + 15, 8, 2); // Lower air intake chin
    ctx.fillStyle = '#242933';
    ctx.fillRect(x + 6, by + 15, 4, 2); // Center intake vent

    // Twin aggressive slanted LED headlights
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(x + 3, by + 12, 3, 2);
    ctx.fillRect(x + 10, by + 12, 3, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 4, by + 12, 1, 1);
    ctx.fillRect(x + 11, by + 12, 1, 1);

    // Clip-on handlebars + side mirrors sticking out left & right
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x, by + 8, 4, 3);
    ctx.fillRect(x + 12, by + 8, 4, 3);
    ctx.fillStyle = '#9aa4b0';
    ctx.fillRect(x + 1, by + 9, 2, 1);
    ctx.fillRect(x + 13, by + 9, 2, 1);

    // Mayank's matte-black hoodie torso & hands gripping bars
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 3, by + 5, 10, 6);
    ctx.fillStyle = '#1b1a20';
    ctx.fillRect(x + 4, by + 6, 8, 4);
    ctx.fillStyle = '#dce2eb';
    ctx.fillRect(x + 6, by + 6, 1, 2);
    ctx.fillRect(x + 9, by + 6, 1, 2);
    ctx.fillStyle = '#d9a47c';
    ctx.fillRect(x + 2, by + 9, 2, 2);
    ctx.fillRect(x + 12, by + 9, 2, 2);

    // Tinted aerodynamic bubble windscreen over chest
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 4, by + 7, 8, 4);
    ctx.fillStyle = '#5eb6e0';
    ctx.fillRect(x + 5, by + 8, 6, 2);
    ctx.fillStyle = '#ccf0ff';
    ctx.fillRect(x + 6, by + 8, 3, 1);

    // Mayank's iconic front-facing pixel head with glasses & blink
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 3, by - 2, 10, 8);
    ctx.fillRect(x + 2, by - 1, 12, 3);
    ctx.fillStyle = '#24231f';
    ctx.fillRect(x + 4, by - 1, 8, 2);
    ctx.fillStyle = '#d9a47c';
    ctx.fillRect(x + 4, by + 1, 8, 4);
    ctx.fillStyle = '#2e2b25';
    ctx.fillRect(x + 4, by + 2, 3, 2);
    ctx.fillRect(x + 9, by + 2, 3, 2);
    ctx.fillRect(x + 7, by + 2, 2, 1);
    if (!blink) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 5, by + 2, 1, 1);
      ctx.fillRect(x + 10, by + 2, 1, 1);
    }
    ctx.fillStyle = '#5d4232';
    ctx.fillRect(x + 5, by + 5, 6, 1);
  } else if (facing === 'up') {
    const x = Math.round(cx - 8);
    const y = Math.round(cy - 23);
    const by = Math.round(y + bodyYOff);

    // Ground shadow + animated rear exhaust smoke puff
    ctx.fillStyle = 'rgba(16, 18, 22, 0.44)';
    ctx.fillRect(x + 1, Math.round(cy - 3), 14, 4);
    ctx.fillStyle = isMoving ? '#dce2e8' : '#b8c0c9';
    ctx.fillRect(x + 12, Math.round(cy - 1 + puffStep * 2), isMoving ? 3 : 2, 2);

    // Wide fat rear slick tire (planted on ground!)
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 5, y + 15, 6, 8);
    ctx.fillStyle = '#383e47';
    ctx.fillRect(x + 6, y + 20 - (spokeFrame % 3), 4, 2);
    ctx.fillRect(x + 6, y + 16 + (spokeFrame % 2), 4, 1);

    // Chrome side sports exhaust canister peeking out right
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 11, by + 14, 4, 7);
    ctx.fillStyle = '#cfd8e2';
    ctx.fillRect(x + 12, by + 15, 2, 5);
    ctx.fillStyle = '#eef5fa';
    ctx.fillRect(x + 12, by + 15, 1, 3);

    // Rider's olive knees & dark boots hugging bike
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 1, by + 12, 4, 7);
    ctx.fillRect(x + 11, by + 12, 4, 5);
    ctx.fillStyle = '#4c5939';
    ctx.fillRect(x + 2, by + 13, 2, 3);
    ctx.fillRect(x + 12, by + 13, 2, 3);
    ctx.fillStyle = '#5d4232';
    ctx.fillRect(x + 2, by + 16, 2, 2);

    // Sharp upswept crimson tail cowl + glowing LED tail-light + license plate
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 3, by + 10, 10, 7);
    ctx.fillStyle = '#e0343e';
    ctx.fillRect(x + 4, by + 11, 8, 4);
    ctx.fillStyle = '#991a24';
    ctx.fillRect(x + 4, by + 14, 8, 2);
    // Glowing red LED tail-light bar
    ctx.fillStyle = '#ff3838';
    ctx.fillRect(x + 5, by + 12, 6, 2);
    ctx.fillStyle = '#ffb8b8';
    ctx.fillRect(x + 6, by + 12, 4, 1);
    // Tiny white license plate below tail
    ctx.fillStyle = '#eef3f7';
    ctx.fillRect(x + 6, by + 16, 4, 2);

    // Wide clip-on handlebars peeking out left & right
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x, by + 7, 4, 3);
    ctx.fillRect(x + 12, by + 7, 4, 3);
    ctx.fillStyle = '#9aa4b0';
    ctx.fillRect(x + 1, by + 8, 2, 1);
    ctx.fillRect(x + 13, by + 8, 2, 1);

    // Mayank's matte-black hoodie back leaning forward
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 3, by + 5, 10, 7);
    ctx.fillStyle = '#1b1a20';
    ctx.fillRect(x + 4, by + 6, 8, 5);
    ctx.fillStyle = '#2d2c36';
    ctx.fillRect(x + 5, by + 6, 6, 2); // Subtle shoulder highlight

    // Back of Mayank's dark-haired pixel head
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 3, by - 2, 10, 8);
    ctx.fillRect(x + 2, by - 1, 12, 5);
    ctx.fillStyle = '#24231f';
    ctx.fillRect(x + 4, by - 1, 8, 6);
  } else {
    // Side Profile (facing LEFT by default; mirrored smoothly for RIGHT!)
    const x = Math.round(cx - 13);
    const y = Math.round(cy - 22);
    const by = Math.round(y + bodyYOff);

    // Ground shadow + headlight beam & rear exhaust puffs
    ctx.fillStyle = 'rgba(16, 18, 22, 0.44)';
    ctx.fillRect(x + 2, Math.round(cy - 2), 22, 4);
    if (isMoving) {
      ctx.fillStyle = 'rgba(255, 246, 184, 0.24)';
      ctx.fillRect(x - 6, by + 10, 8, 4);
      ctx.fillStyle = 'rgba(255, 246, 184, 0.12)';
      ctx.fillRect(x - 11, by + 11, 5, 4);
    }
    // Animated exhaust smoke puffs trailing behind tailpipe
    ctx.fillStyle = isMoving ? '#dce3ea' : '#b4bdc7';
    ctx.fillRect(x + 25 + puffStep * 2, by + 12 - puffStep, isMoving ? 3 : 2, 2);
    if (isMoving) {
      ctx.fillStyle = 'rgba(210, 218, 226, 0.65)';
      ctx.fillRect(x + 28 + puffStep * 2, by + 10 - puffStep, 2, 2);
    }

    // Spinning Front & Rear Fat Sport Tires (planted cleanly on ground!)
    const drawSportWheel = (wx: number, wy: number) => {
      ctx.fillStyle = '#14161a';
      ctx.fillRect(wx + 1, wy, 5, 7);
      ctx.fillRect(wx, wy + 1, 7, 5);
      // Dark alloy wheel rim
      ctx.fillStyle = '#4c5461';
      ctx.fillRect(wx + 2, wy + 2, 3, 3);
      // Center brake hub
      ctx.fillStyle = '#1b1f26';
      ctx.fillRect(wx + 3, wy + 3, 1, 1);
      // Animated spinning silver spoke highlight
      ctx.fillStyle = '#e3ebf2';
      if (spokeFrame === 0) {
        ctx.fillRect(wx + 3, wy + 2, 1, 1);
        ctx.fillRect(wx + 3, wy + 4, 1, 1);
      } else if (spokeFrame === 1) {
        ctx.fillRect(wx + 2, wy + 2, 1, 1);
        ctx.fillRect(wx + 4, wy + 4, 1, 1);
      } else if (spokeFrame === 2) {
        ctx.fillRect(wx + 2, wy + 3, 1, 1);
        ctx.fillRect(wx + 4, wy + 3, 1, 1);
      } else {
        ctx.fillRect(wx + 4, wy + 2, 1, 1);
        ctx.fillRect(wx + 2, wy + 4, 1, 1);
      }
    };
    drawSportWheel(x + 2, y + 15);
    drawSportWheel(x + 17, y + 15);

    // Exposed engine block, swingarm & angled chrome sports exhaust muffler
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 8, by + 13, 12, 6);
    ctx.fillStyle = '#2d333d';
    ctx.fillRect(x + 9, by + 14, 9, 4);
    ctx.fillStyle = '#6c7685';
    ctx.fillRect(x + 10, by + 15, 5, 2);
    // Upswept chrome exhaust canister
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 17, by + 14, 7, 4);
    ctx.fillRect(x + 21, by + 12, 4, 3);
    ctx.fillStyle = '#cfd8e2';
    ctx.fillRect(x + 18, by + 15, 5, 2);
    ctx.fillRect(x + 22, by + 13, 2, 2);
    ctx.fillStyle = '#f2f7fc';
    ctx.fillRect(x + 19, by + 15, 3, 1);

    // Inverted gold/silver front forks angling down to front axle
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 5, by + 12, 3, 7);
    ctx.fillStyle = '#deb759';
    ctx.fillRect(x + 6, by + 13, 1, 5);

    // Sharp upswept crimson tail cowl + glowing red LED tail-light
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 16, by + 9, 9, 5);
    ctx.fillStyle = '#d92b36';
    ctx.fillRect(x + 17, by + 10, 7, 3);
    ctx.fillStyle = '#ff737a';
    ctx.fillRect(x + 18, by + 10, 5, 1);
    ctx.fillStyle = '#ff3838';
    ctx.fillRect(x + 24, by + 10, 1, 2);

    // Sculpted crimson racing tank & aggressive aerodynamic front fairing nose
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 3, by + 9, 13, 7);
    ctx.fillRect(x + 2, by + 11, 3, 4);
    ctx.fillStyle = '#e0343e';
    ctx.fillRect(x + 4, by + 10, 11, 5);
    ctx.fillStyle = '#ff737a';
    ctx.fillRect(x + 5, by + 10, 8, 2); // Racing specular stripe
    ctx.fillStyle = '#991a24';
    ctx.fillRect(x + 6, by + 14, 9, 2); // Belly pan fairing
    // Bright LED headlight nose
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(x + 3, by + 11, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 3, by + 11, 1, 1);

    // Tinted aerodynamic bubble windscreen
    ctx.fillStyle = '#14161a';
    ctx.fillRect(x + 5, by + 6, 5, 4);
    ctx.fillStyle = '#6bc0e8';
    ctx.fillRect(x + 6, by + 7, 3, 2);
    ctx.fillStyle = '#ccf0ff';
    ctx.fillRect(x + 6, by + 7, 2, 1);

    // Matte-black sport saddle
    ctx.fillStyle = '#1e2129';
    ctx.fillRect(x + 13, by + 11, 5, 2);

    // Mayank's bent olive leg & brown sneaker planted on the rearset footpeg!
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 10, by + 12, 6, 5);
    ctx.fillRect(x + 11, by + 15, 5, 3);
    ctx.fillStyle = '#5b6a44';
    ctx.fillRect(x + 11, by + 13, 4, 2); // Bent thigh/knee
    ctx.fillStyle = '#485435';
    ctx.fillRect(x + 12, by + 15, 2, 1);
    ctx.fillStyle = '#8f5b39';
    ctx.fillRect(x + 12, by + 16, 3, 2); // Brown sneaker on footpeg

    // Mayank's matte-black hoodie torso leaning forward in sporty tuck
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 10, by + 5, 8, 7);
    ctx.fillStyle = '#1b1a20';
    ctx.fillRect(x + 11, by + 6, 6, 5);
    ctx.fillStyle = '#dce2eb';
    ctx.fillRect(x + 11, by + 6, 2, 1); // Hoodie collar detail

    // Rider's arm reaching forward onto clip-on handlebars
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 7, by + 8, 5, 3);
    ctx.fillStyle = '#25242c';
    ctx.fillRect(x + 9, by + 9, 3, 2);
    ctx.fillStyle = '#d9a47c';
    ctx.fillRect(x + 7, by + 9, 2, 2); // Hand gripping bar

    // Mayank's pixel head (hair, glasses, blinking eye, beard)
    ctx.fillStyle = '#141316';
    ctx.fillRect(x + 9, by - 2, 9, 8);
    ctx.fillRect(x + 8, by - 1, 10, 3);
    ctx.fillStyle = '#24231f';
    ctx.fillRect(x + 10, by - 1, 7, 3);
    ctx.fillStyle = '#d9a47c';
    ctx.fillRect(x + 9, by + 1, 5, 4);
    ctx.fillStyle = '#2e2b25';
    ctx.fillRect(x + 8, by + 2, 4, 2);
    if (!blink) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 9, by + 2, 1, 1);
    }
    ctx.fillStyle = '#5d4232';
    ctx.fillRect(x + 9, by + 5, 4, 1);
  }

  ctx.restore();
}

const EXPERIENCE_INTRO_STEPS = [
  {
    text: 'This is my experience map which will give you a gist on where I have worked so far. Explore the city, visit each office, and discover the roles, projects and little milestones from my journey.',
    action: 'NEXT',
    image: {
      src: '/explain1.png',
      alt: 'Experience map preview',
      className: '',
    },
  },
  {
    text: 'Use W, A, S, D or the up, down, left and right buttons to navigate. Visit an office and press Enter to know about my work there. Take your time, explore every corner, and find the places where I have grown along the way.',
    action: "LET'S GO !",
    image: {
      src: '/explain.png',
      alt: 'Office navigation controls',
      className: 'translate-x-[19%] sm:translate-x-[25%] lg:translate-x-[26%]',
    },
  },
] as const;

interface CloudRevealLayer {
  src: '/cloud1.png' | '/cloud2.png' | '/cloud3.png';
  side: 'left' | 'right';
  style: {
    top?: string;
    bottom?: string;
    left?: string;
    right?: string;
    width: string;
    zIndex: number;
  };
  exitX: string;
  exitY: string;
  delay: number;
  duration: number;
  flipX?: boolean;
  flipY?: boolean;
  shadowClass: string;
}

const CLOUD_REVEAL_LAYERS: readonly CloudRevealLayer[] = [
  // ================= LEFT HALF (12 smaller clouds with visible map gaps, exit LEFT) =================
  {
    src: '/cloud1.png',
    side: 'left',
    style: { top: '4%', left: '3%', width: 'max(18vw, 24vh)', zIndex: 4 },
    exitX: '-52vw',
    exitY: '-4vh',
    delay: 0.14,
    duration: 1.45,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud2.png',
    side: 'left',
    style: { top: '9%', left: '24%', width: 'max(22vw, 30vh)', zIndex: 5 },
    exitX: '-64vw',
    exitY: '-3vh',
    delay: 0.06,
    duration: 1.5,
    flipX: true,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud3.png',
    side: 'left',
    style: { top: '22%', left: '10%', width: 'max(20vw, 27vh)', zIndex: 6 },
    exitX: '-56vw',
    exitY: '-1vh',
    delay: 0.1,
    duration: 1.42,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud1.png',
    side: 'left',
    style: { top: '26%', left: '34%', width: 'max(17vw, 23vh)', zIndex: 7 },
    exitX: '-70vw',
    exitY: '0vh',
    delay: 0,
    duration: 1.38,
    flipX: true,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.48)]',
  },
  {
    src: '/cloud2.png',
    side: 'left',
    style: { top: '44%', left: '2%', width: 'max(23vw, 31vh)', zIndex: 6 },
    exitX: '-54vw',
    exitY: '1vh',
    delay: 0.12,
    duration: 1.48,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud3.png',
    side: 'left',
    style: { top: '47%', left: '26%', width: 'max(21vw, 28vh)', zIndex: 8 },
    exitX: '-66vw',
    exitY: '2vh',
    delay: 0.03,
    duration: 1.4,
    flipX: true,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.48)]',
  },
  {
    src: '/cloud1.png',
    side: 'left',
    style: { top: '63%', left: '14%', width: 'max(19vw, 25vh)', zIndex: 5 },
    exitX: '-58vw',
    exitY: '3vh',
    delay: 0.08,
    duration: 1.45,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud2.png',
    side: 'left',
    style: { bottom: '18%', left: '32%', width: 'max(22vw, 30vh)', zIndex: 7 },
    exitX: '-72vw',
    exitY: '3vh',
    delay: 0.02,
    duration: 1.42,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.48)]',
  },
  {
    src: '/cloud3.png',
    side: 'left',
    style: { bottom: '6%', left: '4%', width: 'max(21vw, 28vh)', zIndex: 6 },
    exitX: '-56vw',
    exitY: '5vh',
    delay: 0.15,
    duration: 1.5,
    flipX: true,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud1.png',
    side: 'left',
    style: { bottom: '5%', left: '28%', width: 'max(18vw, 24vh)', zIndex: 5 },
    exitX: '-68vw',
    exitY: '4vh',
    delay: 0.07,
    duration: 1.44,
    flipX: true,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },

  // ================= RIGHT HALF (10 smaller clouds with visible map gaps, exit RIGHT) =================
  {
    src: '/cloud3.png',
    side: 'right',
    style: { top: '5%', right: '4%', width: 'max(20vw, 27vh)', zIndex: 4 },
    exitX: '54vw',
    exitY: '-4vh',
    delay: 0.14,
    duration: 1.45,
    flipX: true,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud1.png',
    side: 'right',
    style: { top: '8%', right: '27%', width: 'max(18vw, 24vh)', zIndex: 5 },
    exitX: '66vw',
    exitY: '-3vh',
    delay: 0.05,
    duration: 1.48,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud2.png',
    side: 'right',
    style: { top: '24%', right: '11%', width: 'max(22vw, 30vh)', zIndex: 6 },
    exitX: '58vw',
    exitY: '-1vh',
    delay: 0.09,
    duration: 1.42,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud3.png',
    side: 'right',
    style: { top: '28%', right: '33%', width: 'max(19vw, 26vh)', zIndex: 7 },
    exitX: '70vw',
    exitY: '0vh',
    delay: 0,
    duration: 1.38,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.48)]',
  },
  {
    src: '/cloud1.png',
    side: 'right',
    style: { top: '44%', right: '3%', width: 'max(19vw, 25vh)', zIndex: 6 },
    exitX: '54vw',
    exitY: '1vh',
    delay: 0.12,
    duration: 1.48,
    flipX: true,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud2.png',
    side: 'right',
    style: { top: '48%', right: '25%', width: 'max(23vw, 31vh)', zIndex: 8 },
    exitX: '68vw',
    exitY: '2vh',
    delay: 0.03,
    duration: 1.4,
    flipX: true,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.48)]',
  },
  {
    src: '/cloud3.png',
    side: 'right',
    style: { top: '64%', right: '14%', width: 'max(20vw, 27vh)', zIndex: 5 },
    exitX: '58vw',
    exitY: '3vh',
    delay: 0.08,
    duration: 1.45,
    flipX: true,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud1.png',
    side: 'right',
    style: { bottom: '18%', right: '34%', width: 'max(18vw, 24vh)', zIndex: 7 },
    exitX: '72vw',
    exitY: '3vh',
    delay: 0.02,
    duration: 1.42,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.48)]',
  },
  {
    src: '/cloud2.png',
    side: 'right',
    style: { bottom: '7%', right: '3%', width: 'max(22vw, 30vh)', zIndex: 6 },
    exitX: '56vw',
    exitY: '5vh',
    delay: 0.15,
    duration: 1.5,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
  {
    src: '/cloud3.png',
    side: 'right',
    style: { bottom: '5%', right: '28%', width: 'max(20vw, 27vh)', zIndex: 5 },
    exitX: '68vw',
    exitY: '4vh',
    delay: 0.07,
    duration: 1.44,
    shadowClass: 'drop-shadow-[0_4px_0_rgba(68,136,188,0.45)]',
  },
];

export default function ExperienceSection() {
  const isPortraitPhone = useIsPortraitPhone();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeOffice, setActiveOffice] = useState<string | null>(null);
  const [nearbyOffice, setNearbyOffice] = useState<string | null>(null);
  const [flashRunId, setFlashRunId] = useState(0);
  const [isFlashing, setIsFlashing] = useState(false);
  const [cloudPhase, setCloudPhase] = useState<'covered' | 'parting' | 'done'>('covered');
  const [introVisible, setIntroVisible] = useState(false);
  const [introStep, setIntroStep] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [introFlashRunId, setIntroFlashRunId] = useState(0);
  const [isIntroFlashing, setIsIntroFlashing] = useState(false);

  const activeOfficeRef = useRef<string | null>(null);
  const nearbyOfficeRef = useRef<string | null>(null);
  const isTransitioningRef = useRef(false);
  const swapTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);
  const cloudStartedRef = useRef(false);
  const cloudHoldTimerRef = useRef<number | null>(null);
  const cloudDoneTimerRef = useRef<number | null>(null);
  const introDelayTimerRef = useRef<number | null>(null);
  const introDismissedRef = useRef(false);
  const introSwapTimerRef = useRef<number | null>(null);
  const introFlashTimerRef = useRef<number | null>(null);

  const triggerRoomTransition = useCallback((nextOffice: string | null) => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    setIsFlashing(true);
    setFlashRunId((n) => n + 1);

    if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
    if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);

    // Swap scene right in the middle of peak pure-white flash (200ms of 520ms animation)
    swapTimerRef.current = window.setTimeout(() => {
      activeOfficeRef.current = nextOffice;
      setActiveOffice(nextOffice);
    }, 200);

    endTimerRef.current = window.setTimeout(() => {
      setIsFlashing(false);
      isTransitioningRef.current = false;
    }, 540);
  }, []);

  const handleExitOffice = useCallback(() => {
    triggerRoomTransition(null);
  }, [triggerRoomTransition]);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
      if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);
      if (cloudHoldTimerRef.current !== null) window.clearTimeout(cloudHoldTimerRef.current);
      if (cloudDoneTimerRef.current !== null) window.clearTimeout(cloudDoneTimerRef.current);
      if (introDelayTimerRef.current !== null) window.clearTimeout(introDelayTimerRef.current);
      if (introSwapTimerRef.current !== null) window.clearTimeout(introSwapTimerRef.current);
      if (introFlashTimerRef.current !== null) window.clearTimeout(introFlashTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || cloudStartedRef.current) return;
        cloudStartedRef.current = true;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reducedMotion) {
          setCloudPhase('done');
          if (!introDismissedRef.current) {
            introDelayTimerRef.current = window.setTimeout(() => {
              if (!introDismissedRef.current) setIntroVisible(true);
            }, 2000);
          }
          return;
        }

        // Brief hold after the section lands so the user sees the full cloud curtain before it parts
        cloudHoldTimerRef.current = window.setTimeout(() => {
          setCloudPhase('parting');
        }, 400);

        // Remove cloud overlay once the slowest small cloud finishes exiting (400ms + ~1980ms)
        cloudDoneTimerRef.current = window.setTimeout(() => {
          setCloudPhase('done');
        }, 2400);

        // Reveal guide box & character 2 seconds after the map is fully uncovered
        introDelayTimerRef.current = window.setTimeout(() => {
          if (!introDismissedRef.current) {
            setIntroVisible(true);
          }
        }, 4400);
      },
      { threshold: 0.75 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!introVisible) return;
    const fullLength = EXPERIENCE_INTRO_STEPS[introStep].text.length;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setTypedCount(fullLength);
      return;
    }

    setTypedCount(0);
    let current = 0;
    const intervalId = window.setInterval(() => {
      current += 1;
      setTypedCount(current);
      if (current >= fullLength) {
        window.clearInterval(intervalId);
      }
    }, 18);

    return () => window.clearInterval(intervalId);
  }, [introVisible, introStep]);

  useEffect(() => {
    if (!activeOffice) return;
    introDismissedRef.current = true;
    if (introDelayTimerRef.current !== null) window.clearTimeout(introDelayTimerRef.current);
    setIntroVisible(false);
  }, [activeOffice]);

  const handleIntroAdvance = useCallback(() => {
    if (introStep === 0) {
      if (isIntroFlashing) return;
      setIsIntroFlashing(true);
      setIntroFlashRunId((runId) => runId + 1);
      if (introSwapTimerRef.current !== null) window.clearTimeout(introSwapTimerRef.current);
      if (introFlashTimerRef.current !== null) window.clearTimeout(introFlashTimerRef.current);
      introSwapTimerRef.current = window.setTimeout(() => setIntroStep(1), 200);
      introFlashTimerRef.current = window.setTimeout(() => setIsIntroFlashing(false), 540);
      return;
    }
    introDismissedRef.current = true;
    setIntroVisible(false);
  }, [introStep, isIntroFlashing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let disposed = false;
    const initialScene = buildCorporateCityScene();
    let mapCanvas = initialScene.mapCanvas;
    let acFans = initialScene.acFans;
    const { walkGrid, doors } = initialScene;

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    Promise.all([
      loadImg('/blucarpark.png'),
      loadImg('/greencarpark.png'),
      loadImg('/redpark.png'),
      loadImg('/leftfacingredpark.png'),
      loadImg('/leftfacingwhitepark.png'),
      loadImg('/leftfacingvanwhitepark.png'),
      loadImg('/tree.png'),
    ]).then(([blueUp, greenUp, redUp, redLeft, whiteLeft, vanWhiteLeft, tree]) => {
      if (disposed) return;
      const rebuilt = buildCorporateCityScene({
        blueUp,
        greenUp,
        redUp,
        redLeft,
        whiteLeft,
        vanWhiteLeft,
        tree,
      });
      mapCanvas = rebuilt.mapCanvas;
      acFans = rebuilt.acFans;
    });

    const busImg = new Image();
    busImg.src = '/bus.png';
    const bus2Img = new Image();
    bus2Img.src = '/bus2.png';
    const blueCarImg = new Image();
    blueCarImg.src = '/bluecar.png';
    const whiteCarUpImg = new Image();
    whiteCarUpImg.src = '/whitecarup.png';
    const whiteCarDownImg = new Image();
    whiteCarDownImg.src = '/upcar.png';
    const yellowCarImg = new Image();
    yellowCarImg.src = '/yellowcar.png';
    const vanUpImg = new Image();
    vanUpImg.src = '/van.png';
    const trafficSprites: TrafficSprites = {
      busPink: busImg,
      busMint: bus2Img,
      blueCarDown: blueCarImg,
      whiteCarUp: whiteCarUpImg,
      whiteCarDown: whiteCarDownImg,
      yellowCarRight: yellowCarImg,
      vanUp: vanUpImg,
    };

    // Start Mayank on the central sidewalk right by the CORP / TECH crosswalk!
    let charX = 442;
    let charY = 144;
    let facing: Facing = 'down';
    let walkPhase = 0;
    let clock = 0;
    let path: { x: number; y: number }[] = [];
    let targetMarker: { x: number; y: number; age: number } | null = null;
    const keys = new Set<string>();
    let inView = false;

    // Live animated traffic cruising the lanes (yields politely to player on crosswalks!)
    const vehicles: TrafficCar[] = [
      { x: 150, y: 162, vx: 38, vy: 0, kind: 'bus-pink', minX: -50, maxX: 850 },
      { x: 630, y: 183, vx: -34, vy: 0, kind: 'bus-mint', minX: -50, maxX: 850 },
      { x: 388, y: 95, vx: 0, vy: 42, kind: 'car-blue', minY: -35, maxY: 485 },
      { x: 416, y: 390, vx: 0, vy: -40, kind: 'van-white', minY: -35, maxY: 485 },
      { x: 540, y: 310, vx: 44, vy: 0, kind: 'car-yellow', minX: 438, maxX: 840 },
      { x: 711, y: 260, vx: 0, vy: 36, kind: 'car-white', minY: -35, maxY: 485 },
      { x: 737, y: 190, vx: 0, vy: -36, kind: 'car-yellow', minY: -35, maxY: 485 },
    ];

    let viewWorldW = WORLD_W;
    let viewWorldH = WORLD_H;
    let camX = 0;
    let camY = 0;

    const updateViewport = () => {
      const vw = section.clientWidth || window.innerWidth;
      const vh = section.clientHeight || window.innerHeight;
      const aspect = vw / Math.max(1, vh);
      const mapAspect = WORLD_W / WORLD_H;

      if (aspect >= mapAspect) {
        viewWorldW = WORLD_W;
        viewWorldH = Math.round(WORLD_W / aspect);
      } else {
        viewWorldH = WORLD_H;
        viewWorldW = Math.round(WORLD_H * aspect);
      }
      canvas.width = viewWorldW;
      canvas.height = viewWorldH;
      ctx.imageSmoothingEnabled = false;
    };

    updateViewport();
    window.addEventListener('resize', updateViewport);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
          (entries) => {
            inView = Boolean(entries[0] && entries[0].intersectionRatio >= 0.35);
            if (!inView) keys.clear();
          },
          { threshold: [0, 0.35, 0.55, 0.85] }
        )
        : null;
    io?.observe(section);

    const MOVE_CODES = new Set([
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
    ]);

    const getNearbyDoor = (): DoorSpot | null => {
      let best: DoorSpot | null = null;
      let bestDist = 26;
      for (const d of doors) {
        const dist = Math.hypot(charX - d.x, charY - d.y);
        if (dist < bestDist) {
          bestDist = dist;
          best = d;
        }
      }
      return best;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (activeOfficeRef.current !== null || isTransitioningRef.current) return;
      const rect = section.getBoundingClientRect();
      const visibleNow = inView || (rect.top < window.innerHeight * 0.65 && rect.bottom > window.innerHeight * 0.35);
      if (!visibleNow) return;

      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        const nearDoor = getNearbyDoor();
        if (nearDoor) {
          e.preventDefault();
          keys.clear();
          path = [];
          targetMarker = null;
          triggerRoomTransition(nearDoor.label);
          return;
        }
      }

      if (MOVE_CODES.has(e.code)) {
        if (e.code.startsWith('Arrow')) e.preventDefault();
        keys.add(e.code);
        path = [];
        targetMarker = null;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => keys.clear();

    const onCanvasClick = (e: MouseEvent) => {
      if (activeOfficeRef.current !== null || isTransitioningRef.current) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const clickWorldX = camX + ((e.clientX - rect.left) / rect.width) * viewWorldW;
      const clickWorldY = camY + ((e.clientY - rect.top) / rect.height) * viewWorldH;

      // Allow tapping/clicking directly on the nearby doorway to enter (helpful on touch devices)
      const nearDoorNow = getNearbyDoor();
      if (
        nearDoorNow &&
        Math.hypot(clickWorldX - nearDoorNow.x, clickWorldY - (nearDoorNow.y - 14)) < 26
      ) {
        keys.clear();
        path = [];
        targetMarker = null;
        triggerRoomTransition(nearDoorNow.label);
        return;
      }

      const newPath = findCityPath(walkGrid, charX, charY, clickWorldX, clickWorldY);
      if (newPath.length > 0) {
        path = newPath;
        const last = newPath[newPath.length - 1];
        targetMarker = { x: last.x, y: last.y, age: 0 };
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('click', onCanvasClick);

    const isSpotFree = (px: number, py: number): boolean => {
      if (!isPointWalkable(walkGrid, px, py)) return false;
      for (const v of vehicles) {
        const { hw, hh } = getVehicleBox(v);
        if (Math.abs(px - v.x) < hw + 4 && Math.abs(py - v.y) < hh + 3.5) {
          return false;
        }
      }
      return true;
    };

    const tryMoveWithSlide = (dx: number, dy: number): boolean => {
      if (isSpotFree(charX + dx, charY + dy)) {
        charX += dx;
        charY += dy;
        return true;
      }
      if (dx !== 0 && isSpotFree(charX + dx, charY)) {
        charX += dx;
        return true;
      }
      if (dy !== 0 && isSpotFree(charX, charY + dy)) {
        charY += dy;
        return true;
      }
      const nudge = 1.4;
      if (dx !== 0 && dy === 0) {
        if (isSpotFree(charX + dx, charY - nudge * 3)) {
          charY -= nudge;
          return true;
        }
        if (isSpotFree(charX + dx, charY + nudge * 3)) {
          charY += nudge;
          return true;
        }
      } else if (dy !== 0 && dx === 0) {
        if (isSpotFree(charX - nudge * 3, charY + dy)) {
          charX -= nudge;
          return true;
        }
        if (isSpotFree(charX + nudge * 3, charY + dy)) {
          charX += nudge;
          return true;
        }
      }
      return false;
    };

    let lastTs = performance.now();
    let rafId = 0;

    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (activeOfficeRef.current !== null) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      clock += dt;

      let mx = 0;
      let my = 0;
      if (!isTransitioningRef.current) {
        if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
        if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
        if (keys.has('ArrowUp') || keys.has('KeyW')) my -= 1;
        if (keys.has('ArrowDown') || keys.has('KeyS')) my += 1;
      }

      const speed = 128;
      let moving = false;

      if (mx !== 0 || my !== 0) {
        const mag = Math.hypot(mx, my);
        moving = tryMoveWithSlide((mx / mag) * speed * dt, (my / mag) * speed * dt);
        if (Math.abs(mx) >= Math.abs(my)) {
          facing = mx < 0 ? 'left' : 'right';
        } else {
          facing = my < 0 ? 'up' : 'down';
        }
      } else if (path.length > 0) {
        const wp = path[0];
        const dx = wp.x - charX;
        const dy = wp.y - charY;
        const dist = Math.hypot(dx, dy);
        const step = speed * dt;
        const nextX = dist <= step + 0.8 ? wp.x : charX + (dx / dist) * step;
        const nextY = dist <= step + 0.8 ? wp.y : charY + (dy / dist) * step;

        if (Math.abs(dx) >= Math.abs(dy)) {
          facing = dx < 0 ? 'left' : 'right';
        } else {
          facing = dy < 0 ? 'up' : 'down';
        }

        if (isSpotFree(nextX, nextY)) {
          charX = nextX;
          charY = nextY;
          if (dist <= step + 0.8) {
            path.shift();
          }
          moving = dist > step + 0.8 || path.length > 0;
        } else {
          // Wait politely if a passing vehicle blocks the crosswalk waypoint
          moving = false;
        }
      }

      walkPhase = moving ? (walkPhase + dt * 5.2) % 1 : walkPhase;

      // Update traffic vehicles (side-by-side lanes pass freely; yield only when paths would collide!)
      const hasVehicleAhead = (vIdx: number): boolean => {
        const v = vehicles[vIdx];
        const { hw, hh } = getVehicleBox(v);
        const dirX = Math.sign(v.vx);
        const dirY = Math.sign(v.vy);
        const lookDist = 18;

        for (let oIdx = 0; oIdx < vehicles.length; oIdx++) {
          if (oIdx === vIdx) continue;
          const o = vehicles[oIdx];
          const ob = getVehicleBox(o);
          const oDirX = Math.sign(o.vx);
          const oDirY = Math.sign(o.vy);

          if (dirX !== 0) {
            // Horizontal vehicle: ignore parallel vehicles in adjacent/opposite lanes (e.g. side-by-side buses!)
            if (Math.abs(o.y - v.y) >= hh + ob.hh - 2) continue;

            if (oDirX !== 0) {
              // Same horizontal lane: yield only if `o` is strictly ahead within braking distance
              const gap = (o.x - v.x) * dirX - (hw + ob.hw);
              if (gap >= -4 && gap < lookDist) return true;
            } else {
              // Perpendicular vertical vehicle crossing horizontally: yield if `o` is in/entering collision zone ahead
              const frontToCross = (o.x - v.x) * dirX - (hw + ob.hw);
              if (frontToCross < -4 || frontToCross > lookDist) continue;
              const oFrontToCross = (v.y - o.y) * oDirY - (ob.hh + hh);
              // Yield if `o` is already crossing (`oFrontToCross <= 4`) or closer to the intersection
              if (oFrontToCross <= 4 || (oFrontToCross < lookDist && (oFrontToCross < frontToCross || (oFrontToCross === frontToCross && vIdx > oIdx)))) {
                return true;
              }
            }
          } else if (dirY !== 0) {
            // Vertical vehicle: ignore parallel vehicles in adjacent/opposite lanes
            if (Math.abs(o.x - v.x) >= hw + ob.hw - 2) continue;

            if (oDirY !== 0) {
              // Same vertical lane: yield only if `o` is strictly ahead
              const gap = (o.y - v.y) * dirY - (hh + ob.hh);
              if (gap >= -4 && gap < lookDist) return true;
            } else {
              // Perpendicular horizontal vehicle crossing vertically
              const frontToCross = (o.y - v.y) * dirY - (hh + ob.hh);
              if (frontToCross < -4 || frontToCross > lookDist) continue;
              const oFrontToCross = (v.x - o.x) * oDirX - (ob.hw + hw);
              if (oFrontToCross <= 4 || (oFrontToCross < lookDist && (oFrontToCross < frontToCross || (oFrontToCross === frontToCross && vIdx > oIdx)))) {
                return true;
              }
            }
          }
        }
        return false;
      };

      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        const { hw, hh } = getVehicleBox(v);
        const dirX = Math.sign(v.vx);
        const dirY = Math.sign(v.vy);
        // Check player in forward path OR touching vehicle bumper
        const playerAhead =
          (dirX > 0 && charX > v.x - 4 && charX < v.x + hw + 20 && Math.abs(charY - v.y) < hh + 8) ||
          (dirX < 0 && charX < v.x + 4 && charX > v.x - hw - 20 && Math.abs(charY - v.y) < hh + 8) ||
          (dirY > 0 && charY > v.y - 4 && charY < v.y + hh + 18 && Math.abs(charX - v.x) < hw + 8) ||
          (dirY < 0 && charY < v.y + 4 && charY > v.y - hh - 18 && Math.abs(charX - v.x) < hw + 8);
        const blockedByOtherVehicle = hasVehicleAhead(i);

        if (playerAhead || blockedByOtherVehicle) {
          v.isStopped = true;
        } else {
          v.isStopped = false;
          v.x += v.vx * dt;
          v.y += v.vy * dt;
        }
        if (v.minX !== undefined && v.maxX !== undefined) {
          if (v.vx > 0 && v.x > v.maxX) v.x = v.minX;
          if (v.vx < 0 && v.x < v.minX) v.x = v.maxX;
        }
        if (v.minY !== undefined && v.maxY !== undefined) {
          if (v.vy > 0 && v.y > v.maxY) v.y = v.minY;
          if (v.vy < 0 && v.y < v.minY) v.y = v.maxY;
        }
      }

      // Smooth camera follow clamped inside world bounds
      const maxCamX = Math.max(0, WORLD_W - viewWorldW);
      const maxCamY = Math.max(0, WORLD_H - viewWorldH);
      const targetCamX = Math.max(0, Math.min(maxCamX, charX - viewWorldW * 0.5));
      const targetCamY = Math.max(0, Math.min(maxCamY, charY - viewWorldH * 0.5));
      const camLerp = 1 - Math.exp(-8 * Math.max(0.001, dt));
      camX += (targetCamX - camX) * camLerp;
      camY += (targetCamY - camY) * camLerp;

      const rx = Math.round(camX);
      const ry = Math.round(camY);

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, viewWorldW, viewWorldH);
      ctx.drawImage(mapCanvas, rx, ry, viewWorldW, viewWorldH, 0, 0, viewWorldW, viewWorldH);

      ctx.save();
      ctx.translate(-rx, -ry);

      // 1. Live spinning rooftop AC fan blades
      const fanPhase = Math.floor(clock * 10) % 2;
      ctx.fillStyle = '#74808c';
      for (const f of acFans) {
        if (fanPhase === 0) {
          ctx.fillRect(Math.round(f.cx - 3), Math.round(f.cy), 6, 1);
          ctx.fillRect(Math.round(f.cx), Math.round(f.cy - 2), 1, 5);
        } else {
          ctx.fillRect(Math.round(f.cx - 2), Math.round(f.cy - 2), 2, 2);
          ctx.fillRect(Math.round(f.cx + 1), Math.round(f.cy + 1), 2, 2);
          ctx.fillRect(Math.round(f.cx + 1), Math.round(f.cy - 2), 2, 2);
          ctx.fillRect(Math.round(f.cx - 2), Math.round(f.cy + 1), 2, 2);
        }
      }

      // 2. Live SKYSHINE Plaza Fountain water spray & shimmer
      const fStep = Math.floor(clock * 6) % 3;
      ctx.fillStyle = '#dffaff';
      ctx.fillRect(605, 104 - fStep, 2, 3);
      ctx.fillStyle = '#9ce8ff';
      ctx.fillRect(601 - fStep, 110, 2, 2);
      ctx.fillRect(609 + fStep, 110, 2, 2);

      // 3. Interactive building doorway proximity glow on the ground
      const nearDoor = getNearbyDoor();
      const nextNearbyLabel = nearDoor?.label ?? null;
      if (nextNearbyLabel !== nearbyOfficeRef.current) {
        nearbyOfficeRef.current = nextNearbyLabel;
        setNearbyOffice(nextNearbyLabel);
      }
      if (nearDoor) {
        const glowPulse = 0.55 + 0.38 * Math.sin(clock * 6);
        const dx0 = Math.round(nearDoor.x);
        const dy0 = Math.round(nearDoor.y);
        ctx.fillStyle = `rgba(255, 224, 96, ${(glowPulse * 0.45).toFixed(2)})`;
        ctx.fillRect(dx0 - 11, dy0 - 7, 22, 7);
        ctx.fillStyle = `rgba(255, 238, 138, ${glowPulse.toFixed(2)})`;
        ctx.fillRect(dx0 - 9, dy0 - 6, 18, 5);
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(dx0 - 7, dy0 - 5, 14, 2);
      }

      // 4. Animated 8-bit click destination reticle
      if (targetMarker && path.length > 0) {
        targetMarker.age += dt;
        const pulse = Math.floor(targetMarker.age * 6) % 2;
        const mx0 = Math.round(targetMarker.x) - 5 - pulse;
        const my0 = Math.round(targetMarker.y) - 5 - pulse;
        const s = 10 + pulse * 2;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx0, my0, 3, 1);
        ctx.fillRect(mx0, my0, 1, 3);
        ctx.fillRect(mx0 + s - 3, my0, 3, 1);
        ctx.fillRect(mx0 + s - 1, my0, 1, 3);
        ctx.fillRect(mx0, my0 + s - 1, 3, 1);
        ctx.fillRect(mx0, my0 + s - 3, 1, 3);
        ctx.fillRect(mx0 + s - 3, my0 + s - 1, 3, 1);
        ctx.fillRect(mx0 + s - 1, my0 + s - 3, 1, 3);
      }

      // 5. Depth-sorted rendering of moving vehicles & Mayank riding his sports bike!
      const blink = clock % 3.8 < 0.16;
      const drawables: { y: number; draw: () => void }[] = [
        {
          y: charY,
          draw: () => drawMayankOnSportsBike(ctx, charX, charY, facing, walkPhase, moving, blink, clock),
        },
        ...vehicles.map((v) => ({
          y: v.y + 6,
          draw: () => drawTrafficVehicle(ctx, v, trafficSprites, clock),
        })),
      ];
      drawables.sort((a, b) => a.y - b.y);
      for (const item of drawables) item.draw();

      // 6. Floating 8-bit pixel "ENTER" doorway prompt rendered on top of rider & traffic
      if (nearDoor) {
        const dx0 = Math.round(nearDoor.x);
        const bob = Math.floor(clock * 4) % 2;
        const bx = dx0 - 16;
        const by = Math.round(nearDoor.y) - 29 - bob;
        ctx.fillStyle = '#151524';
        ctx.fillRect(bx, by, 32, 11);
        ctx.fillStyle = '#ffe878';
        ctx.fillRect(bx, by, 32, 1);
        ctx.fillRect(bx, by + 10, 32, 1);
        ctx.fillRect(bx, by, 1, 11);
        ctx.fillRect(bx + 31, by, 1, 11);
        ctx.fillStyle = '#151524';
        ctx.fillRect(dx0 - 2, by + 11, 5, 2);
        ctx.fillStyle = '#ffe878';
        ctx.fillRect(dx0 - 1, by + 11, 3, 1);
        ctx.fillRect(dx0, by + 12, 1, 1);
        drawPixelSignText(ctx, 'ENTER', dx0, by + 3, '#fff6cc', 1, 1);
      }

      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io?.disconnect();
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('click', onCanvasClick);
    };
  }, [triggerRoomTransition]);

  return (
    <section
      ref={sectionRef}
      id="experience"
      aria-label="Experience corporate pixel city"
      className="snap-section relative h-screen h-[100dvh] w-full overflow-hidden bg-[#585c63] select-none"
    >
      <canvas
        ref={canvasRef}
        className={isPortraitPhone ? 'hidden' : 'w-full h-full block pixel-art cursor-pointer'}
      />
      {isPortraitPhone && (
        <div className="absolute inset-0 z-50">
          <LandscapePromptDialog sectionLabel="Experience" />
        </div>
      )}
      {!isPortraitPhone && !introVisible && !activeOffice && cloudPhase === 'done' && (
        <div
          aria-hidden="true"
          className="press-start-2p-regular pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap border-2 border-[#ffe878]/85 bg-[#151524]/85 px-2.5 py-1.5 text-[7px] leading-none tracking-[0.03em] text-[#fff6cc] shadow-[0_3px_10px_rgba(0,0,0,0.45)] sm:hidden"
        >
          TAP MAP TO RIDE • TAP DOOR TO ENTER
        </div>
      )}
      {!isPortraitPhone && nearbyOffice && !introVisible && !activeOffice && cloudPhase === 'done' && (
        <button
          type="button"
          onClick={() => triggerRoomTransition(nearbyOffice)}
          className="press-start-2p-regular absolute bottom-4 left-1/2 z-20 -translate-x-1/2 border-[3px] border-[#ffe878] bg-[#151524]/95 px-3.5 py-2 text-[9px] leading-none text-[#fff6cc] shadow-[0_4px_14px_rgba(0,0,0,0.45)] transition-transform hover:-translate-y-0.5 active:translate-y-0 sm:bottom-6 sm:px-[clamp(16px,1.4vw,28px)] sm:py-[clamp(10px,0.85vw,17px)] sm:text-[clamp(10px,0.85vw,16px)]"
        >
          ENTER {nearbyOffice}
        </button>
      )}
      {!isPortraitPhone && cloudPhase !== 'done' && !activeOffice && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[25] overflow-hidden select-none"
        >
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: cloudPhase === 'parting' ? 0 : 1 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="absolute inset-0 z-[1] bg-gradient-to-b from-[#bfe6ff] via-[#d7f0ff] to-[#eaf7ff]"
          />
          {CLOUD_REVEAL_LAYERS.map((cloud, idx) => (
            <motion.div
              key={`${cloud.side}-${cloud.src}-${idx}`}
              style={cloud.style}
              initial={{ x: '0vw', y: '0vh', scale: 1 }}
              animate={
                cloudPhase === 'parting'
                  ? { x: cloud.exitX, y: cloud.exitY, scale: 1.06 }
                  : { x: '0vw', y: '0vh', scale: 1 }
              }
              transition={{
                duration: cloud.duration,
                delay: cloudPhase === 'parting' ? cloud.delay : 0,
                ease: [0.32, 0.05, 0.25, 1],
              }}
              className="absolute will-change-transform"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cloud.src}
                alt=""
                draggable={false}
                style={{
                  transform: `scale(${cloud.flipX ? -1 : 1}, ${cloud.flipY ? -1 : 1})`,
                }}
                className={`block h-auto w-full pixel-art ${cloud.shadowClass}`}
              />
            </motion.div>
          ))}
        </div>
      )}
      {!isPortraitPhone && introVisible && !activeOffice && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="absolute inset-0 z-30 pointer-events-none bg-[#07050a]/15"
        >
          <motion.div
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 bottom-0 z-30 w-full border-y-[4px] border-[#3F1213] bg-[#FFFBE0] shadow-[0_-10px_30px_rgba(0,0,0,0.35)] pointer-events-auto"
          >
            <div
              className="pointer-events-none absolute bottom-full right-1 z-0 translate-y-16 sm:right-4 sm:translate-y-28 lg:right-6 lg:translate-y-32"
              style={{
                width: 'min(90vw, clamp(760px, 78vw, 1520px))',
                height: 'min(70dvh, 920px)',
              }}
            >
              {EXPERIENCE_INTRO_STEPS.map((step, index) => (
                <NextImage
                  key={step.image.src}
                  src={step.image.src}
                  alt={step.image.alt}
                  fill
                  sizes="(max-width: 640px) 90vw, 1520px"
                  priority
                  aria-hidden={index !== introStep}
                  className={`object-contain object-right-bottom [image-rendering:pixelated] transition-opacity duration-300 ${
                    step.image.className
                  } ${index === introStep ? 'opacity-100' : 'opacity-0'}`}
                />
              ))}
            </div>
            <div
              className="relative z-10 flex min-h-[108px] w-full flex-col justify-between pt-2.5 pb-2.5 pl-3 pr-3.5 sm:min-h-[clamp(125px,10.5vw,210px)] sm:pt-[clamp(0.7rem,0.95vw,1.35rem)] sm:pb-[clamp(0.75rem,1.05vw,1.45rem)] sm:pl-[clamp(1.15rem,2vw,2.75rem)] sm:pr-[clamp(1.5rem,2.5vw,3.5rem)]"
              style={{
                backgroundColor: '#FFFBE0',
                backgroundImage:
                  'linear-gradient(to right, rgba(63, 18, 19, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(63, 18, 19, 0.16) 1px, transparent 1px)',
                backgroundSize: '12px 12px',
              }}
            >
              <div className="flex w-full flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-[clamp(1.5rem,2.5vw,3rem)]">
                <div className="flex w-full min-w-0 flex-1 items-start gap-3 text-left sm:gap-[clamp(14px,1.2vw,24px)]">
                  <span className="press-start-2p-regular mt-[1px] inline-flex h-5 w-5 shrink-0 items-center justify-center border-2 border-[#3F1213] bg-[#3F1213] text-[8px] leading-none text-[#FFFBE0] sm:h-[clamp(20px,1.75vw,34px)] sm:w-[clamp(20px,1.75vw,34px)] sm:text-[clamp(8px,0.7vw,14px)]">
                    i
                  </span>
                  <div className="grid min-w-0 flex-1">
                    <p
                      aria-hidden="true"
                      className="press-start-2p-regular col-start-1 row-start-1 invisible max-w-[78ch] text-left text-[8px] leading-[1.65] tracking-[0.01em] sm:text-[clamp(9.5px,0.88vw,18px)] sm:leading-[1.7]"
                    >
                      {EXPERIENCE_INTRO_STEPS[introStep].text}
                    </p>
                    <p
                      aria-live="polite"
                      className="press-start-2p-regular col-start-1 row-start-1 max-w-[78ch] text-left text-[8px] leading-[1.65] tracking-[0.01em] text-[#3F1213] sm:text-[clamp(9.5px,0.88vw,18px)] sm:leading-[1.7]"
                    >
                      {EXPERIENCE_INTRO_STEPS[introStep].text.slice(0, typedCount)}
                      {typedCount < EXPERIENCE_INTRO_STEPS[introStep].text.length && (
                        <span
                          aria-hidden="true"
                          className="ml-1 inline-block h-[0.95em] w-[0.65em] translate-y-[0.1em] bg-[#3F1213] animate-pulse"
                        />
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleIntroAdvance}
                  disabled={isIntroFlashing}
                  className="group press-start-2p-regular relative -mt-1 shrink-0 self-end cursor-pointer transition-transform duration-100 hover:-translate-y-0.5 active:translate-y-[2px] disabled:cursor-wait disabled:opacity-70 sm:-mt-1.5 sm:self-start"
                  style={{
                    filter: 'drop-shadow(3px 3px 0 #c9b26b)',
                  }}
                >
                  {/* Outer 8-bit stepped pixel outline */}
                  <span
                    className="relative flex items-center gap-2.5 bg-[#1b0607] p-[3px] sm:gap-3"
                    style={{
                      clipPath:
                        'polygon(3px 0, calc(100% - 3px) 0, calc(100% - 3px) 3px, 100% 3px, 100% calc(100% - 3px), calc(100% - 3px) calc(100% - 3px), calc(100% - 3px) 100%, 3px 100%, 3px calc(100% - 3px), 0 calc(100% - 3px), 0 3px, 3px 3px)',
                    }}
                  >
                    {/* Inner burgundy-maroon body with 3D top highlight, dotted pixel streak & chunky bottom lip */}
                    <span
                      className="relative flex items-center gap-2.5 bg-[#3F1213] px-3 pt-2.5 pb-3 transition-colors group-hover:bg-[#521819] sm:gap-3 sm:px-[clamp(14px,1.35vw,24px)] sm:pt-[clamp(10px,0.85vw,16px)] sm:pb-[clamp(12px,1.05vw,20px)]"
                      style={{
                        clipPath:
                          'polygon(2px 0, calc(100% - 2px) 0, calc(100% - 2px) 2px, 100% 2px, 100% calc(100% - 2px), calc(100% - 2px) calc(100% - 2px), calc(100% - 2px) 100%, 2px 100%, 2px calc(100% - 2px), 0 calc(100% - 2px), 0 2px, 2px 2px)',
                        boxShadow:
                          'inset 3px 0 0 #5b1d1e, inset -3px 0 0 #2b0a0b, inset 0 -4px 0 #240809',
                      }}
                    >
                      {/* Top-left 8-bit specular bar + trailing pixel dots (matching reference) */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-[2px] left-[4px] right-[6px] flex items-center gap-[3px]"
                      >
                        <span className="h-[2px] flex-1 max-w-[56%] bg-[#9e494b] transition-colors group-hover:bg-[#b55a5c]" />
                        <span className="h-[2px] w-[2px] bg-[#9e494b]" />
                        <span className="h-[2px] w-[2px] bg-[#9e494b]" />
                        <span className="h-[2px] w-[2px] bg-[#9e494b]/70" />
                      </span>

                      {/* Pixel-art outlined play triangle */}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 9 11"
                        shapeRendering="crispEdges"
                        className="h-3 w-2.5 shrink-0 sm:h-[clamp(12px,1.05vw,18px)] sm:w-[clamp(10px,0.88vw,15px)]"
                      >
                        {/* Dark pixel outline */}
                        <path
                          d="M0 0h2v11H0zM2 1h2v1H2zM4 2h2v1H4zM6 3h2v1H6zM8 4h1v3H8zM6 7h2v1H6zM4 8h2v1H4zM2 9h2v1H2z"
                          fill="#140506"
                        />
                        {/* Cream inner fill */}
                        <path
                          d="M2 2h2v7H2zM4 3h2v5H4zM6 4h2v3H6z"
                          fill="#FFFBE0"
                        />
                        {/* Subtle bottom shade */}
                        <path d="M2 8h2v1H2zM4 7h2v1H4zM6 6h2v1H6z" fill="#d9cfb0" />
                      </svg>

                      <span
                        className="text-[8.5px] leading-none tracking-[0.04em] text-[#FFFBE0] sm:text-[clamp(10px,0.88vw,17px)]"
                        style={{ textShadow: '0 2px 0 #1b0607' }}
                      >
                        {EXPERIENCE_INTRO_STEPS[introStep].action}
                      </span>
                    </span>
                  </span>
                </button>
              </div>
              <div className="mt-2 flex w-full items-center gap-3 sm:mt-[clamp(0.6rem,0.85vw,1.2rem)] sm:gap-[clamp(14px,1.2vw,24px)]">
                <div
                  aria-hidden="true"
                  className="h-[2px] flex-1"
                  style={{
                    background:
                      'linear-gradient(to right, transparent 0%, rgba(197, 155, 73, 0.35) 10%, #c59b49 28%, #c59b49 100%)',
                  }}
                />
                <span className="press-start-2p-regular shrink-0 text-[8px] leading-none tracking-[0.06em] text-[#3F1213] sm:text-[clamp(9.5px,0.82vw,16px)]">
                  {introStep + 1} / {EXPERIENCE_INTRO_STEPS.length}
                </span>
                <div
                  aria-hidden="true"
                  className="h-[2px] flex-1"
                  style={{
                    background:
                      'linear-gradient(to left, transparent 0%, rgba(197, 155, 73, 0.35) 10%, #c59b49 28%, #c59b49 100%)',
                  }}
                />
              </div>
            </div>
          </motion.div>
          {isIntroFlashing && (
            <div
              key={introFlashRunId}
              aria-hidden="true"
              className="absolute inset-0 z-50 pointer-events-none bg-white retro-screen-flash"
            />
          )}
        </motion.div>
      )}
      {!isPortraitPhone && activeOffice && (
        <OfficeRoomScene officeName={activeOffice} onExit={handleExitOffice} />
      )}
      {isFlashing && (
        <div
          key={flashRunId}
          aria-hidden="true"
          className="absolute inset-0 z-50 pointer-events-none bg-white retro-screen-flash"
        />
      )}
    </section>
  );
}
