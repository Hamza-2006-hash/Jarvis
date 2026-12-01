"use client";

import { useEffect, useRef } from "react";
import { RichText } from "../RichText";
import type { ChatMessage } from "./useJarvisChat";

export function MessageList({
  messages,
  busy,
  streaming,
  activity,
}: {
  messages: ChatMessage[];
  busy: boolean;
  streaming: boolean;
  activity: string | null;
}) {
  const end = useRef<HTMLDivElement>(null);
  const last = messages.at(-1);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, last?.content.length]);

  return (
    <div className="flex flex-col gap-5" aria-live="polite">
      {messages.map((m, i) => {
        const isLast = i === messages.length - 1;
        if (m.role === "user") {
          return (
            <div key={m.id} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md border border-blue/40 bg-blue/15 px-4 py-2.5 text-[0.95rem]">
              {m.content}
            </div>
          );
        }
        return (
          <div key={m.id} className="max-w-[92%]">
            <div className="label mb-1.5 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_8px_var(--cyan)]" /> Jarvis
            </div>
            {m.tools && m.tools.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {[...new Set(m.tools)].map((t) => (
                  <span key={t} className="chip">{t}</span>
                ))}
              </div>
            )}
            <div
              className={`text-[0.97rem] leading-relaxed ${m.error ? "text-warn" : "text-text"} ${
                isLast && busy && streaming ? "caret" : ""
              }`}
            >
              {m.content ? <RichText text={m.content} /> : null}
              {isLast && busy && !m.content && (
                <span className="text-muted">{activity ?? "Analyse en cours"}…</span>
              )}
            </div>
            {isLast && busy && m.content && activity && <div className="mt-2 text-sm text-muted">{activity}…</div>}
          </div>
        );
      })}
      <div ref={end} />
    </div>
  );
}
