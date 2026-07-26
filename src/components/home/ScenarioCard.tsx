"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DIFFICULTY_COLOR, DIFFICULTY_LABEL } from "@/lib/scenario/format";
import type { Scenario } from "@/lib/scenario/schema";
import type { ScenarioResultRecord } from "@/lib/data/types";
import { cn } from "@/lib/utils";

export function ScenarioCard({
  scenario,
  locked,
  bestResult,
}: {
  scenario: Scenario;
  locked: boolean;
  bestResult: ScenarioResultRecord | null;
}) {
  const content = (
    <Card
      className={cn(
        "h-full transition-colors",
        locked ? "opacity-50" : "hover:border-primary/50 cursor-pointer",
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="outline" className={DIFFICULTY_COLOR[scenario.difficulty]}>
            {DIFFICULTY_LABEL[scenario.difficulty]}
          </Badge>
          {bestResult && (
            <span className="text-xs font-mono text-muted-foreground">Best: {bestResult.overallScore}</span>
          )}
        </div>
        <CardTitle className="text-base leading-snug">{scenario.title}</CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">
        <p>{scenario.domain}</p>
        {locked && <p className="mt-1 text-amber-400/80">Locked — earn more XP to unlock</p>}
      </CardContent>
    </Card>
  );

  if (locked) return content;
  return <Link href={`/play/${scenario.id}`}>{content}</Link>;
}
