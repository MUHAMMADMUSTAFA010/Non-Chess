import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import type { EdgeCaseEntry, Scenario, ScoreCategory, Severity } from "@/lib/scenario/schema";
import { SCORE_CATEGORIES } from "@/lib/scenario/schema";
import { applyMoveToBindings, initialSquareToPieceKey } from "./pieceBindings";
import type {
  BankEntryState,
  BankEntryStatus,
  CoverageSnapshot,
  DecisionOption,
  MeaningEngineState,
  MoveMeaning,
  PieceKey,
} from "./types";

const SEVERITY_WEIGHT: Record<Severity, number> = {
  minor: 1,
  moderate: 2,
  severe: 3,
  critical: 5,
};

const RESOLVED_OUTCOME_WEIGHT = 1;
const BROKEN_OUTCOME_WEIGHT = 0.4;

const PIECE_SYMBOL_TO_TYPE: Partial<Record<PieceSymbol, EdgeCaseEntry["pieceType"]>> = {
  q: "queen",
  r: "rook",
  b: "bishop",
  n: "knight",
  p: "pawn",
};

const DIFFICULTY_OPTION_CAP: Record<Scenario["difficulty"], number> = {
  foundations: 3,
  practitioner: 4,
  systems: 5,
};

export function createMeaningEngineState(scenario: Scenario): MeaningEngineState {
  return {
    scenario,
    bank: scenario.edgeCaseBank.map((entry) => ({
      entry,
      status: "available",
      boundPieceKey: null,
      lastMoveIndex: null,
    })),
    bindings: new Map(),
    squareToPieceKey: initialSquareToPieceKey(),
    moveLog: [],
  };
}

function findAvailableEntry(
  bank: BankEntryState[],
  pieceType: EdgeCaseEntry["pieceType"],
  coveredCategories: Set<ScoreCategory>,
): BankEntryState | null {
  const candidates = bank.filter((b) => b.status === "available" && b.entry.pieceType === pieceType);
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    const aBonus = coveredCategories.has(a.entry.category) ? 0 : 10;
    const bBonus = coveredCategories.has(b.entry.category) ? 0 : 10;
    const aScore = SEVERITY_WEIGHT[a.entry.severity] + aBonus;
    const bScore = SEVERITY_WEIGHT[b.entry.severity] + bBonus;
    return bScore - aScore;
  });
  return candidates[0];
}

function categoriesWithStatus(bank: BankEntryState[], statuses: BankEntryStatus[]): Set<ScoreCategory> {
  const set = new Set<ScoreCategory>();
  for (const b of bank) if (statuses.includes(b.status)) set.add(b.entry.category);
  return set;
}

/** Used at move-commit time to decide which bank entry (if any) a given move should resolve. */
export function pickEntryForMove(state: MeaningEngineState, move: Move): BankEntryState | null {
  const pieceType = PIECE_SYMBOL_TO_TYPE[move.piece];
  if (!pieceType) return null;
  const covered = categoriesWithStatus(state.bank, ["covered", "neutralized"]);
  return findAvailableEntry(state.bank, pieceType, covered);
}

/** Legal moves for White right now, each paired with the best available entry for its piece type, if any. */
export function getPlayerDecisionOptions(game: Chess, state: MeaningEngineState): DecisionOption[] {
  if (game.turn() !== "w") return [];
  const covered = categoriesWithStatus(state.bank, ["covered", "neutralized"]);
  const legalMoves = game.moves({ verbose: true });
  const seenPieceType = new Set<string>();
  const options: DecisionOption[] = [];

  for (const move of legalMoves) {
    const pieceType = PIECE_SYMBOL_TO_TYPE[move.piece];
    if (!pieceType || seenPieceType.has(pieceType)) continue;
    const best = findAvailableEntry(state.bank, pieceType, covered);
    if (!best) continue;
    seenPieceType.add(pieceType);
    options.push({ san: move.san, from: move.from, to: move.to, entry: best.entry });
  }

  options.sort((a, b) => SEVERITY_WEIGHT[b.entry.severity] - SEVERITY_WEIGHT[a.entry.severity]);
  return options.slice(0, DIFFICULTY_OPTION_CAP[state.scenario.difficulty]);
}

export interface OpponentMoveChoice {
  move: Move;
  attachedEntryId: string | null;
  fallbackTier: 1 | 2 | 3;
}

/** Picks Black's move: weighted toward introducing unresolved edge cases, with graceful fallbacks. */
export function selectOpponentMove(game: Chess, state: MeaningEngineState): OpponentMoveChoice | null {
  if (game.turn() !== "b") return null;
  const legalMoves = game.moves({ verbose: true });
  if (legalMoves.length === 0) return null;

  const covered = categoriesWithStatus(state.bank, ["covered", "neutralized"]);
  const difficultyBoost = state.scenario.difficulty === "systems" ? 1.5 : state.scenario.difficulty === "practitioner" ? 1.2 : 1;

  type Weighted = { move: Move; entryId: string | null; weight: number };
  const tier1: Weighted[] = [];
  for (const move of legalMoves) {
    const pieceType = PIECE_SYMBOL_TO_TYPE[move.piece];
    if (!pieceType) continue;
    const best = findAvailableEntry(state.bank, pieceType, covered);
    if (!best) continue;
    const weight = SEVERITY_WEIGHT[best.entry.severity] * difficultyBoost + (covered.has(best.entry.category) ? 0 : 3);
    tier1.push({ move, entryId: best.entry.id, weight });
  }

  if (tier1.length > 0) {
    const chosen = weightedPick(tier1);
    return { move: chosen.move, attachedEntryId: chosen.entryId, fallbackTier: 1 };
  }

  const bankPieceTypes = new Set(state.bank.map((b) => b.entry.pieceType));
  const tier2 = legalMoves.filter((m) => {
    const t = PIECE_SYMBOL_TO_TYPE[m.piece];
    return t && bankPieceTypes.has(t);
  });
  if (tier2.length > 0) {
    return { move: tier2[Math.floor(Math.random() * tier2.length)], attachedEntryId: null, fallbackTier: 2 };
  }

  return { move: legalMoves[Math.floor(Math.random() * legalMoves.length)], attachedEntryId: null, fallbackTier: 3 };
}

