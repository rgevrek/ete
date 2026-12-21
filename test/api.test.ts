import { describe, expect, it } from "vitest";
import { handler, mcp } from "@forecode/api";
import { api } from "@/lib/api";
import { SESSION_COOKIE, sessionToken } from "@/lib/auth/session";
import { caller, server } from "@/lib/server";

const serve = handler(api, { actor: caller });
const signedIn = async () => ({ cookie: `${SESSION_COOKIE}=${await sessionToken("okur@example.org")}` });
const get = async (path: string) => serve(new Request(`http://ete.test${path}`, { headers: await signedIn() }));

describe("ETE's functions over HTTP", () => {
  it("convert a Latin text into all three alphabets", async () => {
    const res = await serve(
      new Request("http://ete.test/api/script/convert", {
        method: "POST",
        headers: { ...(await signedIn()), "content-type": "application/json" },
        body: JSON.stringify({ text: "iman", from: "latin" }),
      }),
    );
    expect(res.status).toBe(200);
    const { tokens } = (await res.json()) as { tokens: { word: boolean; latin: string; ottoman: string; ete: string }[] };
    expect(tokens[0]).toMatchObject({ word: true, latin: "iman" });
    expect(tokens[0]!.ottoman).toBeTruthy();
    expect(tokens[0]!.ete).toBeTruthy();
  });

  it("refuse a caller without a session", async () => {
    const res = await serve(new Request("http://ete.test/api/books"));
    expect(res.status).toBe(401);
  });

  it("list the books and read a page in the three alphabets", async () => {
    const books = (await (await get("/api/books")).json()) as { slug: string; first: string }[];
    expect(books.length).toBeGreaterThan(10);
    const { slug, first } = books[0]!;
    const page = (await (await get(`/api/books/get-page?slug=${slug}&page=${encodeURIComponent(first)}`)).json()) as { page: string; latin: string; alphabets: string };
    expect(page.page).toBe(first);
    expect(page.alphabets.length).toBeGreaterThan(page.latin.length);
  });

  it("answer an unknown book or page with 404", async () => {
    expect((await get("/api/books/get-page?slug=yok&page=1")).status).toBe(404);
    const [{ slug }] = (await (await get("/api/books")).json()) as { slug: string }[];
    expect((await get(`/api/books/get-page?slug=${slug}&page=99999`)).status).toBe(404);
  });

  it("search the dictionary with only its own forms", async () => {
    const all = (await (await get("/api/dictionary/search?query=iman")).json()) as { entries: { derived: boolean }[] };
    const own = (await (await get("/api/dictionary/search?query=iman&derived=false")).json()) as { entries: { derived: boolean }[] };
    expect(all.entries.length).toBeGreaterThan(0);
    expect(own.entries.every((e) => !e.derived)).toBe(true);
  });
});

describe("ETE's functions over MCP", () => {
  it("list the same functions as tools", async () => {
    const res = await mcp(api, { name: "ete", actor: caller })(
      new Request("http://ete.test/mcp", {
        method: "POST",
        headers: { ...(await signedIn()), "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      }),
    );
    const { result } = (await res.json()) as { result: { tools: { name: string }[] } };
    expect(result.tools.map((t) => t.name)).toEqual(
      expect.arrayContaining(["script_convert", "books_list", "books_get_contents", "books_get_page", "books_get_print", "dictionary_search", "dictionary_get_meanings"]),
    );
  });
});

describe("the runtime API", () => {
  it("stay off until the platform connects a deployment", async () => {
    const { rt } = await server();
    const res = await rt.handle(new Request("http://ete.test/_forecode/runtime/describe", { method: "POST", body: "{}" }));
    expect(res.status).toBe(404);
  });
});
