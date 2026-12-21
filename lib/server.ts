// The API as forecode serves it: who calls, and the runtime the platform (forecode.dev) sees ETE
// through. The runtime API stays off until FORECODE_DEPLOYMENT and FORECODE_PLATFORM are set.

import type { Actor, Ports } from "@forecode/core";
import { identityAuthenticator } from "@forecode/auth";
import { createPorts, runtime, type Runtime } from "@forecode/runtime";
import service from "@/forecode.service";
import { api } from "./api";
import { SESSION_COOKIE, sessionEmail } from "./auth/session";

/** A person signed in here (session cookie), or a person or their AI by a Kimlik token (`kmk_…`) when KIMLIK_ISSUER is set. */
const kimlik = process.env.KIMLIK_ISSUER ? identityAuthenticator({ issuer: process.env.KIMLIK_ISSUER, app: "ete", tokenPrefix: "kmk" }) : undefined;

function cookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return undefined;
}

export async function caller(request: Request): Promise<Actor | undefined> {
  const email = await sessionEmail(cookie(request, SESSION_COOKIE));
  if (email) return { id: email, origin: "person" };
  const found = await kimlik?.authenticate(request);
  return found ? { id: found.id, origin: found.origin } : undefined;
}

const global = globalThis as unknown as { __eteRuntime?: Promise<{ ports: Ports; rt: Runtime }> };

export function server(): Promise<{ ports: Ports; rt: Runtime }> {
  global.__eteRuntime ??= createPorts({ adapter: "memory" }).then((ports) => ({
    ports,
    rt: runtime({
      service,
      api,
      ports,
      sources: { script: "lib/convert.ts", books: "lib/books/library.ts", dictionary: "lib/sozluk.ts" },
      roles: { leser: ["script.convert", "books.list", "books.getContents", "books.getPage", "books.getPrint", "dictionary.search", "dictionary.getMeanings"] },
      frontend: { routes: ["/", "/kitap/{slug}/{sayfa}", "/cevirici", "/sozluk", "/ete-hakkinda"] },
    }),
  }));
  return global.__eteRuntime;
}
