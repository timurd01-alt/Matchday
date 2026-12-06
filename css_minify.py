"""Strip comments and indentation from stylesheets at deploy time.

The source stylesheets keep their comments: they record why a rule exists,
which is what stops the next change from undoing it. Visitors' browsers have
no use for them, and styles.css blocks first paint, so the deploy job ships
the copy in _site/ without them. ``ui_audit.audit_render_budget`` measures
the same output, so the budget is judged on the bytes a phone downloads.

Only two things are removed, and neither can change what a rule means:

* ``/* ... */`` comments outside strings. A comment produces no token in
  CSS, so deleting it is what the browser already does.
* Whitespace around line breaks. CSS strings cannot hold a raw newline, so a
  line break is always between tokens, and one newline keeps them apart.

Usage: ``python css_minify.py FILE.css [FILE.css ...]`` rewrites in place.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

_LINE_BREAK = re.compile(r"[ \t\r]*\n\s*")


def minify(css: str) -> str:
    out: list[str] = []
    i, n = 0, len(css)
    while i < n:
        char = css[i]
        if char in "\"'":
            j = i + 1
            while j < n and css[j] != char:
                j += 2 if css[j] == "\\" else 1
            out.append(css[i:j + 1])
            i = j + 1
        elif css.startswith("/*", i):
            end = css.find("*/", i + 2)
            i = n if end < 0 else end + 2
        else:
            out.append(char)
            i += 1
    text = _LINE_BREAK.sub("\n", "".join(out)).strip()
    return text + "\n" if text else ""


def shipped_size(path: Path) -> int:
    """Bytes of ``path`` as the deploy job ships it."""
    if path.suffix.lower() != ".css":
        return path.stat().st_size
    return len(minify(path.read_text(encoding="utf-8")).encode("utf-8"))


def main(argv: list[str]) -> int:
    for name in argv:
        path = Path(name)
        before = path.stat().st_size
        path.write_text(minify(path.read_text(encoding="utf-8")),
                        encoding="utf-8", newline="")
        print(f"{path}: {before:,} -> {path.stat().st_size:,} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
