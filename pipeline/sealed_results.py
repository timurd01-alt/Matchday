"""Keep the engine's game results out of the public repository, readable by us.

`engine_picks.json` is committed to a public repository, and its `results` list
(the last 1,200 finals, football ones with play-by-play rates) is the kind of
standalone dataset CFBD's and CBBD's terms forbid. So the committed handoff
carries `results: []` and the same list encrypted in `results_sealed`.

The key is derived from CFBD_KEY, which this PC (config_keys.py) and the
publisher (Actions secret) already hold, so there is no second secret to keep.
After that key is rotated, the next ship seals with the new one; until then the
publisher cannot open the old seal and keeps the results already on the site
(build_cfb_snapshot.py). Encryption is `openssl enc` (AES-256, PBKDF2): present
on the runners and in Git for Windows, so nothing is installed for it.
"""
from __future__ import annotations

import base64
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import zlib

FIELD = "results_sealed"
SPORTS = ("ncaaf", "ncaam")


class SealError(RuntimeError):
    pass


def _key() -> str:
    key = os.environ.get("CFBD_KEY")
    # The ship runs in a worktree under the checkout that holds the key file.
    for folder in Path(__file__).resolve().parents[1:5]:
        if key:
            break
        try:
            text = (folder / "config_keys.py").read_text(encoding="utf-8")
        except OSError:
            continue
        found = re.search(r"""^CFBD_KEY\s*=\s*["']([^"']+)["']""", text, re.MULTILINE)
        key = found[1] if found else ""
    if not key:
        raise SealError("CFBD_KEY is not available here")
    # Never the provider key itself: a digest bound to this one use.
    return hashlib.sha256(b"matchday results seal v1:" + key.strip().encode()).hexdigest()


def _openssl() -> str:
    found = shutil.which("openssl")
    if found:
        return found
    git = shutil.which("git")
    roots = [Path(git).resolve().parent.parent] if git else []
    roots.append(Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "Git")
    for root in roots:
        for place in ("usr/bin", "mingw64/bin", "../usr/bin"):
            tool = root / place / "openssl.exe"
            if tool.is_file():
                return str(tool)
    raise SealError("openssl was not found")


def _run(data: bytes, *mode: str) -> bytes:
    done = subprocess.run(
        [_openssl(), "enc", "-aes-256-cbc", "-pbkdf2", "-iter", "200000", "-md", "sha256",
         "-pass", "env:MATCHDAY_SEAL", *mode],
        input=data, capture_output=True, env={**os.environ, "MATCHDAY_SEAL": _key()})
    if done.returncode:
        raise SealError("the results could not be " + ("opened" if "-d" in mode else "sealed"))
    return done.stdout


def seal(document: dict) -> bool:
    """Move `results` into the seal. False when there is nothing left to seal."""
    results = document.get("results")
    if not results:
        return False
    missing = [s for s in SPORTS if not any(r.get("sport") == s for r in results)]
    if missing:
        # A one-sport ship merged against a sealed handoff would drop the other's.
        raise SealError(f"no {' or '.join(missing)} results to seal; refusing to publish without them")
    plain = zlib.compress(json.dumps(results, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 9)
    document[FIELD] = base64.b64encode(_run(plain, "-salt")).decode("ascii")
    document["results"] = []
    return True


def unseal(document):
    """Put the sealed results back, in place. Warns and leaves none without the key."""
    if not isinstance(document, dict) or document.get("results") or not document.get(FIELD):
        return document
    try:
        document["results"] = json.loads(zlib.decompress(_run(base64.b64decode(document[FIELD]), "-d")))
    except (SealError, OSError, ValueError, zlib.error) as error:
        # Not a workflow warning: most readers want only the picks, and the one
        # that needs these (build_cfb_snapshot.py) says so itself.
        print(f"engine results stay sealed: {error}")
    return document


# The Odds API's terms bar republishing bookmaker values as data. A page shows only
# the market's chance worked out from them, so these fields leave every handoff.
BOOKMAKER_FIELDS = frozenset({"best_price", "best_american", "book", "winner_spread"})


def drop_bookmaker_fields(node) -> bool:
    """Remove raw bookmaker values anywhere in a handoff, in place. True if any were there."""
    if isinstance(node, dict):
        found = [key for key in BOOKMAKER_FIELDS if key in node]
        for key in found:
            del node[key]
        return any([bool(found), *map(drop_bookmaker_fields, node.values())])
    if isinstance(node, list):
        return any([drop_bookmaker_fields(item) for item in node])
    return False


def seal_file(path: Path) -> bool:
    """Make a shipped handoff fit for the public repository. True when it changed."""
    document = json.loads(path.read_text(encoding="utf-8-sig"))
    if not any([drop_bookmaker_fields(document), seal(document)]):
        return False
    path.write_text(json.dumps(document, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    return True
