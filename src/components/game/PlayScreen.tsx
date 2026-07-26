"use client";

import Link from "next/link";
import { useGameStore } from "@/store/gameStore";
import { Board } from "./Board";
import { GameSidebar } from "./Sidebar";
import { MoveLogPanel } from "./MoveLogPanel";
import { AnalysisScreen } from "./AnalysisScreen";
import { buttonVariants } from "@/components/ui/button";

export function PlayScreen() {
  const status = useGameStore((s) => s.status);
  const scenario = useGameStore((s) => s.scenario);
  const turn = useGameStore((s) => s.turn);
  const exitToMenu = useGameStore((s) => s.exitToMenu);

  if (status === "loading" || !scenario) {
    return <div className="p-8 text-sm text-muted-foreground">Loading scenario…</div>;
  }

  if (status === "gameover") {
    return <AnalysisScreen />;
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <Link href="/" onClick={exitToMenu} className={buttonVariants({ variant: "ghost", size: "sm" })}>
          ← Home
        </Link>
        <span className="text-sm text-muted-foreground">
          {status === "opponent-thinking" ? "Opponent is responding…" : turn === "w" ? "Your move" : "Opponent's move"}
        </span>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="order-3 h-64 w-full lg:order-1 lg:h-[652px] lg:w-64 lg:shrink-0">
          <MoveLogPanel scenario={scenario} />
        </div>
        <div className="order-1 flex flex-1 justify-center lg:order-2">
          <Board />
        </div>
        <div className="order-2 lg:order-3">
          <GameSidebar />
        </div>
      </div>
    </div>
  );
}
