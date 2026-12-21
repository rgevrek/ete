import { handler, routes } from "@forecode/api";
import { api } from "@/lib/api";
import { caller, server } from "@/lib/server";

/** Every function of lib/api.ts over HTTP by forecode's mapping (the routes beside this one keep their own paths). */
const handle = async (request: Request) => handler(api, { actor: caller, observe: (await server()).rt.observe })(request);

export const { GET, POST, PATCH, PUT, DELETE } = routes(handle);
