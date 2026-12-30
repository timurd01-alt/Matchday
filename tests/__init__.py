"""Matchday's Python lives in pipeline/; tests import its modules by name."""
import sys
from pathlib import Path

_PIPELINE = str(Path(__file__).resolve().parent.parent / "pipeline")
if _PIPELINE not in sys.path:
    sys.path.insert(0, _PIPELINE)

# Tests never read a live poll: build_cfb_snapshot publishes the stored ones.
import os as _os
_os.environ.setdefault("MATCHDAY_POLL_READS", "0")
