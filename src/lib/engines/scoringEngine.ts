import type { Scenario, ScoreCategory } from "@/lib/scenario/schema";
import { SCORE_CATEGORIES } from "@/lib/scenario/schema";
import { SEVERITY_WEIGHT, outcomeWeight } from "./meaningEngine";
import type { BankEntryState, MoveMeaning } from "./types";

export interface CategoryScore {
  category: ScoreCategory;
  score: number; // 0-100
  totalEntries: number;
  resolvedEntries: number;
  brokenEntries: number;
  missedEntries: number;
}

export type MoveHighlightKind = "brilliant" | "costly-oversight" | "missed-opportunity";

export interface MoveHighlight {
  moveIndex: number;
  san: string;
  kind: MoveHighlightKind;
  entryId: string;
  note: string;
}

export type GameOutcome = "resolved" | "failure" | "incomplete";

export interface ScoreReport {
  overallScore: number;
  categories: CategoryScore[];
  highlights: MoveHighlight[];
  meetsCompletionCriteria: boolean;
  outcome: GameOutcome;
}

function scoreForEntries(entries: BankEntryState[]): number {
  let weightedTotal = 0;
  let weightedEarned = 0;
  for (const b of entries) {
    const w = SEVERITY_WEIGHT[b.entry.severity];
    weightedTotal += w;
    weightedEarned += w * outcomeWeight(b.status);
  }
  return weightedTotal === 0 ? 100 : Math.round((weightedEarned / weightedTotal) * 100);
}

export function computeScoreReport(
  scenario: Scenario,
  bank: BankEntryState[],
  moveLog: MoveMeaning[],
  gameOutcome: GameOutcome,
): ScoreReport {
  const categories: CategoryScore[] = SCORE_CATEGORIES.map((category) => {
    const entries = bank.filter((b) => b.entry.category === category);
    return {
      category,
      score: scoreForEntries(entries),
      totalEntries: entries.length,
      resolvedEntries: entries.filter((b) => b.status === "covered" || b.status === "neutralized").length,
      brokenEntries: entries.filter((b) => b.status === "broken").length,
      missedEntries: entries.filter((b) => b.status === "missed").length,
    };
  }).filter((c) => c.totalEntries > 0);

  const overallScore = scoreForEntries(bank);

  const highlights: MoveHighlight[] = [];
  for (const move of moveLog) {
    for (const effect of move.effects) {
      const entryState = bank.find((b) => b.entry.id === effect.entryId);
      if (!entryState) continue;
      if (effect.to === "neutralized" && (entryState.entry.severity === "severe" || entryState.entry.severity === "critical")) {
        highlights.push({
          moveIndex: move.moveIndex,
          san: move.san,
          kind: "brilliant",
          entryId: effect.entryId,
          note: `Neutralized a ${entryState.entry.severity} ${entryState.entry.category} edge case: ${entryState.entry.description}`,
        });
      } else if (effect.to === "broken") {
        highlights.push({
          moveIndex: move.moveIndex,
          san: move.san,
          kind: "costly-oversight",
          entryId: effect.entryId,
          note: `An unresolved edge case broke a decision you already made: ${entryState.entry.description}`,
        });
      }
    }
  }
  for (const b of bank) {
    if (b.status === "missed" && (b.entry.severity === "severe" || b.entry.severity === "critical")) {
      highlights.push({
        moveIndex: b.lastMoveIndex ?? moveLog.length - 1,
        san: "",
        kind: "missed-opportunity",
        entryId: b.entry.id,
        note: `Never addressed: ${b.entry.description}`,
      });
    }
  }
  highlights.sort((a, b) => a.moveIndex - b.moveIndex);

  const resolvedCount = bank.filter((b) => b.status === "covered" || b.status === "neutralized").length;
  const coveragePct = bank.length === 0 ? 100 : Math.round((resolvedCount / bank.length) * 100);
  const unresolvedCritical = bank.filter(
    (b) => b.entry.severity === "critical" && b.status !== "covered" && b.status !== "neutralized",
  ).length;
  const meetsCompletionCriteria =
    coveragePct >= scenario.completionCriteria.minCoveragePct &&
    unresolvedCritical <= scenario.completionCriteria.maxUnresolvedCritical;

  return { overallScore, categories, highlights, meetsCompletionCriteria, outcome: gameOutcome };
}
