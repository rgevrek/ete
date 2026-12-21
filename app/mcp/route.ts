import { mcp } from "@forecode/api";
import { api } from "@/lib/api";
import { caller, server } from "@/lib/server";

/** The same functions as MCP tools, for a person's AI with a Kimlik token. */
export const POST = async (request: Request) => mcp(api, { name: "ete", actor: caller, observe: (await server()).rt.observe })(request);
