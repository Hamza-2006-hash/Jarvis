import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// Faux client Claude : aucun appel réel (et donc aucun coût) pendant les tests.
const create = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create };
  },
}));

import { sql } from "@/lib/db/client";
import { chat } from "@/lib/brain/chat";
import { costUsd } from "@/lib/brain/pricing";
import { recordUsage, spentThisMonthUsd } from "@/lib/brain/usage";
import { runTool } from "@/lib/brain/tools";
import { searchFacts } from "@/lib/memory/repo";
import { listTasks } from "@/lib/tasks/repo";
import { closeDb, resetDb } from "./db";

beforeEach(async () => {
  await resetDb();
  create.mockReset();
  process.env.ANTHROPIC_API_KEY = "test-key";
  delete process.env.JARVIS_MONTHLY_BUDGET_USD;
});
afterAll(closeDb);

const usage = { input_tokens: 2000, output_tokens: 100 };

describe("coût des réponses", () => {
  it("calcule le prix de Haiku 5.5", () => {
    // 2000 × 0,10 $ + 100 × 0,50 $ par million de tokens
    expect(costUsd("claude-haiku-5-5", usage)).toBeCloseTo(0.00025, 8);
  });

  it("compte un modèle inconnu au prix le plus cher, par prudence", () => {
    expect(costUsd("modele-inconnu", usage)).toBeGreaterThan(costUsd("claude-opus-5-5", usage));
  });

  it("additionne les dépenses du mois", async () => {
    await recordUsage({ model: "claude-haiku-5-5", costUsd: 0.5, inputTokens: 1, outputTokens: 1 });
    await recordUsage({ model: "claude-haiku-5-5", costUsd: 0.25, inputTokens: 1, outputTokens: 1 });
    // Une dépense du mois dernier ne compte pas.
    await sql()`insert into action_log (actor, action, details, at)
                values ('system', 'ai.usage', '{"cost_usd": 9}', now() - interval '40 days')`;
    expect(await spentThisMonthUsd()).toBeCloseTo(0.75, 6);
  });
});

describe("conversation avec JARVIS", () => {
  it("dit clairement qu'il manque la clé, sans appeler l'API", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const r = await chat([{ role: "user", content: "Bonjour" }]);
    expect(r).toMatchObject({ ok: false, reason: "not_configured" });
    expect(create).not.toHaveBeenCalled();
  });

  it("refuse de répondre quand le plafond du mois est atteint", async () => {
    process.env.JARVIS_MONTHLY_BUDGET_USD = "1";
    await recordUsage({ model: "claude-haiku-5-5", costUsd: 1.2, inputTokens: 1, outputTokens: 1 });
    const r = await chat([{ role: "user", content: "Bonjour" }]);
    expect(r).toMatchObject({ ok: false, reason: "budget_reached" });
    expect(create).not.toHaveBeenCalled();
  });

  it("utilise un outil, puis répond, et compte chaque appel", async () => {
    create
      .mockResolvedValueOnce({
        stop_reason: "tool_use",
        usage,
        content: [
          {
            type: "tool_use",
            id: "t1",
            name: "add_task",
            input: { title: "Appeler le fournisseur de soie", priority: 2 },
          },
        ],
      })
      .mockResolvedValueOnce({
        stop_reason: "end_turn",
        usage,
        content: [{ type: "text", text: "C'est noté, la tâche est ajoutée." }],
      });

    const r = await chat([{ role: "user", content: "Ajoute : appeler le fournisseur de soie" }]);
    expect(r).toMatchObject({ ok: true, reply: "C'est noté, la tâche est ajoutée." });
    expect(create).toHaveBeenCalledTimes(2);
    expect(create.mock.calls[0][0].model).toBe("claude-haiku-5-5");

    const tasks = await listTasks();
    expect(tasks.map((t) => [t.title, t.created_by])).toEqual([["Appeler le fournisseur de soie", "jarvis"]]);
    expect(await spentThisMonthUsd()).toBeCloseTo(0.0005, 8);
  });
});

describe("outils de JARVIS", () => {
  it("retient un fait et le retrouve", async () => {
    await runTool("remember", { content: "Hamza préfère les réponses courtes.", category: "preference", status: "confirmed" });
    const facts = await searchFacts({ query: "réponses courtes" });
    expect(facts).toHaveLength(1);
    expect(facts[0].source_type).toBe("jarvis");
    expect(await runTool("search_memory", { query: "courtes" })).toContain("réponses courtes");
  });

  it("refuse des données invalides ou un outil inconnu", async () => {
    await expect(runTool("remember", { content: "", category: "preference", status: "confirmed" })).rejects.toThrow();
    await expect(runTool("set_task_status", { id: "pas-un-id", status: "done" })).rejects.toThrow();
    await expect(runTool("send_email", {})).rejects.toThrow("Outil inconnu");
  });
});
