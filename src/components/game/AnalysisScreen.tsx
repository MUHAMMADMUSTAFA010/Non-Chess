"use client";

import Link from "next/link";
import { useGameStore } from "@/store/gameStore";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { CATEGORY_COLOR, PIECE_LABEL, SEVERITY_COLOR, SEVERITY_LABEL } from "@/lib/scenario/format";
import type { MoveHighlightKind } from "@/lib/engines/scoringEngine";

const OUTCOME_COPY: Record<string, { title: string; tone: string }> = {
  resolved: { title: "Resolved — the core goal held.", tone: "text-emerald-400" },
  failure: { title: "Failure — an edge case fully blocked the core goal.", tone: "text-red-400" },
  incomplete: { title: "Incomplete — the game ended before enough was covered.", tone: "text-amber-400" },
};

const HIGHLIGHT_COPY: Record<MoveHighlightKind, { label: string; tone: string }> = {
  brilliant: { label: "Brilliant move", tone: "border-emerald-500/30 bg-emerald-500/15 text-emerald-400" },
  "costly-oversight": { label: "Costly oversight", tone: "border-red-500/30 bg-red-500/15 text-red-400" },
  "missed-opportunity": { label: "Missed edge case", tone: "border-amber-500/30 bg-amber-500/15 text-amber-400" },
};

export function AnalysisScreen() {
  const scenario = useGameStore((s) => s.scenario);
  const scoreReport = useGameStore((s) => s.scoreReport);
  const finalBank = useGameStore((s) => s.finalBank);
  const xpEarned = useGameStore((s) => s.xpEarned);
  const startScenario = useGameStore((s) => s.startScenario);
  const exitToMenu = useGameStore((s) => s.exitToMenu);

  if (!scenario || !scoreReport || !finalBank) return null;
  const outcome = OUTCOME_COPY[scoreReport.outcome];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <div>
        <p className={`text-sm font-medium ${outcome.tone}`}>{outcome.title}</p>
        <h1 className="mt-1 text-2xl font-semibold">{scenario.title} — Analysis</h1>
        <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
          <span>Overall score: <span className="font-mono text-foreground">{scoreReport.overallScore}</span></span>
          <span>·</span>
          <span>XP earned: <span className="font-mono text-foreground">+{xpEarned}</span></span>
          <span>·</span>
          <span>{scoreReport.meetsCompletionCriteria ? "Met completion criteria" : "Did not meet completion criteria"}</span>
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="mb-3 text-sm font-medium">Category scores</h2>
        <div className="space-y-2">
          {scoreReport.categories.map((c) => (
            <div key={c.category} className="flex items-center gap-3">
              <Badge variant="outline" className={`${CATEGORY_COLOR[c.category]} w-28 shrink-0 justify-center`}>
                {c.category}
              </Badge>
              <Progress value={c.score} className="h-2 flex-1" />
              <span className="w-10 text-right font-mono text-sm text-muted-foreground">{c.score}</span>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="mb-3 text-sm font-medium">Move-by-move highlights</h2>
        {scoreReport.highlights.length === 0 ? (
          <p className="text-sm text-muted-foreground">No standout moves — a clean, uneventful game.</p>
        ) : (
          <ul className="space-y-2">
            {scoreReport.highlights.map((h, i) => (
              <li key={i} className="flex items-start gap-2 rounded-md border border-border bg-card/40 p-2 text-sm">
                <Badge variant="outline" className={HIGHLIGHT_COPY[h.kind].tone}>
                  {HIGHLIGHT_COPY[h.kind].label}
                </Badge>
                {h.san && <span className="font-mono text-xs text-muted-foreground">{h.san}</span>}
                <span className="flex-1 text-muted-foreground">{h.note}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Separator />

      <div>
        <h2 className="mb-3 text-sm font-medium">Full edge-case reveal</h2>
        <ul className="space-y-2">
          {finalBank.map(({ entry, status }) => {
            const found = status === "covered" || status === "neutralized";
            const broken = status === "broken";
            return (
              <li key={entry.id} className="rounded-md border border-border bg-card/30 p-3 text-sm">
                <div className="mb-1 flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="outline"
                    className={
                      found
                        ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                        : broken
                          ? "border-orange-500/30 bg-orange-500/15 text-orange-400"
                          : "border-muted-foreground/30 bg-muted text-muted-foreground"
                    }
                  >
                    {found ? "Found" : broken ? "Broken later" : "Missed"}
                  </Badge>
                  <Badge variant="outline" className={CATEGORY_COLOR[entry.category]}>
                    {entry.category}
                  </Badge>
                  <span className={`text-xs font-medium ${SEVERITY_COLOR[entry.severity]}`}>
                    {SEVERITY_LABEL[entry.severity]}
                  </span>
                  <span className="text-xs text-muted-foreground">{PIECE_LABEL[entry.pieceType]}</span>
                </div>
                <p className="font-medium">{entry.description}</p>
                <p className="mt-1 text-muted-foreground">
                  <span className="font-medium text-foreground">Ideal response: </span>
                  {entry.idealResponse}
                </p>
                <p className="mt-1 text-muted-foreground">
                  <span className="font-medium text-foreground">Why it matters: </span>
                  {entry.whyItMatters}
                </p>
                <p className="mt-1 text-xs text-muted-foreground/80">{entry.realWorldExample}</p>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex gap-3 pt-2">
        <Button onClick={() => startScenario(scenario.id, false)}>Play again</Button>
        <Link href="/" onClick={exitToMenu} className={buttonVariants({ variant: "outline" })}>
          Back to home
        </Link>
      </div>
    </div>
  );
}
