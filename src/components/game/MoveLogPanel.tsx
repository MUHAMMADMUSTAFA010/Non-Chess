"use client";

import { useEffect, useRef } from "react";
import { useGameStore } from "@/store/gameStore";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { CATEGORY_COLOR } from "@/lib/scenario/format";
import type { Scenario } from "@/lib/scenario/schema";

function effectLabel(effect: { from: string; to: string }): { text: string; tone: string } {
  switch (effect.to) {
    case "covered":
      return { text: "Decision resolved", tone: "text-emerald-400" };
    case "active_threat":
      return { text: "Edge case introduced", tone: "text-amber-400" };
    case "neutralized":
      return { text: "Edge case neutralized", tone: "text-emerald-400" };
    case "broken":
      return { text: "Prior decision broken", tone: "text-red-400" };
    default:
      return { text: effect.to, tone: "text-muted-foreground" };
  }
}

export function MoveLogPanel({ scenario }: { scenario: Scenario }) {
  const moveLog = useGameStore((s) => s.moveLog);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [moveLog.length]);

  return (
    <div className="flex h-full flex-col rounded-lg border border-border bg-card/30">
      <div className="border-b border-border px-3 py-2 text-sm font-medium">Move log & system events</div>
      <ScrollArea className="h-40 flex-1 lg:h-full">
        <div className="space-y-1.5 p-3">
          {moveLog.length === 0 && (
            <p className="text-xs text-muted-foreground">Moves and the product events they represent will appear here.</p>
          )}
          {moveLog.map((m) => (
            <div key={m.moveIndex} className="flex items-start gap-2 text-xs">
              <span className="w-6 shrink-0 text-right font-mono text-muted-foreground">
                {Math.floor(m.moveIndex / 2) + 1}
                {m.color === "w" ? "." : "…"}
              </span>
              <span className="w-14 shrink-0 font-mono">{m.san}</span>
              <div className="flex flex-1 flex-wrap items-center gap-1">
                {m.isCheck && (
                  <Badge variant="outline" className="border-red-500/30 bg-red-500/15 text-red-400">
                    Blocks core goal
                  </Badge>
                )}
                {m.effects.map((effect, i) => {
                  const entry = scenario.edgeCaseBank.find((e) => e.id === effect.entryId);
                  const label = effectLabel(effect);
                  return (
                    <Badge
                      key={i}
                      variant="outline"
                      className={entry ? CATEGORY_COLOR[entry.category] : ""}
                      title={entry?.description}
                    >
                      <span className={label.tone}>{label.text}</span>
                    </Badge>
                  );
                })}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>
    </div>
  );
}
