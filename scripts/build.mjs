import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { createRequire } from "node:module";

const name = process.argv[2];
if (!["core", "components", "tv", "voices"].includes(name)) throw new Error("Unknown build target");
const dir = "packages/" + name;
// A removed source or brand file must not survive into the next archive.
rmSync(dir + "/dist", { recursive: true, force: true });
if (name === "core") await import("./compat.mjs");
const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
execFileSync(process.execPath, [tsc, "-p", dir], { stdio: "inherit" });
