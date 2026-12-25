"""Bundle the game and its artwork into a single, progressively playable HTML."""
import argparse
import base64
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "src"
INDEX = ROOT / "index.html"
IMAGES = ("opening", "ending", "frog", "otter")
TERRACE = ("frog", "lake", "date")
ARENA = ("otter", "ending", "opening", "kitchen", "chef", "dishes", "flame", "podium", "pier", "pumps", "keeper", "deadpan", "study")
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


def asset_scripts(names, assets_dir):
    # Separate scripts let the parser paint progress and decode each completed image.
    result = []
    for name in names:
        if assets_dir and name in IMAGES:
            data = image_only((assets_dir / f"{name}.png").read_bytes())
            kind = "png"
        elif name == "deadpan":
            data = (SOURCE / "art" / "deadpan.jpg").read_bytes()
            if not data.startswith(b"\xff\xd8\xff"):
                raise ValueError("Invalid JPEG end photo")
            kind = "jpeg"
        else:
            data = (SOURCE / "art" / f"{name}.webp").read_bytes()
            if not (data.startswith(b"RIFF") and data[8:12] == b"WEBP"):
                raise ValueError(f"Invalid WebP asset {name}")
            kind = "webp"
        url = f"data:image/{kind};base64," + base64.b64encode(data).decode("ascii")
        result.append(f'<script>receiveArt("{name}","{url}");</script>')
    return "\n".join(result)


def build(assets_dir):
    program = "\n".join((SOURCE / name).read_text(encoding="utf-8") for name in ("arena.js", "fields.js", "modes.js", "skills.js", "kitchen.js", "profile.js", "sync.js", "relay.js", "round.js", "party.js", "paint.js", "decor.js", "showtime.js", "game.js", "training.js", "lobby.js", "progress.js", "finale.js", "friends.js", "date.js", "duet.js", "tea-art.js", "teahouse.js", "duet-ui.js", "wok-art.js", "kitchen-ui.js", "cheer-art.js", "cheer.js", "breeze.js", "breeze-art.js", "breeze-fan.js", "breeze-ui.js", "pomodoro.js", "pomodoro-ui.js"))
    for name in ("rings", "relay", "clean"):
        sample = (SOURCE / "fx" / f"{name}.mp3").read_bytes()
        program = program.replace(f"/* FX {name} */", base64.b64encode(sample).decode("ascii"))
    page = (SOURCE / "shell.html").read_text(encoding="utf-8")
    qr_license = (SOURCE / "vendor" / "QR-LICENSE.txt").read_text(encoding="utf-8")
    qr_library = (SOURCE / "vendor" / "qrcode.js").read_text(encoding="utf-8")
    return (page.replace("/* INLINE CSS */", "\n".join((SOURCE / name).read_text(encoding="utf-8") for name in ("style.css", "festival.css", "season.css", "friends.css", "date.css", "duet.css", "kitchen.css", "cheer.css", "breeze.css", "pomodoro.css")))
            .replace("{{ART_COUNT}}", str(len(TERRACE) + len(ARENA)))
            .replace("<!-- DATE ASSETS -->", asset_scripts(TERRACE, assets_dir))
            .replace("<!-- ARENA ASSETS -->", asset_scripts(ARENA, assets_dir))
            .replace("/* DANCE TRACK */", "data:audio/wav;base64," + base64.b64encode((SOURCE / "sway.wav").read_bytes()).decode("ascii"))
            .replace("/* QR LIBRARY */", f"/* {qr_license} */\n{qr_library}")
            .replace("/* INLINE GAME */", program))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--assets-dir", type=Path, help="Optional directory with the four named PNGs")
    parser.add_argument("--check", action="store_true", help="Check reproducibility without writing")
    args = parser.parse_args()
    generated = build(args.assets_dir)
    if args.check:
        if generated != INDEX.read_text(encoding="utf-8"):
            parser.exit(1, "index.html needs to be rebuilt\n")
    else:
        INDEX.write_text(generated, encoding="utf-8")


if __name__ == "__main__":
    main()
