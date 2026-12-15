// Logique pure du tableau de bord : dates, filtres, tris et compteurs.
// Aucune dépendance au navigateur ni au serveur : facile à tester.
import type { Hackathon } from "@/lib/schemas";

export const TIME_ZONE = "Indian/Antananarivo";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateTimeFormat = new Intl.DateTimeFormat("fr-FR", {
  timeZone: TIME_ZONE,
  dateStyle: "long",
  timeStyle: "short",
});
// "en-CA" produit des dates AAAA-MM-JJ : pratique pour comparer des jours.
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
const weekdayFormat = new Intl.DateTimeFormat("fr-FR", { timeZone: TIME_ZONE, weekday: "short" });

/** Date courte en français, heure de Madagascar (ex. « 17 déc. 2026 »). */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
/** Date et heure en français, heure de Madagascar. */
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));
/** Jour calendaire à Madagascar, au format AAAA-MM-JJ. */
export const dayKey = (date: Date) => dayKeyFormat.format(date);

/** Nombre de jours calendaires entre aujourd'hui et la date (heure de Madagascar). */
export function daysUntil(iso: string, now: Date): number {
  return Math.round((Date.parse(dayKey(new Date(iso))) - Date.parse(dayKey(now))) / DAY);
}

/** Libellé de compte à rebours : « J-3 », « Aujourd’hui » ou « Clôturé ». */
export function countdownLabel(iso: string, now: Date): string {
  if (Date.parse(iso) < now.getTime()) return "Clôturé";
  const days = daysUntil(iso, now);
  return days === 0 ? "Aujourd’hui" : `J-${days}`;
}

/** Terminé : la date de fin (ou de début à défaut) est passée. */
export function isEnded(h: Hackathon, now: Date): boolean {
  const end = h.end_date ?? h.start_date;
  return end !== null && Date.parse(end) < now.getTime();
}

/** Inscription ouverte : pas terminé et date limite non dépassée (ou inconnue). */
export function isRegistrationOpen(h: Hackathon, now: Date): boolean {
  if (isEnded(h, now)) return false;
  return h.registration_deadline === null || Date.parse(h.registration_deadline) >= now.getTime();
}

/** Trouvé il y a moins de 48 h. */
export const isNew = (h: Hackathon, now: Date) => now.getTime() - Date.parse(h.found_at) < 48 * HOUR;

/** Date limite à venir dans moins de 3 jours. */
export function isUrgent(h: Hackathon, now: Date): boolean {
  if (!h.registration_deadline) return false;
  const left = Date.parse(h.registration_deadline) - now.getTime();
  return left >= 0 && left < 3 * DAY;
}

export function isMadagascar(h: Hackathon): boolean {
  return h.country?.trim().toLowerCase() === "madagascar";
}

/** Chiffres clés du haut de page. */
export function summarize(hackathons: Hackathon[], now: Date) {
  const active = hackathons.filter((h) => !isEnded(h, now));
  return {
    active: active.length,
    fresh: active.filter((h) => isNew(h, now)).length,
    deadlinesThisWeek: active.filter((h) => {
      if (!h.registration_deadline) return false;
      const left = Date.parse(h.registration_deadline) - now.getTime();
      return left >= 0 && left < 7 * DAY;
    }).length,
  };
}

/** Hackathons trouvés par jour sur les 7 derniers jours (le dernier = aujourd'hui). */
export function foundPerDay(hackathons: Hackathon[], now: Date) {
  const counts = new Map<string, number>();
  for (const h of hackathons) {
    const key = dayKey(new Date(h.found_at));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getTime() - (6 - i) * DAY);
    const key = dayKey(date);
    return { key, label: weekdayFormat.format(date).replace(".", ""), count: counts.get(key) ?? 0 };
  });
}

export type Tab = "all" | "online" | "madagascar";
export type Sort = "deadline" | "start" | "recent";
export type Filters = {
  tab: Tab;
  openOnly: boolean;
  showEnded: boolean;
  theme: string;
  source: string;
  query: string;
  sort: Sort;
};

export const DEFAULT_FILTERS: Filters = {
  tab: "all",
  openOnly: false,
  showEnded: false,
  theme: "",
  source: "",
  query: "",
  sort: "deadline",
};

/** Minuscules sans accents, pour une recherche tolérante. */
const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Compare deux dates optionnelles : les dates absentes vont à la fin. */
function byDate(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return Date.parse(a) - Date.parse(b);
}

/** Applique onglet, filtres et tri. */
export function applyFilters(hackathons: Hackathon[], f: Filters, now: Date): Hackathon[] {
  const query = normalize(f.query.trim());
  const result = hackathons.filter(
    (h) =>
      (f.tab !== "online" || h.online) &&
      (f.tab !== "madagascar" || isMadagascar(h)) &&
      (f.showEnded || !isEnded(h, now)) &&
      (!f.openOnly || isRegistrationOpen(h, now)) &&
      (!f.theme || h.themes.includes(f.theme)) &&
      (!f.source || h.source === f.source) &&
      (!query || normalize(h.name).includes(query)),
  );
  return result.sort((a, b) => {
    if (f.sort === "recent") return Date.parse(b.found_at) - Date.parse(a.found_at);
    if (f.sort === "start") return byDate(a.start_date, b.start_date);
    // Date limite la plus proche : les dates limites déjà passées vont après celles à venir.
    const aPast = a.registration_deadline !== null && Date.parse(a.registration_deadline) < now.getTime();
    const bPast = b.registration_deadline !== null && Date.parse(b.registration_deadline) < now.getTime();
    if (aPast !== bPast) return aPast ? 1 : -1;
    return byDate(a.registration_deadline, b.registration_deadline);
  });
}

/** Valeurs distinctes triées (pour les listes de thèmes et de sources). */
export const uniqueSorted = (values: string[]) =>
  [...new Set(values)].sort((a, b) => a.localeCompare(b, "fr"));
