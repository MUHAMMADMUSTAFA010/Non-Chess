import type { PieceSymbol } from "chess.js";

interface PieceProps {
  color: "w" | "b";
  className?: string;
}

const LIGHT_FILL = "#fbf8f0";
const LIGHT_STROKE = "#2a2118";
const DARK_FILL = "#241d16";
const DARK_STROKE = "#0a0705";
/** Halo behind black pieces so they read clearly against the dark board square. */
const DARK_HALO = "#d8c69c";

function fillFor(color: "w" | "b") {
  return color === "w" ? LIGHT_FILL : DARK_FILL;
}
function strokeFor(color: "w" | "b") {
  return color === "w" ? LIGHT_STROKE : DARK_STROKE;
}

function Base({ color, children }: { color: "w" | "b"; children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-full w-full"
      style={{ filter: "drop-shadow(0 2px 2px rgb(0 0 0 / 0.45))" }}
      aria-hidden="true"
    >
      {color === "b" && (
        <g fill="none" stroke={DARK_HALO} strokeWidth={5} strokeLinejoin="round" opacity={0.55}>
          {children}
        </g>
      )}
      <g fill={fillFor(color)} stroke={strokeFor(color)} strokeWidth={2.5} strokeLinejoin="round">
        {children}
      </g>
    </svg>
  );
}

function King({ color }: PieceProps) {
  return (
    <Base color={color}>
      <rect x={18} y={50} width={28} height={7} rx={1.5} />
      <path d="M16 50 C16 36 22 32 22 26 C22 20 26 17 32 17 C38 17 42 20 42 26 C42 32 48 36 48 50 Z" />
      <rect x={29} y={6} width={6} height={14} />
      <rect x={25} y={10} width={14} height={6} />
      <circle cx={32} cy={30} r={4.5} fill={strokeFor(color)} stroke="none" />
    </Base>
  );
}

function Queen({ color }: PieceProps) {
  return (
    <Base color={color}>
      <rect x={16} y={50} width={32} height={7} rx={1.5} />
      <path d="M15 50 C15 38 20 34 20 27 L14 14 L23 22 L26 12 L32 21 L38 12 L41 22 L50 14 L44 27 C44 34 49 38 49 50 Z" />
      <circle cx={14} cy={13} r={3} />
      <circle cx={23} cy={11} r={3} />
      <circle cx={32} cy={9} r={3} />
      <circle cx={41} cy={11} r={3} />
      <circle cx={50} cy={13} r={3} />
    </Base>
  );
}

function Rook({ color }: PieceProps) {
  return (
    <Base color={color}>
      <rect x={16} y={50} width={32} height={7} rx={1.5} />
      <path d="M18 50 L18 30 L46 30 L46 50 Z" />
      <path d="M16 30 L16 14 L23 14 L23 19 L28 19 L28 14 L36 14 L36 19 L41 19 L41 14 L48 14 L48 30 Z" />
    </Base>
  );
}

function Bishop({ color }: PieceProps) {
  return (
    <Base color={color}>
      <rect x={18} y={50} width={28} height={7} rx={1.5} />
      <path d="M20 50 C18 44 22 41 24 38 C18 34 18 26 24 21 C27 18 30 15 32 11 C34 15 37 18 40 21 C46 26 46 34 40 38 C42 41 46 44 44 50 Z" />
      <circle cx={32} cy={9} r={3.2} />
    </Base>
  );
}

function Knight({ color }: PieceProps) {
  return (
    <Base color={color}>
      <rect x={16} y={50} width={32} height={7} rx={1.5} />
      <path d="M20 50 C19 42 20 38 22 35 L18 33 C16 28 18 22 23 19 L21 15 L27 16 C29 13 33 11 38 12 C46 14 49 22 47 30 C50 33 50 38 48 42 L46 50 Z" />
      <circle cx={30} cy={21} r={1.8} fill={strokeFor(color)} stroke="none" />
    </Base>
  );
}

function Pawn({ color }: PieceProps) {
  return (
    <Base color={color}>
      <rect x={20} y={50} width={24} height={7} rx={1.5} />
      <path d="M22 50 C21 45 24 42 27 40 C24 38 22 35 22 31 C22 27 25 24 27 23 C25 21 24 18 24 16 C24 11.5 27.6 8 32 8 C36.4 8 40 11.5 40 16 C40 18 39 21 37 23 C39 24 42 27 42 31 C42 35 40 38 37 40 C40 42 43 45 42 50 Z" />
    </Base>
  );
}

const PIECE_COMPONENTS: Record<PieceSymbol, (props: PieceProps) => React.JSX.Element> = {
  k: King,
  q: Queen,
  r: Rook,
  b: Bishop,
  n: Knight,
  p: Pawn,
};

export function ChessPiece({ type, color, className }: { type: PieceSymbol; color: "w" | "b"; className?: string }) {
  const Component = PIECE_COMPONENTS[type];
  return (
    <div className={className}>
      <Component color={color} />
    </div>
  );
}
