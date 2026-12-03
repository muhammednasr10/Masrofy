import * as esbuild from "esbuild";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = path.join(root, "api");
const entriesDir = path.join(root, "server", "api-entries");

async function listEntryFiles(dir, prefix = "") {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await listEntryFiles(full, rel)));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".ts")) {
      files.push(rel.replace(/\.ts$/, ""));
    }
  }

  return files;
}

async function cleanGeneratedApiJs(dir) {
  let entries = [];

  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      await cleanGeneratedApiJs(full);
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".js")) {
      await rm(full, { force: true });
    }
  }
}

const routeNames = await listEntryFiles(entriesDir);

if (routeNames.length === 0) {
  throw new Error("No API entries found in server/api-entries");
}

await mkdir(apiDir, { recursive: true });
await cleanGeneratedApiJs(apiDir);

const entryPoints = {};

for (const routeName of routeNames) {
  entryPoints[routeName] = path.join(entriesDir, `${routeName}.ts`);
}

await esbuild.build({
  entryPoints,
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  outdir: apiDir,
  outExtension: { ".js": ".js" },
  packages: "bundle",
  // Serverless CJS has no Vite import.meta.env — use process.env instead.
  define: {
    "import.meta.env": "process.env",
  },
  // Vercel expects module.exports = handler, not { default: handler }.
  footer: {
    js: "module.exports = module.exports.default || module.exports;",
  },
  alias: {
    "@": path.join(root, "src"),
  },
  logLevel: "info",
});

// Keep a tiny marker so deploys always include the generated folder.
await writeFile(
  path.join(apiDir, ".bundle-version"),
  `${new Date().toISOString()}\n${routeNames.join("\n")}\n`,
  "utf8",
);

console.log(`Bundled ${routeNames.length} API routes to CommonJS in /api`);
