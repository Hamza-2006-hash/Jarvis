"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "../Icon";

/** La barre de conversation : texte pour l'instant, micro prévu en phase 5. */
export function Composer({
  onSend,
  onStop,
  busy,
  autoFocus,
}: {
  onSend: (text: string) => void;
  onStop: () => void;
  busy: boolean;
  autoFocus?: boolean;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  function submit() {
    if (!value.trim() || busy) return;
    onSend(value);
    setValue("");
    ref.current?.focus();
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="panel panel-glow flex items-end gap-2 p-2">
      <button
        type="button"
        disabled
        title="La voix arrive en phase 5"
        aria-label="Micro (disponible en phase 5)"
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-dim"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" strokeLinecap="round" />
        </svg>
      </button>
      <textarea
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={onKey}
        rows={1}
        autoFocus={autoFocus}
        placeholder="Parlez à JARVIS…"
        aria-label="Message pour JARVIS"
        className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-1 py-2 text-[0.95rem] text-text outline-none placeholder:text-dim"
        style={{ fieldSizing: "content" } as React.CSSProperties}
      />
      {busy ? (
        <button type="button" onClick={onStop} className="btn h-10 shrink-0" aria-label="Interrompre JARVIS">
          <span className="h-3 w-3 rounded-sm bg-cyan" />
        </button>
      ) : (
        <button type="button" onClick={submit} disabled={!value.trim()} className="btn btn-primary h-10 shrink-0" aria-label="Envoyer">
          <Icon name="send" />
        </button>
      )}
    </div>
  );
}