function weightedPick<T extends { weight: number }>(items: T[]): T {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

/**
 * Applies `move` (already validated/legal) to the meaning-engine state. Call this
 * immediately after the same move is applied to the `Chess` instance driving the board.
 */
export function applyMoveToMeaning(
  state: MeaningEngineState,
  game: Chess,
  move: Move,
  offeredEntryId: string | null,
): MoveMeaning {
  const moveIndex = state.moveLog.length;
  const effects: MoveMeaning["effects"] = [];

  const movingPieceKeyBefore = state.squareToPieceKey.get(move.from) ?? null;
  let capturedPieceKeyBefore: PieceKey | null = null;
  if (move.isEnPassant()) {
    const capturedSquare = (move.to[0] + move.from[1]) as Square;
    capturedPieceKeyBefore = state.squareToPieceKey.get(capturedSquare) ?? null;
  } else if (move.isCapture()) {
    capturedPieceKeyBefore = state.squareToPieceKey.get(move.to) ?? null;
  }

  // Resolve capture consequences first (using pre-move bindings).
  if (capturedPieceKeyBefore) {
    const capturedEntryId = state.bindings.get(capturedPieceKeyBefore);
    if (capturedEntryId) {
      const entryState = state.bank.find((b) => b.entry.id === capturedEntryId)!;
      if (move.color === "w" && entryState.status === "active_threat") {
        // Player captured a piece carrying an opponent-introduced edge case: neutralized.
        effects.push({ entryId: capturedEntryId, from: entryState.status, to: "neutralized" });
        entryState.status = "neutralized";
        entryState.lastMoveIndex = moveIndex;
      } else if (move.color === "b" && entryState.status === "covered") {
        // Opponent captured a piece carrying a player-resolved decision: broken.
        effects.push({ entryId: capturedEntryId, from: entryState.status, to: "broken" });
        entryState.status = "broken";
        entryState.lastMoveIndex = moveIndex;
      }
      state.bindings.delete(capturedPieceKeyBefore);
    }
  }

  // Resolve decision/edge-case introduction for the moving piece itself.
  if (offeredEntryId) {
    const entryState = state.bank.find((b) => b.entry.id === offeredEntryId);
    if (entryState && entryState.status === "available" && movingPieceKeyBefore) {
      const newStatus: BankEntryStatus = move.color === "w" ? "covered" : "active_threat";
      effects.push({ entryId: offeredEntryId, from: "available", to: newStatus });
      entryState.status = newStatus;
      entryState.boundPieceKey = movingPieceKeyBefore;
      entryState.lastMoveIndex = moveIndex;
      state.bindings.set(movingPieceKeyBefore, offeredEntryId);
    }
  }

  applyMoveToBindings(state.squareToPieceKey, move);

  const meaning: MoveMeaning = {
    moveIndex,
    san: move.san,
    color: move.color,
    piece: move.piece,
    from: move.from,
    to: move.to,
    isCapture: move.isCapture(),
    isCheck: game.isCheck(),
    offeredEntryId,
    effects,
  };
  state.moveLog.push(meaning);
  return meaning;
}

/** Call once the game is over: whatever's left unaddressed becomes "missed". */
export function finalizeMeaningState(state: MeaningEngineState): void {
  for (const b of state.bank) {
    if (b.status === "available" || b.status === "active_threat") {
      b.status = "missed";
    }
  }
}

export function computeCoverage(state: MeaningEngineState): CoverageSnapshot {
  const byCategory: CoverageSnapshot["byCategory"] = {} as CoverageSnapshot["byCategory"];
  for (const cat of SCORE_CATEGORIES) byCategory[cat] = { total: 0, resolved: 0, pct: 0 };

  let total = 0;
  let resolved = 0;
  let unresolvedCritical = 0;

  for (const b of state.bank) {
    total += 1;
    byCategory[b.entry.category].total += 1;
    const isResolved = b.status === "covered" || b.status === "neutralized";
    if (isResolved) {
      resolved += 1;
      byCategory[b.entry.category].resolved += 1;
    }
    const isUnresolved = b.status === "available" || b.status === "active_threat" || b.status === "missed";
    if (isUnresolved && b.entry.severity === "critical") unresolvedCritical += 1;
  }

  for (const cat of SCORE_CATEGORIES) {
    const c = byCategory[cat];
    c.pct = c.total === 0 ? 100 : Math.round((c.resolved / c.total) * 100);
  }

  return {
    overallPct: total === 0 ? 100 : Math.round((resolved / total) * 100),
    totalEntries: total,
    resolvedEntries: resolved,
    byCategory,
    unresolvedCriticalCount: unresolvedCritical,
  };
}

export function outcomeWeight(status: BankEntryStatus): number {
  if (status === "covered" || status === "neutralized") return RESOLVED_OUTCOME_WEIGHT;
  if (status === "broken") return BROKEN_OUTCOME_WEIGHT;
  return 0;
}

export { SEVERITY_WEIGHT };
