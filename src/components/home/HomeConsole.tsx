"use client";

import Link from "next/link";
import { CoreOrb, type OrbState } from "../CoreOrb";
import { Composer } from "../chat/Composer";
import { MessageList } from "../chat/MessageList";
import { useJarvisChat } from "../chat/useJarvisChat";

/** Le centre de l'écran d'accueil : le noyau, la dernière réponse et la barre de conversation. */
export function HomeConsole({ greeting, apiKeyConfigured }: { greeting: string; apiKeyConfigured: boolean }) {
  const chat = useJarvisChat();
  const state: OrbState = chat.busy ? (chat.streaming ? "speaking" : "thinking") : "idle";
  // Sur l'accueil, on garde seulement le dernier échange pour rester sobre.
  const lastExchange = chat.messages.slice(-2);

  return (
    <div className="flex min-h-[60dvh] flex-col items-center">
      <div className={`transition-all duration-500 ${lastExchange.length ? "scale-75 md:scale-90" : ""}`}>
        <CoreOrb state={state} size={240} />
      </div>

      {lastExchange.length === 0 ? (
        <p className="mt-4 max-w-md text-center text-muted">{greeting}</p>
      ) : (
        <div className="mt-2 w-full max-w-2xl">
          <MessageList messages={lastExchange} busy={chat.busy} streaming={chat.streaming} activity={chat.activity} />
          {chat.conversationId && !chat.busy && (
            <Link href={`/jarvis?c=${chat.conversationId}`} className="mt-3 inline-block text-sm text-cyan/80 hover:text-cyan">
              Ouvrir la conversation complète →
            </Link>
          )}
        </div>
      )}

      {!apiKeyConfigured && (
        <p className="mt-6 max-w-xl rounded-lg border border-warn/40 bg-warn/10 px-4 py-2 text-center text-sm text-warn">
          La clé API Anthropic n&apos;est pas encore configurée : JARVIS ne peut pas encore répondre. Voir Settings.
        </p>
      )}

      <div className="mt-auto w-full max-w-2xl pt-8">
        <Composer onSend={chat.send} onStop={chat.stop} busy={chat.busy} />
      </div>
    </div>
  );
}
