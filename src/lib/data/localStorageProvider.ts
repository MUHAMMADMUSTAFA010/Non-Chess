import { createInitialProgress, type ProgressState } from "@/lib/engines/progressEngine";
import type { GameDataProvider, SavedGameState, ScenarioResultRecord } from "./types";
import { SCHEMA_VERSION } from "./types";

const PROGRESS_KEY = "product-chess:progress";
const GAME_PREFIX = "product-chess:game:";
const RESULTS_KEY = "product-chess:results";
const RECENT_GAME_KEY = "product-chess:recent-game";

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export class LocalStorageGameDataProvider implements GameDataProvider {
  async loadProgress(): Promise<ProgressState> {
    return readJson<ProgressState>(PROGRESS_KEY) ?? createInitialProgress();
  }

  async saveProgress(progress: ProgressState): Promise<void> {
    writeJson(PROGRESS_KEY, progress);
  }

  async saveGameInProgress(state: SavedGameState): Promise<void> {
    writeJson(`${GAME_PREFIX}${state.scenarioId}`, state);
    writeJson(RECENT_GAME_KEY, state.scenarioId);
  }

  async loadGameInProgress(scenarioId: string): Promise<SavedGameState | null> {
    const state = readJson<SavedGameState>(`${GAME_PREFIX}${scenarioId}`);
    if (state && state.schemaVersion !== SCHEMA_VERSION) return null;
    return state;
  }

  async clearGameInProgress(scenarioId: string): Promise<void> {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(`${GAME_PREFIX}${scenarioId}`);
    const recent = readJson<string>(RECENT_GAME_KEY);
    if (recent === scenarioId) window.localStorage.removeItem(RECENT_GAME_KEY);
  }

  async getMostRecentInProgressScenarioId(): Promise<string | null> {
    const recent = readJson<string>(RECENT_GAME_KEY);
    if (!recent) return null;
    const state = await this.loadGameInProgress(recent);
    return state ? recent : null;
  }

  async saveScenarioResult(result: ScenarioResultRecord): Promise<void> {
    const existing = readJson<ScenarioResultRecord[]>(RESULTS_KEY) ?? [];
    writeJson(RESULTS_KEY, [...existing, result]);
  }

  async listScenarioResults(): Promise<ScenarioResultRecord[]> {
    return readJson<ScenarioResultRecord[]>(RESULTS_KEY) ?? [];
  }

  async bestResultForScenario(scenarioId: string): Promise<ScenarioResultRecord | null> {
    const all = await this.listScenarioResults();
    const forScenario = all.filter((r) => r.scenarioId === scenarioId);
    if (forScenario.length === 0) return null;
    return forScenario.reduce((best, r) => (r.overallScore > best.overallScore ? r : best));
  }
}

export const gameDataProvider: GameDataProvider = new LocalStorageGameDataProvider();
