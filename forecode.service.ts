import { defineService } from "@forecode/core";

/** What the platform needs to run ETE: read-only, no database and no events; mail for the sign-in link. */
export default defineService({
  name: "ete",
  routes: ["ete.rgevrek.de"],
  port: 3000,
  uses: { mail: true },
  secrets: ["ete"],
  health: "/api/saglik",
});
