const HEADERS = ["B", "I", "N", "G", "O"] as const;
const headerClasses = [
  "bingo-header-b",
  "bingo-header-i",
  "bingo-header-n",
  "bingo-header-g",
  "bingo-header-o",
];

interface Props {
  numbers: number[];
  matchedIndices?: Set<number>;
  size?: "sm" | "lg" | "xl";
}

const SIZE_MAP = {
  sm: {
    gap: "gap-px",
    cell: "w-5 h-5",
    rounded: "rounded-[2px]",
    headerText: "text-[9px]",
    numberText: "text-xs",
    freeText: "text-[5px]",
  },
  lg: {
    gap: "gap-1",
    cell: "w-16 h-16",
    rounded: "rounded-md",
    headerText: "text-xl",
    numberText: "text-2xl",
    freeText: "text-xs",
  },
  xl: {
    gap: "gap-1.5",
    cell: "w-[15vw] h-[15vw] max-w-32 max-h-32 min-w-16 min-h-16",
    rounded: "rounded-xl",
    headerText: "text-4xl sm:text-5xl",
    numberText: "text-4xl sm:text-5xl",
    freeText: "text-base sm:text-lg",
  },
} as const;

export default function BingoCardGrid({ numbers, matchedIndices, size = "sm" }: Props) {
  const s = SIZE_MAP[size];
  return (
    <div className={`inline-grid grid-cols-5 ${s.gap}`}>
      {HEADERS.map((h, i) => (
        <div
          key={h}
          className={`${s.cell} ${s.rounded} font-bold ${s.headerText} flex items-center justify-center ${headerClasses[i]}`}
        >
          {h}
        </div>
      ))}
      {numbers.map((num, idx) => {
        const isFree = idx === 12;
        const matched = matchedIndices?.has(idx);
        return (
          <div
            key={idx}
            className={`${s.cell} ${s.rounded} flex items-center justify-center ${s.numberText} font-black leading-none transition-all duration-300 ${
              matched ? "bingo-cell-matched animate-pop-in" : "bingo-cell-unmatched"
            } ${isFree ? `${s.freeText} font-black tracking-tight` : ""}`}
            style={matched ? { animationDelay: `${idx * 30}ms` } : undefined}
          >
            {isFree ? "FREE" : num}
          </div>
        );
      })}
    </div>
  );
}
