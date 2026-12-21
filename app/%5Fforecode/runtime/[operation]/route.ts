import { server } from "@/lib/server";

/** The runtime API forecode.dev calls with a token it signs per call (Next.js keeps folders starting with _ private). */
export const POST = async (request: Request) => (await server()).rt.handle(request);
