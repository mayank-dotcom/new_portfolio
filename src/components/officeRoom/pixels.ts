export const WORLD_ROOM_W = 384;
export const WORLD_ROOM_H = 216;
export const INK = '#211827';

export type PixelContext = CanvasRenderingContext2D;
export type Point = readonly [number, number];
export type Palette = Readonly<Record<string, string>>;

export function makeCanvas(width = WORLD_ROOM_W, height = WORLD_ROOM_H) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('The office scene needs a 2D canvas.');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

export function rect(ctx: PixelContext, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function drawIsoLine(ctx: PixelContext, x0: number, y0: number, x1: number, y1: number, color: string) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 1, 1);
  }
}

export function path(ctx: PixelContext, points: readonly Point[], color: string, closed = false) {
  for (let i = 1; i < points.length + Number(closed); i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i % points.length];
    drawIsoLine(ctx, x0, y0, x1, y1, color);
  }
}

export function drawIsoQuad(ctx: PixelContext, x: number, y: number, u: number, v: number, along: Point, depth: Point, color: string) {
  poly(ctx, [
    [x, y], [x + u * along[0], y + u * along[1]],
    [x + u * along[0] + v * depth[0], y + u * along[1] + v * depth[1]],
    [x + v * depth[0], y + v * depth[1]],
  ], color);
}

// Scanline filling keeps slanted edges as whole, unblended pixels.
export function poly(ctx: PixelContext, points: readonly Point[], color: string, edge?: string) {
  const minY = Math.floor(Math.min(...points.map((p) => p[1])));
  const maxY = Math.ceil(Math.max(...points.map((p) => p[1])));
  ctx.fillStyle = color;
  for (let y = minY; y < maxY; y++) {
    const intersections: number[] = [];
    const mid = y + 0.5;
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[(i + 1) % points.length];
      if ((ay <= mid && by > mid) || (by <= mid && ay > mid)) {
        intersections.push(ax + ((mid - ay) / (by - ay)) * (bx - ax));
      }
    }
    intersections.sort((a, b) => a - b);
    for (let i = 0; i < intersections.length; i += 2) {
      const l = Math.round(intersections[i]);
      const r = Math.round(intersections[i + 1]);
      if (r > l) ctx.fillRect(l, y, r - l, 1);
    }
  }
  if (edge) path(ctx, points, edge, true);
}

export function ellipse(ctx: PixelContext, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  for (let dy = -Math.floor(ry); dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
    ctx.fillRect(Math.round(x) - half, Math.round(y) + dy, half * 2 + 1, 1);
  }
}

export function sprite(ctx: PixelContext, x: number, y: number, rows: readonly string[], palette: Palette, slope = 0) {
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const shade = palette[rows[r][c]];
      if (shade) rect(ctx, x + c, y + r + Math.round(c * slope), 1, 1, shade);
    }
  }
}

export function noise(x: number, y: number, seed = 1) {
  let n = Math.imul(Math.floor(x) + seed * 971, 374761393) + Math.imul(Math.floor(y) + 57, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const colorCache = new Map<string, number>();
function rgb(color: string) {
  let value = colorCache.get(color);
  if (value === undefined) {
    value = Number.parseInt(color.slice(1), 16);
    colorCache.set(color, value);
  }
  return value;
}

export function mix(from: string, to: string, t: number) {
  const a = rgb(from);
  const b = rgb(to);
  const amount = Math.max(0, Math.min(1, t));
  const component = (shift: number) => {
    const start = (a >> shift) & 255;
    return Math.round(start + (((b >> shift) & 255) - start) * amount);
  };
  return `#${((component(16) << 16) | (component(8) << 8) | component(0)).toString(16).padStart(6, '0')}`;
}