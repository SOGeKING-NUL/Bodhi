"""The colour options that were not chosen, for the lab. The owner chose Kajal: its values are in app/lab/_theme/palette.css, and are only checked here.
Each option keeps the lightness of every role in the first (green) palette, so
contrast holds, and changes only hue and strength. Writes app/lab/_theme/palettes.css and prints a contrast check.
Run: python scripts/palettes.py"""
import math

def oklch(L, C, h):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l, m, s = (L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.2914855480 * b) ** 3
    rgb = (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.7076147010 * s)
    clipped = any(x < -.002 or x > 1.002 for x in rgb)
    return "#%02X%02X%02X" % tuple(round(255 * (12.92 * x if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055)) for x in (min(1, max(0, v)) for v in rgb)), clipped

def lum(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    v = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]

def contrast(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + .05) / (y + .05)

# name: label, what it is, primary (hue, strength, lightness in light), paper (hue, strength), room (hue, strength)
PALETTES = {
    "neel":  dict(label="Neel",  note="Blue ink, the colour exams are written in.", hue=262, c=1.50, L=.44, paper=(255, .55), room=(250, .75)),
    "mor":   dict(label="Mor",   note="Peacock teal.",                              hue=212, c=0.98, L=.45, paper=(205, .70), room=(205, .90)),
    "jamun": dict(label="Jamun", note="Deep plum.",                                 hue=322, c=1.30, L=.41, paper=(325, .50), room=(322, .70)),
    "kajal": dict(label="Kajal", note="Charcoal on stone; the lamp and the people carry the colour.", hue=75, c=0.10, L=.27, paper=(85, .42), room=(80, .32)),
}

def light(p):
    H, k, (N, t) = p["hue"], p["c"], p["paper"]
    L = p["L"]
    return {
        "canvas": (.962, .021 * t, N), "canvas-2": (.922, .034 * t, N), "sheet": (.993, .006 * t, N), "control": (.940, .026 * t, N),
        "line": (.868, .034 * t, N), "line-2": (.605, .040 * t, N),
        "ink": (.255, .020 * t, N), "ink-2": (.440, .026 * t, N), "ink-3": (.525, .026 * t, N),
        "green": (L, .090 * k, H), "green-hi": (L - .05, .084 * k, H), "green-deep": (L - .115, .070 * k, H), "green-soft": (.905, min(.055 * k, .06), H), "on-green": (.993, .004, N),
        "wipe": (L, .090 * k, H), "on-wipe": (.993, .004, N),
    }

def dark(p):
    H, k, (N, t) = p["hue"], p["c"], p["paper"]
    neutral = p["c"] < .3  # kajal: light buttons on the dark page
    P = (.915, .012, H) if neutral else (.800, min(.095 * k, .105), H)
    return {
        "canvas": (.302, .006 * t, N), "canvas-2": (.268, .006 * t, N), "sheet": (.345, .007 * t, N), "control": (.392, .008 * t, N),
        "line": (.430, .010 * t, N), "line-2": (.645, .016 * t, N),
        "ink": (.940, .006 * t, N), "ink-2": (.800, .012 * t, N), "ink-3": (.728, .013 * t, N),
        "green": P, "green-hi": (min(P[0] + .05, .975), P[1] * .92, H), "green-deep": (P[0] - .16, P[1] * .95, H), "green-soft": (.420, min(.045 * k, .05), H), "on-green": (.235, min(.032 * k, .04), H),
        "wipe": (.420, min(.045 * k, .05), H), "on-wipe": (.940, .006 * t, N),
    }

GREEN_LIGHT = "--b-canvas: #ECF6E8; --b-canvas-2: #DAEBD6; --b-sheet: #FBFEFA; --b-control: #E3EFE0; --b-line: #C8DAC5; --b-line-2: #728974; --b-ink: #1A261F; --b-ink-2: #46574C; --b-ink-3: #5E6F63; --b-green: #246540; --b-green-hi: #1A5634; --b-green-deep: #124227; --b-green-soft: #C8EACC; --b-on-green: #FBFEFA; --b-wipe: #246540; --b-on-wipe: #FBFEFA;"
GREEN_DARK = "--b-canvas: #2C2F2D; --b-canvas-2: #242725; --b-sheet: #363A38; --b-control: #424744; --b-line: #4C514D; --b-line-2: #869189; --b-ink: #E8ECE9; --b-ink-2: #B8C0BA; --b-ink-3: #A1AAA3; --b-green: #8DD0A1; --b-green-hi: #A1DFB3; --b-green-deep: #5E9C73; --b-green-soft: #395442; --b-on-green: #112318; --b-wipe: #395442; --b-on-wipe: #E8ECE9;"
GREEN = dict(label="Pista", note="Bottle green, as built first.", hue=155, c=1.0, L=.455, paper=(138, 1.0), room=(150, 1.0))

