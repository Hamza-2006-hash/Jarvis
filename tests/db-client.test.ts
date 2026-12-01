import { afterAll, describe, expect, it } from "vitest";
import { sql } from "@/lib/db/client";
import { closeDb } from "./db";

afterAll(closeDb);

describe("client de base de données", () => {
  it("garde le même client tant qu'il sert, et repart d'un client neuf après une pause", async () => {
    const first = sql();
    expect(sql()).toBe(first);
    const [a] = await sql()`select 1 as n`;
    expect(a.n).toBe(1);

    // Comme si la fonction Vercel avait été mise en pause une minute.
    globalThis.__jarvisSqlLastUse = Date.now() - 60_000;
    const second = sql();
    expect(second).not.toBe(first);
    const [b] = await second`select 2 as n`;
    expect(b.n).toBe(2);
  });
});
