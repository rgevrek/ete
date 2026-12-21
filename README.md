# ETE

**https://ete.rgevrek.de**: the Risale-i Nur Külliyatı page by page, every word in Latin, Ottoman
and ETE (Esas Türk Elifbası) letters, one under the other; a converter between the three. Read-only;
sign-in by a link sent by mail.

## Data

`scripts/sync-data.sh [risale-i-nur-kulliyati] [fonts]` copies from `../risale-i-nur-kulliyati`:

| Here | From | |
| --- | --- | --- |
| `data/books/<slug>.html` | the 20 books (`tools/footnotes.py` `BOOKS`) | Latin originals only, not the `-osmanlica`/`-ete` copies |
| `public/resim/<slug>/` | `<Book>-web-resources/image` | images |
| `data/sozluk.tsv` | `tools/osmanlica/sozluk.tsv` | the Ottoman dictionary |
| `data/cetvel.tsv` | `tools/ete/cetvel.tsv` | the ETE letters |
| `app/yazi.css` | `css/yazi.css` | typefaces, print pixels as `--px` |
| `public/fonts/` | `css/fonts`, the Document fonts | Hüsrev (Ottoman), Seherazade (ETE), Souvenir, Flange, Nur … |

Run it again after the books or the dictionary change, then commit.

## How the alphabets are written (live)

- **ETE** (`lib/script/ete.ts`): `tools/ete.py` letter by letter; Latin ↔ ETE is one to one (apart
  from apostrophes, hyphens and an initial â).
- **Ottoman** (`lib/script/ottoman.ts`): `tools/osmanlica.py`: `sozluk.tsv`, and the forms of all
  books derived from it by the endings learned from its pairs, at start (`lib/books/library.ts`,
  ~4 s). The converter also derives words not in the books. Ottoman → Latin: the most frequent
  form of the books written so.
- `test/kelimeler.test.ts` checks every form against `tools/ete/kelimeler.tsv` (skipped without
  the repo next to this one).

The reader (`lib/books/parse.ts`, `lib/books/render.ts`) splits a book at `<page-break page>`,
takes the table of contents from the headlines (README of the books), and renders every word as a
stack of the three; the checkboxes show rows by CSS (`app/kitap.css`). Without Latin the text is
right to left.

## Functions (forecode)

The functions of ETE are one API (`lib/api.ts`), served by [forecode](https://github.com/innothinq/forecode)
as HTTP routes, MCP tools and the runtime API that forecode.dev reads:

| Function | HTTP | MCP |
| --- | --- | --- |
| `script.convert` | `POST /api/script/convert` | `script_convert` |
| `books.list` | `GET /api/books` | `books_list` |
| `books.getContents` | `GET /api/books/get-contents?slug=` | `books_get_contents` |
| `books.getPage` | `GET /api/books/get-page?slug=&page=` | `books_get_page` |
| `books.getPrint` | `GET /api/books/get-print?slug=&from=&to=` | `books_get_print` |
| `dictionary.search` | `GET /api/dictionary/search?query=` | `dictionary_search` |
| `dictionary.getMeanings` | `GET /api/dictionary/get-meanings?word=` | `dictionary_get_meanings` |

A caller is a signed-in person (session cookie) or, with `KIMLIK_ISSUER` set, a person or their AI by a
Kimlik token (`kmk_…`, app `ete`). MCP is at `/mcp`. The runtime API (`/_forecode/runtime/…`) is off
until `FORECODE_DEPLOYMENT` and `FORECODE_PLATFORM` are set. `/api/cevir` and `/api/baski` keep their
paths for the pages. `forecode.service.ts` describes how the platform would run ETE.

The forecode packages come from `vendor/forecode` (`pnpm forecode:pack` packs them from `../forecode`)
until 2.0.0-alpha.3 is published.

## Sign-in

`/giris` sends a link (JWT, 15 minutes, used once) to an address in `ALLOWED_EMAILS`; the link
opens a page whose button starts the session (cookie, 30 days), so mail scanners can't use it up.
No database. Production: `infrastructure/kubernetes/apps/ete` (`allowedEmails` in `values.yaml`).

## Development

```sh
pnpm install
cp .env.example .env.local
pnpm dev          # sign-in link in the log
pnpm typecheck && pnpm test && pnpm build
```

## Deployment

CI (`.github/workflows/ci.yml`) builds `ghcr.io/rgevrek/ete:sha-<commit>` and publishes the chart
`oci://ghcr.io/rgevrek/charts/ete` on every push to `main`; Flux deploys the newest one.