def dusk(p):
    """The day with the sun gone: every surface a step dimmer, text and buttons a step darker to keep their contrast."""
    H, k, (N, t) = p["hue"], p["c"], p["paper"]
    L = p["L"] - .03
    return {
        "canvas": (.885, .020 * t, N), "canvas-2": (.845, .030 * t, N), "sheet": (.935, .010 * t, N), "control": (.862, .024 * t, N),
        "line": (.790, .030 * t, N), "line-2": (.550, .036 * t, N),
        "ink": (.235, .020 * t, N), "ink-2": (.395, .026 * t, N), "ink-3": (.455, .026 * t, N),
        "green": (L, .090 * k, H), "green-hi": (L - .05, .084 * k, H), "green-deep": (L - .11, .070 * k, H), "green-soft": (.835, min(.050 * k, .055), H), "on-green": (.975, .004, N),
        "wipe": (L, .090 * k, H), "on-wipe": (.975, .004, N),
        "gold": (.800, .135, 78), "gold-hi": (.830, .125, 80), "gold-deep": (.670, .130, 72), "gold-mark": (.540, .120, 68), "gold-soft": (.895, .060, 88), "gold-ink": (.415, .090, 68), "on-gold": (.250, .030, 78),
        "red": (.450, .140, 25), "red-soft": (.875, .034, 25), "on-red": (.985, .006, 60),
    }
DUSK_PAIRS = [("gold-ink", "canvas"), ("gold-ink", "sheet"), ("gold-ink", "gold-soft"), ("red", "canvas"), ("red", "sheet"), ("red", "red-soft"), ("on-red", "red"), ("on-gold", "gold")]
DUSK_EXTRA = "--b-floor: url(/tex/mosaic-light.svg); --b-pool: 54%; --b-hl: 46%; --b-shade: 26 38 31; --b-veil: rgb(26 38 31 / .5);"

PAIRS = [("ink", "canvas"), ("ink-2", "canvas"), ("ink-2", "control"), ("ink-3", "canvas"), ("ink-3", "sheet"), ("green", "canvas"), ("green", "sheet"), ("green", "control"), ("green", "green-soft"), ("on-green", "green"), ("on-green", "green-hi"), ("on-wipe", "wipe"), ("ink", "green-soft")]
GOLD = {"light": ("#7D4F12", "#F6B84D", "#2A2011", "#A23937"), "dark": ("#F3CD87", "#F1C272", "#2A2011", "#F3A099")}  # gold-ink, gold, on-gold, red

css = ["/* Lab only. Written by scripts/palettes.py: the colours that were not chosen, at the three times of day (the picker is PalettePicker.tsx).",
       "   Kajal, the one that was, is in palette.css, which is all that the site loads. */",
       f'html:has([data-lab][data-palette="green"]) {{ {GREEN_LIGHT} }}', f'html:has([data-lab][data-palette="green"][data-theme="dark"]) {{ {GREEN_DARK} }}']
for name, p in PALETTES.items():
    for variant, make in (("light", light), ("dark", dark)):
        vals = {k: oklch(*v) for k, v in make(p).items()}
        bad = [f"{a}/{b} {contrast(vals[a][0], vals[b][0]):.1f}" for a, b in PAIRS if contrast(vals[a][0], vals[b][0]) < 4.5]
        gi, g, og, red = GOLD[variant]
        bad += [f"{n} {contrast(c, vals[bg][0]):.1f}" for n, c, bg in (("gold-ink/canvas", gi, "canvas"), ("gold-ink/sheet", gi, "sheet"), ("red/canvas", red, "canvas"), ("red/sheet", red, "sheet")) if contrast(c, vals[bg][0]) < 4.5]
        clipped = [k for k, v in vals.items() if v[1]]
        print(f"{name:6} {variant:5} primary {vals['green'][0]} canvas {vals['canvas'][0]} sheet {vals['sheet'][0]}  low: {bad or 'none'}  clipped: {clipped or 'none'}")
        sel = f'html:has([data-lab][data-palette="{name}"]' + ('[data-theme="dark"])' if variant == "dark" else ")")
        if name != "kajal": css.append(f"{sel} {{ " + " ".join(f"--b-{k}: {v[0]};" for k, v in vals.items()) + " }")
for name, p in {"green": GREEN, **PALETTES}.items():
    vals = {k: oklch(*v) for k, v in dusk(p).items()}
    bad = [f"{a}/{b} {contrast(vals[a][0], vals[b][0]):.1f}" for a, b in PAIRS + DUSK_PAIRS if contrast(vals[a][0], vals[b][0]) < 4.5]
    mark = contrast(vals["gold-mark"][0], vals["canvas"][0])
    print(f"{name:6} dusk  primary {vals['green'][0]} canvas {vals['canvas'][0]} sheet {vals['sheet'][0]}  low: {bad or 'none'}  gold mark on canvas {mark:.1f}")
    sel = f'html:has([data-lab][data-palette="{name}"][data-theme="dusk"])'
    if name != "kajal": css.append(f"{sel} {{ " + " ".join(f"--b-{k}: {v[0]};" for k, v in vals.items()) + " " + DUSK_EXTRA + " }")
open("app/lab/_theme/palettes.css", "w", encoding="utf8", newline="\n").write("\n".join(css) + "\n")
import json
json.dump({n: {k: p[k] for k in ("label", "note", "hue", "room")} | {"swatch": oklch(*light(p)["green"])[0]} for n, p in PALETTES.items()}, open("app/lab/_theme/palettes.json", "w", encoding="utf8"), indent=1)
