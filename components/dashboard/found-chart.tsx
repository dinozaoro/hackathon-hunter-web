import { cn } from "@/lib/utils";

type Day = { key: string; label: string; count: number };

/** Petit graphique en barres hachurées : trouvailles par jour sur 7 jours. */
export function FoundChart({ days }: { days: Day[] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <ol className="flex h-36 items-end gap-2" aria-label="Hackathons trouvés par jour, 7 derniers jours">
      {days.map((day, i) => {
        const today = i === days.length - 1;
        return (
          <li key={day.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="text-xs font-bold tabular-nums">{day.count}</span>
            <div
              aria-hidden
              style={{ height: `${Math.max(4, (day.count / max) * 100)}%` }}
              className={cn(
                "hatch w-full max-w-10 rounded-lg border-2 border-foreground",
                today ? "bg-primary" : "bg-card",
              )}
            />
            <span className={cn("text-xs", today ? "font-bold" : "text-muted-foreground")}>
              {today ? "Auj." : day.label}
              <span className="sr-only"> : {day.count} trouvé{day.count > 1 ? "s" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
