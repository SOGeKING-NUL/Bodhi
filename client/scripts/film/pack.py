"""Cuts up what shoot.mjs shot, compresses it, and writes public/film/: for each time of day the film in four files, and files.json.

    python scripts/film/pack.py <raw folder> <public/film> light dusk dark        (shoot.mjs calls it)

Where the camera stands still, a frame is kept as patches: the boxes in which it differs from a plate, the picture of the room at rest. Where the
camera travels a frame is one whole picture. Every frame is then put together again from the compressed pictures and compared with what was shot.
The four files: the picture the scene opens on, an ordinary image, which the page shows before any script has run; one frame in four; the rest; and the list of every
picture and frame (components/cabin/scene/filmPlayer.ts says what is in it). They are named after their contents, so a browser never puts old and new pictures together. files.json is
part of the page's own code: the name of each list and first picture, and where on the film's plane that picture is (a tangent of 1 is 1).
"""
import hashlib, io, json, re, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

raw, out, times = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
# Chromium opens AVIF as fast as WebP and it is a third to a half lighter; everything else gets WebP, which every iPhone the site runs on has long known.
QUALITY = {"webp": {"plate": 80, "patch": 76, "whole": 66, "head": 80}, "avif": {"plate": 57, "patch": 54, "whole": 45, "head": 60}}
HOW = {"webp": {"method": 4, "use_sharp_yuv": True, "exact": True}, "avif": {"speed": 7, "max_threads": 1}}
ENDS = {"plate": "", "list": ".json"}  # what a server knows, it sends as it should: an image, and text it may compress
CHANGED = 6    # how many of 255 levels a pixel must differ by to be part of a patch
CELL = 8       # px: the grid on which neighbouring changes are gathered into one patch
HERO = Path(__file__).parents[2] / "components/cabin/scene/Hero.tsx"
STILLS = [float(p) for p in re.findall(r"<Still p=\{([\d.]+)\}", HERO.read_text(encoding="utf-8"))]  # the frames shown to visitors who want no motion come with the first file


def encode(rgba, use, kind):
    picture = Image.fromarray(rgba)
    if rgba[..., 3].min() == 255: picture = picture.convert("RGB")
    elif use != "head":  # (a head has its true colours under its soft edge) past the room's edge its own colour runs on, or the compression would mix black into the edge
        near = np.asarray(picture.convert("RGBa").filter(ImageFilter.BoxBlur(8))).astype(np.float32)
        runs_on = near[..., :3] * 255 / np.maximum(near[..., 3:], 1)
        runs_on[near[..., 3] == 0] = rgba[..., :3][rgba[..., 3] > 0].mean(axis=0)
        picture = Image.fromarray(np.dstack([np.where(rgba[..., 3:] == 255, rgba[..., :3], runs_on.clip(0, 255)).astype(np.uint8), rgba[..., 3]]))
    data = io.BytesIO()
    picture.save(data, kind.upper(), quality=QUALITY[kind][use], **HOW[kind])
    return data.getvalue()


def spread(mask, px):
    """The mask grown by `px` on every side. (Pillow's MaxFilter does the same, sixty times slower.)"""
    for _ in range(2):
        mask, was = mask.T.copy(), mask.T
        for n in range(1, px + 1): mask[n:] |= was[:-n]; mask[:-n] |= was[n:]
    return mask


