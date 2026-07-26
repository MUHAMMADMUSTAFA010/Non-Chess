import { validateScenarios, type Scenario } from "@/lib/scenario/schema";
import foundations from "./data/foundations.json";
import practitioner from "./data/practitioner.json";
import systems from "./data/systems.json";

const raw = [...foundations, ...practitioner, ...systems];

export const SCENARIOS: Scenario[] = validateScenarios(raw);

export function getScenarioById(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}

export function scenariosByDifficulty(difficulty: Scenario["difficulty"]): Scenario[] {
  return SCENARIOS.filter((s) => s.difficulty === difficulty);
}
