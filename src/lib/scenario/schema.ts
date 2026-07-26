import { z } from "zod";

/**
 * Scenario content schema. See DECISIONS.md for the reasoning behind the
 * fixed enums (category, severity, piece affinity) and the completion/unlock
 * shapes.
 */

export const ScoreCategorySchema = z.enum([
  "UX",
  "Accessibility",
  "Security",
  "Business",
  "Engineering",
]);
export type ScoreCategory = z.infer<typeof ScoreCategorySchema>;
export const SCORE_CATEGORIES = ScoreCategorySchema.options;

export const SeveritySchema = z.enum(["minor", "moderate", "severe", "critical"]);
export type Severity = z.infer<typeof SeveritySchema>;
export const SEVERITIES = SeveritySchema.options;

/** King is intentionally excluded — it represents the goal, not an authored entry. */
export const PieceTypeSchema = z.enum(["queen", "rook", "bishop", "knight", "pawn"]);
export type EdgeCasePieceType = z.infer<typeof PieceTypeSchema>;

export const DifficultySchema = z.enum(["foundations", "practitioner", "systems"]);
export type Difficulty = z.infer<typeof DifficultySchema>;
export const DIFFICULTIES = DifficultySchema.options;

export const EdgeCaseEntrySchema = z.object({
  id: z.string().min(1),
  category: ScoreCategorySchema,
  pieceType: PieceTypeSchema,
  severity: SeveritySchema,
  description: z.string().min(1),
  idealResponse: z.string().min(1),
  whyItMatters: z.string().min(1),
  realWorldExample: z.string().min(1),
});
export type EdgeCaseEntry = z.infer<typeof EdgeCaseEntrySchema>;

export const CompletionCriteriaSchema = z.object({
  minCoveragePct: z.number().min(0).max(100),
  maxUnresolvedCritical: z.number().min(0),
});
export type CompletionCriteria = z.infer<typeof CompletionCriteriaSchema>;

export const UnlockConditionsSchema = z.object({
  requiresScenarioId: z.string().nullable(),
  minRankXp: z.number().min(0),
});
export type UnlockConditions = z.infer<typeof UnlockConditionsSchema>;

export const ScenarioSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    domain: z.string().min(1),
    difficulty: DifficultySchema,
    description: z.string().min(1),
    requiredConcepts: z.array(z.string().min(1)).min(1),
    learningGoals: z.array(z.string().min(1)).min(1),
    edgeCaseBank: z.array(EdgeCaseEntrySchema).min(8),
    completionCriteria: CompletionCriteriaSchema,
    xpReward: z.number().positive(),
    unlockConditions: UnlockConditionsSchema,
  })
  .superRefine((scenario, ctx) => {
    const seen = new Set<string>();
    for (const entry of scenario.edgeCaseBank) {
      if (seen.has(entry.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate edgeCaseBank id "${entry.id}" in scenario "${scenario.id}"`,
          path: ["edgeCaseBank"],
        });
      }
      seen.add(entry.id);
    }
  });
export type Scenario = z.infer<typeof ScenarioSchema>;

export function validateScenario(data: unknown): Scenario {
  return ScenarioSchema.parse(data);
}

export function validateScenarios(data: unknown[]): Scenario[] {
  const scenarios = data.map((d) => ScenarioSchema.parse(d));
  const seenIds = new Set<string>();
  for (const s of scenarios) {
    if (seenIds.has(s.id)) {
      throw new Error(`Duplicate scenario id: ${s.id}`);
    }
    seenIds.add(s.id);
  }
  return scenarios;
}
