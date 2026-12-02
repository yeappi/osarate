# デザインボードの tokens.css + screens.css を、アプリ用に .mk の中だけに効くよう書き換える
# 使い方: python3 scripts/preview/port-css.py <board>/projects/oshirate/styles > src/app/oshi.css
import re, sys
d = sys.argv[1]
src = open(f"{d}/tokens.css").read() + "\n" + open(f"{d}/screens.css").read()
src = re.sub(r"/\*.*?\*/", "", src, flags=re.S)
DROP = {"*", "button", "a", "img"}
def sel(s):
    out = []
    for p in s.split(","):
        p = p.strip()
        if not p or p in DROP: continue
        if p in (":root", "body", "html"): out.append(".mk"); continue
        out.append(".mk " + p)
    return ", ".join(out)
def walk(t):
    res, i = [], 0
    while i < len(t):
        j = t.find("{", i)
        if j < 0: break
        head = t[i:j].strip()
        depth, k = 1, j + 1
        while depth:
            if t[k] == "{": depth += 1
            elif t[k] == "}": depth -= 1
            k += 1
        body = t[j + 1:k - 1]
        if head.startswith("@keyframes") or head.startswith("@font-face"):
            res.append(f"{head}{{{body}}}")
        elif head.startswith("@"):
            res.append(f"{head}{{{walk(body)}}}")
        else:
            s = sel(head)
            if s: res.append(f"{s}{{{body.strip()}}}")
        i = k
    return "\n".join(res)
print("/* 自動生成：scripts/preview/port-css.py（元はデザインボードの styles）。直接書き換えない。アプリに合わせる調整は oshi-app.css */")
print(walk(src))
