"use client";

export type OrbState = "idle" | "thinking" | "speaking" | "listening";

const LABELS: Record<OrbState, string> = {
  idle: "En veille",
  thinking: "Analyse en cours",
  speaking: "Réponse",
  listening: "À l'écoute",
};

/**
 * Le « noyau » de JARVIS : anneaux holographiques animés.
 * La vitesse et la lueur changent selon l'état (veille, réflexion, réponse).
 */
export function CoreOrb({ state = "idle", size = 260 }: { state?: OrbState; size?: number }) {
  const fast = state === "thinking";
  const active = state !== "idle";
  const speed = (base: number) => `${fast ? base / 3 : base}s`;

  return (
    <div className="flex flex-col items-center gap-4" role="img" aria-label={`JARVIS : ${LABELS[state]}`}>
      <div className="relative" style={{ width: size, height: size }}>
        {/* halo */}
        <div
          className="absolute inset-[18%] rounded-full blur-2xl transition-opacity duration-700"
          style={{
            background: "radial-gradient(circle, rgba(70,227,255,0.45), rgba(29,125,255,0.15) 55%, transparent 70%)",
            opacity: active ? 1 : 0.55,
          }}
        />
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id="orb-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#eafaff" />
              <stop offset="35%" stopColor="#46e3ff" />
              <stop offset="100%" stopColor="#1d7dff" stopOpacity="0.1" />
            </radialGradient>
          </defs>
          {/* anneau extérieur gradué */}
          <g style={{ transformOrigin: "100px 100px", animation: `spin-slow ${speed(60)} linear infinite` }}>
            <circle cx="100" cy="100" r="94" fill="none" stroke="rgba(70,227,255,0.18)" strokeWidth="0.6" />
            <circle
              cx="100" cy="100" r="94" fill="none" stroke="rgba(70,227,255,0.55)" strokeWidth="1.4"
              strokeDasharray="1 5.2"
            />
          </g>
          {/* arcs moyens */}
          <g style={{ transformOrigin: "100px 100px", animation: `spin-reverse ${speed(28)} linear infinite` }}>
            <circle
              cx="100" cy="100" r="78" fill="none" stroke="#1d7dff" strokeWidth="2"
              strokeDasharray="70 40 20 40 110 210" strokeLinecap="round" opacity="0.8"
            />
          </g>
          <g style={{ transformOrigin: "100px 100px", animation: `spin-slow ${speed(18)} linear infinite` }}>
            <circle
              cx="100" cy="100" r="64" fill="none" stroke="#46e3ff" strokeWidth="1.2"
              strokeDasharray="120 280" strokeLinecap="round" opacity="0.9"
            />
            <circle cx="100" cy="100" r="64" fill="none" stroke="rgba(70,227,255,0.15)" strokeWidth="0.6" />
          </g>
          {/* anneau intérieur */}
          <circle cx="100" cy="100" r="48" fill="none" stroke="rgba(220,244,255,0.25)" strokeWidth="0.6" />
          {/* cœur */}
          <g style={{ transformOrigin: "100px 100px", animation: `breathe ${state === "speaking" ? "1.1s" : "4s"} ease-in-out infinite` }}>
            <circle cx="100" cy="100" r="30" fill="url(#orb-core)" />
            <circle cx="100" cy="100" r="13" fill="#f1fcff" opacity="0.95" />
          </g>
        </svg>
      </div>
      <span className="label">{LABELS[state]}</span>
    </div>
  );
}
