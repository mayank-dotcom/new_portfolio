export function shearSpriteBack(rows: readonly string[], lean: number, lift: number): readonly string[] {
  if (lean <= 0 && lift <= 0) return rows;
  const height = rows.length;
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0) + lean;
  const grid: string[][] = Array.from({ length: height + lift }, () => Array<string>(width).fill('.'));
  let previousY = -1;
  let previousRow: string[] | null = null;

  for (let r = 0; r < height; r++) {
    const progress = height > 1 ? r / (height - 1) : 0;
    const dx = Math.round(lean * (1 - progress));
    const dy = r + Math.round(lift * progress);

    // Repeating skipped rows keeps the reclining sprite solid and its base anchored.
    if (previousRow && previousY >= 0) {
      for (let y = previousY + 1; y < dy; y++) grid[y] = [...previousRow];
    }
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (ch !== '.') grid[dy][c + dx] = ch;
    }
    previousRow = [...grid[dy]];
    previousY = dy;
  }
  return grid.map((row) => row.join('').replace(/\.+$/, ''));
}

export function liftTypingFingers(rows: readonly string[]): readonly string[] {
  const width = Math.max(...rows.map((row) => row.length));
  const grid = Array.from({ length: rows.length + 1 }, () => Array<string>(width).fill('.'));
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      // Only lift the fingers and wrist. The elbow and sleeve stay on the torso.
      grid[r + (c < 14 ? 0 : 1)][c] = rows[r][c];
    }
  }
  return grid.map((row) => row.join('').replace(/\.+$/, ''));
}