import { describe, expect, it } from "vitest";
import { isStale } from "@/components/stale-banner";

describe("bandeau d'alerte", () => {
  it("s'affiche au-delà de 26 heures sans exécution", () => {
    const now = new Date("2026-12-15T12:00:00Z");
    expect(isStale("2026-12-14T10:00:00Z", now)).toBe(false); // 26 h pile
    expect(isStale("2026-12-14T09:59:00Z", now)).toBe(true);
  });
});