def islands(mask):
    """The boxes, x0 y0 x1 y1, of the parts of a mask that do not touch, joined again wherever one box is no dearer than two."""
    h, w = mask.shape
    grid = np.pad(mask, ((0, -h % CELL), (0, -w % CELL))).reshape(-(-h // CELL), CELL, -1, CELL).any(axis=(1, 3))
    left, found = set(zip(*(n.tolist() for n in np.nonzero(grid)))), []
    while left:
        todo, part = [left.pop()], []
        while todo:
            r, c = todo.pop()
            part.append((r, c))
            for n in [(r + i, c + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]:
                if n in left: left.remove(n); todo.append(n)
        rows, cols = zip(*part)
        y0, x0, y1, x1 = min(rows) * CELL, min(cols) * CELL, min(h, (max(rows) + 1) * CELL), min(w, (max(cols) + 1) * CELL)
        ys, xs = np.nonzero(mask[y0:y1, x0:x1])
        found.append((x0 + int(xs.min()), y0 + int(ys.min()), x0 + int(xs.max()) + 1, y0 + int(ys.max()) + 1))
    size = lambda b: (b[2] - b[0]) * (b[3] - b[1]) + 6000  # a picture of its own costs about as much as so many pixels
    both = lambda a, b: (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))
    while True:
        pairs = [(size(both(a, b)) - size(a) - size(b), i, j) for i, a in enumerate(found) for j, b in enumerate(found[:i])]
        if not pairs or min(pairs)[0] > 0: return found
        _, i, j = min(pairs)
        found = [b for k, b in enumerate(found) if k not in (i, j)] + [both(found[i], found[j])]


def film(time):
    takes = json.loads((raw / time / "takes.json").read_text())
    of = lambda shot, kind: [t for t in takes if t["kind"] == kind and shot in (None, t["shot"])]
    load = lambda take: np.asarray(Image.open(raw / time / take["file"]).convert("RGBA"))
    pictures, known = [], {}

    def keep(rgba, x, y, use):
        """Puts a picture on the film's list, once however many frames show it, and says which one it is."""
        key = (rgba.tobytes(), rgba.shape, x, y)
        if key not in known:
            known[key] = len(pictures)
            pictures.append({"rgba": rgba, "box": [x, y, rgba.shape[1], rgba.shape[0]], "use": use})
        return known[key]

    def patches(frame, base, take):
        """The boxes in which `frame` is not the picture `base`."""
        return [(x0, y0, x1, y1) for x0, y0, x1, y1 in islands(spread(np.abs(frame.astype(np.int16) - base).max(axis=2) > CHANGED, 2))]

    plates = {shot: [(t, load(t)) for t in of(shot, "plate")] for shot in ("model", "lit", "seat")}
    plate = lambda shot, i: keep(plates[shot][i][1].copy(), plates[shot][i][0]["x"], plates[shot][i][0]["y"], "plate")
    room, (unlit, lamp) = plates["model"][0][1], (p[1].astype(np.float32) for p in plates["lit"])
    shut, lit, seat = plate("model", 0), plate("lit", 1), plate("seat", 0)
    # the room with its door open and nobody in it: the middle value of the frames in which only she moves
    walk, first = [t for t in of("model", "frame") if t["ajar"]], plates["model"][0][0]
    empty = np.median(np.stack([load(t) for t in walk[::max(1, len(walk) // 9)]]), axis=0).astype(np.uint8) if walk else room
    ajar = [[keep(empty[y0:y1, x0:x1].copy(), first["x"] + x0, first["y"] + y0, "plate")] for x0, y0, x1, y1 in patches(empty, room, first)]
    bases = {"model": [([[shut]], room), ([[shut], *ajar], empty)], "seat": [([[seat]], plates["seat"][0][1])]}
    gain = (lamp - unlit)[..., :3].sum(axis=2)

    def cut(take):
        """The base a frame lies on, and the boxes to lay over it."""
        shot, frame = take["shot"], load(take).copy()
        if shot not in plates: return frame, [], [(0, 0, take["w"], take["h"])]
        solid = plates[shot][0][1][..., 3]
        for _ in range(12):  # with the door open there is a crack over its threshold: it takes the colour of what is above it
            crack = frame[..., 3] < solid
            if not crack.any(): break
            frame[1:][crack[1:]] = frame[:-1][crack[1:]]
        choice = bases.get(shot)
        if not choice:  # the lamp: a share of the lit plate over the unlit one, which is right to half a level
            share = round(float(np.clip(np.median(((frame - unlit)[..., :3].sum(axis=2))[gain > 15] / gain[gain > 15]), 0, 1)), 3)
            choice = [([[lit]] if share == 1 else [[shut], [lit, share]] if share else [[shut]], np.round(unlit * (1 - share) + lamp * share).astype(np.uint8))]
        return min(((frame, layers, patches(frame, base, take)) for layers, base in choice), key=lambda c: sum((b[2] - b[0]) * (b[3] - b[1]) for b in c[2]))

    def look(take, rest):
        """Her head as `take` has it, cut out along what is not as in `rest`, so that it can be laid over any frame of its stretch."""
        frame = load(take).copy()
        changed = spread(np.abs(frame.astype(np.int16) - rest).max(axis=2) > CHANGED, 2)
        x0, y0, x1, y1 = max(islands(changed), key=lambda b: changed[b[1]:b[3], b[0]:b[2]].sum())
        x0, y0, x1, y1 = max(x0 - 4, 0), max(y0 - 4, 0), x1 + 4, y1 + 4
        soft = np.asarray(Image.fromarray((changed[y0:y1, x0:x1] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)))
        return keep(np.dstack([frame[y0:y1, x0:x1, :3], soft]), take["x"] + x0, take["y"] + y0, "head")

    frames, planes = [], []
    with ThreadPoolExecutor(8) as pool:
        for take, (frame, layers, boxes) in zip(of(None, "frame"), pool.map(cut, of(None, "frame"))):
            plane = {"scale": take["scale"], "box": [take["x"], take["y"], take["w"], take["h"]]}
            if plane not in planes: planes.append(plane)
            use = "patch" if take["shot"] in plates else "whole"
            layers = [*layers, *([keep(frame[y0:y1, x0:x1].copy(), take["x"] + x0, take["y"] + y0, use)] for x0, y0, x1, y1 in boxes)]
            frames.append({"p": take["p"], "plane": planes.index(plane), "layers": layers})
        heads = []
        for shot in ("lit", "seat"):
            group = of(shot, "head")
            speaking = [t for t in group if t["p"] == group[0]["p"]]
            rest = load(next(t for t in speaking if t["face"] == "calm" and t["nod"] == 0))
            at = {f: {t["nod"]: None if f == "calm" and t["nod"] == 0 else look(t, rest) for t in speaking if t["face"] == f} for f in ("calm", "speak", "blink")}
            quiet = next(t for t in group if t["face"] == "blink" and t["p"] != group[0]["p"])
            heads.append({"shot": shot, "calm": [at["calm"][n] for n in sorted(at["calm"])], "speak": [at["speak"][n] for n in sorted(at["speak"])], "blink": at["blink"][0], "restBlink": look(quiet, plates[shot][-1][1])})
        for kind in QUALITY:
            for picture, data in zip(pictures, pool.map(lambda p: encode(p["rgba"], p["use"], kind), pictures)): picture[kind] = data
        off = list(pool.map(lambda f, t: compare(f, t, pictures, planes, load), frames, of(None, "frame")))
    return pictures, planes, frames, heads, off


def compare(frame, take, pictures, planes, load):
    """A frame put together from the WebP pictures, as a player does it, against what was shot: the mean error, and the share of the picture that is far off, in %."""
    x0, y0, w, h = planes[frame["plane"]]["box"]
    whole = Image.new("RGBA", (w, h))
    for i, *share in frame["layers"]:
        (x, y, *_), picture = pictures[i]["box"], Image.open(io.BytesIO(pictures[i]["webp"])).convert("RGBA")
        if share: picture.putalpha(picture.getchannel("A").point(lambda v: round(v * share[0])))
        whole.alpha_composite(picture.crop((max(0, x0 - x), max(0, y0 - y), picture.width, picture.height)), (max(0, x - x0), max(0, y - y0)))
    shot = load(take)
    error = np.abs(np.asarray(whole).astype(np.int16) - shot)[..., :3].max(axis=2)[shot[..., 3] > 250]
    return float(error.mean()), float((error > 40).mean() * 100)


def write(time, pictures, planes, frames, heads):
    """The plate: the picture of the first frame. The first file: the plates, one frame in four, the stills. The second: the rest, each pass halving the gaps, and her head last."""
    stills = [min(range(len(frames)), key=lambda i: abs(frames[i]["p"] - p)) for p in STILLS]
    assert len(frames[0]["layers"]) == 1, "the scene opens on one picture"
    passes = [[0], [i for i in range(len(frames)) if i % 4 == 0 or i in stills or i == len(frames) - 1], [*range(2, len(frames), 4), *range(1, len(frames), 2)]]
    order, begins = {}, [0]
    for some in passes:
        for f in some:
            for i, *_ in frames[f]["layers"]: order.setdefault(i, len(order))
        begins.append(len(order))
    for h in heads:
        for i in (*h["calm"], *h["speak"], h["blink"], h["restBlink"]):
            if i is not None: order.setdefault(i, len(order))
    listed, turn = [pictures[i] for i in order], lambda i: None if i is None else order[i]
    weight = {}
    for old in out.glob(f"{time}-*"): old.unlink()

    def put(part, kind, data):
        name = f"{time}-{part}-{hashlib.sha256(data).hexdigest()[:10]}.{kind}{ENDS.get(part, '.bin')}"
        (out / name).write_bytes(data)
        weight[f"{kind} {part}"] = round(len(data) / 1024)
        return name

    for kind in QUALITY:
        plate, first, rest = (b"".join(p[kind] for p in listed[a:b]) for a, b in zip(begins[:3], [*begins[1:3], None]))
        put("list", kind, json.dumps({
            "files": [put("plate", kind, plate), put("first", kind, first), put("rest", kind, rest)], "from": begins[:3],
            "pictures": [[*p["box"], len(p[kind])] for p in listed],
            "planes": [[p["scale"], *p["box"]] for p in planes],
            "frames": [[f["p"], f["plane"], *(turn(i) if not share else [turn(i), *share] for i, *share in f["layers"])] for f in frames],
            "heads": {h["shot"]: {"calm": [turn(i) for i in h["calm"]], "speak": [turn(i) for i in h["speak"]], "blink": turn(h["blink"]), "restBlink": turn(h["restBlink"])} for h in heads},
        }, separators=(",", ":")).encode())
    return weight


def name_all():
    """files.json, read from the folder: the times of day are packed side by side, and whoever ends last finds them all there."""
    names = {}
    for path in sorted(out.glob("*-list-*.json")):
        book, (time, _, rest) = json.loads(path.read_bytes()), path.name.split("-")
        scale, box = book["planes"][book["frames"][0][1]][0], book["pictures"][0][:4]
        names.setdefault(time, {"box": [round(n / scale, 6) for n in box]})[rest.split(".")[1]] = [path.name, book["files"][0]]
    (out / "files.json").write_text(json.dumps(names, separators=(",", ":")))


if __name__ == "__main__":
    out.mkdir(parents=True, exist_ok=True)
    for time in times:
        pictures, planes, frames, heads, off = film(time)
        worst = max(range(len(off)), key=lambda i: off[i][1])
        print(f"{time}: {len(frames)} frames from {len(pictures)} pictures; put together again they are off by {sum(o[0] for o in off) / len(off):.1f} of 255 on average, worst at {frames[worst]['p']} ({off[worst][1]:.2f}% of it off by over 40)")
        if off[worst][1] > 1: sys.exit("that frame is not what was shot: nothing written")
        weight = write(time, pictures, planes, frames, heads)
        name_all()
        print("  KB:", ", ".join(f"{k} {v}" for k, v in weight.items()), flush=True)
