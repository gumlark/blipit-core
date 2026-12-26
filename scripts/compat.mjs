// Keep the 0.3 public imports usable without a registry or a runtime React dependency.
import { cp, mkdir } from "node:fs/promises";
const dest = new URL("../packages/core/dist/", import.meta.url);
await mkdir(dest, { recursive: true });
for (const file of ["index.js", "index.d.ts", "theme.css", "brand"]) {
  await cp(new URL("../packages/components/" + file, import.meta.url), new URL(file, dest), {
    recursive: true,
  });
}
