// Renders the app to static HTML after `vite build`, so the first paint does not wait for the JS bundle.
// The client then hydrates this markup (see client/src/main.tsx).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "dist", "public");
const ssrDir = path.join(root, "dist", "ssr");
const marker = "<!--app-html-->";

const { render } = await import(pathToFileURL(path.join(ssrDir, "entry-server.js")).href);
let template = fs.readFileSync(path.join(publicDir, "index.html"), "utf8");
if (!template.includes(marker)) throw new Error(`Missing ${marker} in dist/public/index.html`);

// Inline the (small, ~10 kB gzipped) stylesheet: it saves a render-blocking round trip on first paint.
template = template.replace(
  /<link rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/,
  (_, href) => `<style>${fs.readFileSync(path.join(publicDir, href), "utf8").replaceAll("</style", "<\\/style")}</style>`
);

// GitHub Pages serves 404.html for unknown paths; prerender it as the Not Found page so hydration matches.
for (const [route, file] of [
  ["/", "index.html"],
  ["/404", "404.html"],
]) {
  fs.writeFileSync(path.join(publicDir, file), template.replace(marker, render(route)));
  console.log(`prerendered ${route} -> dist/public/${file}`);
}

fs.rmSync(ssrDir, { recursive: true, force: true });
