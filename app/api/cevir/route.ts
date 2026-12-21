import { api, MAX_TEXT } from "@/lib/api";

/** The converter page's call, kept at its path and its answers: the function script.convert (lib/api.ts). */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const input = api.script.convert.input.safeParse(body);
  if (!input.success) return Response.json({ error: "text and from (latin, ottoman, ete) are needed" }, { status: 400 });
  if (input.data.text.length > MAX_TEXT) return Response.json({ error: `En fazla ${MAX_TEXT} karakter.` }, { status: 413 });
  return Response.json(await api.script.convert.handle(input.data, {}));
}
