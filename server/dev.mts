// `npm run dev`: the API and `next dev` together. Arguments go to `next dev`, e.g. `-- -p 3100`.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { serve } from "@hono/node-server";
import { createServer } from "vite";

const ENV_FILE = ".env";

if (existsSync(ENV_FILE)) {
  process.loadEnvFile(ENV_FILE);
}

const vite = await createServer({
  configFile: "vite.server.config.mts",
  server: { middlewareMode: true, ws: false },
  appType: "custom",
});

// Loads the app on every request, so changes apply without a restart.
const handle = async (request: Request): Promise<Response> => {
  const { app } = await vite.ssrLoadModule("/server/app.ts");
  return app.fetch(request);
};

// Port 0 picks a free one, so several dev servers can run at once. next.config.ts forwards to it.
serve({ fetch: handle, hostname: "127.0.0.1", port: 0 }, ({ port }) => {
  const next = spawn("next", ["dev", ...process.argv.slice(2)], {
    stdio: "inherit",
    env: { ...process.env, API_ORIGIN: `http://127.0.0.1:${port}` },
  });
  process.once("SIGTERM", () => next.kill());
  next.on("exit", (code) => process.exit(code ?? 0));
});
