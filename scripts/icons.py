# Replaces the Android launcher icons and the launch screens with the project icon (icon.png)
from PIL import Image, ImageDraw
import glob
import os

res = "android/app/src/main/res"
src = Image.open("icon.png").convert("RGBA")
legacy = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
fore = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}
for d, px in legacy.items():
    out = f"{res}/mipmap-{d}"
    im = src.resize((px, px), Image.LANCZOS)
    im.save(f"{out}/ic_launcher.png")
    mask = Image.new("L", (px, px), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, px - 1, px - 1), fill=255)
    rnd = Image.new("RGBA", (px, px), (0, 0, 0, 0)); rnd.paste(im, (0, 0), mask)
    rnd.save(f"{out}/ic_launcher_round.png")
for d, px in fore.items():
    inner = int(px * 0.62)
    canvas = Image.new("RGBA", (px, px), (0, 0, 0, 0))
    canvas.paste(src.resize((inner, inner), Image.LANCZOS), ((px - inner) // 2, (px - inner) // 2))
    canvas.save(f"{res}/mipmap-{d}/ic_launcher_foreground.png")
with open(f"{res}/values/ic_launcher_background.xml", "w") as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1F6F68</color>\n</resources>\n')

# Launch screen: the same mark on the brand colour, at every size Capacitor ships.
for path in sorted(glob.glob(f"{res}/drawable*/splash.png")):
    w, h = Image.open(path).size
    canvas = Image.new("RGBA", (w, h), (31, 111, 104, 255))
    side = int(min(w, h) * 0.42)
    mask = Image.new("L", (side, side), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, side - 1, side - 1), fill=255)
    rounded = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    rounded.paste(src.resize((side, side), Image.LANCZOS), (0, 0), mask)
    canvas.paste(rounded, ((w - side) // 2, (h - side) // 2), rounded)
    canvas.save(path)
    print(f"splash {path} {w}x{h}")

print("icons updated")
