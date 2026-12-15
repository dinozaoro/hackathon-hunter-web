import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CircleAlertIcon, CircleCheckIcon, CircleDashedIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { StaleBanner, isStale } from "@/components/stale-banner";
import { isAuthenticated } from "@/lib/auth";
import { loadStatus } from "@/lib/data";
import { formatDateTime } from "@/lib/hackathons";
import type { StatusFile } from "@/lib/schemas";

export const metadata: Metadata = { title: "État" };

export default function StatusPage() {
  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">État de la recherche</h1>
      <Suspense fallback={<StatusSkeleton />}>
        <Status />
      </Suspense>
    </>
  );
}

/** « 142 » -> « 2 min 22 s ». */
function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`;
}

/** État lisible d'une source : ok, erreur, ou aucun résultat. */
function SourceState({ source }: { source: StatusFile["sources"][string] }) {
  if (!source.ok) {
    return (
      <Badge>
        <CircleAlertIcon data-icon="inline-start" aria-hidden />
        Erreur
      </Badge>
    );
  }
  if (source.count === 0) {
    return (
      <Badge variant="outline" className="border-foreground">
        <CircleDashedIcon data-icon="inline-start" aria-hidden />0 résultat
      </Badge>
    );
  }
  return (
    <Badge className="bg-leaf">
      <CircleCheckIcon data-icon="inline-start" aria-hidden />
      OK
    </Badge>
  );
}

async function Status() {
  if (!(await isAuthenticated())) redirect("/login");
  const status = await loadStatus();
  if (!status.ok) {
    return (
      <Alert variant="destructive" className="rounded-[20px] bg-card p-5">
        <AlertTitle>Impossible d’afficher l’état</AlertTitle>
        <AlertDescription>{status.error}</AlertDescription>
      </Alert>
    );
  }
  const { last_run, duration_seconds, sources, errors } = status.data;
  const entries = Object.entries(sources).sort(([a], [b]) => a.localeCompare(b, "fr"));

  return (
    <>
      {isStale(last_run, new Date()) && <StaleBanner lastRun={last_run} />}

      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-[20px] bg-card p-6">
          <dt className="text-sm font-medium text-muted-foreground">Dernière exécution</dt>
          <dd className="text-3xl font-bold tracking-tight">{formatDateTime(last_run)}</dd>
        </div>
        <div className="flex flex-col gap-3 rounded-[20px] bg-card p-6">
          <dt className="text-sm font-medium text-muted-foreground">Durée</dt>
          <dd className="text-3xl font-bold tracking-tight">{formatDuration(duration_seconds)}</dd>
        </div>
      </dl>

      <section aria-labelledby="sources-title" className="flex flex-col gap-4">
        <h2 id="sources-title" className="text-2xl font-bold tracking-tight">
          Sources
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map(([name, source]) => (
            <li key={name} className="flex flex-col gap-3 rounded-[20px] bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-bold">{name}</h3>
                <SourceState source={source} />
              </div>
              <p className="text-sm text-muted-foreground">
                {source.count} résultat{source.count > 1 ? "s" : ""}
              </p>
              {source.error && <p className="text-sm font-medium text-destructive">{source.error}</p>}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="errors-title" className="flex flex-col gap-4">
        <h2 id="errors-title" className="text-2xl font-bold tracking-tight">
          Erreurs
        </h2>
        {errors.length > 0 ? (
          <ul className="flex flex-col gap-2 rounded-[20px] bg-card p-5">
            {errors.map((error, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
                {error}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-[20px] bg-card p-5 text-sm text-muted-foreground">Aucune erreur lors de la dernière exécution.</p>
        )}
      </section>
    </>
  );
}

function StatusSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement de l’état" className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-32 rounded-[20px] bg-card" />
        <Skeleton className="h-32 rounded-[20px] bg-card" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-[20px] bg-card" />
        ))}
      </div>
    </div>
  );
}
