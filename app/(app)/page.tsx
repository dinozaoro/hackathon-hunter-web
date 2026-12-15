import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { StaleBanner, isStale } from "@/components/stale-banner";
import { isAuthenticated } from "@/lib/auth";
import { loadHackathons, loadStatus } from "@/lib/data";

export const metadata: Metadata = { title: "Tableau de bord" };

export default function DashboardPage() {
  return (
    <>
      <h1 className="sr-only">Tableau de bord</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </>
  );
}

/** Charge les données côté serveur puis passe la main à la vue interactive. */
async function Dashboard() {
  if (!(await isAuthenticated())) redirect("/login");
  const [hackathons, status] = await Promise.all([loadHackathons(), loadStatus()]);
  const now = new Date();

  return (
    <>
      {status.ok && isStale(status.data.last_run, now) && <StaleBanner lastRun={status.data.last_run} />}
      {hackathons.ok ? (
        <DashboardView hackathons={hackathons.data.hackathons} nowIso={now.toISOString()} />
      ) : (
        <Alert variant="destructive" className="rounded-[20px] bg-card p-5">
          <AlertTitle>Impossible d’afficher les hackathons</AlertTitle>
          <AlertDescription>{hackathons.error}</AlertDescription>
        </Alert>
      )}
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement du tableau de bord" className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-48 rounded-[20px] bg-card" />
        <Skeleton className="h-48 rounded-[20px] bg-card" />
        <Skeleton className="h-48 rounded-[20px] bg-card md:col-span-2 lg:col-span-1" />
      </div>
      <Skeleton className="h-8 w-72 rounded-full bg-card" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-72 rounded-[20px] bg-card" />
        ))}
      </div>
    </div>
  );
}
