// Winner pattern definitions and detection
// Grid index reference (5x5, row-major):
//  0  1  2  3  4
//  5  6  7  8  9
// 10 11 12 13 14    (12 = FREE)
// 15 16 17 18 19
// 20 21 22 23 24

import type { WinnerType } from "@/contexts/SettingsContext";

const ROWS = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8, 9],
  [10, 11, 12, 13, 14],
  [15, 16, 17, 18, 19],
  [20, 21, 22, 23, 24],
];
const COLS = [
  [0, 5, 10, 15, 20],
  [1, 6, 11, 16, 21],
  [2, 7, 12, 17, 22],
  [3, 8, 13, 18, 23],
  [4, 9, 14, 19, 24],
];
const DIAG1 = [0, 6, 12, 18, 24];
const DIAG2 = [4, 8, 12, 16, 20];
const FOUR_CORNERS = [0, 4, 20, 24];
const SMALL_CROSS = [7, 11, 12, 13, 17]; // plus around center
const SMALL_DIAMOND = [2, 10, 12, 14, 22];
const MIDDLE_CORNER = [6, 8, 12, 16, 18]; // X around center but small
const FULL_HOUSE = Array.from({ length: 25 }, (_, i) => i);

const T_PATTERN = [...ROWS[0], 2, 7, 12, 17, 22];
const X_PATTERN = [...DIAG1, ...DIAG2];
const SQUARE_PATTERN = [0, 1, 2, 3, 4, 5, 9, 10, 14, 15, 19, 20, 21, 22, 23, 24];
const C_PATTERN = [...COLS[0], 0, 1, 2, 3, 4, 20, 21, 22, 23, 24];
const L_PATTERN = [...COLS[0], 20, 21, 22, 23, 24];
const M_PATTERN = [...COLS[0], ...COLS[4], 6, 12, 8];
const W_PATTERN = [...COLS[0], ...COLS[4], 16, 12, 18];
const N_PATTERN = [...COLS[0], ...COLS[4], 6, 12, 18];
const Z_PATTERN = [...ROWS[0], ...ROWS[4], 8, 12, 16];

export interface PatternOption {
  cells: number[]; // single shape representing this winner type (for preview)
  // For winner-types that allow multiple shapes (e.g. any row/col/diagonal),
  // detection uses `detect` instead of `cells` only.
  detect?: (matched: boolean[]) => boolean;
}

function unique<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

// Helper: any row/col/diagonal/4-corners
function anyRowColDiagCorner(matched: boolean[]) {
  if (ROWS.some((r) => r.every((i) => matched[i]))) return true;
  if (COLS.some((c) => c.every((i) => matched[i]))) return true;
  if (DIAG1.every((i) => matched[i])) return true;
  if (DIAG2.every((i) => matched[i])) return true;
  if (FOUR_CORNERS.every((i) => matched[i])) return true;
  return false;
}

