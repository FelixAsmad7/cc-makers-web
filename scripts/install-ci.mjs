import { spawnSync } from "node:child_process";
import { projectRoot } from "./project.mjs";

if (!process.env.npm_execpath) throw new Error("Run this installer with npm run install:ci.");
// Prebuilt sharp binaries avoid compiling image tools on Windows.
process.env.SHARP_IGNORE_GLOBAL_LIBVIPS ??= "1";
// npm's JavaScript entry point works the same on Windows, macOS and Linux.
const result = spawnSync(process.execPath, [
  process.env.npm_execpath, "ci", "--prefix", projectRoot,
  "--include=dev", "--include=optional", "--prefer-offline", "--no-audit", "--no-fund",
], { stdio: "inherit" });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
