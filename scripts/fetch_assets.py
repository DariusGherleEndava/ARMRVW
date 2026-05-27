#!/usr/bin/env python3
"""Fetch or verify optional demo assets for the React prototype.

The app is intentionally resilient: checked-in SVG fallbacks are enough to run
the UI. Network downloads improve fidelity but are not required.
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "public" / "assets"


@dataclass(frozen=True)
class RemoteAsset:
    output: str
    url: str
    source: str
    required: bool = False


REMOTE_ASSETS = [
    RemoteAsset(
        output="raspberry-pi-5.jpg",
        url="https://commons.wikimedia.org/wiki/Special:Redirect/file/23551-raspberry-pi-5.jpg",
        source="Wikimedia Commons / SparkFun, CC BY 2.0",
    ),
    RemoteAsset(
        output="lekiwi-readme.md",
        url="https://raw.githubusercontent.com/Ekumen-OS/lekiwi/main/README.md",
        source="Ekumen-OS LeKiwi repository, Apache-2.0",
    ),
]

REQUIRED_LOCAL_ASSETS = [
    "lekiwi-sim.svg",
    "lekiwi-physical.svg",
    "raspberry-pi-5.svg",
    "credits.json",
]


def load_requests():
    try:
        import requests  # type: ignore
    except ImportError as exc:
        raise SystemExit("Install requirements first: pip install -r requirements.txt") from exc
    return requests


def check_assets() -> int:
    missing = [name for name in REQUIRED_LOCAL_ASSETS if not (ASSET_DIR / name).exists()]
    if missing:
        print("Missing required fallback assets:")
        for name in missing:
            print(f"  - public/assets/{name}")
        return 1

    credits_path = ASSET_DIR / "credits.json"
    try:
        credits = json.loads(credits_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        print(f"Invalid credits.json: {exc}")
        return 1

    if not isinstance(credits, list) or len(credits) < 4:
        print("credits.json should list all bundled/reference asset sources.")
        return 1

    print("Asset check passed.")
    for name in REQUIRED_LOCAL_ASSETS:
        print(f"  ok public/assets/{name}")
    return 0


def fetch_assets() -> int:
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    requests = load_requests()
    downloaded = []
    failed = []

    for asset in REMOTE_ASSETS:
        output_path = ASSET_DIR / asset.output
        try:
            response = requests.get(asset.url, timeout=25, headers={"User-Agent": "ArmRVW prototype asset fetcher"})
            response.raise_for_status()
        except Exception as exc:  # pragma: no cover - network dependent
            failed.append((asset, str(exc)))
            continue

        output_path.write_bytes(response.content)
        downloaded.append((asset, output_path))

    manifest = {
        "downloaded": [
            {
                "file": f"public/assets/{path.name}",
                "source": asset.source,
                "url": asset.url,
            }
            for asset, path in downloaded
        ],
        "failed": [
            {
                "file": f"public/assets/{asset.output}",
                "source": asset.source,
                "url": asset.url,
                "error": error,
            }
            for asset, error in failed
        ],
        "fallbacks": [f"public/assets/{name}" for name in REQUIRED_LOCAL_ASSETS],
    }
    (ASSET_DIR / "asset-manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    for asset, path in downloaded:
        print(f"Downloaded {path.relative_to(ROOT)} from {asset.source}")
    for asset, error in failed:
        print(f"Skipped {asset.output}: {error}")

    if failed:
        print("Continuing with checked-in fallback assets.")
    return check_assets()


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Fetch or verify prototype assets.")
    parser.add_argument("--check", action="store_true", help="Verify required local assets without network access.")
    args = parser.parse_args(argv)

    if args.check:
        return check_assets()
    return fetch_assets()


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
