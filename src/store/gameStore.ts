import { create } from "zustand";
import type { Square } from "chess.js";
import { GameEngine } from "@/lib/engines/gameEngine";
import {
  applyMoveToMeaning,
  computeCoverage,
  createMeaningEngineState,
  finalizeMeaningState,
  getPlayerDecisionOptions,
  pickEntryForMove,
  selectOpponentMove,
} from "@/lib/engines/meaningEngine";
import { deserializeMeaningState, serializeMeaningState } from "@/lib/engines/serialize";
import type { CoverageSnapshot, DecisionOption, MeaningEngineState, MoveMeaning } from "@/lib/engines/types";
import { computeScoreReport, type GameOutcome, type ScoreReport } from "@/lib/engines/scoringEngine";
import { applyGameResult, computeXpAward } from "@/lib/engines/progressEngine";
import { gameDataProvider } from "@/lib/data/localStorageProvider";
import { SCHEMA_VERSION } from "@/lib/data/types";
import type { Scenario } from "@/lib/scenario/schema";
import { getScenarioById } from "@/scenarios";
import { playCaptureSound, playCheckSound, playFailureSound, playMoveSound, playSuccessSound } from "@/lib/audio/sounds";

export type GameStatus = "idle" | "loading" | "playing" | "opponent-thinking" | "gameover";

interface BoardPiece {
  square: Square;
  type: string;
  color: "w" | "b";
}

export interface PieceLayoutItem {
  pieceKey: string;
  square: Square;
  type: string;
  color: "w" | "b";
}

function computePieceLayout(engine: GameEngine, meaning: MeaningEngineState): PieceLayoutItem[] {
  const layout: PieceLayoutItem[] = [];
  for (const row of engine.chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      const pieceKey = meaning.squareToPieceKey.get(cell.square) ?? `${cell.color}-${cell.type}-${cell.square}`;
      layout.push({ pieceKey, square: cell.square, type: cell.type, color: cell.color });
    }
  }
  return layout;
}

interface GameStoreState {
  scenario: Scenario | null;
  status: GameStatus;
  fen: string;
  board: (BoardPiece | null)[][];
  pieceLayout: PieceLayoutItem[];
  turn: "w" | "b";
  isCheck: boolean;
  lastMove: { from: Square; to: Square } | null;
  selectedSquare: Square | null;
  legalTargets: Square[];
  hoveredDecision: { from: Square; to: Square } | null;
  decisionOptions: DecisionOption[];
  moveLog: MoveMeaning[];
  coverage: CoverageSnapshot | null;
  gameOverReason: string | null;
  scoreReport: ScoreReport | null;
  finalBank: MeaningEngineState["bank"] | null;
  xpEarned: number;
  elapsedSeconds: number;

  _engine: GameEngine | null;
  _meaning: MeaningEngineState | null;
  _timer: ReturnType<typeof setInterval> | null;

  startScenario: (scenarioId: string, resume?: boolean) => Promise<void>;
  selectSquare: (square: Square) => void;
  attemptMove: (from: Square, to: Square) => Promise<void>;
  setHoveredDecision: (value: { from: Square; to: Square } | null) => void;
  exitToMenu: () => void;
}

function isPromotionMove(engine: GameEngine, from: Square, to: Square): boolean {
  const piece = engine.pieceAt(from);
  if (!piece || piece.type !== "p") return false;
  const rank = to[1];
  return rank === "8" || rank === "1";
}

