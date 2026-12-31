"""Keep the game checkout read-only and work on a separate copy of its audio."""
import os
from pathlib import Path

CORE = Path(__file__).resolve().parents[4]
LEGENDS = Path(os.environ.get("BLIPIT_LEGENDS", CORE.parent / "blipit-legends")).resolve()
BOOTH = Path(os.environ.get("BLIPIT_BOOTH", CORE / ".recordings/baseball")).resolve()
if BOOTH.is_relative_to(LEGENDS):
    raise ValueError("Use a separate BLIPIT_BOOTH outside the game checkout")
