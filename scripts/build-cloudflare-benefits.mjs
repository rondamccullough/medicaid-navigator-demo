import { copyFile, mkdir, readdir, rm } from "node:fs/promises";
import { extname, join } from "node:path";

const sourceRoot = join(process.cwd(), "public-medicaid");
const outputRoot = join(process.cwd(), "dist-benefits");
const excludedDirectories = new Set(["docs", "reports", "tests", "node_modules"]);
const excludedExtensions = new Set([".md", ".mjs", ".py", ".zip", ".docx"]);

async function copyPublicTree(source, destination) {
  await mkdir(destination, { recursive: true });
  const entries = await readdir(source, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (excludedDirectories.has(entry.name)) continue;
      await copyPublicTree(join(source, entry.name), join(destination, entry.name));
      continue;
    }

    if (excludedExtensions.has(extname(entry.name).toLowerCase())) continue;
    if (entry.name === ".DS_Store") continue;
    await copyFile(join(source, entry.name), join(destination, entry.name));
  }
}

await rm(outputRoot, { recursive: true, force: true });
await copyPublicTree(sourceRoot, outputRoot);
console.log("Cloudflare Benefits build complete. Internal docs, reports and tests excluded.");
