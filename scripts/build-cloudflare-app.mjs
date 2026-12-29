import { cp, copyFile, mkdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
const output = join(root, "dist-app");
const publicEntries = [
  "index.html",
  "favicon.ico",
  "_redirects",
  "al",
  "brand",
  "data",
  "loi",
  "sc"
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of publicEntries) {
  const source = join(root, entry);
  const destination = join(output, entry);
  const info = await stat(source);
  if (info.isDirectory()) {
    await cp(source, destination, { recursive: true });
  } else {
    await copyFile(source, destination);
  }
}

console.log("Cloudflare app build complete. Published entries:", publicEntries.join(", "));
