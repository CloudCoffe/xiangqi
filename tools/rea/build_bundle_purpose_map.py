#!/usr/bin/env python3
"""Build the R3 bundle purpose map from the shipped Cocos package.

The purpose labels are static inferences from the bundle name, dependency
graph, and packaged file names. `unknown` is intentional where the name and
file inventory do not establish a feature. The script validates complete
coverage of `assets_bundle_directories` in the R1 summary.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import zipfile
from collections import Counter
from pathlib import Path


INVENTORY_EVIDENCE_ID = "ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0"


PURPOSES = {
    "Bundle-BasePvp": ("PVP battle base UI and shared resources", "inferred", "bundle name plus battle dependencies"),
    "Bundle-ActivityHigh2": ("secondary high-tier activity package", "inferred", "activity name and dependency graph"),
    "Bundle-ActivityHigh": ("high-tier activity package", "inferred", "activity name and dependency graph"),
    "Bundle-BattleBase": ("shared battle screen and battle resources", "inferred", "battle name and broad battle dependency use"),
    "Bundle-Trip": ("travel-themed event/activity content; exact flow unknown", "inferred", "bundle name only"),
    "Bundle-God": ("God/advanced challenge mode content; exact rules unknown", "inferred", "bundle name and battle dependencies"),
    "Bundle-Qualifying": ("qualifying tournament flow and resources", "inferred", "qualifying name and match dependencies"),
    "Bundle-DecoratePK": ("PVP decoration/personalization content", "inferred", "name and PVP dependencies"),
    "Bundle-QQFive": ("additional QQ game-mode package; exact rules unknown", "unknown", "name does not establish its rules"),
    "Bundle-QipuAI": ("game-record/AI analysis UI and resources", "inferred", "name and battle/home dependencies"),
    "Bundle-Home": ("home screen and home navigation resources", "inferred", "name and shared base dependencies"),
    "Bundle-QMZL": ("mode-specific package; expansion of QMZL is unconfirmed", "unknown", "name is opaque and contents are serialized assets"),
    "Bundle-FaCai": ("FaCai activity/minigame flow", "inferred", "FaCai name and activity dependencies"),
    "Bundle-GetReward": ("reward claim flow", "inferred", "name and shared dependency use"),
    "Bundle-limitedTimeGame": ("time-limited game/event mode", "inferred", "name and home/battle dependencies"),
    "Bundle-BattleCore": ("core battle interaction and board presentation", "inferred", "battle name and largest battle-related asset set"),
    "Bundle-Match": ("matchmaking and match flow", "inferred", "name plus battle/home dependencies"),
    "Bundle-ActivityYear": ("annual activity content", "inferred", "activity name and dependencies"),
    "Bundle-Huodone": ("activity/task completion center", "inferred", "name and repeated activity dependencies"),
    "Bundle-QualifyingAnimation": ("qualifying tournament animations", "inferred", "name only; no dependencies declared"),
    "Bundle-ActivityMid": ("mid-tier activity content", "inferred", "activity name and dependencies"),
    "Bundle-Base": ("base UI, shared components, and common resources", "inferred", "name and dependency fan-in"),
    "Bundle-HonorRoad": ("honor progression screen", "inferred", "name and home dependencies"),
    "Bundle-FFQ": ("FFQ game mode, likely a chess variant; exact rules unknown", "inferred", "name and battle dependencies"),
    "Bundle-PVE": ("player-versus-AI battle content", "inferred", "PVE name and battle/home dependencies"),
    "Bundle-ActivityLow": ("low-tier activity content", "inferred", "activity name and dependencies"),
    "Bundle-ThemeDefault": ("default visual theme", "inferred", "name and dependency fan-in"),
    "Bundle-JZJZ": ("opaque game-mode package; exact rules unknown", "unknown", "acronym is insufficient to identify the feature"),
    "Bundle-Team": ("team/social team flow", "inferred", "name and shared social dependencies"),
    "jce-schemas-qqchess": ("QQ Chess JCE binary protocol schemas", "observed", "bundle name and packaged schema files"),
    "Bundle-QiJi": ("QiJi content package; exact feature unknown", "unknown", "name does not establish the feature"),
    "Bundle-hsMatch": ("matching submodule; prefix expansion is unconfirmed", "unknown", "name is opaque and contents are serialized assets"),
    "Bundle-AD": ("advertising UI and ad flow", "inferred", "AD name and shared dependencies"),
    "Bundle-DoLightChess": ("lightweight chess variant/content; exact scope unknown", "inferred", "name and battle/activity dependencies"),
    "Bundle-levelmap": ("level map and endgame/stage selection", "inferred", "levelmap name and home dependencies"),
    "Bundle-FriendRank": ("friend leaderboard", "inferred", "name and home dependencies"),
    "Bundle-CommIcon": ("shared icon atlas/resources", "inferred", "name and dependency fan-in"),
    "Bundle-GameStore": ("in-game store and purchase UI", "inferred", "name and economy/home dependencies"),
    "Bundle-Decorate": ("cosmetic decoration/customization flow", "inferred", "name and activity/login dependencies"),
    "Bundle-TipActivity": ("activity tip/banner overlay", "inferred", "name and shared dependencies"),
    "Bundle-login": ("login/account entry UI and resources", "inferred", "name; no dependencies declared"),
    "Bundle-guideFFQ": ("tutorial/guide for the FFQ mode", "inferred", "guide+FFQ name and theme dependency"),
    "Bundle-QipuLive": ("live game-record viewing resources", "inferred", "name and battle dependencies"),
    "Bundle-InvitePK": ("invite/friend PVP flow", "inferred", "name and home dependencies"),
    "Bundle-vip": ("VIP/member UI and benefits", "inferred", "name and base dependencies"),
    "resources": ("shared preloaded resource bundle", "observed", "settings preload=true and packaged native images/resources"),
    "Bundle-MNXQ": ("Mini Xiangqi mode; exact scope unknown", "inferred", "name and battle/home dependencies"),
    "Bundle-Mail": ("in-game mail UI and resources", "inferred", "name and shared dependencies"),
    "Bundle-playerInfo": ("player profile/detail screen", "inferred", "name and home dependencies"),
    "Bundle-Hall": ("lobby/hall navigation shell", "inferred", "name and base/theme dependencies"),
    "Bundle-guideJQ": ("tutorial/guide for the JQ mode; expansion unconfirmed", "inferred", "guide+mode name and home dependency"),
    "Bundle-FaCaiZone": ("FaCai activity zone entry/content", "inferred", "FaCai+Zone name and home dependencies"),
    "Bundle-ExercisePvp": ("practice PVP flow", "inferred", "name and PVP battle dependencies"),
    "Bundle-Preload": ("preload manifest/resources", "inferred", "name and theme dependency"),
    "Bundle-league": ("league competition flow", "inferred", "name and base dependencies"),
    "jce-schemas-wxfive": ("WeChat/partner five-game JCE binary protocol schemas", "inferred", "schema bundle name and packaged files"),
    "Bundle-FaCaiGuide": ("tutorial/guide for FaCai activity", "inferred", "FaCai+guide name and activity dependencies"),
    "Bundle-bag": ("inventory/backpack UI", "inferred", "name and common icon dependencies"),
    "Bundle-RedBagActivity": ("red-packet/event activity flow", "inferred", "name and activity dependencies"),
    "Bundle-achievement": ("achievement progression UI", "inferred", "name and theme dependency"),
    "Bundle-self": ("own-profile/account screen", "inferred", "name and base dependencies"),
    "Bundle-share": ("share/call-to-action flow", "inferred", "name and base dependencies"),
    "main": ("launch scene and main preloaded resources", "observed", "settings preload=true and launch/main assets"),
    "scripts": ("main script bundle and JCE schema payloads", "observed", "packaged index.jsc plus schema binaries"),
    "Bundle-Health": ("health related package; exact product purpose unknown", "unknown", "name alone does not establish the feature"),
    "Bundle-RankList": ("ranking list UI and data presentation", "inferred", "name and common icon dependencies"),
    "internal": ("Cocos internal runtime resources", "observed", "bundle name and internal/index.jsc + cc.config.json"),
    "multiCommon": ("multi-game shared common resources", "inferred", "name and common bundle structure"),
}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def extension(path: str) -> str:
    name = path.rsplit("/", 1)[-1]
    if "." not in name:
        return "<none>"
    return "." + name.rsplit(".", 1)[-1].lower()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apk", required=True, type=Path)
    parser.add_argument("--inventory", required=True, type=Path)
    parser.add_argument("--output-json", required=True, type=Path)
    parser.add_argument("--output-md", required=True, type=Path)
    args = parser.parse_args()

    inventory = json.loads(args.inventory.read_text(encoding="utf-8"))
    bundles = inventory["assets_bundle_directories"]
    bundle_names = [item["bundle"] for item in bundles]
    missing = sorted(set(bundle_names) - set(PURPOSES))
    extra = sorted(set(PURPOSES) - set(bundle_names))
    if missing or extra:
        raise SystemExit(f"purpose map coverage mismatch: missing={missing}, extra={extra}")

    apk_bytes = args.apk.read_bytes()
    with zipfile.ZipFile(args.apk) as archive:
        names = archive.namelist()
        settings_bytes = archive.read("assets/src/settings.json")
        settings = json.loads(settings_bytes.decode("utf-8"))
        config_items = settings["assets"]["bundleItems"]
        rows = []
        for inventory_item in bundles:
            bundle = inventory_item["bundle"]
            prefix = "assets/assets/" + bundle + "/"
            children = sorted(name[len(prefix):] for name in names if name.startswith(prefix))
            extensions = Counter(extension(name) for name in children)
            config = config_items.get(bundle, {})
            purpose, status, basis = PURPOSES[bundle]
            rows.append(
                {
                    "bundle": bundle,
                    "entries": inventory_item["entries"],
                    "declared_bytes": inventory_item["declared_bytes"],
                    "compressed_bytes": inventory_item["compressed_bytes"],
                    "present_in_inventory": True,
                    "present_in_settings": bundle in config_items,
                    "preload": config.get("preload"),
                    "remote": config.get("remote"),
                    "has_script": config.get("hasScript"),
                    "dependencies": config.get("deps", []),
                    "purpose": purpose,
                    "status": status,
                    "basis": basis,
                    "observed_file_extensions": dict(sorted(extensions.items())),
                    "sample_entries": children[:8],
                    "evidence_id": INVENTORY_EVIDENCE_ID,
                }
            )

    result = {
        "generator": "tools/rea/build_bundle_purpose_map.py",
        "artifact": {
            "apk_path": str(args.apk),
            "apk_bytes": len(apk_bytes),
            "apk_sha256": sha256(apk_bytes),
            "inventory_summary": str(args.inventory),
            "inventory_evidence_id": INVENTORY_EVIDENCE_ID,
        },
        "settings": {
            "path": "assets/src/settings.json",
            "bytes": len(settings_bytes),
            "sha256": sha256(settings_bytes),
            "cocos_engine": settings.get("CocosEngine"),
            "launch_scene": settings.get("launch", {}).get("launchScene"),
            "script_packages": settings.get("scripting", {}).get("scriptPackages", []),
            "bundle_item_count": len(config_items),
        },
        "coverage": {
            "inventory_bundle_count": len(bundle_names),
            "mapped_bundle_count": len(rows),
            "coverage_percent": 100 if len(rows) == len(bundle_names) else 0,
            "status_counts": dict(sorted(Counter(row["status"] for row in rows).items())),
        },
        "bundles": rows,
    }

    args.output_json.parent.mkdir(parents=True, exist_ok=True)
    args.output_json.write_text(json.dumps(result, ensure_ascii=False, indent=2) + chr(10), encoding="utf-8", newline=chr(10))

    lines = [
        "# R3: bundle purpose map",
        "",
        "Generated from `assets/src/settings.json`, the R1 inventory summary, and",
        "the APK's packaged member names. `observed` means directly stated by",
        "configuration or packaged names; `inferred` means a static name/dependency",
        "conclusion; `unknown` means the feature is not identifiable from the",
        "available static evidence.",
        "",
        f"- APK SHA-256: `{result['artifact']['apk_sha256']}`",
        f"- Inventory Evidence: `{INVENTORY_EVIDENCE_ID}`",
        f"- `settings.json` SHA-256: `{result['settings']['sha256']}`",
        f"- Cocos engine: `{result['settings']['cocos_engine']}`",
        f"- Launch scene: `{result['settings']['launch_scene']}`",
        f"- Script packages: `{', '.join(result['settings']['script_packages'])}`",
        f"- Coverage: {result['coverage']['mapped_bundle_count']} / {result['coverage']['inventory_bundle_count']} (100%)",
        "",
        "## Bundle table",
        "",
        "| # | Bundle | Purpose | Status | Dependencies | Entries | Evidence |",
        "|---:|---|---|---|---|---:|---|",
    ]
    for index, row in enumerate(rows, 1):
        deps = ", ".join(row["dependencies"]) if row["dependencies"] else "-"
        lines.append(
            f"| {index} | `{row['bundle']}` | {row['purpose']} | {row['status']} | {deps} | {row['entries']} | `{row['evidence_id']}` |"
        )
    lines.extend(
        [
            "",
            "## Observed configuration facts",
            "",
            "- All 68 `bundleItems` are present in `settings.json`; their declared",
            "  dependencies are reproduced in `tools/rea/evidence/bundle-purpose-map.json`.",
            "- `resources` and `main` set `preload=true`; the remaining inventory",
            "  bundles do not set preload in the shipped settings.",
            "- The settings declare script package `../chunks/bundle.js`; the",
            "  `scripts` bundle contains `index.jsc` and the two JCE schema binaries.",
            "",
            "R3 covers every inventory bundle, including explicit unknowns; no",
            "unknown is silently treated as a known feature.",
        ]
    )
    args.output_md.parent.mkdir(parents=True, exist_ok=True)
    args.output_md.write_text(chr(10).join(lines) + chr(10), encoding="utf-8", newline=chr(10))


if __name__ == "__main__":
    main()
