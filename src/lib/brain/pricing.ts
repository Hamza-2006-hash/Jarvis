/**
 * Prix de l'API Claude, en dollars par million de tokens (tarifs Anthropic, décembre 2026).
 * Sert à calculer ce que coûte chaque réponse de JARVIS et à respecter le plafond mensuel.
 * Un modèle inconnu est compté au prix le plus cher de la liste, par prudence.
 */
export interface ModelPrice {
  input: number;
  output: number;
}

export const PRICES: Record<string, ModelPrice> = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-opus-5-5": { input: 4, output: 20 },
};

const FALLBACK: ModelPrice = { input: 8, output: 40 };

export interface UsageLike {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
}

/** Coût en dollars d'un appel à l'API. */
export function costUsd(model: string, usage: UsageLike): number {
  const p = PRICES[model] ?? FALLBACK;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  return (
    (usage.input_tokens * p.input +
      cacheWrite * p.input * 1.25 +
      cacheRead * p.input * 0.1 +
      usage.output_tokens * p.output) /
    1_000_000
  );
}
