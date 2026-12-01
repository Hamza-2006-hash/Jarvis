/**
 * Choix des modèles d'IA selon la tâche (validé par Hamza : modèles moins
 * chers pour les tâches simples).
 *
 * - core   : JARVIS lui-même, conversation et synthèse      → Claude Opus 5.5
 * - agent  : agents spécialisés (phase 2)                   → Claude Sonnet 5.5
 * - simple : titres, tri, extraction                         → Claude Haiku 5.5
 */
export const MODELS = {
  core: "claude-opus-5-5",
  agent: "claude-sonnet-5-5",
  simple: "claude-haiku-5-5",
} as const;

export type ModelRole = keyof typeof MODELS;

/** Tarifs publics en dollars par million de jetons (novembre 2026). */
const PRICING: Record<string, { input: number; output: number; cacheRead: number; cacheWrite: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

export interface TokenUsage {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

/** Coût en dollars d'un appel. Un modèle inconnu est compté au tarif Opus par prudence. */
export function costUsd(model: string, u: TokenUsage): number {
  const p = PRICING[model] ?? PRICING["claude-opus-5-5"];
  return (u.input * p.input + u.output * p.output + u.cacheRead * p.cacheRead + u.cacheWrite * p.cacheWrite) / 1_000_000;
}
