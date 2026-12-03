#!/usr/bin/env python3
"""Génère l'icône TACTX MW « Nothing icon pack » : plaque sombre, pictogramme blanc au trait fin (courbes de niveau + repère), point rouge.
Produit : res/drawable/ic_launcher_foreground.xml (vector, + calque monochrome), res/values/ic_launcher_background.xml, mipmaps PNG, splash."""
import math, os, subprocess, tempfile
from PIL import Image
RES = os.path.join(os.path.dirname(__file__), "..", "android", "app", "src", "main", "res")
PLATE, WHITE, RED = "#1b1c1e", "#FFFFFF", "#D71921"
def loop(cx, cy, r, wob, ph):
    n = 12; pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        k = 1 + wob * (math.sin(2 * a + ph) * .6 + math.sin(3 * a + 2 * ph) * .4)
        pts.append((cx + r * k * math.cos(a), cy + r * k * math.sin(a) * .92))
    d = "M%.2f,%.2f" % pts[0]
    for i in range(n):                                           # Catmull-Rom -> Bézier
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6); c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += "C%.2f,%.2f %.2f,%.2f %.2f,%.2f" % (c1 + c2 + p2)
    return d + "Z"
C = 54
paths = [loop(C, C + 1, 23, .06, .3), loop(C + 1, C, 15, .08, 1.4), loop(C + 2, C - 1, 7.5, .10, 2.4)]
ticks = "M26,38V26H38 M70,26H82V38 M82,70V82H70 M38,82H26V70"
def svg(bg=True, mono=False, size=108):
    col = WHITE; dot = WHITE if mono else RED
    s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108" width="%d" height="%d">' % (size, size)
    if bg: s += '<rect width="108" height="108" fill="%s"/>' % PLATE
    s += '<g fill="none" stroke="%s" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' % col
    s += "".join('<path d="%s"/>' % p for p in paths) + '<path d="%s"/></g>' % ticks
    return s + '<circle cx="56" cy="53" r="2.9" fill="%s"/></svg>' % dot
def render(svgtxt, px, out, mask=None):
    f = tempfile.NamedTemporaryFile("w", suffix=".svg", delete=False); f.write(svgtxt); f.close()
    subprocess.run(["rsvg-convert", "-w", str(px), "-h", str(px), f.name, "-o", out], check=True); os.unlink(f.name)
# vector drawable (avant-plan) : même tracé ; le point central est coloré, le reste blanc
def vec(mono):
    v = '<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n'
    for p in paths + [ticks]:
        v += '  <path android:pathData="%s" android:strokeColor="#FFFFFFFF" android:strokeWidth="2.6" android:strokeLineCap="round" android:strokeLineJoin="round"/>\n' % p
    v += '  <path android:pathData="M56,53m-2.9,0a2.9,2.9 0 1,1 5.8,0a2.9,2.9 0 1,1 -5.8,0" android:fillColor="%s"/>\n</vector>\n' % ("#FFFFFFFF" if mono else "#FFD71921")
    return v
os.makedirs(RES + "/drawable", exist_ok=True)
open(RES + "/drawable/ic_launcher_foreground.xml", "w").write(vec(False))
open(RES + "/drawable/ic_launcher_monochrome.xml", "w").write(vec(True))
open(RES + "/values/ic_launcher_background.xml", "w").write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">%s</color>\n</resources>\n' % PLATE)
adaptive = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>\n</adaptive-icon>\n'
for n in ("ic_launcher.xml", "ic_launcher_round.xml"): open(RES + "/mipmap-anydpi-v26/" + n, "w").write(adaptive)
for d, px in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
    fg = RES + "/mipmap-%s/ic_launcher_foreground.png" % d
    if os.path.exists(fg): os.remove(fg)
    t = tempfile.mktemp(suffix=".png"); render(svg(), px * 4, t); im = Image.open(t).convert("RGBA").resize((px, px), Image.LANCZOS)
    m = Image.new("L", (px * 4, px * 4), 0); from PIL import ImageDraw; ImageDraw.Draw(m).ellipse((0, 0, px * 4 - 1, px * 4 - 1), fill=255); m = m.resize((px, px), Image.LANCZOS)
    rd = Image.new("RGBA", (px, px), (0, 0, 0, 0)); rd.paste(im, (0, 0), m); rd.save(RES + "/mipmap-%s/ic_launcher_round.png" % d)
    sq = Image.new("L", (px * 4, px * 4), 0); ImageDraw.Draw(sq).rounded_rectangle((0, 0, px * 4 - 1, px * 4 - 1), px * 4 // 4, fill=255); sq = sq.resize((px, px), Image.LANCZOS)
    r2 = Image.new("RGBA", (px, px), (0, 0, 0, 0)); r2.paste(im, (0, 0), sq); r2.save(RES + "/mipmap-%s/ic_launcher.png" % d); os.unlink(t)
# écran de démarrage : fond sombre, pictogramme centré
big = tempfile.mktemp(suffix=".png"); render(svg(bg=False), 512, big); g = Image.open(big).convert("RGBA")
for root, dirs, files in os.walk(RES):
    for f in files:
        if f == "splash.png":
            p = os.path.join(root, f); w, h = Image.open(p).size; s = int(min(w, h) * .30)
            im = Image.new("RGB", (w, h), "#151819"); gg = g.resize((s, s), Image.LANCZOS); im.paste(gg, ((w - s) // 2, (h - s) // 2), gg); im.save(p)
os.unlink(big)
render(svg(), 1024, os.path.join(os.path.dirname(__file__), "icon-preview.png"))
print("icône générée")
