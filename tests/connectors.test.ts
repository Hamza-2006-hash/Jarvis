import { describe, expect, it } from "vitest";
import { computeStatus, type ConnectorState } from "@/lib/connectors/compute";
import { CONNECTORS, getConnector } from "@/lib/connectors/registry";

const now = new Date("2026-12-01T12:00:00Z");
const gmail = getConnector("gmail")!;
const shopify = getConnector("shopify")!;

function state(partial: Partial<ConnectorState>): ConnectorState {
  return {
    connector_id: "x",
    has_credentials: false,
    connected_at: null,
    expires_at: null,
    last_sync_at: null,
    last_error: null,
    last_error_at: null,
    test_mode: false,
    ...partial,
  };
}

describe("statut des connecteurs", () => {
  it("chaque connecteur a un identifiant unique et des étapes de connexion", () => {
    const ids = CONNECTORS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of CONNECTORS) expect(c.setupSteps.length).toBeGreaterThan(0);
  });

  it("non configuré quand rien n'existe", () => {
    expect(computeStatus(gmail, null, ["GOOGLE_CLIENT_ID"], now)).toBe("not_configured");
    expect(computeStatus(shopify, null, [], now)).toBe("not_configured");
  });

  it("prêt à connecter quand l'application OAuth est configurée", () => {
    expect(computeStatus(gmail, null, [], now)).toBe("ready");
  });

  it("connecté, expiré ou en erreur selon l'état enregistré", () => {
    const connected = state({ has_credentials: true, connected_at: new Date("2026-11-30T10:00:00Z") });
    expect(computeStatus(gmail, connected, [], now)).toBe("connected");
    expect(computeStatus(gmail, { ...connected, expires_at: new Date("2026-12-01T11:00:00Z") }, [], now)).toBe("expired");
    expect(
      computeStatus(gmail, { ...connected, last_error: "401", last_error_at: new Date("2026-12-01T09:00:00Z") }, [], now),
    ).toBe("error");
    // Une synchronisation réussie après l'erreur efface l'erreur.
    expect(
      computeStatus(
        gmail,
        { ...connected, last_error_at: new Date("2026-12-01T09:00:00Z"), last_sync_at: new Date("2026-12-01T10:00:00Z") },
        [],
        now,
      ),
    ).toBe("connected");
  });
});
