// Schémas zod des fichiers produits par le repo `hackathon-hunter`.
// Ils valident les données avant tout affichage.
import { z } from "zod";

const isoDate = z.iso.datetime({ offset: true });

export const hackathonSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.url({ protocol: /^https?$/ }),
  source: z.string(),
  online: z.boolean(),
  city: z.string().nullable(),
  country: z.string().nullable(),
  start_date: isoDate.nullable(),
  end_date: isoDate.nullable(),
  registration_deadline: isoDate.nullable(),
  themes: z.array(z.string()),
  prize: z.string().nullable(),
  found_at: isoDate,
  needs_review: z.boolean(),
});

export const hackathonsFileSchema = z.object({
  updated_at: isoDate,
  hackathons: z.array(hackathonSchema),
});

export const statusFileSchema = z.object({
  last_run: isoDate,
  duration_seconds: z.number().nonnegative(),
  sources: z.record(
    z.string(),
    z.object({ ok: z.boolean(), count: z.number().int().nonnegative(), error: z.string().nullable() }),
  ),
  errors: z.array(z.string()),
});

export type Hackathon = z.infer<typeof hackathonSchema>;
export type HackathonsFile = z.infer<typeof hackathonsFileSchema>;
export type StatusFile = z.infer<typeof statusFileSchema>;

/** Résultat d'un chargement : les données, ou un message d'erreur lisible. */
export type LoadResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Valide un contenu JSON déjà décodé et produit un message clair en cas de problème. */
export function parseDataFile<T>(raw: unknown, schema: z.ZodType<T>, path: string): LoadResult<T> {
  const result = schema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  const issue = result.error.issues[0];
  const where = issue.path.length ? ` (champ ${issue.path.join(".")})` : "";
  return { ok: false, error: `Le fichier ${path} est mal formé${where} : ${issue.message}` };
}
