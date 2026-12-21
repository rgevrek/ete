// ETE's functions, one place: forecode maps each to an HTTP route (/api/…), an MCP tool (/mcp) and
// the runtime API the platform calls (app/%5Fforecode). Read-only; every function needs a caller.

import { z } from "zod";
import { NotFoundError, RuleError } from "@forecode/core";
import { defineApi, fn } from "@forecode/api";
import { pageRange, printedPages } from "./books/baski";
import { book, library } from "./books/library";
import { renderPage, writer } from "./books/render";
import { convert } from "./convert";
import { meaningsOf } from "./lugat";
import { search } from "./sozluk";

/** Longest text the converter takes (as /api/cevir before). */
export const MAX_TEXT = 20_000;

const script = z.enum(["latin", "ottoman", "ete"]);

function found(slug: string) {
  const b = book(slug);
  if (!b) throw new NotFoundError(`Kitap yok: ${slug}`);
  return b;
}

export const api = defineApi({
  script: {
    convert: fn({
      description: "Writes a text of one alphabet (latin, ottoman, ete) in all three, word by word; Ottoman words may have other Latin forms.",
      input: z.object({ text: z.string(), from: script }),
      handle: async ({ text, from }) => {
        if (text.length > MAX_TEXT) throw new RuleError("too_long", `En fazla ${MAX_TEXT} karakter.`);
        return { tokens: convert(text, from) };
      },
    }),
  },
  books: {
    list: fn({
      description: "The books of the Risale-i Nur Külliyatı in ETE, by slug, with their title and number of pages.",
      input: z.object({}),
      handle: async () =>
        [...library().books.values()].map((b) => ({ slug: b.slug, title: b.title, pages: b.pages.length, first: b.pages[0]?.label, last: b.pages.at(-1)?.label })),
    }),
    getContents: fn({
      description: "The table of contents of a book: its headlines by level with the page label each is on.",
      input: z.object({ slug: z.string() }),
      handle: async ({ slug }) => {
        const b = found(slug);
        return b.toc.map((e) => ({ level: e.level, label: e.label, page: b.pages[e.page]?.label ?? null, anchor: e.anchor }));
      },
    }),
    getPage: fn({
      description: "A page of a book by its printed label: the Latin text (HTML) and every word in Latin, Ottoman and ETE one under the other (HTML).",
      input: z.object({ slug: z.string(), page: z.string() }),
      handle: async ({ slug, page }) => {
        const b = found(slug);
        const index = b.labels.get(page);
        if (index === undefined) throw new NotFoundError(`Sayfa yok: ${slug} ${page}`);
        const p = b.pages[index]!;
        return {
          slug,
          title: b.title,
          page: p.label,
          previous: b.pages[index - 1]?.label ?? null,
          next: b.pages[index + 1]?.label ?? null,
          latin: p.html,
          alphabets: renderPage(p.html, writer(library().known)),
        };
      },
    }),
    getPrint: fn({
      description: "The pages from `from` to `to` (labels) of a book for print as HTML; the whole book without them.",
      input: z.object({ slug: z.string(), from: z.string().optional(), to: z.string().optional() }),
      handle: async ({ slug, from, to }) => {
        const b = found(slug);
        const range = pageRange(b, from ?? null, to ?? null);
        if (!range) throw new NotFoundError("Sayfa yok");
        return { html: printedPages(b, range[0], range[1], writer(library().known)) };
      },
    }),
  },
  dictionary: {
    search: fn({
      description: "Words of the Ottoman dictionary and the books in Latin, Ottoman and ETE: exact matches first, then those beginning with the query; `derived` false keeps only the dictionary's own forms.",
      input: z.object({
        query: z.string().default(""),
        letter: z.string().default(""),
        derived: z.boolean().default(true),
        offset: z.number().int().min(0).default(0),
        limit: z.number().int().min(1).max(500).default(100),
      }),
      handle: async ({ query, ...options }) => search(query, options),
    }),
    getMeanings: fn({
      description: "The meanings of a Latin word in the Lugat of the Risale-i Nur, for the word and the roots it comes from.",
      input: z.object({ word: z.string().min(1) }),
      handle: async ({ word }) => meaningsOf(word.toLocaleLowerCase("tr")),
    }),
  },
});

export type EteApi = typeof api;
