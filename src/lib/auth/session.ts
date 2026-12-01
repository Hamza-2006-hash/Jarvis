import { SignJWT, jwtVerify } from "jose";

/**
 * Session de connexion : un jeton signé, stocké dans un cookie que le
 * navigateur ne peut pas lire en JavaScript (httpOnly).
 * Ce fichier ne dépend que de « jose » pour fonctionner aussi dans le proxy.
 */
export const SESSION_COOKIE = "jarvis_session";
export const SESSION_DAYS = 30;

function secretKey(): Uint8Array {
  const secret = process.env.JARVIS_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JARVIS_SESSION_SECRET manquant ou trop court (32 caractères minimum).");
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(): Promise<string> {
  return new SignJWT({ sub: "hamza" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

export async function isValidSessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload.sub === "hamza";
  } catch {
    return false;
  }
}
