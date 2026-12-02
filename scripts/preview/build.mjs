// 画面の見本との見比べ用：本物の画面コンポーネントを、見本データで静的 HTML にする
// データ取得（queries）と書き込み（mutations・server）は差し替える。描画はブラウザなしの renderToStaticMarkup
import { build } from "/opt/npm-tools/node_modules/esbuild/lib/main.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const root = new URL("../../", import.meta.url).pathname;
const here = new URL(".", import.meta.url).pathname;
const FAKE = /^@\/(client\/queries|client\/mutations|client\/supabase|minigame\/queries|minigame\/mutations|server\/.*)$/;
const fake = (mod) => {
  const src = readFileSync(join(root, "src", mod + (mod.startsWith("server") ? ".ts" : ".ts")), "utf8");
  const names = new Set([...src.matchAll(/^export\s+(?:async\s+)?(?:const|function)\s+(\w+)/gm)].map((m) => m[1]));
  let out = "";
  for (const n of names) {
    if (n.startsWith("use")) out += `export function ${n}(...a){ return globalThis.__q(${JSON.stringify(mod + ":" + n)}, a); }\n`;
    else if (/^[A-Z_]+$/.test(n)) out += `export const ${n} = "";\n`;
    else out += `export async function ${n}(){ return { ok: true }; }\n`;
  }
  return out;
};
await build({
  entryPoints: [join(here, "scenes.tsx")],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: "/tmp/preview/scenes.cjs",
  jsx: "automatic",
  nodePaths: ["/opt/npm-tools/node_modules"],
  logLevel: "warning",
  plugins: [
    {
      name: "stub",
      setup(b) {
        b.onResolve({ filter: /^next\/link$/ }, () => ({ path: join(here, "stubs/link.tsx") }));
        b.onResolve({ filter: /^next\/image$/ }, () => ({ path: join(here, "stubs/image.tsx") }));
        b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: join(here, "stubs/navigation.ts") }));
        b.onResolve({ filter: FAKE }, (a) => ({ path: a.path.slice(2), namespace: "fake" }));
        // minigame の中は ./queries ・ ./mutations と相対で読むので、それも差し替える
        b.onResolve({ filter: /^\.\/(queries|mutations)$/ }, (a) =>
          a.importer.includes("/src/minigame/") && !a.importer.includes("/engine/") ? { path: "minigame/" + a.path.slice(2), namespace: "fake" } : undefined,
        );
        b.onLoad({ filter: /.*/, namespace: "fake" }, (a) => ({ contents: fake(a.path), loader: "js" }));
        b.onResolve({ filter: /^@\// }, async (a) => b.resolve("./" + a.path.slice(2), { resolveDir: join(root, "src"), kind: a.kind }));
      },
    },
  ],
});
console.log("bundle ok");
