"""Matchday's Python lives in pipeline/; tests import its modules by name."""
import sys
from pathlib import Path

_PIPELINE = str(Path(__file__).resolve().parent.parent / "pipeline")
if _PIPELINE not in sys.path:
    sys.path.insert(0, _PIPELINE)