export const WINNER_PATTERNS: Record<WinnerType, PatternOption> = {
  "1-pattern": {
    cells: ROWS[2], // representative single line
    detect: (m) =>
      ROWS.some((r) => r.every((i) => m[i])) ||
      COLS.some((c) => c.every((i) => m[i])) ||
      DIAG1.every((i) => m[i]) ||
      DIAG2.every((i) => m[i]),
  },
  "1-pattern-diamond": {
    cells: SMALL_DIAMOND,
    detect: (m) =>
      anyRowColDiagCorner(m) || SMALL_DIAMOND.every((i) => m[i]),
  },
  "1-pattern-small-cross": {
    cells: SMALL_CROSS,
    detect: (m) =>
      anyRowColDiagCorner(m) || SMALL_CROSS.every((i) => m[i]),
  },
  "enhanced-1-pattern": {
    cells: SMALL_CROSS,
    detect: (m) =>
      anyRowColDiagCorner(m) ||
      SMALL_CROSS.every((i) => m[i]) ||
      MIDDLE_CORNER.every((i) => m[i]),
  },
  "2-pattern": {
    cells: unique([...ROWS[1], ...ROWS[3]]),
    detect: (m) => {
      let count = 0;
      ROWS.forEach((r) => r.every((i) => m[i]) && count++);
      COLS.forEach((c) => c.every((i) => m[i]) && count++);
      if (DIAG1.every((i) => m[i])) count++;
      if (DIAG2.every((i) => m[i])) count++;
      return count >= 2;
    },
  },
  "3-pattern": {
    cells: unique([...ROWS[0], ...ROWS[2], ...ROWS[4]]),
    detect: (m) => {
      let count = 0;
      ROWS.forEach((r) => r.every((i) => m[i]) && count++);
      COLS.forEach((c) => c.every((i) => m[i]) && count++);
      if (DIAG1.every((i) => m[i])) count++;
      if (DIAG2.every((i) => m[i])) count++;
      return count >= 3;
    },
  },
  "4-pattern": {
    cells: unique([...ROWS[0], ...ROWS[1], ...ROWS[3], ...ROWS[4]]),
    detect: (m) => {
      let count = 0;
      ROWS.forEach((r) => r.every((i) => m[i]) && count++);
      COLS.forEach((c) => c.every((i) => m[i]) && count++);
      if (DIAG1.every((i) => m[i])) count++;
      if (DIAG2.every((i) => m[i])) count++;
      return count >= 4;
    },
  },
  "5-pattern": {
    cells: unique([...ROWS.flat()]),
    detect: (m) => {
      let count = 0;
      ROWS.forEach((r) => r.every((i) => m[i]) && count++);
      COLS.forEach((c) => c.every((i) => m[i]) && count++);
      if (DIAG1.every((i) => m[i])) count++;
      if (DIAG2.every((i) => m[i])) count++;
      return count >= 5;
    },
  },
  "6-pattern": {
    cells: unique([...ROWS.flat(), ...COLS[0]]),
    detect: (m) => {
      let count = 0;
      ROWS.forEach((r) => r.every((i) => m[i]) && count++);
      COLS.forEach((c) => c.every((i) => m[i]) && count++);
      if (DIAG1.every((i) => m[i])) count++;
      if (DIAG2.every((i) => m[i])) count++;
      return count >= 6;
    },
  },
  "t-pattern": {
    cells: unique(T_PATTERN),
    detect: (m) => unique(T_PATTERN).every((i) => m[i]),
  },
  "x-pattern": {
    cells: unique(X_PATTERN),
    detect: (m) => unique(X_PATTERN).every((i) => m[i]),
  },
  "square-pattern": {
    cells: unique(SQUARE_PATTERN),
    detect: (m) => unique(SQUARE_PATTERN).every((i) => m[i]),
  },
  "full-house": {
    cells: FULL_HOUSE,
    detect: (m) => m.every(Boolean),
  },
  "c-pattern": {
    cells: unique(C_PATTERN),
    detect: (m) => unique(C_PATTERN).every((i) => m[i]),
  },
  "l-pattern": {
    cells: unique(L_PATTERN),
    detect: (m) => unique(L_PATTERN).every((i) => m[i]),
  },
  "m-pattern": {
    cells: unique(M_PATTERN),
    detect: (m) => unique(M_PATTERN).every((i) => m[i]),
  },
  "w-pattern": {
    cells: unique(W_PATTERN),
    detect: (m) => unique(W_PATTERN).every((i) => m[i]),
  },
  "n-pattern": {
    cells: unique(N_PATTERN),
    detect: (m) => unique(N_PATTERN).every((i) => m[i]),
  },
  "z-pattern": {
    cells: unique(Z_PATTERN),
    detect: (m) => unique(Z_PATTERN).every((i) => m[i]),
  },
  "new-1-pattern": {
    cells: SMALL_CROSS,
    detect: (m) =>
      anyRowColDiagCorner(m) ||
      SMALL_CROSS.every((i) => m[i]) ||
      MIDDLE_CORNER.every((i) => m[i]) ||
      X_PATTERN.every((i) => m[i]),
  },
};

// FREE space (index 12) is always considered matched
export function checkWinner(
  cardNumbers: number[],
  calledSet: Set<number>,
  winnerType: WinnerType
): boolean {
  const matched = cardNumbers.map((n, i) => i === 12 || calledSet.has(n));
  const opt = WINNER_PATTERNS[winnerType];
  return opt.detect ? opt.detect(matched) : opt.cells.every((i) => matched[i]);
}

export function getMatchedIndices(
  cardNumbers: number[],
  calledSet: Set<number>
): Set<number> {
  const set = new Set<number>();
  cardNumbers.forEach((n, i) => {
    if (i === 12 || calledSet.has(n)) set.add(i);
  });
  return set;
}
