"""What a device needs to use iDrive without a connection.

The service worker fetches every URL in the manifest in the background and
keeps it in its data cache. Anything that needs an account (tests, progress
sync, the AI instructor) is deliberately left out - those need the network.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from app.services import content, curriculum


def manifest(build: str) -> dict[str, Any]:
    urls: list[str] = [
        "/api/content/index",
        "/api/content/ui",
        "/api/content/svgs",
        "/api/content/glossary",
        "/api/curriculum",
        "/api/curriculum/search-index",
        "/api/library/lights",
        "/api/library/vehicle",
        "/api/library/scenarios",
        "/api/library/signs",
        "/api/library/speed-limits",
        "/api/library/references",
        "/api/auth/config",
    ]
    urls += [f"/api/content/signs/{s['id']}" for s in content.signs()]
    urls += [f"/api/content/theory/{t['id']}" for t in content.topics() if content.article(t["id"])]
    urls += [f"/api/curriculum/lessons/{lid}" for lid in curriculum.lessons_by_id()]
    # Built front end: every lazy route chunk + 3D models, so any page opens offline
    # even if it was never visited while online.
    dist = Path(__file__).resolve().parent.parent.parent / "dist"
    assets = sorted("/" + p.relative_to(dist).as_posix() for p in (dist / "assets").rglob("*") if p.is_file()) if (dist / "assets").is_dir() else []
    models = sorted("/" + p.relative_to(dist).as_posix() for p in (dist / "models").rglob("*") if p.suffix == ".glb") if (dist / "models").is_dir() else []
    # every file the server serves from /static (icons, design-system css/js, textures)
    sdir = Path(__file__).resolve().parent.parent / "static"
    statics = sorted(
        "/static/" + p.relative_to(sdir).as_posix()
        for p in sdir.rglob("*")
        if p.is_file() and p.name != "sw.js" and ".pre-" not in p.name and not p.name.endswith((".map", ".md"))
    ) if sdir.is_dir() else []
    return {"build": build, "count": len(urls), "urls": urls, "assets": assets, "models": models, "statics": statics}
