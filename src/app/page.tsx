"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScenarioCard } from "@/components/home/ScenarioCard";
import { SCENARIOS, getScenarioById } from "@/scenarios";
import { DIFFICULTY_LABEL } from "@/lib/scenario/format";
import type { Difficulty } from "@/lib/scenario/schema";
import { gameDataProvider } from "@/lib/data/localStorageProvider";
import type { ScenarioResultRecord } from "@/lib/data/types";
import { createInitialProgress, nextRank, rankForXp, type ProgressState } from "@/lib/engines/progressEngine";

const TIERS: Difficulty[] = ["foundations", "practitioner", "systems"];

export default function HomePage() {
  const [progress, setProgress] = useState<ProgressState>(createInitialProgress());
  const [results, setResults] = useState<ScenarioResultRecord[]>([]);
  const [continueId, setContinueId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void (async () => {
      const [p, r, c] = await Promise.all([
        gameDataProvider.loadProgress(),
        gameDataProvider.listScenarioResults(),
        gameDataProvider.getMostRecentInProgressScenarioId(),
      ]);
      setProgress(p);
      setResults(r);
      setContinueId(c);
      setLoaded(true);
    })();
  }, []);

  const rank = rankForXp(progress.totalXp);
  const next = nextRank(progress.totalXp);

  const isUnlocked = (scenarioId: string): boolean => {
    const scenario = getScenarioById(scenarioId);
    if (!scenario) return false;
    if (progress.totalXp < scenario.unlockConditions.minRankXp) return false;
    if (
      scenario.unlockConditions.requiresScenarioId &&
      !progress.scenariosCompleted.includes(scenario.unlockConditions.requiresScenarioId)
    ) {
      return false;
    }
    return true;
  };

  const playNowScenario =
    SCENARIOS.find((s) => isUnlocked(s.id) && !progress.scenariosCompleted.includes(s.id)) ??
    SCENARIOS.find((s) => isUnlocked(s.id));

  const recentResults = [...results].sort((a, b) => b.playedAt.localeCompare(a.playedAt)).slice(0, 5);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold">Product Chess</h1>
          <p className="mt-1 text-muted-foreground">Chess mechanics. Real product-decision stakes.</p>
        </div>
        <div className="text-right">
          <Badge variant="outline" className="mb-1">
            {rank.name}
          </Badge>
          <p className="text-sm text-muted-foreground">
            {progress.totalXp} XP{next ? ` · ${next.minXp - progress.totalXp} to ${next.name}` : ""}
          </p>
        </div>
      </div>

      <div className="mb-8 flex flex-wrap gap-3">
        {loaded && playNowScenario && (
          <Link href={`/play/${playNowScenario.id}`} className={buttonVariants({ size: "lg" })}>
            Play Now
          </Link>
        )}
        {loaded && continueId && (
          <Link href={`/play/${continueId}`} className={buttonVariants({ size: "lg", variant: "secondary" })}>
            Continue Game
          </Link>
        )}
      </div>

      {recentResults.length > 0 && (
        <div className="mb-10">
          <h2 className="mb-2 text-sm font-medium text-muted-foreground">Recent games</h2>
          <div className="space-y-1.5">
            {recentResults.map((r, i) => {
              const scenario = getScenarioById(r.scenarioId);
              return (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-md border border-border bg-card/30 px-3 py-2 text-sm"
                >
                  <span className="flex-1">{scenario?.title ?? r.scenarioId}</span>
                  <span className="text-xs text-muted-foreground">{r.outcome}</span>
                  <span className="font-mono text-xs text-muted-foreground">{r.overallScore}</span>
                  <span className="font-mono text-xs text-emerald-400">+{r.xpEarned}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {TIERS.map((tier) => {
        const tierScenarios = SCENARIOS.filter((s) => s.difficulty === tier);
        return (
          <div key={tier} className="mb-8">
            <h2 className="mb-3 text-lg font-medium">{DIFFICULTY_LABEL[tier]}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tierScenarios.map((s) => (
                <ScenarioCard
                  key={s.id}
                  scenario={s}
                  locked={loaded ? !isUnlocked(s.id) : true}
                  bestResult={
                    results.filter((r) => r.scenarioId === s.id).sort((a, b) => b.overallScore - a.overallScore)[0] ??
                    null
                  }
                />
              ))}
            </div>
            <Separator className="mt-8" />
          </div>
        );
      })}
    </div>
  );
}
