import { describe, expect, it } from "vitest";
import hackathons from "@/fixtures/hackathons.json";
import status from "@/fixtures/status.json";
import { hackathonsFileSchema, parseDataFile, statusFileSchema } from "@/lib/schemas";

describe("validation des fichiers de données", () => {
  it("accepte les fixtures", () => {
    expect(parseDataFile(hackathons, hackathonsFileSchema, "data/hackathons.json").ok).toBe(true);
    expect(parseDataFile(status, statusFileSchema, "data/status.json").ok).toBe(true);
  });

  it("produit un message clair pour un fichier mal formé", () => {
    const broken = { ...hackathons, hackathons: [{ ...hackathons.hackathons[0], online: "oui" }] };
    const result = parseDataFile(broken, hackathonsFileSchema, "data/hackathons.json");
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.error).toContain("data/hackathons.json est mal formé (champ hackathons.0.online)");
  });

  it("refuse une URL qui n'est pas http(s)", () => {
    const broken = { ...hackathons, hackathons: [{ ...hackathons.hackathons[0], url: "javascript:alert(1)" }] };
    expect(parseDataFile(broken, hackathonsFileSchema, "data/hackathons.json").ok).toBe(false);
  });
});
