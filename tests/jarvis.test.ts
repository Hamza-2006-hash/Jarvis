import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { sql } from "@/lib/db/client";
import { runJarvisTurn, type JarvisEvent } from "@/lib/core/jarvis";
import { executeTool } from "@/lib/core/tools";
import { searchFacts } from "@/lib/memory/repo";
import { listTasks } from "@/lib/tasks/repo";
import { closeDb, resetDb } from "./db";

beforeEach(resetDb);
afterAll(closeDb);

/**
 * Faux client Anthropic : rejoue des réponses écrites à l'avance,
 * pour tester la boucle de JARVIS sans appeler l'API (et sans frais).
 */
function fakeClient(responses: Partial<Anthropic.Beta.BetaMessage>[]) {
  const requests: unknown[] = [];
  let i = 0;
  const client = {
    beta: {
      messages: {
        stream(params: unknown) {
          requests.push(structuredClone(params));
          const res = responses[i++];
          const handlers: ((d: string) => void)[] = [];
          return {
            on(event: string, fn: (d: string) => void) {
              if (event === "text") handlers.push(fn);
              return this;
            },
            async finalMessage() {
              for (const block of res.content ?? []) {
                if (block.type === "text") handlers.forEach((h) => h(block.text));
              }
              return {
                model: "claude-opus-5-5",
                usage: { input_tokens: 1000, output_tokens: 100, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
                ...res,
              };
            },
          };
        },
      },
    },
  } as unknown as Anthropic;
  return { client, requests };
}

describe("boucle de JARVIS Core", () => {
  it("utilise un outil puis répond, et diffuse le texte", async () => {
    const { client, requests } = fakeClient([
      {
        stop_reason: "tool_use",
        content: [
          {
            type: "tool_use",
            id: "toolu_1",
            name: "remember",
            input: { content: "CÉLYNE vend des masques en soie.", category: "business", project: "celyne", status: "confirmed", source: "Dit par Hamza" },
          } as Anthropic.Beta.BetaToolUseBlock,
        ],
      },
      {
        stop_reason: "end_turn",
        content: [{ type: "text", text: "C'est noté.", citations: null } as Anthropic.Beta.BetaTextBlock],
      },
    ]);
    const events: JarvisEvent[] = [];
    const result = await runJarvisTurn({
      history: [],
      userText: "Retiens que CÉLYNE vend des masques en soie.",
      onEvent: (e) => events.push(e),
      client,
    });

    expect(result.text).toBe("C'est noté.");
    expect(result.toolsUsed).toEqual(["remember"]);
    expect(events.some((e) => e.type === "tool" && e.name === "remember")).toBe(true);
    // Le fait est réellement en base.
    const facts = await searchFacts({ query: "masques" });
    expect(facts).toHaveLength(1);
    expect(facts[0].source_type).toBe("jarvis");
    // Le second appel contient bien le résultat de l'outil.
    expect(JSON.stringify(requests[1])).toContain("tool_result");
    // La partie fixe des consignes est mise en cache.
    expect(JSON.stringify(requests[0])).toContain("ephemeral");
    // La consommation est enregistrée pour le budget.
    const [usage] = await sql()`select count(*)::int as n from ai_usage`;
    expect(usage.n).toBe(2);
  });

  it("indique dans le contexte qu'aucun service n'est connecté", async () => {
    const { client, requests } = fakeClient([
      { stop_reason: "end_turn", content: [{ type: "text", text: "Aucune donnée Shopify.", citations: null } as Anthropic.Beta.BetaTextBlock] },
    ]);
    await runJarvisTurn({ history: [], userText: "Combien de ventes hier ?", onEvent: () => {}, client });
    expect(JSON.stringify(requests[0])).toContain("Aucun service externe n'est connecté");
  });
});

describe("outils", () => {
  it("refuse des paramètres invalides sans planter", async () => {
    const r = await executeTool("create_task", { title: "" });
    expect(r.isError).toBe(true);
    const unknown = await executeTool("send_money", {});
    expect(unknown.isError).toBe(true);
  });

  it("crée et termine une tâche", async () => {
    const created = await executeTool("create_task", { title: "Appeler le fournisseur", priority: 2, due_date: "2026-12-03", project: "celyne" });
    expect(created.isError).toBe(false);
    const id = JSON.parse(created.content).id;
    const done = await executeTool("update_task_status", { id, status: "done" });
    expect(done.isError).toBe(false);
    expect(await listTasks()).toHaveLength(0);
    expect(await listTasks({ includeDone: true })).toHaveLength(1);
  });
});