function snapshotBoard(engine: GameEngine): (BoardPiece | null)[][] {
  return engine.chess.board() as (BoardPiece | null)[][];
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  scenario: null,
  status: "idle",
  fen: "",
  board: [],
  pieceLayout: [],
  turn: "w",
  isCheck: false,
  lastMove: null,
  selectedSquare: null,
  legalTargets: [],
  hoveredDecision: null,
  decisionOptions: [],
  moveLog: [],
  coverage: null,
  gameOverReason: null,
  scoreReport: null,
  finalBank: null,
  xpEarned: 0,
  elapsedSeconds: 0,

  _engine: null,
  _meaning: null,
  _timer: null,

  startScenario: async (scenarioId, resume = false) => {
    const existingTimer = get()._timer;
    if (existingTimer) clearInterval(existingTimer);

    const scenario = getScenarioById(scenarioId);
    if (!scenario) return;
    set({ status: "loading" });

    let engine: GameEngine;
    let meaning: MeaningEngineState;

    const saved = resume ? await gameDataProvider.loadGameInProgress(scenarioId) : null;
    if (saved && saved.schemaVersion === SCHEMA_VERSION) {
      engine = new GameEngine(saved.fen);
      meaning = deserializeMeaningState(scenario, saved);
    } else {
      engine = new GameEngine();
      meaning = createMeaningEngineState(scenario);
      await gameDataProvider.clearGameInProgress(scenarioId);
    }

    const timer = setInterval(() => {
      set((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 }));
    }, 1000);

    set({
      scenario,
      status: "playing",
      fen: engine.fen(),
      board: snapshotBoard(engine),
      pieceLayout: computePieceLayout(engine, meaning),
      turn: engine.turn(),
      isCheck: engine.isCheck(),
      lastMove: null,
      selectedSquare: null,
      legalTargets: [],
      hoveredDecision: null,
      decisionOptions: engine.turn() === "w" ? getPlayerDecisionOptions(engine.chess, meaning) : [],
      moveLog: meaning.moveLog,
      coverage: computeCoverage(meaning),
      gameOverReason: null,
      scoreReport: null,
      finalBank: null,
      xpEarned: 0,
      elapsedSeconds: 0,
      _engine: engine,
      _meaning: meaning,
      _timer: timer,
    });

    if (engine.turn() === "b") {
      void runOpponentTurn(set, get);
    }
  },

  selectSquare: (square) => {
    const { _engine, selectedSquare, turn } = get();
    if (!_engine || turn !== "w") return;
    if (selectedSquare === square) {
      set({ selectedSquare: null, legalTargets: [] });
      return;
    }
    const piece = _engine.pieceAt(square);
    if (!piece || piece.color !== "w") {
      set({ selectedSquare: null, legalTargets: [] });
      return;
    }
    const moves = _engine.legalMovesFrom(square);
    set({ selectedSquare: square, legalTargets: moves.map((m) => m.to) });
  },

  attemptMove: async (from, to) => {
    const { _engine, _meaning, scenario, turn } = get();
    if (!_engine || !_meaning || !scenario || turn !== "w") return;

    const promotion = isPromotionMove(_engine, from, to) ? "q" : undefined;
    const move = _engine.move({ from, to, promotion });
    if (!move) return;

    const entryPreview = pickEntryForMove(_meaning, move);
    const offeredEntryId = entryPreview?.status === "available" ? entryPreview.entry.id : null;
    applyMoveToMeaning(_meaning, _engine.chess, move, offeredEntryId);
    playMoveEffectSound(move, _engine.isCheck());

    set({
      fen: _engine.fen(),
      board: snapshotBoard(_engine),
      pieceLayout: computePieceLayout(_engine, _meaning),
      turn: _engine.turn(),
      isCheck: _engine.isCheck(),
      lastMove: { from, to },
      selectedSquare: null,
      legalTargets: [],
      hoveredDecision: null,
      decisionOptions: [],
      moveLog: [..._meaning.moveLog],
      coverage: computeCoverage(_meaning),
    });

    const over = _engine.checkGameOver();
    if (over) {
      await finishGame(set, get, over.reason, over.winner);
      return;
    }

    await persistInProgress(get);
    set({ status: "opponent-thinking" });
    setTimeout(() => void runOpponentTurn(set, get), 500);
  },

  setHoveredDecision: (value) => set({ hoveredDecision: value }),

  exitToMenu: () => {
    const timer = get()._timer;
    if (timer) clearInterval(timer);
    set({
      scenario: null,
      status: "idle",
      _engine: null,
      _meaning: null,
      _timer: null,
    });
  },
}));

