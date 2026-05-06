import { WINNER_PATTERNS } from "@/lib/winPatterns";
import type { WinnerType } from "@/contexts/SettingsContext";

interface Props {
  type: WinnerType;
  size?: "sm" | "md";
}

export default function PatternPreview({ type, size = "md" }: Props) {
  const cells = new Set(WINNER_PATTERNS[type].cells);
  const cellSize = size === "sm" ? "w-5 h-5" : "w-7 h-7";
  return (
    <div className="grid grid-cols-5 gap-0.5 p-1 bg-muted rounded-md w-fit">
      {Array.from({ length: 25 }, (_, i) => {
        const isCenter = i === 12;
        const filled = cells.has(i) || isCenter;
        return (
          <div
            key={i}
            className={`${cellSize} rounded-sm flex items-center justify-center text-[8px] font-bold ${
              filled
                ? "bg-primary text-primary-foreground"
                : "bg-background border border-border"
            }`}
          >
            {isCenter ? "★" : ""}
          </div>
        );
      })}
    </div>
  );
}
