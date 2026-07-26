import type { Color, PieceSymbol, Square } from "chess.js";
import type { EdgeCaseEntry, Scenario, ScoreCategory } from "@/lib/scenario/schema";

/** Stable identity for a physical piece across moves (chess.js only exposes square contents). */
export type PieceKey = string;

export type BankEntryStatus =
  | "available" // not yet bound to any piece
  | "covered" // player proactively made the move it was attached to; lives on a White piece
  | "active_threat" // opponent introduced it; lives on a Black piece, unresolved
  | "neutralized" // was active_threat, player captured the carrying piece
  | "broken" // was covered, an opponent capture undid it
  | "missed"; // finalized at game end, never addressed

export interface BankEntryState {
  entry: EdgeCaseEntry;
  status: BankEntryStatus;
  boundPieceKey: PieceKey | null;
  /** Which move index (0-based, into game history) last changed this entry's status. */
  lastMoveIndex: number | null;
}

/** A move annotated with the meaning it carries, once resolved. */
export interface MoveMeaning {
  moveIndex: number;
  san: string;
  color: Color;
  piece: PieceSymbol;
  from: Square;
  to: Square;
  isCapture: boolean;
  isCheck: boolean;
  /** The entry this move was labeled with when offered (if any). */
  offeredEntryId: string | null;
  /** Entries whose status changed as a direct result of this move, with the transition. */
  effects: Array<{ entryId: string; from: BankEntryStatus; to: BankEntryStatus }>;
}

export interface DecisionOption {
  san: string;
  from: Square;
  to: Square;
  entry: EdgeCaseEntry;
}

export interface CoverageSnapshot {
  overallPct: number;
  totalEntries: number;
  resolvedEntries: number;
  byCategory: Record<ScoreCategory, { total: number; resolved: number; pct: number }>;
  unresolvedCriticalCount: number;
}

export interface MeaningEngineState {
  scenario: Scenario;
  bank: BankEntryState[];
  bindings: Map<PieceKey, string>; // pieceKey -> entryId
  squareToPieceKey: Map<Square, PieceKey>;
  moveLog: MoveMeaning[];
}
