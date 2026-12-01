import "server-only";
import { sql } from "@/lib/db/client";
import { CONNECTORS, type ConnectorDefinition } from "./registry";
import { computeStatus, type ConnectorState, type ConnectorStatus } from "./compute";

export * from "./compute";

export interface ConnectorView {
  definition: ConnectorDefinition;
  status: ConnectorStatus;
  missingEnv: string[];
  lastSyncAt: Date | null;
  lastError: string | null;
  testMode: boolean;
}

/** L'état de chaque service, lu dans la base. Ne lève jamais d'erreur bloquante. */
export async function listConnectorViews(): Promise<ConnectorView[]> {
  let states: ConnectorState[] = [];
  try {
    states = await sql()<ConnectorState[]>`
      select connector_id, credentials_enc is not null as has_credentials, connected_at, expires_at,
             last_sync_at, last_error, last_error_at, test_mode
      from connector_state`;
  } catch (err) {
    console.error("[connecteurs] lecture impossible", err);
  }
  const byId = new Map(states.map((s) => [s.connector_id, s]));
  return CONNECTORS.map((definition) => {
    const state = byId.get(definition.id) ?? null;
    const missingEnv = definition.requiredEnv.filter((name) => !process.env[name]);
    return {
      definition,
      status: computeStatus(definition, state, missingEnv, new Date()),
      missingEnv,
      lastSyncAt: state?.last_sync_at ?? null,
      lastError: state?.last_error ?? null,
      testMode: state?.test_mode ?? false,
    };
  });
}
