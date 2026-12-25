"""Bundle src, the new WebP stage and cast, and the four original PNGs already in index.html."""
import argparse
import base64
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "src"
INDEX = ROOT / "index.html"
IMAGES = ("opening", "ending", "frog", "otter")
ASSET_START = "/* EMBEDDED ART START */"
ASSET_END = "/* EMBEDDED ART END */"
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
PNG_CHUNKS = {b"IHDR", b"PLTE", b"IDAT", b"IEND", b"tRNS", b"gAMA", b"cHRM", b"sRGB", b"iCCP"}


def image_only(data):
    if not data.startswith(PNG_SIGNATURE):
        raise ValueError("Expected a PNG image")
    chunks = [PNG_SIGNATURE]
    offset = len(PNG_SIGNATURE)
    while offset < len(data):
        size, kind = struct.unpack_from(">I4s", data, offset)
        end = offset + size + 12
        if end > len(data):
            raise ValueError("Incomplete PNG chunk")
        if kind in PNG_CHUNKS:
            chunks.append(data[offset:end])
        if kind == b"IEND":
            return b"".join(chunks)
        offset = end
    raise ValueError("Missing PNG end chunk")


def art_from_index():
    payload = INDEX.read_text(encoding="utf-8").split(ASSET_START, 1)[1].split(ASSET_END, 1)[0]
    values = json.loads(payload.strip().removeprefix("const EMBEDDED = ").removesuffix(";"))
    if set(values) != set(IMAGES):
        raise ValueError("Index must embed the four gameplay images")
    return {name: base64.b64decode(values[name].removeprefix("data:image/png;base64,"), validate=True)
            for name in IMAGES}


def build(assets):
    encoding = {name: "data:image/png;base64," + base64.b64encode(image_only(assets[name])).decode("ascii")
                for name in IMAGES}
    embedded = f"{ASSET_START}\nconst EMBEDDED = {json.dumps(encoding)};\n{ASSET_END}"
    terrace = {name: "data:image/webp;base64," + base64.b64encode(
        (SOURCE / "art" / f"{name}.webp").read_bytes()).decode("ascii") for name in ("date", "lake")}
    embedded += f"\nconst TERRACE = {json.dumps(terrace)};"
    program = "\n".join((SOURCE / name).read_text(encoding="utf-8") for name in ("arena.js", "fields.js", "modes.js", "skills.js", "profile.js", "sync.js", "relay.js", "round.js", "party.js", "paint.js", "decor.js", "showtime.js", "game.js", "training.js", "lobby.js", "progress.js", "finale.js", "friends.js", "date.js", "tea-art.js", "teahouse.js"))
    page = (SOURCE / "shell.html").read_text(encoding="utf-8")
    qr_license = (SOURCE / "vendor" / "QR-LICENSE.txt").read_text(encoding="utf-8")
    qr_library = (SOURCE / "vendor" / "qrcode.js").read_text(encoding="utf-8")
    return (page.replace("/* INLINE CSS */", "\n".join((SOURCE / name).read_text(encoding="utf-8") for name in ("style.css", "festival.css", "season.css", "friends.css", "date.css")))
            .replace("/* INLINE ASSETS */", embedded)
            .replace("/* DANCE TRACK */", "data:audio/wav;base64," + base64.b64encode((SOURCE / "sway.wav").read_bytes()).decode("ascii"))
            .replace("/* QR LIBRARY */", f"/* {qr_license} */\n{qr_library}")
            .replace("/* INLINE GAME */", program))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--assets-dir", type=Path, help="Optional directory with the four named PNGs")
    parser.add_argument("--check", action="store_true", help="Check reproducibility without writing")
    args = parser.parse_args()
    assets = ({name: (args.assets_dir / f"{name}.png").read_bytes() for name in IMAGES}
              if args.assets_dir else art_from_index())
    generated = build(assets)
    if args.check:
        if generated != INDEX.read_text(encoding="utf-8"):
            parser.exit(1, "index.html needs to be rebuilt\n")
    else:
        INDEX.write_text(generated, encoding="utf-8")


if __name__ == "__main__":
    main()
