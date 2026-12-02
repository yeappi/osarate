// globals.css を Tailwind v4 で組み立てる（手元にビルド環境がないため、tailwindcss 本体の compile を直接呼ぶ）
// 使い方: node tw.mjs <出力.css>
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
const require = createRequire(process.env.TW_FROM ?? "/opt/npm-tools/node_modules/");
const twDir = dirname(require.resolve("tailwindcss/package.json"));
const { compile } = await import(join(twDir, "dist/lib.mjs"));
const root = new URL("../../", import.meta.url).pathname;
const css = readFileSync(join(root, "src/app/globals.css"), "utf8");
const c = await compile(css, {
  base: join(root, "src/app"),
  loadStylesheet: async (id, base) => {
    const p = id === "tailwindcss" ? join(twDir, "index.css") : id.startsWith("tailwindcss/") ? join(twDir, id.slice(12)) : join(base, id);
    return { content: readFileSync(p, "utf8"), base: dirname(p), path: p };
  },
});
const cands = new Set();
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|css)$/.test(f)) for (const m of readFileSync(p, "utf8").matchAll(/[^\s"'`{}<>()=;,]+/g)) cands.add(m[0]);
  }
};
walk(join(root, "src"));
writeFileSync(process.argv[2], c.build([...cands]));
console.log("css ok", cands.size);
