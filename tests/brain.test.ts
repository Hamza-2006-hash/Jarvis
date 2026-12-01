import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { sql } from "@/lib/db/client";
import { factHistory, searchFacts } from "@/lib/memory/repo";
import { listTasks } from "@/lib/tasks/repo";
import { listDecisions } from "@/lib/memory/decisions";
import { latestBriefing } from "@/lib/briefings/repo";
import { listPending } from "@/lib/actions/pending";
import { homeSummary } from "@/lib/home/summary";
import { closeDb, resetDb } from "./db";

beforeEach(resetDb);
afterAll(closeDb);

/**
 * Les fonctions SQL que Claude (le cerveau de JARVIS) appelle par le connecteur Supabase.
 * On vérifie qu'elles écrivent proprement : historique des versions et journal des actions.
 */
describe("fonctions du cerveau (appelées par Claude)", () => {
  it("retient un fait, le corrige, et garde l'historique", async () => {
    const [{ id }] = await sql()`
      select jarvis_remember('Le masque en soie coûte 6,20 $.', 'business', 'confirmed', 'Dit par Hamza', 'CELYNE') as id`;
    const [{ v }] = await sql()`
      select jarvis_update_fact(${id}, 'Nouveau tarif fournisseur', p_content => 'Le masque en soie coûte 5,90 $.') as v`;
    expect(v).toBe(2);
    const facts = await searchFacts({ project: "celyne" });
    expect(facts).toHaveLength(1);
    expect(facts[0].content).toContain("5,90");
    expect(facts[0].source_type).toBe("jarvis");
    expect((await factHistory(id)).map((h) => h.content)).toEqual([
      "Le masque en soie coûte 5,90 $.",
      "Le masque en soie coûte 6,20 $.",
    ]);
    const log = await sql()`select action, actor from action_log order by id`;
    expect(log.map((l) => l.action)).toEqual(["memory.create", "memory.update"]);
    expect(log.every((l) => l.actor === "jarvis")).toBe(true);
  });

  it("refuse un fait vide, une catégorie inconnue ou un fait introuvable", async () => {
    await expect(sql()`select jarvis_remember('  ', 'business', 'confirmed', 'x')`).rejects.toThrow();
    await expect(sql()`select jarvis_remember('ok', 'nope', 'confirmed', 'x')`).rejects.toThrow();
    await expect(
      sql()`select jarvis_update_fact('00000000-0000-0000-0000-000000000000', 'x', p_status => 'obsolete')`,
    ).rejects.toThrow(/introuvable/);
  });

  it("crée et termine une tâche", async () => {
    const [{ id }] = await sql()`select jarvis_add_task('Appeler le fournisseur', 2::smallint, '2026-12-03', 'celyne') as id`;
    expect(await listTasks()).toHaveLength(1);
    await sql()`select jarvis_set_task_status(${id}, 'done')`;
    expect(await listTasks()).toHaveLength(0);
    const [done] = await listTasks({ includeDone: true });
    expect(done.created_by).toBe("jarvis");
  });

  it("note une décision, publie un rapport et demande une validation", async () => {
    await sql()`select jarvis_record_decision('Lancer les taies', 'Ajout en janvier', 'Conversation du 1er décembre',
                p_project => 'celyne', p_participants => array['Hamza', 'Ismaïl'])`;
    expect((await listDecisions({ project: "celyne" }))[0].participants).toEqual(["Hamza", "Ismaïl"]);

    await sql()`select jarvis_post_briefing('Rapport du 2 décembre', '- 3 tâches ouvertes', 'morning')`;
    const briefing = await latestBriefing();
    expect(briefing?.kind).toBe("morning");
    expect((await homeSummary()).briefing?.title).toBe("Rapport du 2 décembre");

    await sql()`select jarvis_request_approval('email.send', 'Envoyer la relance au fournisseur')`;
    const pending = await listPending();
    expect(pending).toHaveLength(1);
    expect(pending[0].requested_by).toBe("jarvis");
  });
});
