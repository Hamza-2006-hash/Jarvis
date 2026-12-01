import type { ConnectorDefinition } from "./registry";

/**
 * Les états possibles d'un service :
 * - not_configured : le compte ou les réglages techniques n'existent pas encore
 * - ready          : tout est prêt, il reste à cliquer « Connecter »
 * - connected      : JARVIS lit réellement les données
 * - expired        : l'autorisation a expiré, il faut reconnecter
 * - error          : la dernière synchronisation a échoué
 */
export type ConnectorStatus = "not_configured" | "ready" | "connected" | "expired" | "error";

export const STATUS_LABELS: Record<ConnectorStatus, string> = {
  not_configured: "Non configuré",
  ready: "Prêt à connecter",
  connected: "Connecté",
  expired: "Connexion expirée",
  error: "Erreur",
};

export interface ConnectorState {
  connector_id: string;
  has_credentials: boolean;
  connected_at: Date | null;
  expires_at: Date | null;
  last_sync_at: Date | null;
  last_error: string | null;
  last_error_at: Date | null;
  test_mode: boolean;
}

export function computeStatus(
  def: ConnectorDefinition,
  state: ConnectorState | null,
  missingEnv: string[],
  now: Date,
): ConnectorStatus {
  if (state?.has_credentials) {
    if (state.expires_at && state.expires_at.getTime() <= now.getTime()) return "expired";
    const lastOk = Math.max(state.last_sync_at?.getTime() ?? 0, state.connected_at?.getTime() ?? 0);
    if (state.last_error_at && state.last_error_at.getTime() > lastOk) return "error";
    return "connected";
  }
  // Pas encore d'accès. Un service par clé API est « prêt » dès que son module existe ;
  // un service OAuth l'est quand ses identifiants d'application sont configurés.
  if (missingEnv.length > 0) return "not_configured";
  if (def.auth === "oauth") return "ready";
  return "not_configured";
}
