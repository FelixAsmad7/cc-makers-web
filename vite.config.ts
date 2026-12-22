import vinext from "vinext";
import { defineConfig } from "vite";
import { configureToolEnvironment } from "./scripts/tool-environment.mjs";

// The Worker, its D1 database and R2 bucket are declared in wrangler.jsonc.
export default defineConfig(async () => {
  configureToolEnvironment(process.cwd());
  // Wrangler reads its log settings when the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");
  return {
    plugins: [
      vinext(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        inspectorPort: false,
      }),
    ],
  };
});
