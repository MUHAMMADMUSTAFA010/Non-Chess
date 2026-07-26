"use client";

import { useGameStore } from "@/store/gameStore";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { CATEGORY_COLOR, DIFFICULTY_COLOR, DIFFICULTY_LABEL, PIECE_LABEL, SEVERITY_COLOR, SEVERITY_LABEL, formatSeconds } from "@/lib/scenario/format";
import { SCORE_CATEGORIES } from "@/lib/scenario/schema";

export function GameSidebar() {
  const scenario = useGameStore((s) => s.scenario);
  const coverage = useGameStore((s) => s.coverage);
  const decisionOptions = useGameStore((s) => s.decisionOptions);
  const turn = useGameStore((s) => s.turn);
  const status = useGameStore((s) => s.status);
  const elapsedSeconds = useGameStore((s) => s.elapsedSeconds);
  const isCheck = useGameStore((s) => s.isCheck);
  const attemptMove = useGameStore((s) => s.attemptMove);
  const setHoveredDecision = useGameStore((s) => s.setHoveredDecision);

  if (!scenario || !coverage) return null;

  const risk = 100 - coverage.overallPct;
  const canAct = turn === "w" && status === "playing";

  return (
    <aside className="flex w-full flex-col gap-5 lg:w-80">
      <div>
        <div className="mb-1.5 flex items-center gap-2">
          <Badge variant="outline" className={DIFFICULTY_COLOR[scenario.difficulty]}>
            {DIFFICULTY_LABEL[scenario.difficulty]}
          </Badge>
          <span className="text-xs text-muted-foreground">{scenario.domain}</span>
        </div>
        <h2 className="text-lg font-semibold leading-tight">{scenario.title}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{scenario.description}</p>
      </div>

      <Separator />

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Elapsed</span>
        <span className="font-mono">{formatSeconds(elapsedSeconds)}</span>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-sm">
          <span className="font-medium">Coverage</span>
          <span className="font-mono">{coverage.overallPct}%</span>
        </div>
        <Progress value={coverage.overallPct} className="h-2" />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-sm">
          <span className="font-medium">Risk meter</span>
          <span className={`font-mono ${risk > 50 ? "text-red-400" : risk > 25 ? "text-amber-400" : "text-emerald-400"}`}>
            {risk}%
          </span>
        </div>
        <Progress value={risk} className="h-2 [&>div]:bg-red-500" />
        {isCheck && status === "playing" && (
          <p className="mt-1.5 text-xs font-medium leading-snug text-red-400">
            An unresolved edge case is now blocking your core goal.
          </p>
        )}
      </div>

      <div className="space-y-2">
        {SCORE_CATEGORIES.map((cat) => {
          const c = coverage.byCategory[cat];
          if (c.total === 0) return null;
          return (
            <div key={cat} className="flex items-center gap-2 text-xs">
              <Badge variant="outline" className={`${CATEGORY_COLOR[cat]} w-28 shrink-0 justify-center`}>
                {cat}
              </Badge>
              <Progress value={c.pct} className="h-1.5 flex-1" />
              <span className="w-10 text-right font-mono text-muted-foreground">
                {c.resolved}/{c.total}
              </span>
            </div>
          );
        })}
      </div>

      <Separator />

      <div>
        <h3 className="mb-2 text-sm font-medium">
          {canAct ? "Available decisions" : "Concepts in play"}
        </h3>
        {canAct && decisionOptions.length > 0 ? (
          <>
            <p className="mb-2 text-xs text-muted-foreground">
              Pick one to play that move, or make any legal move on the board.
            </p>
            <ul className="space-y-2">
              {decisionOptions.map((opt) => (
                <li key={opt.entry.id}>
                  <button
                    type="button"
                    onClick={() => void attemptMove(opt.from, opt.to)}
                    onMouseEnter={() => setHoveredDecision({ from: opt.from, to: opt.to })}
                    onMouseLeave={() => setHoveredDecision(null)}
                    onFocus={() => setHoveredDecision({ from: opt.from, to: opt.to })}
                    onBlur={() => setHoveredDecision(null)}
                    className="w-full cursor-pointer rounded-md border border-border bg-card/50 p-2.5 text-left text-xs transition-colors hover:border-teal-400/60 hover:bg-teal-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/60"
                  >
                    <div className="mb-1.5 flex items-center gap-1.5">
                      <Badge variant="outline" className={`${CATEGORY_COLOR[opt.entry.category]} px-1.5 py-0`}>
                        {opt.entry.category}
                      </Badge>
                      <span className={`font-medium ${SEVERITY_COLOR[opt.entry.severity]}`}>
                        {SEVERITY_LABEL[opt.entry.severity]}
                      </span>
                      <span className="ml-auto font-mono text-muted-foreground">
                        {PIECE_LABEL[opt.entry.pieceType]} · {opt.san}
                      </span>
                    </div>
                    <p className="leading-relaxed text-muted-foreground">{opt.entry.description}</p>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {scenario.requiredConcepts.map((c) => (
              <Badge key={c} variant="secondary" className="text-xs font-normal">
                {c}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
