// Setup for a portable checkout. All SQL runs through the local D1 emulator.
// npm supplies npm_execpath on Windows, macOS and Linux.
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { projectRoot } from "./project.mjs";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error("Instala Node.js 24 y abre una terminal nueva para continuar.");
  process.exit(1);
}

function runNode(args) {
  const child = spawnSync(process.execPath, args, {
    cwd: projectRoot,
    stdio: ["ignore", "inherit", "inherit"],
  });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status ?? 1);
}

if (!existsSync("node_modules")) {
  console.log("C&C Makers · Primera apertura. Instalando las dependencias del proyecto…");
  runNode(["scripts/install-ci.mjs"]);
}
const wrangler = "./node_modules/wrangler/bin/wrangler.js";
if (!existsSync(wrangler) || !existsSync("./node_modules/vinext/dist/cli.js")) {
  console.error("La instalación está incompleta. Ejecuta npm ci y después npm run dev.");
  process.exit(1);
}

console.log("C&C Makers · Preparando las cotizaciones locales…");
runNode([wrangler, "d1", "migrations", "apply", "DB", "--local",
  "--config", "wrangler.jsonc", "--persist-to", ".wrangler/state"]);
