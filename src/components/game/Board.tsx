"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Square } from "chess.js";
import { useGameStore } from "@/store/gameStore";
import { ChessPiece } from "./pieces";
import { cn } from "@/lib/utils";
import type { PieceSymbol } from "chess.js";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

const LIGHT_SQUARE = "#EEEED2";
const DARK_SQUARE = "#769656";
const BOARD_BORDER = "#3B3936";
const BOARD_BACKDROP = "#262421";
const LIGHT_LABEL = "#769656";
const DARK_LABEL = "#EEEED2";

function squareCoords(square: Square) {
  const file = FILES.indexOf(square[0]);
  const rank = RANKS.indexOf(square[1]);
  return { col: file, row: rank };
}

export function Board() {
  const board = useGameStore((s) => s.board);
  const pieceLayout = useGameStore((s) => s.pieceLayout);
  const turn = useGameStore((s) => s.turn);
  const status = useGameStore((s) => s.status);
  const selectedSquare = useGameStore((s) => s.selectedSquare);
  const legalTargets = useGameStore((s) => s.legalTargets);
  const lastMove = useGameStore((s) => s.lastMove);
  const isCheck = useGameStore((s) => s.isCheck);
  const decisionOptions = useGameStore((s) => s.decisionOptions);
  const hoveredDecision = useGameStore((s) => s.hoveredDecision);
  const selectSquare = useGameStore((s) => s.selectSquare);
  const attemptMove = useGameStore((s) => s.attemptMove);

  const [dragOverSquare, setDragOverSquare] = useState<Square | null>(null);

  const occupiedSquares = useMemo(() => {
    const set = new Set<Square>();
    for (const row of board) for (const cell of row) if (cell) set.add(cell.square);
    return set;
  }, [board]);

  const kingSquare = useMemo(() => {
    if (!isCheck) return null;
    for (const row of board) {
      for (const cell of row) {
        if (cell && cell.type === "k" && cell.color === turn) return cell.square;
      }
    }
    return null;
  }, [board, isCheck, turn]);

  const decisionByFromSquare = useMemo(() => {
    const map = new Map<Square, (typeof decisionOptions)[number]>();
    for (const opt of decisionOptions) map.set(opt.from, opt);
    return map;
  }, [decisionOptions]);

  const interactive = status === "playing" && turn === "w";

  function handleSquareClick(square: Square) {
    if (!interactive) return;
    if (selectedSquare && legalTargets.includes(square)) {
      void attemptMove(selectedSquare, square);
      return;
    }
    selectSquare(square);
  }

  function handleDrop(square: Square) {
    setDragOverSquare(null);
    if (!interactive || !selectedSquare) return;
    if (legalTargets.includes(square)) void attemptMove(selectedSquare, square);
  }

  return (
    <div
      className="w-full max-w-[652px] rounded-xl border-[6px] p-1 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.7)]"
      style={{ borderColor: BOARD_BORDER, backgroundColor: BOARD_BACKDROP }}
    >
      <div className="relative aspect-square w-full select-none overflow-hidden rounded-[4px]">
        <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
          {RANKS.map((rank) =>
            FILES.map((file) => {
              const square = `${file}${rank}` as Square;
              const isLight = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 0;
              const isSelected = selectedSquare === square;
              const isTarget = legalTargets.includes(square);
              const isCapturable = isTarget && occupiedSquares.has(square);
              const isLastMove = lastMove && (lastMove.from === square || lastMove.to === square);
              const isCheckSquare = kingSquare === square;
              const decision = decisionByFromSquare.get(square);
              const isHoveredDecision = hoveredDecision && (hoveredDecision.from === square || hoveredDecision.to === square);

              return (
                <button
                  key={square}
                  type="button"
                  aria-label={`Square ${square}`}
                  onClick={() => handleSquareClick(square)}
                  onDragOver={(e) => {
                    if (interactive && legalTargets.includes(square)) {
                      e.preventDefault();
                      setDragOverSquare(square);
                    }
                  }}
                  onDragLeave={() => setDragOverSquare((s) => (s === square ? null : s))}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDrop(square);
                  }}
                  style={{ backgroundColor: isLight ? LIGHT_SQUARE : DARK_SQUARE }}
                  className={cn(
                    "group relative flex items-center justify-center outline-none transition-colors",
                    interactive && "hover:brightness-110",
                  )}
                >
                  {isLastMove && <div className="pointer-events-none absolute inset-0 bg-[#f6ef6b]/45" />}
                  {isHoveredDecision && (
                    <div className="pointer-events-none absolute inset-0 bg-teal-400/30 ring-2 ring-inset ring-teal-300/80" />
                  )}
                  {isSelected && (
                    <div className="pointer-events-none absolute inset-0 bg-[#ffd54a]/55 ring-2 ring-inset ring-[#e0a800]/70" />
                  )}
                  {dragOverSquare === square && (
                    <div className="pointer-events-none absolute inset-0 bg-sky-400/35 ring-2 ring-inset ring-sky-300" />
                  )}
                  {isCheckSquare && (
                    <div
                      className="pointer-events-none absolute inset-0 animate-pulse"
                      style={{
                        background: "radial-gradient(circle, rgba(239,68,68,0.85) 15%, rgba(239,68,68,0) 72%)",
                      }}
                    />
                  )}

                  {isTarget && !isCapturable && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="h-[30%] w-[30%] rounded-full bg-black/25 dark:bg-black/35" />
                    </div>
                  )}
                  {isCapturable && (
                    <div className="pointer-events-none absolute inset-[8%] rounded-full ring-[3px] ring-black/30 dark:ring-black/40" />
                  )}

                  {decision && (
                    <div
                      className="pointer-events-none absolute right-1 top-1 z-10 h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_6px_2px_rgba(52,211,153,0.7)]"
                      title={decision.entry.description}
                    />
                  )}
                  {file === "a" && (
                    <span
                      className="pointer-events-none absolute left-1 top-0.5 text-[11px] font-semibold"
                      style={{ color: isLight ? LIGHT_LABEL : DARK_LABEL }}
                    >
                      {rank}
                    </span>
                  )}
                  {rank === "1" && (
                    <span
                      className="pointer-events-none absolute bottom-0.5 right-1 text-[11px] font-semibold"
                      style={{ color: isLight ? LIGHT_LABEL : DARK_LABEL }}
                    >
                      {file}
                    </span>
                  )}
                </button>
              );
            }),
          )}
        </div>

        <div className="pointer-events-none absolute inset-0 grid grid-cols-8 grid-rows-8">
          {pieceLayout.map((p) => {
            const { col, row } = squareCoords(p.square);
            const isOwnPiece = p.color === "w";
            return (
              <motion.div
                key={p.pieceKey}
                layout
                layoutId={p.pieceKey}
                transition={{ type: "spring", stiffness: 700, damping: 45 }}
                className="pointer-events-auto absolute h-[12.5%] w-[12.5%] cursor-pointer p-1"
                style={{ left: `${col * 12.5}%`, top: `${row * 12.5}%` }}
                draggable={interactive && isOwnPiece}
                onDragStart={() => {
                  if (!interactive || !isOwnPiece) return;
                  selectSquare(p.square);
                }}
                onClick={() => handleSquareClick(p.square)}
              >
                <div className="pointer-events-none absolute bottom-[6%] left-1/2 h-[16%] w-[70%] -translate-x-1/2 rounded-full bg-black/30 blur-[3px]" />
                <ChessPiece type={p.type as PieceSymbol} color={p.color} className="relative h-full w-full" />
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
