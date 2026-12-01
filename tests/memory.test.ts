import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "@/lib/db/client";
import {
  createFact,
  deleteFact,
  factHistory,
  memoryStats,
  searchFacts,
  updateFact,
  coreFacts,
} from "@/lib/memory/repo";
import { listDecisions, recordDecision } from "@/lib/memory/decisions";
import { closeDb, resetDb } from "./db";

beforeEach(resetDb);
afterAll(closeDb);

const base = { source: "test", sourceType: "user" as const };

describe("mémoire", () => {
  it("enregistre un fait et sa première version", async () => {
    const f = await createFact({ ...base, content: "Le masque en soie coûte 6,20 $ chez le fournisseur.", category: "business", project: "CELYNE", status: "confirmed" }, "hamza");
    expect(f.project).toBe("celyne");
    expect(f.version).toBe(1);
    const history = await factHistory(f.id);
    expect(history).toHaveLength(1);
    expect(history[0].change_reason).toBe("création");
  });

  it("garde l'ancienne version lors d'une correction", async () => {
    const f = await createFact({ ...base, content: "Prix de vente du masque : 29 €", category: "business", status: "hypothesis" }, "jarvis");
    const updated = await updateFact(f.id, { content: "Prix de vente du masque : 35 €", status: "confirmed" }, "hamza", "Nouveau prix");
    expect(updated?.version).toBe(2);
    expect(updated?.status).toBe("confirmed");
    const history = await factHistory(f.id);
    expect(history.map((h) => h.content)).toEqual(["Prix de vente du masque : 35 €", "Prix de vente du masque : 29 €"]);
  });

  it("retrouve un fait par mots-clés en français, et par nom propre", async () => {
    await createFact({ ...base, content: "Ismaïl Bekkali est l'associé de Hamza sur CÉLYNE.", category: "relationship", project: "celyne", status: "confirmed" }, "hamza");
    await createFact({ ...base, content: "Hamza préfère des rapports courts le matin.", category: "preference", status: "confirmed" }, "hamza");
    const byWords = await searchFacts({ query: "rapport du matin" });
    expect(byWords[0].content).toContain("rapports courts");
    const byName = await searchFacts({ query: "Bekkali" });
    expect(byName).toHaveLength(1);
    const byProject = await searchFacts({ project: "celyne" });
    expect(byProject).toHaveLength(1);
  });

  it("cache les faits obsolètes sauf demande explicite", async () => {
    const f = await createFact({ ...base, content: "Ancien fournisseur : Soie Lyon", category: "business", status: "confirmed" }, "hamza");
    await updateFact(f.id, { status: "obsolete" }, "hamza", "Fournisseur changé");
    expect(await searchFacts({ query: "fournisseur" })).toHaveLength(0);
    expect(await searchFacts({ query: "fournisseur", includeObsolete: true })).toHaveLength(1);
  });

  it("supprime définitivement un fait et son historique, en le notant au journal", async () => {
    const f = await createFact({ ...base, content: "Information à oublier", category: "other", status: "confirmed" }, "hamza");
    expect(await deleteFact(f.id, "hamza", "demande")).toBe(true);
    expect(await factHistory(f.id)).toHaveLength(0);
    const [log] = await sql()`select action, details from action_log where target = ${f.id} and action = 'memory.delete'`;
    expect(log.action).toBe("memory.delete");
    expect(JSON.stringify(log.details)).not.toContain("Information à oublier");
  });

  it("refuse une catégorie inconnue ou un fait vide", async () => {
    // @ts-expect-error catégorie volontairement invalide
    await expect(createFact({ ...base, content: "x", category: "nope", status: "confirmed" }, "hamza")).rejects.toThrow();
    await expect(createFact({ ...base, content: "   ", category: "other", status: "confirmed" }, "hamza")).rejects.toThrow();
  });

  it("calcule les statistiques et le socle de faits", async () => {
    await createFact({ ...base, content: "Je m'appelle Hamza Ezzaher.", category: "identity", status: "confirmed" }, "hamza");
    await createFact({ ...base, content: "Hypothèse quelconque", category: "business", status: "hypothesis" }, "jarvis");
    expect(await memoryStats()).toEqual({ total: 2, confirmed: 1, hypothesis: 1, obsolete: 0 });
    const core = await coreFacts();
    expect(core.map((f) => f.category)).toEqual(["identity"]);
  });
});

describe("décisions", () => {
  it("enregistre et liste les décisions par projet", async () => {
    await recordDecision({ title: "Lancer les taies d'oreiller", description: "Ajout au catalogue en janvier", project: "celyne", participants: ["Hamza", "Ismaïl"], source: "test" }, "hamza");
    await recordDecision({ title: "Autre sujet", description: "x", project: "perso", source: "test" }, "hamza");
    const celyne = await listDecisions({ project: "CELYNE" });
    expect(celyne).toHaveLength(1);
    expect(celyne[0].participants).toEqual(["Hamza", "Ismaïl"]);
  });
});
