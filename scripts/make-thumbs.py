# 公式シールの一覧用の軽い画像（256px の WebP）を public/stickers/t/ に作る。public/stickers に画像を足したら実行する
import os
from PIL import Image
src = "public/stickers"; out = "public/stickers/t"
os.makedirs(out, exist_ok=True)
for f in os.listdir(src):
    p = os.path.join(src, f)
    if not os.path.isfile(p): continue
    im = Image.open(p).convert("RGBA"); im.thumbnail((256, 256), Image.LANCZOS)
    im.save(os.path.join(out, os.path.splitext(f)[0] + ".webp"), "WEBP", quality=82, method=6)
