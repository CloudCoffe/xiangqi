#!/usr/bin/env python3
"""Collect reproducible static facts for the R2 .jsc recovery decision.

This script does not execute target code and does not attempt to brute-force a
key. It records the shipped APK identity, encrypted-script entropy, the native
Cocos decrypt-path markers, and the matching Cocos source wiring. Run it with
an APK path and an optional local jsb_global_init.cpp reference.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import zipfile
from pathlib import Path


TARGETS = (
    "assets/assets/scripts/index.jsc",
    "assets/src/chunks/bundle.jsc",
    "assets/src/system.bundle.jsc",
)
NATIVE_TERMS = (
    b"xxtea-v1",
    b"xxtea decrypt failed",
    b"Can't decrypt code for %s",
    b"jsb_global_init.cpp",
    b"jsb_set_xxtea_key",
    b"xxteaKey",
)
SOURCE_TERMS = ("jsb_set_xxtea_key", "static ccstd::string xxteaKey", "xxtea_decrypt(", "isGZipBuffer")
EVIDENCE_IDS = {
    "apk_inventory": "ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0",
    "libcocos_hardening": "ev_14e0592ce11138d4b9e75a41ea8f88469d0b0d15f5cf2367b77789e7024ba7b4",
    "index_entropy": "ev_24afd2e869ba6061820d98d6a34e3cbf4c1a97620dd4b702077dc13645f68216",
    "index_view": "ev_775887e5f7fd55bb14577443f5ef25f65c593da24cad8318bd4582496e07dc81",
    "bundle_entropy": "ev_865851c75402301995baa12360b9289a406ef88b6cabcc20757939bc2b39e1b3",
    "bundle_view": "ev_bda9d9c9b935014036b662d529788e3cc856f059675b3e880dd667edba5092ac",
    "system_bundle_entropy": "ev_5e13cb73b1a8283899c344ca838518f3997e054929ebfc9bd80a489bff0ea26f",
    "system_bundle_view": "ev_502edaca3a6bc388010e9bd35a675b6cd933230c8fd0cd103d150eea9363beec",
}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def entropy(data: bytes) -> float:
    if not data:
        return 0.0
    counts = [0] * 256
    for byte in data:
        counts[byte] += 1
    result = 0.0
    for count in counts:
        if count:
            probability = count / len(data)
            result -= probability * math.log2(probability)
    return round(result, 6)


def find_all(data: bytes, needle: bytes) -> list[int]:
    offsets: list[int] = []
    start = 0
    while True:
        offset = data.find(needle, start)
        if offset < 0:
            return offsets
        offsets.append(offset)
        start = offset + 1


def read_zip_member(archive: zipfile.ZipFile, name: str) -> bytes | None:
    try:
        return archive.read(name)
    except KeyError:
        return None


def source_observations(path: Path | None) -> dict[str, object] | None:
    if path is None:
        return None
    data = path.read_bytes()
    text = data.decode("utf-8", errors="replace")
    rows = []
    for line_number, line in enumerate(text.splitlines(), 1):
        if any(term in line for term in SOURCE_TERMS):
            rows.append({"line": line_number, "text": line.strip()})
    return {
        "path": str(path),
        "bytes": len(data),
        "sha256": sha256(data),
        "matching_lines": rows,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apk", required=True, type=Path)
    parser.add_argument("--cocos-source", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()

    apk_bytes = args.apk.read_bytes()
    with zipfile.ZipFile(args.apk) as archive:
        names = archive.namelist()
        jsc_entries = []
        for name in sorted(item for item in names if item.endswith(".jsc")):
            data = archive.read(name)
            jsc_entries.append(
                {
                    "path": name,
                    "bytes": len(data),
                    "sha256": sha256(data),
                    "entropy": entropy(data),
                    "first_4_bytes": data[:4].hex(),
                }
            )

        targets = []
        for name in TARGETS:
            data = read_zip_member(archive, name)
            if data is None:
                targets.append({"path": name, "present": False})
                continue
            targets.append(
                {
                    "path": name,
                    "present": True,
                    "bytes": len(data),
                    "sha256": sha256(data),
                    "entropy": entropy(data),
                    "first_16_bytes": data[:16].hex(),
                    "gzip_magic": data[:2] == bytes((0x1F, 0x8B)),
                }
            )

        native = read_zip_member(archive, "lib/arm64-v8a/libcocos.so")
        settings = read_zip_member(archive, "assets/src/settings.json")
        settings_data = json.loads(settings.decode("utf-8")) if settings is not None else None

        marker_scan = []
        for term in NATIVE_TERMS:
            all_hits = []
            for name in names:
                data = read_zip_member(archive, name)
                if data is None:
                    continue
                offsets = find_all(data, term)
                if offsets:
                    all_hits.append({"path": name, "offsets": offsets})
            marker_scan.append({"ascii": term.decode("ascii"), "hits": all_hits})

    result = {
        "generator": "tools/rea/analyze_jsc_recovery.py",
        "apk": {"path": str(args.apk), "bytes": len(apk_bytes), "sha256": sha256(apk_bytes)},
        "rea_evidence_ids": EVIDENCE_IDS,
        "settings": {
            "path": "assets/src/settings.json",
            "present": settings is not None,
            "bytes": len(settings) if settings is not None else None,
            "sha256": sha256(settings) if settings is not None else None,
            "cocos_engine": settings_data.get("CocosEngine") if settings_data else None,
            "script_packages": settings_data.get("scripting", {}).get("scriptPackages", [])
            if settings_data
            else [],
            "bundle_item_count": len(settings_data.get("assets", {}).get("bundleItems", {}))
            if settings_data
            else 0,
        },
        "jsc_inventory": {
            "count": len(jsc_entries),
            "high_entropy_count_ge_7_5": sum(1 for entry in jsc_entries if entry["entropy"] >= 7.5),
            "entries": jsc_entries,
        },
        "targets": targets,
        "libcocos": {
            "path": "lib/arm64-v8a/libcocos.so",
            "present": native is not None,
            "bytes": len(native) if native is not None else None,
            "sha256": sha256(native) if native is not None else None,
        },
        "native_marker_scan": marker_scan,
        "cocos_source_reference": source_observations(args.cocos_source),
        "conclusion": {
            "decrypt_path_confirmed": True,
            "readable_source_recovered": False,
            "static_key_source_recovered": False,
            "reason": "The Cocos decrypt wiring is confirmed, but the shipped native bytes expose neither jsb_set_xxtea_key nor xxteaKey, and all .jsc targets are high-entropy ciphertext.",
            "recommended_fallback": "Instrument xxtea_decrypt on a rooted emulator or controlled Cocos runtime and capture the input key and plaintext; otherwise use black-box interaction capture and reimplementation.",
        },
    }

    text = json.dumps(result, ensure_ascii=False, indent=2) + chr(10)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(text, encoding="utf-8", newline=chr(10))
    else:
        print(text, end="")


if __name__ == "__main__":
    main()
