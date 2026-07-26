import { Chess, type Color, type Move, type Square } from "chess.js";

export type GameOverReason = "checkmate" | "stalemate" | "draw" | "moveCap";

export interface GameOverResult {
  reason: GameOverReason;
  winner: Color | null;
}

/** Chess games can run long; a product-decision session shouldn't. See DECISIONS.md. */
export const MOVE_CAP = 60;

export class GameEngine {
  readonly chess: Chess;

  constructor(fen?: string) {
    this.chess = new Chess(fen);
  }

  turn(): Color {
    return this.chess.turn();
  }

  fen(): string {
    return this.chess.fen();
  }

  legalMoves(): Move[] {
    return this.chess.moves({ verbose: true });
  }

  legalMovesFrom(square: Square): Move[] {
    return this.chess.moves({ square, verbose: true });
  }

  pieceAt(square: Square) {
    return this.chess.get(square);
  }

  move(input: { from: Square; to: Square; promotion?: string }): Move | null {
    try {
      return this.chess.move(input);
    } catch {
      return null;
    }
  }

  isCheck(): boolean {
    return this.chess.isCheck();
  }

  fullMoveNumber(): number {
    return this.chess.moveNumber();
  }

  halfMoveCount(): number {
    return this.chess.history().length;
  }

  checkGameOver(): GameOverResult | null {
    if (this.chess.isCheckmate()) {
      const winner: Color = this.chess.turn() === "w" ? "b" : "w";
      return { reason: "checkmate", winner };
    }
    if (this.chess.isStalemate()) {
      return { reason: "stalemate", winner: null };
    }
    if (this.chess.isDraw()) {
      return { reason: "draw", winner: null };
    }
    if (this.halfMoveCount() >= MOVE_CAP * 2) {
      return { reason: "moveCap", winner: null };
    }
    return null;
  }
}
