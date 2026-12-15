import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
  verifyCredentials,
} from "@/lib/auth";
import { recordFailure, resetFailures, retryAfterSeconds } from "@/lib/rate-limit";

// Même message quel que soit le champ faux : on ne révèle rien.
const GENERIC_ERROR = "Email ou mot de passe incorrect";

const bodySchema = z.object({
  email: z.string().trim().max(254),
  password: z.string().max(200),
});

export async function POST(request: NextRequest) {
  // Sur Vercel, la première IP de x-forwarded-for est celle du client.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "inconnue";

  const wait = retryAfterSeconds(ip);
  if (wait > 0) {
    return NextResponse.json(
      { error: `Trop de tentatives. Réessayez dans ${Math.ceil(wait / 60)} minute(s).` },
      { status: 429, headers: { "Retry-After": String(wait) } },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !(await verifyCredentials(parsed.data.email, parsed.data.password))) {
    recordFailure(ip);
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  resetFailures(ip);
  // Le JWT va uniquement dans un cookie httpOnly : jamais dans le corps de la réponse.
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(parsed.data.email), {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}
