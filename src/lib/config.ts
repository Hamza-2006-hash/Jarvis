/** Réglages généraux de JARVIS, lus depuis les variables d'environnement. */

export function ownerTimeZone(): string {
  return process.env.JARVIS_TIMEZONE || "Africa/Casablanca";
}

export function ownerName(): string {
  return process.env.JARVIS_OWNER_NAME || "Hamza";
}

/** Date et heure actuelles écrites en français, dans le fuseau de Hamza. */
export function nowInWords(now = new Date()): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: ownerTimeZone(),
    dateStyle: "full",
    timeStyle: "short",
  }).format(now);
}

/** Date du jour (AAAA-MM-JJ) dans le fuseau de Hamza. */
export function todayIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ownerTimeZone() }).format(now);
}
