/**
 * lib/bingo.ts
 *
 * Single source of truth for shared bingo utilities.
 * Fixes:
 *   - LETTERS / letterRanges: was duplicated in GamePage.tsx
 *   - getLetterForNumber: was duplicated in GamePage.tsx + numberAudio.ts
 *   - verifyCard: winner-check block was copy-pasted in 4 files
 */

import { checkWinner, getMatchedIndices } from "@/lib/winPatterns";
import type { WinnerType } from "@/contexts/SettingsContext";

export const LETTERS = ["B", "I", "N", "G", "O"] as const;

export const letterRanges: [number, number][] = [
  [1, 15],
  [16, 30],
  [31, 45],
  [46, 60],
  [61, 75],
];

export function getLetterForNumber(n: number): string {
  if (n <= 15) return "B";
  if (n <= 30) return "I";
  if (n <= 45) return "N";
  if (n <= 60) return "G";
  return "O";
}

export interface CardVerificationResult {
  matchedIndices: Set<number>;
  matchCount: number;
  isWinner: boolean;
}

export function verifyCard(
  cardNumbers: number[],
  calledNumbers: number[],
  winnerType: WinnerType
): CardVerificationResult {
  const calledSet = new Set(calledNumbers);
  const matchedIndices = getMatchedIndices(cardNumbers, calledSet);
  const isWinner = checkWinner(cardNumbers, calledSet, winnerType);
  return { matchedIndices, matchCount: matchedIndices.size, isWinner };
}
