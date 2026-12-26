// Chargement des données, côté serveur uniquement.
// Le navigateur ne contacte jamais GitHub : il passe par nos pages et routes API.
import "server-only";
import { cacheLife } from "next/cache";
import type { z } from "zod";
import hackathonsFixture from "@/fixtures/hackathons.json";
import statusFixture from "@/fixtures/status.json";
import {
  hackathonsFileSchema,
  parseDataFile,
  statusFileSchema,
  type HackathonsFile,
  type LoadResult,
  type StatusFile,
} from "@/lib/schemas";

const HACKATHONS_PATH = "data/hackathons.json";
const STATUS_PATH = "data/status.json";

/**
 * Lit un fichier du repo hackathon-hunter via l'API GitHub (contents), mis en cache 10 minutes.
 * On renvoie l'erreur au lieu de la lever : Next.js masque les messages d'erreur
 * levés dans un cache en production. Une erreur n'est gardée qu'une minute.
 */
async function fetchFromGitHub(path: string): Promise<LoadResult<unknown>> {
  "use cache";
  const result = await requestGitHub(path);
  if (result.ok) cacheLife({ stale: 300, revalidate: 600, expire: 3600 });
  else cacheLife({ stale: 30, revalidate: 60, expire: 120 });
  return result;
}

async function requestGitHub(path: string): Promise<LoadResult<unknown>> {
  const repo = process.env.GH_DATA_REPO;
  const token = process.env.GH_TOKEN;
  if (!repo || !token) return { ok: false, error: "GH_DATA_REPO ou GH_TOKEN n'est pas configuré." };
  const branch = process.env.GH_DATA_BRANCH || "main";

  try {
    const response = await fetch(
      `https://api.github.com/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`,
      {
        headers: {
          Accept: "application/vnd.github.raw+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
        },
      },
    );
    if (response.status === 404) {
      return { ok: false, error: `Le fichier ${path} est introuvable dans le dépôt.` };
    }
    if (response.status === 401 || response.status === 403) {
      return { ok: false, error: "GitHub refuse l'accès : vérifiez GH_TOKEN et GH_DATA_REPO." };
    }
    if (!response.ok) return { ok: false, error: `GitHub a répondu ${response.status} pour ${path}.` };
    const text = await response.text();
    try {
      return { ok: true, data: JSON.parse(text) };
    } catch {
      return { ok: false, error: `Le fichier ${path} n'est pas un JSON valide.` };
    }
  } catch (error) {
    console.error(`Lecture de ${path} sur GitHub impossible :`, error);
    return { ok: false, error: "Impossible de joindre GitHub pour le moment." };
  }
}

/** Charge un fichier (fixture locale ou GitHub) et le valide. */
async function load<T>(path: string, fixture: unknown, schema: z.ZodType<T>): Promise<LoadResult<T>> {
  if (process.env.USE_FIXTURES === "true") return parseDataFile(fixture, schema, path);
  const raw = await fetchFromGitHub(path);
  return raw.ok ? parseDataFile(raw.data, schema, path) : raw;
}

export function loadHackathons(): Promise<LoadResult<HackathonsFile>> {
  return load(HACKATHONS_PATH, hackathonsFixture, hackathonsFileSchema);
}

export function loadStatus(): Promise<LoadResult<StatusFile>> {
  return load(STATUS_PATH, statusFixture, statusFileSchema);
}
