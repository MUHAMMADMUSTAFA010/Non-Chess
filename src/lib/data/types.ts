import type { Color, PieceSymbol, Square } from "chess.js";
import type { BankEntryState, MoveMeaning, PieceKey } from "@/lib/engines/types";
import type { GameOutcome } from "@/lib/engines/scoringEngine";
import type { ProgressState } from "@/lib/engines/progressEngine";

export const SCHEMA_VERSION = 1;

export interface SavedGameState {
  schemaVersion: number;
  scenarioId: string;
  fen: string;
  bank: BankEntryState[];
  bindings: Array<[PieceKey, string]>;
  squareToPieceKey: Array<[Square, PieceKey]>;
  moveLog: MoveMeaning[];
  savedAt: string;
}

export interface ScenarioResultRecord {
  schemaVersion: number;
  scenarioId: string;
  playedAt: string;
  overallScore: number;
  outcome: GameOutcome;
  xpEarned: number;
  coveragePct: number;
  metCompletionCriteria: boolean;
}

export interface GameDataProvider {
  loadProgress(): Promise<ProgressState>;
  saveProgress(progress: ProgressState): Promise<void>;

  saveGameInProgress(state: SavedGameState): Promise<void>;
  loadGameInProgress(scenarioId: string): Promise<SavedGameState | null>;
  clearGameInProgress(scenarioId: string): Promise<void>;
  getMostRecentInProgressScenarioId(): Promise<string | null>;

  saveScenarioResult(result: ScenarioResultRecord): Promise<void>;
  listScenarioResults(): Promise<ScenarioResultRecord[]>;
  bestResultForScenario(scenarioId: string): Promise<ScenarioResultRecord | null>;
}

export type { Color, PieceSymbol };
