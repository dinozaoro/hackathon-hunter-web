import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  applyFilters,
  countdownLabel,
  foundPerDay,
  formatDate,
  isEnded,
  isNew,
  isUrgent,
  summarize,
} from "@/lib/hackathons";
import type { Hackathon } from "@/lib/schemas";

// 15 déc. 2026, 12:00 à Madagascar (UTC+3).
const NOW = new Date("2026-12-15T09:00:00Z");

const make = (over: Partial<Hackathon>): Hackathon => ({
  id: "x",
  name: "Hack",
  url: "https://example.com",
  source: "devpost",
  online: true,
  city: null,
  country: null,
  start_date: null,
  end_date: null,
  registration_deadline: null,
  themes: [],
  prize: null,
  found_at: "2026-12-01T00:00:00Z",
  needs_review: false,
  ...over,
});

describe("dates en heure de Madagascar", () => {
  it("formate en français dans le fuseau Indian/Antananarivo", () => {
    // 22:30 UTC le 31 = 01:30 le 1er janvier à Madagascar.
    expect(formatDate("2026-12-31T22:30:00Z")).toBe("1 janv. 2027");
  });

  it("compte les jours calendaires locaux", () => {
    expect(countdownLabel("2026-12-18T08:00:00Z", NOW)).toBe("J-3");
    expect(countdownLabel("2026-12-15T20:00:00Z", NOW)).toBe("Aujourd’hui");
    expect(countdownLabel("2026-12-14T20:00:00Z", NOW)).toBe("Clôturé");
  });
});

describe("statuts", () => {
  it("détecte terminé, nouveau et urgent", () => {
    expect(isEnded(make({ end_date: "2026-12-14T00:00:00Z" }), NOW)).toBe(true);
    expect(isEnded(make({ start_date: "2026-12-20T00:00:00Z" }), NOW)).toBe(false);
    expect(isNew(make({ found_at: "2026-12-13T10:00:00Z" }), NOW)).toBe(true);
    expect(isNew(make({ found_at: "2026-12-13T08:00:00Z" }), NOW)).toBe(false);
    expect(isUrgent(make({ registration_deadline: "2026-12-17T09:00:00Z" }), NOW)).toBe(true);
    expect(isUrgent(make({ registration_deadline: "2026-12-19T09:00:00Z" }), NOW)).toBe(false);
  });

  it("résume les compteurs du haut de page", () => {
    const list = [
      make({ found_at: "2026-12-15T00:00:00Z", registration_deadline: "2026-12-20T00:00:00Z" }),
      make({ registration_deadline: "2027-01-20T00:00:00Z" }),
      make({ end_date: "2026-12-01T00:00:00Z" }),
    ];
    expect(summarize(list, NOW)).toEqual({ active: 2, fresh: 1, deadlinesThisWeek: 1 });
  });

  it("compte les trouvailles des 7 derniers jours", () => {
    const days = foundPerDay([make({ found_at: "2026-12-15T05:00:00Z" }), make({ found_at: "2026-12-09T05:00:00Z" })], NOW);
    expect(days.map((d) => d.count)).toEqual([1, 0, 0, 0, 0, 0, 1]);
    expect(days.at(-1)?.key).toBe("2026-12-15");
  });
});

describe("filtres et tri", () => {
  const list = [
    make({ id: "a", name: "Énergie Hack", online: false, country: "Madagascar", registration_deadline: "2026-12-30T00:00:00Z", themes: ["Climat"] }),
    make({ id: "b", name: "AI Sprint", registration_deadline: "2026-12-16T00:00:00Z", source: "mlh" }),
    make({ id: "c", name: "Sans date", found_at: "2026-12-14T00:00:00Z" }),
    make({ id: "d", name: "Fini", end_date: "2026-12-01T00:00:00Z" }),
    make({ id: "e", name: "Inscriptions closes", registration_deadline: "2026-12-10T00:00:00Z", start_date: "2027-01-01T00:00:00Z" }),
  ];
  const ids = (over: Partial<typeof DEFAULT_FILTERS>) =>
    applyFilters(list, { ...DEFAULT_FILTERS, ...over }, NOW).map((h) => h.id);

  it("trie par date limite la plus proche, passées puis inconnues à la fin, terminés masqués", () => {
    expect(ids({})).toEqual(["b", "a", "c", "e"]);
  });

  it("applique onglets, recherche sans accents et filtres", () => {
    expect(ids({ tab: "madagascar" })).toEqual(["a"]);
    expect(ids({ tab: "online" })).toEqual(["b", "c", "e"]);
    expect(ids({ query: "energie" })).toEqual(["a"]);
    expect(ids({ openOnly: true })).toEqual(["b", "a", "c"]);
    expect(ids({ theme: "Climat" })).toEqual(["a"]);
    expect(ids({ source: "mlh" })).toEqual(["b"]);
    expect(ids({ showEnded: true })).toContain("d");
    expect(ids({ sort: "recent" })[0]).toBe("c");
  });
});
