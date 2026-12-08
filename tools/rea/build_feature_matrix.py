#!/usr/bin/env python3
"""Build the R5 original-feature matrix from the R3 bundle map.

The matrix is intentionally conservative: a bundle's purpose can be inferred
from names and dependencies, but its encrypted implementation is not claimed.
Every inventory bundle must belong to at least one feature row.
"""

from __future__ import annotations

import argparse
import json
from collections import Counter
from pathlib import Path


REPLICABLE = "\u53ef\u590d\u523b"
SELF_BUILD = "\u9700\u81ea\u7814\u66ff\u4ee3"
NOT_REPLICABLE = "\u4e0d\u53ef\u590d\u523b"
INVENTORY_EVIDENCE = "ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0"
PACKAGE_EVIDENCE = "ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421"
R2_EVIDENCE = "ev_775887e5f7fd55bb14577443f5ef25f65c593da24cad8318bd4582496e07dc81"


FEATURES = [
    {
        "id": "local_board_and_rules",
        "feature": "Local board, legal-move and battle presentation",
        "classification": REPLICABLE,
        "bundles": ["Bundle-BattleCore", "Bundle-BattleBase", "Bundle-BasePvp", "Bundle-Base", "Bundle-CommIcon"],
        "rationale": "Board/rule behavior is a local capability already covered by the B-series core and perft work; the shipped bundles establish the presentation surface, not copied source.",
        "evidence": [
            {"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "bundle presence, dependencies and packaged file inventory"},
            {"source": "R2 recovery report", "evidence_id": R2_EVIDENCE, "why": "scripts are not readable; implementation must remain independent"},
        ],
    },
    {
        "id": "home_and_navigation",
        "feature": "Home, lobby, theme and navigation shell",
        "classification": REPLICABLE,
        "bundles": ["Bundle-Home", "Bundle-Hall", "Bundle-Preload", "Bundle-TipActivity", "Bundle-ThemeDefault"],
        "rationale": "The shell is client-side navigation and presentation; it can be rebuilt from the observed entry/resource structure.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "Home/Hall/Preload/Theme bundle and dependency observations"}],
    },
    {
        "id": "pve_and_endgames",
        "feature": "PVE, exercise and endgame/stage flows",
        "classification": REPLICABLE,
        "bundles": ["Bundle-PVE", "Bundle-levelmap", "Bundle-God", "Bundle-ExercisePvp"],
        "rationale": "PVE and staged endgame flows can run entirely in the client with independently authored level content; no server dependency is established by the static evidence.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "PVE, levelmap, God and exercise packages are present"}],
    },
    {
        "id": "variant_modes_and_guides",
        "feature": "Additional game variants and their guides",
        "classification": SELF_BUILD,
        "bundles": ["Bundle-FFQ", "Bundle-guideFFQ", "Bundle-guideJQ", "Bundle-JZJZ", "Bundle-QiJi", "Bundle-DoLightChess", "Bundle-MNXQ", "Bundle-QMZL", "Bundle-QQFive", "Bundle-limitedTimeGame"],
        "rationale": "Several names and acronyms are not sufficient to recover exact rules or content; any retained variant needs an independent rule/content specification rather than reuse of encrypted implementation.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "variant bundle names; six unresolved bundle purposes are explicitly marked unknown in R3"}],
    },
    {
        "id": "pvp_and_matchmaking",
        "feature": "PVP rooms, matchmaking, qualifying, teams and leagues",
        "classification": SELF_BUILD,
        "bundles": ["Bundle-Match", "Bundle-Qualifying", "Bundle-QualifyingAnimation", "Bundle-Team", "Bundle-league", "Bundle-InvitePK", "Bundle-hsMatch"],
        "rationale": "The shipped UI indicates server-backed multiplayer workflows; a new backend, room protocol and matchmaking service must be built or supplied.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "match/qualifying/team/league package graph and dependencies"}],
    },
    {
        "id": "qipu_and_replay",
        "feature": "Game-record analysis and replay presentation",
        "classification": REPLICABLE,
        "bundles": ["Bundle-QipuAI", "Bundle-QipuLive"],
        "rationale": "Local record/replay and analysis presentation can be rebuilt from the B7/B11 work and independently authored data; live feed transport is a separate server choice.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "QipuAI and QipuLive packages and dependencies"}],
    },
    {
        "id": "activities_and_economy",
        "feature": "Activities, rewards, store, inventory, VIP and health notices",
        "classification": SELF_BUILD,
        "bundles": ["Bundle-ActivityHigh", "Bundle-ActivityHigh2", "Bundle-ActivityMid", "Bundle-ActivityLow", "Bundle-ActivityYear", "Bundle-Trip", "Bundle-GetReward", "Bundle-Huodone", "Bundle-FaCai", "Bundle-FaCaiGuide", "Bundle-FaCaiZone", "Bundle-RedBagActivity", "Bundle-GameStore", "Bundle-vip", "Bundle-bag", "Bundle-achievement", "Bundle-AD", "Bundle-Health"],
        "rationale": "These are server-driven or configurable product surfaces; replacement requires new configuration, economy, ad policy and content. Bundle-Health remains explicitly uncertain in R3.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "activity/economy packages and dependencies; Health purpose is marked unknown"}],
    },
    {
        "id": "social_and_profile",
        "feature": "Player profile, mail, friends and sharing UI",
        "classification": SELF_BUILD,
        "bundles": ["Bundle-FriendRank", "Bundle-Mail", "Bundle-playerInfo", "Bundle-self", "Bundle-share", "Bundle-Team", "Bundle-login"],
        "rationale": "Generic profile and social UI can be reimplemented, but it needs a new identity and backend rather than a copied vendor adapter.",
        "evidence": [{"source": "Package identity", "evidence_id": PACKAGE_EVIDENCE, "why": "shipped package is a Tencent application; vendor integrations are not portable"}, {"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "profile/mail/friends/share/login packages"}],
    },
    {
        "id": "customization_and_resources",
        "feature": "Themes, icons and cosmetic decoration",
        "classification": REPLICABLE,
        "bundles": ["Bundle-ThemeDefault", "Bundle-CommIcon", "Bundle-Decorate", "Bundle-DecoratePK"],
        "rationale": "Cosmetic assets and local presentation can be replaced or rebuilt with new licensed assets.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "theme, icon and decoration bundles"}],
    },
    {
        "id": "progression_and_ranking",
        "feature": "Achievements, honor roads and ranking presentation",
        "classification": SELF_BUILD,
        "bundles": ["Bundle-HonorRoad", "Bundle-RankList", "Bundle-achievement", "Bundle-FriendRank"],
        "rationale": "Progression and rank data need an independently defined persistence/backend model; only the UI package presence is established.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "honor/rank/achievement package rows"}],
    },
    {
        "id": "tencent_platform_adapters",
        "feature": "Exact Tencent account, share, ad and JCE platform adapters",
        "classification": NOT_REPLICABLE,
        "bundles": ["Bundle-login", "Bundle-share", "Bundle-AD", "Bundle-vip", "jce-schemas-qqchess", "jce-schemas-wxfive"],
        "rationale": "The exact vendor-side identity/social/ad protocol and Tencent JCE schemas are proprietary integrations; without Tencent service access and contracts they cannot be reproduced. A separate generic login/share/ad implementation remains possible.",
        "evidence": [{"source": "Package identity", "evidence_id": PACKAGE_EVIDENCE, "why": "the shipped package is com.tencent.qqgame.xq"}, {"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "login/share/AD/VIP and qqchess/wxfive schema bundles"}],
    },
    {
        "id": "ai_engine",
        "feature": "Embedded AI and local fallback",
        "classification": REPLICABLE,
        "bundles": ["Bundle-QipuAI", "Bundle-PVE"],
        "rationale": "AI access and a random-legal fallback can be rebuilt independently; the original Pikafish integration is a shipped capability, not a required private protocol.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "QipuAI and PVE package presence"}, {"source": "R2 recovery report", "evidence_id": R2_EVIDENCE, "why": "script source is not required for an independent AI implementation"}],
    },
    {
        "id": "runtime_infrastructure",
        "feature": "Launch, preload, script package and runtime infrastructure",
        "classification": REPLICABLE,
        "bundles": ["main", "scripts", "resources", "internal", "multiCommon", "Bundle-Preload"],
        "rationale": "The shipping container and runtime wiring can be recreated with a transparent build; encrypted original scripts are not a dependency for the rebuild.",
        "evidence": [{"source": "R3 bundle map", "evidence_id": INVENTORY_EVIDENCE, "why": "main/scripts/resources/internal/multiCommon package rows"}],
    },
]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--bundle-map", required=True, type=Path)
    parser.add_argument("--output-json", required=True, type=Path)
    parser.add_argument("--output-md", required=True, type=Path)
    args = parser.parse_args()

    bundle_map = json.loads(args.bundle_map.read_text(encoding="utf-8"))
    known = {row["bundle"] for row in bundle_map["bundles"]}
    feature_ids = [row["id"] for row in FEATURES]
    if len(feature_ids) != len(set(feature_ids)):
        raise SystemExit("duplicate feature id")

    assigned = []
    for feature in FEATURES:
        unknown = [bundle for bundle in feature["bundles"] if bundle not in known]
        if unknown:
            raise SystemExit(f"{feature['id']} references unknown bundles: {unknown}")
        assigned.extend(feature["bundles"])
    missing = sorted(known - set(assigned))
    if missing:
        raise SystemExit(f"feature matrix does not cover: {missing}")

    unknown_bundles = [row["bundle"] for row in bundle_map["bundles"] if row["status"] == "unknown"]
    counts = Counter(feature["classification"] for feature in FEATURES)
    result = {
        "generator": "tools/rea/build_feature_matrix.py",
        "inputs": {
            "bundle_map": str(args.bundle_map),
            "bundle_map_generator": bundle_map["generator"],
            "bundle_map_apk_sha256": bundle_map["artifact"]["apk_sha256"],
        },
        "classification_legend": {
            REPLICABLE: "local capability that can be rebuilt with this repository",
            SELF_BUILD: "requires an independently specified client/server/content replacement",
            NOT_REPLICABLE: "depends on proprietary vendor services or schemas",
        },
        "coverage": {
            "inventory_bundle_count": len(known),
            "assigned_bundle_count": len(set(assigned)),
            "coverage_percent": 100 if not missing else 0,
            "features": len(FEATURES),
            "classification_counts": dict(sorted(counts.items())),
            "r3_unknown_bundles": unknown_bundles,
            "unknown_bundles_are_explicitly_assigned": all(bundle in assigned for bundle in unknown_bundles),
        },
        "features": FEATURES,
    }

    args.output_json.parent.mkdir(parents=True, exist_ok=True)
    args.output_json.write_text(json.dumps(result, ensure_ascii=False, indent=2) + chr(10), encoding="utf-8", newline=chr(10))

    lines = [
        "# R5: original feature matrix",
        "",
        "Inputs are the R3 bundle map plus the R2 recovery boundary. The matrix",
        "does not claim that an encrypted implementation is readable; it classifies",
        "the observable product capability.",
        "",
        f"- Inventory bundles mapped: {result['coverage']['assigned_bundle_count']} / {result['coverage']['inventory_bundle_count']} (100%)",
        f"- Feature groups: {result['coverage']['features']}",
        f"- R3 unknown bundles retained explicitly: {', '.join(unknown_bundles)}",
        "",
        "| ID | Feature | Class | Bundles | Rationale | Evidence |",
        "|---|---|---|---|---|---|",
    ]
    for feature in FEATURES:
        bundles = ", ".join(feature["bundles"])
        evidence = "; ".join(item["evidence_id"] for item in feature["evidence"])
        lines.append(f"| {feature['id']} | {feature['feature']} | {feature['classification']} | {bundles} | {feature['rationale']} | {evidence} |")
    lines.extend(
        [
            "",
            "## Interpretation",
            "",
            f"- `{REPLICABLE}`: local capability, rebuildable from domain logic and independently licensed assets.",
            f"- `{SELF_BUILD}`: retained capability requires a new backend, content model or service contract.",
            f"- `{NOT_REPLICABLE}`: the exact vendor service/schema integration cannot be reproduced without Tencent access; the surrounding generic UI can still be replaced.",
            "",
            "The six R3 `unknown` bundle purposes are included in the matrix and are explicitly marked as requiring independent specification; no unknown was silently treated as a known feature.",
        ]
    )
    args.output_md.parent.mkdir(parents=True, exist_ok=True)
    args.output_md.write_text(chr(10).join(lines) + chr(10), encoding="utf-8", newline=chr(10))


if __name__ == "__main__":
    main()
