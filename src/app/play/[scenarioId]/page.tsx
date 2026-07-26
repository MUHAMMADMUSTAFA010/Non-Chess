"use client";

import { use, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useGameStore } from "@/store/gameStore";
import { PlayScreen } from "@/components/game/PlayScreen";
import { getScenarioById } from "@/scenarios";

export default function PlayPage({ params }: { params: Promise<{ scenarioId: string }> }) {
  const { scenarioId } = use(params);
  const router = useRouter();
  const startScenario = useGameStore((s) => s.startScenario);
  const startedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!getScenarioById(scenarioId)) {
      router.replace("/");
      return;
    }
    if (startedFor.current !== scenarioId) {
      startedFor.current = scenarioId;
      void startScenario(scenarioId, true);
    }
  }, [scenarioId, startScenario, router]);

  return <PlayScreen />;
}
