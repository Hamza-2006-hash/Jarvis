import { Fragment, type ReactNode } from "react";

/**
 * Affiche le texte de JARVIS avec une mise en forme simple et sûre :
 * paragraphes, listes à puces ou numérotées, **gras**.
 * Aucun HTML n'est interprété, donc aucun risque d'injection.
 */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export function RichText({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <div className="prose-jarvis">
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((l) => l.trim() !== "");
        if (lines.length === 0) return null;
        const bullet = /^\s*[-•*]\s+/;
        const numbered = /^\s*\d+[.)]\s+/;
        if (lines.every((l) => bullet.test(l))) {
          return (
            <ul key={bi}>
              {lines.map((l, i) => (
                <li key={i}>{inline(l.replace(bullet, ""))}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((l) => numbered.test(l))) {
          return (
            <ol key={bi} className="list-decimal pl-5">
              {lines.map((l, i) => (
                <li key={i}>{inline(l.replace(numbered, ""))}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={bi}>
            {lines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {inline(l.replace(/^#+\s+/, ""))}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
