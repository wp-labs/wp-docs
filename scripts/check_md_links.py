#!/usr/bin/env python3
"""Validate relative markdown links with mdBook README ↔ index aliasing."""

from __future__ import annotations

import re
import sys
from pathlib import Path

LINK_RE = re.compile(r"(?<!!)\[([^\]]*)\]\(([^)]+)\)")


def resolve_target(base: Path, path_part: str) -> Path | None:
    target = (base / path_part).resolve()
    if target.exists():
        return target
    if target.name == "index.md":
        alt = target.with_name("README.md")
        if alt.exists():
            return alt
    if target.name == "README.md":
        alt = target.with_name("index.md")
        if alt.exists():
            return alt
    return None


def check_tree(root: Path) -> list[str]:
    problems: list[str] = []
    for md in sorted(root.rglob("*.md")):
        if md.name == "SUMMARY.md":
            # SUMMARY may list README.md for chapters that use index.md (or vice versa);
            # resolve both.
            pass
        text = md.read_text(encoding="utf-8", errors="replace")
        for m in LINK_RE.finditer(text):
            url = m.group(2).strip().split()[0]
            if url.startswith(("http://", "https://", "mailto:", "#")):
                continue
            path_part, _, fragment = url.partition("#")
            if not path_part:
                # same-file fragment only — skip (mdBook slug rules differ)
                continue
            if resolve_target(md.parent, path_part) is None:
                problems.append(f"{md.as_posix()} -> {url}")
    return problems


def main() -> int:
    repo = Path(__file__).resolve().parents[1]
    problems: list[str] = []
    for name in ("docs-zh", "docs-en"):
        root = repo / name
        if root.is_dir():
            problems.extend(check_tree(root))

    if problems:
        print(f"dead relative links: {len(problems)}")
        for p in problems:
            print(f"  {p}")
        return 1

    print("relative markdown links OK (README ↔ index aliased)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
