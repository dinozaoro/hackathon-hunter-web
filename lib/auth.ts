// Outils d'authentification : vérification des identifiants et du JWT de session.
// Ce fichier n'est importé que côté serveur (routes API, proxy) : les secrets
// ne partent jamais vers le navigateur.
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

/** Nom du cookie qui contient le JWT de session. */
export const SESSION_COOKIE = "hh_session";
/** Durée de validité de la session : 7 jours, en secondes. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

/** Lit une variable d'environnement obligatoire, ou lève une erreur claire. */
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variable d'environnement manquante : ${name}`);
  return value;
}

/** Clé de signature du JWT, encodée en octets comme l'attend `jose`. */
function getSecretKey(): Uint8Array {
  const secret = requireEnv("JWT_SECRET");
  if (secret.length < 32) {
    throw new Error("JWT_SECRET doit contenir au moins 32 caractères");
  }
  return new TextEncoder().encode(secret);
}

/** Liste des emails autorisés, en minuscules et sans espaces. */
function getAllowedEmails(): string[] {
  return requireEnv("ALLOWED_EMAILS")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Vérifie l'email et le mot de passe.
 * Le mot de passe est toujours comparé, même si l'email est inconnu :
 * le temps de réponse ne révèle donc pas quels emails sont autorisés.
 */
export async function verifyCredentials(email: string, password: string): Promise<boolean> {
  const emailOk = getAllowedEmails().includes(email.trim().toLowerCase());
  const passwordOk = await bcrypt.compare(password, requireEnv("PASSWORD_HASH"));
  return emailOk && passwordOk;
}

/** Crée un JWT signé (HS256) valable 7 jours, avec l'email dans `sub`. */
export async function createSessionToken(email: string): Promise<string> {
  return new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(email.trim().toLowerCase())
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecretKey());
}

/** Renvoie l'email contenu dans un JWT valide, ou `null` (absent, expiré, falsifié). */
export async function verifySessionToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

/**
 * Vérification en profondeur pour les routes et pages serveur :
 * le proxy filtre déjà les requêtes, mais on ne s'appuie pas uniquement sur lui.
 */
export async function isAuthenticated(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return (await verifySessionToken(token)) !== null;
}
