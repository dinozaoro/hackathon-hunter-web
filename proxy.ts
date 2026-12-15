// Proxy (anciennement « middleware » avant Next.js 16) : s'exécute avant
// chaque page et route API pour vérifier le JWT de session.
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

// Seules routes accessibles sans être connecté.
const PUBLIC_PATHS = ["/login", "/api/auth/login"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  const email = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (email) return NextResponse.next();

  // Sans jeton valide : 401 pour l'API, redirection vers /login pour les pages.
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  // Tout sauf les fichiers statiques de Next.js et les images publiques (logo, favicon).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|logo.*\\.(?:png|svg)).*)"],
};
