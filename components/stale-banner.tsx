import { TriangleAlertIcon } from "lucide-react";
import { formatDateTime } from "@/lib/hackathons";

const MAX_AGE_HOURS = 26;

/** Vrai si la dernière exécution du chercheur date de plus de 26 heures. */
export function isStale(lastRun: string, now: Date): boolean {
  return now.getTime() - Date.parse(lastRun) > MAX_AGE_HOURS * 60 * 60 * 1000;
}

/** Bandeau orange affiché quand les données ne sont plus mises à jour. */
export function StaleBanner({ lastRun }: { lastRun: string }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-[20px] bg-primary p-4 text-primary-foreground sm:items-center">
      <TriangleAlertIcon aria-hidden className="mt-0.5 size-5 shrink-0 sm:mt-0" />
      <p className="text-sm font-medium">
        La recherche ne s’est pas exécutée depuis plus de {MAX_AGE_HOURS} heures (dernière exécution :{" "}
        {formatDateTime(lastRun)}). Vérifiez le workflow du dépôt hackathon-hunter.
      </p>
    </div>
  );
}
