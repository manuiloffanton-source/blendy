"""Обновление встроенных шрифтов и лицензий в автономном index.html."""
import argparse
from base64 import b64encode
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "assets" / "fonts"
FILES = {
    "cyrillic": "montserrat-cyrillic.woff2",
    "latin": "montserrat-latin.woff2",
    "baloo": "baloo2-800.woff2",
}


def render():
    html = (ROOT / "src/index.template.html").read_text(encoding="utf-8")
    fields = {}
    for key, name in FILES.items():
        fields[key] = b64encode((FONTS / name).read_bytes()).decode("ascii")
    fields["licenses"] = "\n\n".join(
        (FONTS / name).read_text(encoding="utf-8-sig")
        for name in ("OFL-Montserrat.txt", "OFL-Baloo2.txt")
    )
    for key, value in fields.items():
        marker = "{{" + key + "}}"
        if html.count(marker) != 1:
            raise ValueError(f"В шаблоне нужна одна метка {marker}")
        html = html.replace(marker, value)
    return html


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="сравнить файлы без записи")
    args = parser.parse_args()
    output = ROOT / "index.html"
    expected = render()
    if args.check:
        if output.read_text(encoding="utf-8") != expected:
            raise SystemExit("Обновите index.html командой python3 tools/embed.py")
        print("index.html соответствует исходнику и файлам шрифтов.")
    else:
        output.write_bytes(expected.encode("utf-8"))
