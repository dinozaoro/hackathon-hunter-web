import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it } from "vitest";
import { createSessionToken, verifyCredentials, verifySessionToken, SESSION_COOKIE } from "@/lib/auth";
import { recordFailure, resetFailures, retryAfterSeconds } from "@/lib/rate-limit";
import { proxy } from "@/proxy";

const SECRET = "test-secret-qui-fait-au-moins-32-caracteres"; // gitleaks:allow (clé factice de test)

beforeAll(() => {
  process.env.ALLOWED_EMAILS = "alice@example.com, Bob@Example.com";
  process.env.PASSWORD_HASH = bcrypt.hashSync("bon-mot-de-passe", 4);
  process.env.JWT_SECRET = SECRET;
});

describe("vérification du mot de passe", () => {
  it("accepte un email autorisé (casse ignorée) avec le bon mot de passe", async () => {
    expect(await verifyCredentials("BOB@example.com", "bon-mot-de-passe")).toBe(true);
    expect(await verifyCredentials(" alice@example.com ", "bon-mot-de-passe")).toBe(true);
  });

  it("refuse un mauvais mot de passe ou un email inconnu", async () => {
    expect(await verifyCredentials("alice@example.com", "faux")).toBe(false);
    expect(await verifyCredentials("eve@example.com", "bon-mot-de-passe")).toBe(false);
  });
});

describe("JWT de session", () => {
  it("crée un jeton valide qui contient l'email dans sub", async () => {
    const token = await createSessionToken("Alice@Example.com");
    expect(await verifySessionToken(token)).toBe("alice@example.com");
  });

  it("refuse un jeton absent, falsifié ou signé avec une autre clé", async () => {
    const token = await createSessionToken("alice@example.com");
    expect(await verifySessionToken(undefined)).toBeNull();
    expect(await verifySessionToken(token.slice(0, -2) + "xx")).toBeNull();
    const forged = await new SignJWT({ sub: "alice@example.com" })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode("une-autre-cle-secrete-de-32-caracteres!!"));
    expect(await verifySessionToken(forged)).toBeNull();
  });

  it("refuse un jeton expiré", async () => {
    const expired = await new SignJWT({ sub: "alice@example.com" })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(SECRET));
    expect(await verifySessionToken(expired)).toBeNull();
  });
});

describe("proxy : contrôle d'accès", () => {
  const request = (path: string, cookie?: string) =>
    new NextRequest(`http://localhost${path}`, {
      headers: cookie ? { cookie: `${SESSION_COOKIE}=${cookie}` } : {},
    });

  it("redirige une page vers /login sans cookie valide", async () => {
    for (const cookie of [undefined, "pas-un-jwt"]) {
      const res = await proxy(request("/", cookie));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost/login");
    }
  });

  it("répond 401 sur l'API sans cookie valide", async () => {
    const res = await proxy(request("/api/hackathons"));
    expect(res.status).toBe(401);
  });

  it("laisse passer /login, /api/auth/login et une session valide", async () => {
    expect((await proxy(request("/login"))).headers.get("x-middleware-next")).toBe("1");
    expect((await proxy(request("/api/auth/login"))).headers.get("x-middleware-next")).toBe("1");
    const token = await createSessionToken("alice@example.com");
    expect((await proxy(request("/api/status", token))).headers.get("x-middleware-next")).toBe("1");
  });
});

describe("limitation des tentatives", () => {
  it("bloque après 5 échecs en 15 minutes puis libère", () => {
    const now = 1_000_000;
    for (let i = 0; i < 4; i++) recordFailure("1.2.3.4", now);
    expect(retryAfterSeconds("1.2.3.4", now)).toBe(0);
    recordFailure("1.2.3.4", now);
    expect(retryAfterSeconds("1.2.3.4", now)).toBe(15 * 60);
    expect(retryAfterSeconds("1.2.3.4", now + 15 * 60 * 1000)).toBe(0);
    resetFailures("1.2.3.4");
  });
});

describe("POST /api/auth/login", async () => {
  const { POST } = await import("@/app/api/auth/login/route");
  const login = (body: unknown, ip: string) =>
    POST(
      new NextRequest("http://localhost/api/auth/login", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "x-forwarded-for": ip },
      }),
    );

  it("renvoie le même message générique quel que soit le champ faux", async () => {
    const badEmail = await login({ email: "eve@example.com", password: "bon-mot-de-passe" }, "10.0.0.1");
    const badPassword = await login({ email: "alice@example.com", password: "faux" }, "10.0.0.1");
    expect(badEmail.status).toBe(401);
    expect(await badEmail.json()).toEqual(await badPassword.json());
  });

  it("pose un cookie httpOnly/Secure/SameSite=Strict sans renvoyer le JWT", async () => {
    const res = await login({ email: "alice@example.com", password: "bon-mot-de-passe" }, "10.0.0.2");
    expect(res.status).toBe(200);
    const cookie = res.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\//);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("répond 429 après 5 échecs pour une même IP", async () => {
    for (let i = 0; i < 5; i++) await login({ email: "x@example.com", password: "x" }, "10.0.0.3");
    expect((await login({ email: "alice@example.com", password: "bon-mot-de-passe" }, "10.0.0.3")).status).toBe(429);
  });
});
