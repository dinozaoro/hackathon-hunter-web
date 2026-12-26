import { CalendarDaysIcon, ClockIcon, ExternalLinkIcon, MapPinIcon, TrophyIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { countdownLabel, formatDate, isNew, isUrgent } from "@/lib/hackathons";
import type { Hackathon } from "@/lib/schemas";
import { cn } from "@/lib/utils";

function place(h: Hackathon): string {
  if (h.online) return "En ligne";
  return [h.city, h.country].filter(Boolean).join(", ") || "Lieu non précisé";
}

function dates(h: Hackathon): string | null {
  if (!h.start_date) return null;
  if (!h.end_date || formatDate(h.end_date) === formatDate(h.start_date)) return formatDate(h.start_date);
  return `${formatDate(h.start_date)} → ${formatDate(h.end_date)}`;
}

/** Carte d'un hackathon. Bordure orange si la date limite est dans moins de 3 jours. */
export function HackathonCard({ hackathon: h, now }: { hackathon: Hackathon; now: Date }) {
  const urgent = isUrgent(h, now);
  const period = dates(h);
  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-[20px] bg-card p-5",
        urgent && "outline-3 -outline-offset-3 outline-primary",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {isNew(h, now) && <Badge variant="secondary">Nouveau</Badge>}
        {h.needs_review && <Badge variant="outline" className="border-foreground">À vérifier</Badge>}
        <span className="ml-auto text-xs text-muted-foreground">Source : {h.source}</span>
      </div>

      <h3 className="text-xl leading-tight font-bold tracking-tight text-balance">{h.name}</h3>

      <ul className="flex flex-col gap-2 text-sm">
        <li className="flex items-center gap-2">
          <MapPinIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          {place(h)}
        </li>
        {period && (
          <li className="flex items-center gap-2">
            <CalendarDaysIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            {period}
          </li>
        )}
        <li className="flex items-center gap-2">
          <ClockIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          {h.registration_deadline ? (
            <>
              <span>Inscription jusqu’au {formatDate(h.registration_deadline)}</span>
              <Badge variant={urgent ? "default" : "secondary"} className="font-bold tabular-nums">
                {countdownLabel(h.registration_deadline, now)}
              </Badge>
            </>
          ) : (
            <span className="text-muted-foreground">Date limite non précisée</span>
          )}
        </li>
        {h.prize && (
          <li className="flex items-center gap-2">
            <TrophyIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            {h.prize}
          </li>
        )}
      </ul>

      {h.themes.length > 0 && (
        <ul aria-label="Thèmes" className="flex flex-wrap gap-1.5">
          {h.themes.map((theme) => (
            <li key={theme}>
              <Badge variant="outline">{theme}</Badge>
            </li>
          ))}
        </ul>
      )}

      <a
        href={h.url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(buttonVariants({ variant: "outline", size: "lg" }), "mt-auto self-start rounded-full px-4")}
      >
        {h.source === "presse" ? "Lire l’article" : "Site officiel"}
        <ExternalLinkIcon data-icon="inline-end" aria-hidden />
        <span className="sr-only">(nouvel onglet)</span>
      </a>
    </article>
  );
}
