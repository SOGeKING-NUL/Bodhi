"""Draws the page background: a mosaic (terrazzo) floor, the kind in every college corridor.
One seamless SVG tile per variant, into public/tex/. Run: python scripts/mosaic.py
All chips of one colour are one path. The browser draws the whole tile again for every piece of the page it paints, and 894 paths
of their own took it 10 ms and more each time; four take less than one. They are the same picture, because chips never touch."""
import math, random

SIZE = 720
# (fill, share of chips). Chips are only a shade away from the page, so text stays easy to read on top.
# (colour, opacity, share of chips). White and black at low opacity, so the same floor works on any colour option.
CHIPS = {
    "light": [("#FFFFFF", .62, .40), ("#1E2420", .045, .30), ("#1E2420", .075, .18), ("#FFFFFF", .34, .12)],
    "dark": [("#FFFFFF", .04, .40), ("#000000", .15, .30), ("#FFFFFF", .065, .18), ("#000000", .08, .12)],
}

def chip(rng, r):
    """An irregular stone chip: a convex polygon with 5 to 7 corners."""
    n = rng.choice([5, 5, 6, 6, 7]); start = rng.uniform(0, math.tau)
    angles = sorted(start + (i + rng.uniform(-.32, .32)) * math.tau / n for i in range(n))
    squash, turn = rng.uniform(.55, 1), rng.uniform(0, math.pi)
    pts = []
    for a in angles:
        x, y = math.cos(a) * r * rng.uniform(.78, 1.08), math.sin(a) * r * squash * rng.uniform(.78, 1.08)
        pts.append((x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn)))
    return pts

def tile(variant):
    rng = random.Random(7)  # the same floor in both variants
    placed, paths = [], {}  # paths: for each colour, the outlines of its chips
    fills = [f'fill="{f}" fill-opacity="{o}"' for f, o, share in CHIPS[variant] for _ in range(round(share * 100))]
    for _ in range(6000):
        r = rng.choice([3, 3, 4, 4, 5, 6, 7, 9, 13]) * rng.uniform(.85, 1.15)
        x, y = rng.uniform(0, SIZE), rng.uniform(0, SIZE)
        # keep a seam of grout round every chip, measured across the tile's edges too
        if any(math.hypot(min(abs(x - px), SIZE - abs(x - px)), min(abs(y - py), SIZE - abs(y - py))) < r + pr + 8 for px, py, pr in placed):
            continue
        placed.append((x, y, r)); pts = chip(rng, r); fill = rng.choice(fills)
        for dx in (-SIZE, 0, SIZE):
            for dy in (-SIZE, 0, SIZE):
                if -r * 1.2 <= x + dx <= SIZE + r * 1.2 and -r * 1.2 <= y + dy <= SIZE + r * 1.2:
                    paths[fill] = paths.get(fill, "") + "M" + "L".join(f"{x + dx + px:.1f} {y + dy + py:.1f}" for px, py in pts) + "Z"
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{SIZE}" height="{SIZE}" viewBox="0 0 {SIZE} {SIZE}">' + "".join(f'<path {fill} d="{d}"/>' for fill, d in paths.items()) + "</svg>"
    open(f"public/tex/mosaic-{variant}.svg", "w", encoding="utf8", newline="\n").write(svg)
    print(variant, len(placed), "chips,", len(svg) // 1024, "KB")

for v in CHIPS: tile(v)
