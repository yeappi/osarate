// 使い方: node scripts/preview/render.mjs [画面ID...]
// /tmp/preview/<ID>.png（左：画面案、右：いまの画面）を作る
import { execSync } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
const here = new URL(".", import.meta.url).pathname;
const root = new URL("../../", import.meta.url).pathname;
const BOARD = process.env.BOARD ?? "/home/claude/design-board/projects/oshirate";
mkdirSync("/tmp/preview", { recursive: true });
execSync(`node ${here}tw.mjs /tmp/preview/app.css`, { stdio: "inherit" });
execSync(`node ${here}build.mjs`, { stdio: "inherit" });
const { scenes, render } = (await import("node:module")).createRequire(import.meta.url)("/tmp/preview/scenes.cjs");
const want = process.argv.slice(2);
const list = scenes.filter((s) => !want.length || want.includes(s.id));
const fonts = `:root{--font-body:"Noto Sans CJK JP","Noto Sans JP",sans-serif;--font-figure-face:"Noto Serif CJK JP","Noto Serif JP",serif;--font-round-face:"Noto Sans CJK JP";--font-num-face:"Noto Sans CJK JP"}`;
for (const s of list) {
  const html = `<!doctype html><html lang="ja" data-theme="shiro"><head><meta charset="utf-8"><base href="file://${root}public/"><link rel="stylesheet" href="file:///tmp/preview/app.css"><link rel="stylesheet" href="file://${root}src/app/oshi.css"><link rel="stylesheet" href="file://${root}src/app/oshi-app.css"><style>${fonts}</style></head><body>${render(s)}</body></html>`;
  writeFileSync(`/tmp/preview/${s.id}.html`, html.replaceAll('src="/', `src="file://${root}public/`));
}
const py = `
import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":390,"height":844})
        for sid, mock in ${JSON.stringify(list.map((s) => [s.id, s.mock]))}:
            await pg.goto(f"file://${BOARD}/screens/{mock}.html"); await pg.wait_for_timeout(250)
            await pg.screenshot(path=f"/tmp/preview/{sid}_mock.png")
            await pg.goto(f"file:///tmp/preview/{sid}.html"); await pg.wait_for_timeout(250)
            await pg.screenshot(path=f"/tmp/preview/{sid}_app.png")
            a=Image.open(f"/tmp/preview/{sid}_mock.png"); c=Image.open(f"/tmp/preview/{sid}_app.png")
            o=Image.new("RGB",(800,844),"#888"); o.paste(a,(0,0)); o.paste(c,(410,0)); o.save(f"/tmp/preview/{sid}.png")
        await b.close()
asyncio.run(main())`;
writeFileSync("/tmp/preview/shot.py", py);
execSync("python3 /tmp/preview/shot.py", { stdio: "inherit" });
console.log(list.map((s) => `/tmp/preview/${s.id}.png`).join("\n"));
