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
