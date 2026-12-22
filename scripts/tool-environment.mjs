import path from "node:path";

// Keeps Wrangler's logs and local registry inside the project and turns off
// its usage metrics. Values already set in the environment win.
export function configureToolEnvironment(projectRoot) {
  const state = path.join(projectRoot, ".wrangler", "tooling");
  const defaults = {
    WRANGLER_SEND_METRICS: "false",
    WRANGLER_WRITE_LOGS: "false",
    WRANGLER_LOG_PATH: path.join(state, "logs"),
    WRANGLER_REGISTRY_PATH: path.join(state, "dev-registry"),
    MINIFLARE_REGISTRY_PATH: path.join(state, "registry"),
  };
  for (const [name, value] of Object.entries(defaults)) process.env[name] ??= value;
}