type SetFn = (partial: Partial<GameStoreState> | ((s: GameStoreState) => Partial<GameStoreState>)) => void;
type GetFn = () => GameStoreState;

function playMoveEffectSound(move: { isCapture(): boolean }, isCheck: boolean) {
  if (isCheck) playCheckSound();
  else if (move.isCapture()) playCaptureSound();
  else playMoveSound();
}

async function persistInProgress(get: GetFn) {
  const { _engine, _meaning, scenario } = get();
  if (!_engine || !_meaning || !scenario) return;
  await gameDataProvider.saveGameInProgress(serializeMeaningState(scenario.id, _engine.fen(), _meaning));
}

async function runOpponentTurn(set: SetFn, get: GetFn) {
  const { _engine, _meaning, scenario } = get();
  if (!_engine || !_meaning || !scenario) return;

  const choice = selectOpponentMove(_engine.chess, _meaning);
  if (!choice) {
    const over = _engine.checkGameOver();
    if (over) await finishGame(set, get, over.reason, over.winner);
    return;
  }

  const move = _engine.move({ from: choice.move.from, to: choice.move.to, promotion: choice.move.promotion });
  if (!move) return;

  applyMoveToMeaning(_meaning, _engine.chess, move, choice.attachedEntryId);
  playMoveEffectSound(move, _engine.isCheck());

  set({
    fen: _engine.fen(),
    board: snapshotBoard(_engine),
    pieceLayout: computePieceLayout(_engine, _meaning),
    turn: _engine.turn(),
    isCheck: _engine.isCheck(),
    lastMove: { from: move.from, to: move.to },
    moveLog: [..._meaning.moveLog],
    coverage: computeCoverage(_meaning),
    decisionOptions: getPlayerDecisionOptions(_engine.chess, _meaning),
    status: "playing",
  });

  const over = _engine.checkGameOver();
  if (over) {
    await finishGame(set, get, over.reason, over.winner);
    return;
  }
  await persistInProgress(get);
}

async function finishGame(set: SetFn, get: GetFn, reason: string, winner: "w" | "b" | null) {
  const { _engine, _meaning, scenario, _timer } = get();
  if (!_engine || !_meaning || !scenario) return;
  if (_timer) clearInterval(_timer);

  finalizeMeaningState(_meaning);

  const outcome: GameOutcome = winner === "b" ? "failure" : winner === "w" ? "resolved" : "incomplete";
  const report = computeScoreReport(scenario, _meaning.bank, _meaning.moveLog, outcome);
  const xpEarned = computeXpAward(scenario.xpReward, report.overallScore, report.meetsCompletionCriteria);

  if (outcome === "resolved" || (outcome === "incomplete" && report.overallScore >= 50)) playSuccessSound();
  else playFailureSound();

  const progress = await gameDataProvider.loadProgress();
  const today = new Date().toISOString().slice(0, 10);
  const updatedProgress = applyGameResult(progress, {
    scenarioId: scenario.id,
    xpEarned,
    metCompletionCriteria: report.meetsCompletionCriteria,
    today,
  });
  await gameDataProvider.saveProgress(updatedProgress);
  await gameDataProvider.saveScenarioResult({
    schemaVersion: SCHEMA_VERSION,
    scenarioId: scenario.id,
    playedAt: new Date().toISOString(),
    overallScore: report.overallScore,
    outcome,
    xpEarned,
    coveragePct: computeCoverage(_meaning).overallPct,
    metCompletionCriteria: report.meetsCompletionCriteria,
  });
  await gameDataProvider.clearGameInProgress(scenario.id);

  set({
    status: "gameover",
    gameOverReason: reason,
    scoreReport: report,
    finalBank: _meaning.bank,
    xpEarned,
    coverage: computeCoverage(_meaning),
    _timer: null,
  });
}
