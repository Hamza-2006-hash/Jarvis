import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSessionToken, isValidSessionToken } from "@/lib/auth/session";

describe("mot de passe", () => {
  it("vérifie le bon mot de passe et refuse le mauvais", async () => {
    const hash = await hashPassword("un-mot-de-passe-solide");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(await verifyPassword("un-mot-de-passe-solide", hash)).toBe(true);
    expect(await verifyPassword("un-autre-mot-de-passe", hash)).toBe(false);
  });

  it("refuse un mot de passe trop court", async () => {
    await expect(hashPassword("court")).rejects.toThrow(/12 caractères/);
  });

  it("refuse une empreinte mal formée", async () => {
    expect(await verifyPassword("x", "n-importe-quoi")).toBe(false);
  });
});

describe("session", () => {
  it("accepte un jeton signé et refuse un jeton modifié ou absent", async () => {
    const token = await createSessionToken();
    expect(await isValidSessionToken(token)).toBe(true);
    expect(await isValidSessionToken(token.slice(0, -2) + "xx")).toBe(false);
    expect(await isValidSessionToken(undefined)).toBe(false);
  });
});

describe("première configuration", () => {
  it("calcule une empreinte valide tant que JARVIS n'est pas configuré, puis se désactive", async () => {
    const { POST } = await import("@/app/api/auth/setup/route");
    const { verifyPassword } = await import("@/lib/auth/password");
    const call = (password: string) =>
      POST(new Request("http://x/api/auth/setup", { method: "POST", body: JSON.stringify({ password }), headers: { "Content-Type": "application/json" } }));
    const saved = process.env.JARVIS_PASSWORD_HASH;
    delete process.env.JARVIS_PASSWORD_HASH;
    try {
      expect((await call("court")).status).toBe(400);
      const res = await call("un-mot-de-passe-solide");
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(await verifyPassword("un-mot-de-passe-solide", data.passwordHash)).toBe(true);
      expect(data.sessionSecret).toHaveLength(64);
      process.env.JARVIS_PASSWORD_HASH = data.passwordHash;
      expect((await call("un-mot-de-passe-solide")).status).toBe(403);
    } finally {
      if (saved === undefined) delete process.env.JARVIS_PASSWORD_HASH;
      else process.env.JARVIS_PASSWORD_HASH = saved;
    }
  });
});

describe("adresse de la base", () => {
  it("refuse une adresse mal collée sans jamais répéter son contenu", async () => {
    const { checkDatabaseUrl } = await import("@/lib/db/client");
    const secret = "motdepasse-secret";
    const bad = [
      `Connect to your project\npostgresql://postgres.abc:${secret}@aws-0-eu.pooler.supabase.com:6543/postgres`,
      `postgresql://postgres.abc:[${secret}]@aws-0-eu.pooler.supabase.com:6543/postgres`,
      "postgresql://postgres.abc:[YOUR-PASSWORD]@aws-0-eu.pooler.supabase.com:6543/postgres",
      `https://example.com/${secret}`,
    ];
    for (const url of bad) {
      let message = "";
      try {
        checkDatabaseUrl(url);
      } catch (err) {
        message = (err as Error).message;
      }
      expect(message).toMatch(/DATABASE_URL/);
      expect(message).not.toContain(secret);
    }
    expect(() => checkDatabaseUrl(`postgresql://postgres.abc:${secret}@aws-0-eu.pooler.supabase.com:6543/postgres`)).not.toThrow();
  });
});
