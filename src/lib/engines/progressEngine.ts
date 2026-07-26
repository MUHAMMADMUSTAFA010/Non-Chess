export interface Rank {
  name: string;
  minXp: number;
}

/** Cosmetic, gated purely on cumulative XP — see DECISIONS.md. */
export const RANKS: Rank[] = [
  { name: "Associate PM", minXp: 0 },
  { name: "PM", minXp: 500 },
  { name: "Senior PM", minXp: 1500 },
  { name: "Staff PM", minXp: 3500 },
  { name: "Principal PM", minXp: 7000 },
];

export function rankForXp(xp: number): Rank {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (xp >= r.minXp) current = r;
  }
  return current;
}

export function nextRank(xp: number): Rank | null {
  const current = rankForXp(xp);
  const idx = RANKS.indexOf(current);
  return idx >= 0 && idx < RANKS.length - 1 ? RANKS[idx + 1] : null;
}

/** XP awarded scales with the scenario's reward and how completely the player addressed it. */
export function computeXpAward(xpReward: number, overallScore: number, metCompletionCriteria: boolean): number {
  const base = Math.round(xpReward * (overallScore / 100));
  const bonus = metCompletionCriteria ? Math.round(xpReward * 0.15) : 0;
  return base + bonus;
}

export interface ProgressState {
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  lastPlayedDate: string | null; // YYYY-MM-DD
  scenariosCompleted: string[]; // scenario ids that met completion criteria at least once
}

export function createInitialProgress(): ProgressState {
  return { totalXp: 0, currentStreak: 0, longestStreak: 0, lastPlayedDate: null, scenariosCompleted: [] };
}

function daysBetween(a: string, b: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / msPerDay);
}

export function applyGameResult(
  progress: ProgressState,
  args: { scenarioId: string; xpEarned: number; metCompletionCriteria: boolean; today: string },
): ProgressState {
  const { scenarioId, xpEarned, metCompletionCriteria, today } = args;

  let currentStreak = progress.currentStreak;
  if (!progress.lastPlayedDate) {
    currentStreak = 1;
  } else {
    const gap = daysBetween(progress.lastPlayedDate, today);
    if (gap === 0) currentStreak = progress.currentStreak || 1;
    else if (gap === 1) currentStreak = progress.currentStreak + 1;
    else currentStreak = 1;
  }

  return {
    totalXp: progress.totalXp + xpEarned,
    currentStreak,
    longestStreak: Math.max(progress.longestStreak, currentStreak),
    lastPlayedDate: today,
    scenariosCompleted:
      metCompletionCriteria && !progress.scenariosCompleted.includes(scenarioId)
        ? [...progress.scenariosCompleted, scenarioId]
        : progress.scenariosCompleted,
  };
}
