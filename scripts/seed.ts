/**
 * Premiers souvenirs de JARVIS, tirés du cahier des charges rédigé par Hamza
 * le 1er décembre 2026. Ce sont des faits confirmés, aucune donnée inventée.
 * Le script peut être relancé sans créer de doublons.
 *
 * Utilisation : npm run db:seed
 */
import postgres from "postgres";

const SOURCE = "Cahier des charges JARVIS rédigé par Hamza, 1er décembre 2026";

const FACTS: { content: string; category: string; project: string | null }[] = [
  { content: "Je m'appelle Hamza Ezzaher. Je suis le fondateur et dirigeant de mes projets entrepreneuriaux.", category: "identity", project: null },
  { content: "Mon associé sur le projet CÉLYNE est Ismaïl Bekkali.", category: "relationship", project: "celyne" },
  { content: "CÉLYNE est notre projet principal : une marque e-commerce spécialisée dans les produits en soie (masques de sommeil, taies d'oreiller, pyjamas, accessoires de sommeil, futurs produits complémentaires).", category: "business", project: "celyne" },
  { content: "CÉLYNE est une entreprise que Hamza et Ismaïl développent ensemble.", category: "business", project: "celyne" },
  { content: "Hamza possède une LLC américaine (détails à compléter).", category: "business", project: "llc" },
  { content: "Hamza veut que JARVIS lui parle avec élégance et respect, comme un majordome, en utilisant « mon maître » ou « chef » avec naturel, sans être théâtral ni répétitif.", category: "preference", project: null },
  { content: "Hamza veut des réponses concises quand la situation est simple, et détaillées quand elle est importante.", category: "preference", project: null },
  { content: "Hamza ne veut jamais de chiffres inventés : quand une information manque, JARVIS doit la lui demander.", category: "preference", project: null },
  { content: "Hamza ne veut aucun coût en plus de son forfait Claude Max pour faire fonctionner JARVIS : pas de clé API payante, services en version gratuite.", category: "finance", project: "jarvis" },
  { content: "Au 1er décembre 2026, les comptes professionnels (Gmail pro, Shopify, Meta Business Manager, LLC...) ne sont pas encore tous créés.", category: "business", project: null },
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manquant");
  const sql = postgres(url, { max: 1, prepare: false });
  let added = 0;
  try {
    for (const f of FACTS) {
      const [exists] = await sql`select 1 from memory_facts where content = ${f.content}`;
      if (exists) continue;
      await sql.begin(async (tx) => {
        const [row] = await tx`
          insert into memory_facts (content, category, project, status, source, source_type)
          values (${f.content}, ${f.category}, ${f.project}, 'confirmed', ${SOURCE}, 'import')
          returning id`;
        await tx`
          insert into memory_fact_versions (fact_id, version, content, category, project, status, source, changed_by, change_reason)
          values (${row.id}, 1, ${f.content}, ${f.category}, ${f.project}, 'confirmed', ${SOURCE}, 'system', 'import initial')`;
      });
      added++;
    }
    console.log(`✓ ${added} souvenir(s) ajouté(s), ${FACTS.length - added} déjà présent(s).`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
