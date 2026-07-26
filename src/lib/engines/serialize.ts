import type { Scenario } from "@/lib/scenario/schema";
import type { SavedGameState } from "@/lib/data/types";
import { SCHEMA_VERSION } from "@/lib/data/types";
import type { MeaningEngineState } from "./types";

export function serializeMeaningState(scenarioId: string, fen: string, state: MeaningEngineState): SavedGameState {
  return {
    schemaVersion: SCHEMA_VERSION,
    scenarioId,
    fen,
    bank: state.bank,
    bindings: Array.from(state.bindings.entries()),
    squareToPieceKey: Array.from(state.squareToPieceKey.entries()),
    moveLog: state.moveLog,
    savedAt: new Date().toISOString(),
  };
}

export function deserializeMeaningState(scenario: Scenario, saved: SavedGameState): MeaningEngineState {
  return {
    scenario,
    bank: saved.bank,
    bindings: new Map(saved.bindings),
    squareToPieceKey: new Map(saved.squareToPieceKey),
    moveLog: saved.moveLog,
  };
}
