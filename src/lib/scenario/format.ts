import type { Difficulty, ScoreCategory, Severity } from "./schema";

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  foundations: "Foundations",
  practitioner: "Practitioner",
  systems: "Systems",
};

export const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  foundations: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  practitioner: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  systems: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

export const CATEGORY_COLOR: Record<ScoreCategory, string> = {
  UX: "bg-sky-500/15 text-sky-400 border-sky-500/30",
  Accessibility: "bg-violet-500/15 text-violet-400 border-violet-500/30",
  Security: "bg-red-500/15 text-red-400 border-red-500/30",
  Business: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  Engineering: "bg-teal-500/15 text-teal-400 border-teal-500/30",
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  minor: "Minor",
  moderate: "Moderate",
  severe: "Severe",
  critical: "Critical",
};

export const SEVERITY_COLOR: Record<Severity, string> = {
  minor: "text-muted-foreground",
  moderate: "text-amber-400",
  severe: "text-orange-400",
  critical: "text-red-400",
};

export const PIECE_LABEL: Record<string, string> = {
  king: "King",
  queen: "Queen",
  rook: "Rook",
  bishop: "Bishop",
  knight: "Knight",
  pawn: "Pawn",
};

export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
