import { Chess, type Move, type Square } from "chess.js";
import type { PieceKey } from "./types";

/**
 * chess.js only exposes what's currently on a square, not piece identity.
 * The Meaning Engine needs identity (a bank entry attached to "this piece"
 * must follow it across the board) so we assign each of the 32 starting
 * pieces a stable, opaque key and replay every move against this map
 * ourselves, in lockstep with chess.js's own move application.
 */
export function initialSquareToPieceKey(): Map<Square, PieceKey> {
  const chess = new Chess();
  const map = new Map<Square, PieceKey>();
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      map.set(cell.square, `${cell.color}-${cell.type}-${cell.square}`);
    }
  }
  return map;
}

export interface BindingUpdateResult {
  movingPieceKey: PieceKey | null;
  capturedPieceKey: PieceKey | null;
}

/** Mutates `map` in place to reflect `move`, mirroring chess.js's own move application. */
export function applyMoveToBindings(map: Map<Square, PieceKey>, move: Move): BindingUpdateResult {
  let capturedPieceKey: PieceKey | null = null;

  if (move.isEnPassant()) {
    const capturedSquare = (move.to[0] + move.from[1]) as Square;
    capturedPieceKey = map.get(capturedSquare) ?? null;
    map.delete(capturedSquare);
  } else if (move.isCapture()) {
    capturedPieceKey = map.get(move.to) ?? null;
  }

  const movingPieceKey = map.get(move.from) ?? null;
  map.delete(move.from);
  if (movingPieceKey) map.set(move.to, movingPieceKey);

  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    const rank = move.color === "w" ? "1" : "8";
    const rookFrom = (move.isKingsideCastle() ? `h${rank}` : `a${rank}`) as Square;
    const rookTo = (move.isKingsideCastle() ? `f${rank}` : `d${rank}`) as Square;
    const rookKey = map.get(rookFrom) ?? null;
    map.delete(rookFrom);
    if (rookKey) map.set(rookTo, rookKey);
  }

  return { movingPieceKey, capturedPieceKey };
}
