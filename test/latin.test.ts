import { describe, expect, it } from "vitest";
import { lower, splitWords } from "../lib/script/latin";

describe("the Latin words of the books", () => {
  it("reads a non-breaking hyphen (U+2011) of the books as a hyphen", () => {
    const words = splitWords("Kur’ân‑ı Hakîm").filter((w) => w.word).map((w) => w.text);
    expect(words).toEqual(["Kur’ân‑ı", "Hakîm"]);
    expect(lower(words[0]!)).toBe(lower("Kur’ân-ı"));
  });
});
