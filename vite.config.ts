import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const EXCLUDED_FILES = new Set(["sw.js", "icons.svg", ".DS_Store"]);

function collectPrecacheFiles(dir: string, rootDir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED_FILES.has(entry.name) || entry.name.endsWith(".map")) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectPrecacheFiles(fullPath, rootDir));
    } else if (entry.isFile()) {
      const rel = path.relative(rootDir, fullPath).split(path.sep).join("/");
      results.push(`/${rel}`);
    }
  }
  return results;
}

function jobstackServiceWorkerPlugin(): Plugin {
  let outDir = "dist";
  return {
    name: "jobstack-service-worker",
    apply: "build",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      const distRoot = path.resolve(outDir);
      const templatePath = path.resolve("src/pwa/sw-template.js");
      const template = fs.readFileSync(templatePath, "utf8");
      const precacheUrls = collectPrecacheFiles(distRoot, distRoot).sort();

      const hash = createHash("sha256");
      hash.update(template);
      for (const url of precacheUrls) {
        hash.update(url);
        hash.update(fs.readFileSync(path.join(distRoot, url.slice(1))));
      }
      const version = `jobstack-precache-${hash.digest("hex").slice(0, 12)}`;

      const swOutput = template
        .replace('"__PRECACHE_VERSION__"', JSON.stringify(version))
        .replace("__PRECACHE_URLS__", JSON.stringify(precacheUrls, null, 2));

      fs.writeFileSync(path.join(distRoot, "sw.js"), swOutput, "utf8");
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), jobstackServiceWorkerPlugin()],
  server: {
    host: true,
  },
});
