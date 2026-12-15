"use client";

import { useMemo, useState } from "react";
import { SearchXIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FoundChart } from "@/components/dashboard/found-chart";
import { HackathonCard } from "@/components/dashboard/hackathon-card";
import {
  DEFAULT_FILTERS,
  applyFilters,
  foundPerDay,
  summarize,
  uniqueSorted,
  type Filters,
  type Sort,
  type Tab,
} from "@/lib/hackathons";
import type { Hackathon } from "@/lib/schemas";

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "Tous" },
  { value: "online", label: "En ligne" },
  { value: "madagascar", label: "Madagascar" },
];

const SORTS: { value: Sort; label: string }[] = [
  { value: "deadline", label: "Date limite la plus proche" },
  { value: "start", label: "Date de début" },
  { value: "recent", label: "Plus récent" },
];

// Valeur spéciale « pas de filtre » pour les listes déroulantes.
const ANY = "__all__";

/** Liste déroulante avec un libellé visible relié par aria-labelledby. */
function FilterSelect({
  id,
  label,
  value,
  items,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  items: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label id={`${id}-label`}>{label}</Label>
      <Select items={items} value={value} onValueChange={(v) => onChange(v ?? items[0].value)}>
        <SelectTrigger aria-labelledby={`${id}-label`} className="h-10 w-full rounded-xl bg-card">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}

/** Tableau de bord interactif : chiffres clés, graphique, onglets, filtres et cartes. */
export function DashboardView({ hackathons, nowIso }: { hackathons: Hackathon[]; nowIso: string }) {
  // L'heure vient du serveur : même rendu côté serveur et navigateur.
  const now = useMemo(() => new Date(nowIso), [nowIso]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));

  const stats = useMemo(() => summarize(hackathons, now), [hackathons, now]);
  const days = useMemo(() => foundPerDay(hackathons, now), [hackathons, now]);
  const visible = useMemo(() => applyFilters(hackathons, filters, now), [hackathons, filters, now]);
  const themes = useMemo(() => uniqueSorted(hackathons.flatMap((h) => h.themes)), [hackathons]);
  const sources = useMemo(() => uniqueSorted(hackathons.map((h) => h.source)), [hackathons]);

  return (
    <>
      <section aria-label="Chiffres clés" className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col justify-between gap-6 rounded-[20px] bg-card p-6">
          <h2 className="text-sm font-medium text-muted-foreground">Hackathons actifs</h2>
          <p className="text-8xl leading-none font-bold tracking-tighter tabular-nums">{stats.active}</p>
        </div>
        <div className="grid grid-rows-2 gap-4">
          <div className="flex items-center justify-between gap-4 rounded-[20px] bg-card p-6">
            <h2 className="text-sm font-medium text-muted-foreground">Nouveaux (48 h)</h2>
            <p className="text-5xl font-bold tracking-tight tabular-nums">{stats.fresh}</p>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-[20px] bg-sky p-6">
            <h2 className="text-sm font-medium">Dates limites cette semaine</h2>
            <p className="text-5xl font-bold tracking-tight tabular-nums">{stats.deadlinesThisWeek}</p>
          </div>
        </div>
        <div className="flex flex-col gap-4 rounded-[20px] bg-card p-6 md:col-span-2 lg:col-span-1">
          <h2 className="text-sm font-medium text-muted-foreground">Trouvés ces 7 derniers jours</h2>
          <FoundChart days={days} />
        </div>
      </section>

      <Tabs value={filters.tab} onValueChange={(tab) => set("tab", tab as Tab)} className="gap-5">
        <TabsList variant="line" className="gap-4">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="px-0 text-base">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <section aria-label="Filtres" className="grid gap-4 rounded-[20px] bg-card/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="search">Rechercher par nom</Label>
            <Input
              id="search"
              type="search"
              value={filters.query}
              onChange={(e) => set("query", e.target.value)}
              className="h-10 rounded-xl bg-card px-3"
            />
          </div>
          <FilterSelect
            id="theme"
            label="Thème"
            value={filters.theme || ANY}
            items={[{ value: ANY, label: "Tous les thèmes" }, ...themes.map((t) => ({ value: t, label: t }))]}
            onChange={(v) => set("theme", v === ANY ? "" : v)}
          />
          <FilterSelect
            id="source"
            label="Source"
            value={filters.source || ANY}
            items={[{ value: ANY, label: "Toutes les sources" }, ...sources.map((s) => ({ value: s, label: s }))]}
            onChange={(v) => set("source", v === ANY ? "" : v)}
          />
          <FilterSelect
            id="sort"
            label="Trier par"
            value={filters.sort}
            items={SORTS}
            onChange={(v) => set("sort", v as Sort)}
          />
          <div className="flex flex-wrap gap-x-6 gap-y-3 sm:col-span-2 lg:col-span-4">
            <Field orientation="horizontal" className="w-auto">
              <Checkbox id="open-only" checked={filters.openOnly} onCheckedChange={(v) => set("openOnly", v)} />
              <FieldLabel htmlFor="open-only">Inscription ouverte uniquement</FieldLabel>
            </Field>
            <Field orientation="horizontal" className="w-auto">
              <Checkbox id="show-ended" checked={filters.showEnded} onCheckedChange={(v) => set("showEnded", v)} />
              <FieldLabel htmlFor="show-ended">Afficher les hackathons terminés</FieldLabel>
            </Field>
          </div>
        </section>

        {TABS.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="flex flex-col gap-4">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              {visible.length} hackathon{visible.length > 1 ? "s" : ""}
            </p>
            {visible.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((h) => (
                  <HackathonCard key={h.id} hackathon={h} now={now} />
                ))}
              </div>
            ) : (
              <Empty className="rounded-[20px] bg-card">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <SearchXIcon />
                  </EmptyMedia>
                  <EmptyTitle>Aucun hackathon pour ces filtres</EmptyTitle>
                  <EmptyDescription>Élargissez la recherche ou réinitialisez les filtres.</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button variant="outline" size="lg" onClick={() => setFilters({ ...DEFAULT_FILTERS, tab: filters.tab })}>
                    Réinitialiser les filtres
                  </Button>
                </EmptyContent>
              </Empty>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}
