#!/usr/bin/env python3
"""Summarize the retained REA APK evidence for xiangqi task R1.

Reads only tools/rea/evidence/session-full.json (an exported REA evidence
bundle). It never opens, copies or modifies the APK. Standard library only.

Usage:
  python tools/rea/summarize_apk_inventory.py
  python tools/rea/summarize_apk_inventory.py --output tools/rea/evidence/apk-inventory-summary.json

Every derived fact keeps the REA evidence_id it came from so the inventory
document can cite evidence per conclusion.
"""

import argparse
import hashlib
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_EVIDENCE = os.path.join(HERE, "evidence", "session-full.json")
DEFAULT_OUTPUT = os.path.join(HERE, "evidence", "apk-inventory-summary.json")

NS = "{http://schemas.android.com/apk/res/android}"
ANDROID = "{http://schemas.android.com/apk/res/android}"

EV_PACKAGE = "ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421"
EV_INVENTORY = "ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0"
EV_INSPECT = "ev_2bf8662ce7021519c87742b5e3a478324d1595112c3243e4ea9b470f784a0f32"
EV_SIGNATURE = "ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d"
EV_SIG_VIEW = "ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e"
EV_ARTIFACT_VIEW = "ev_efd483886031787c64442f51ba4b2f3ae1b306d8c25b3fb63d2334e0fdbafbdb"


def load_records(path):
    with open(path, encoding="utf-8") as fh:
        bundle = json.load(fh)
    records = {}
    for rec in bundle.get("records", []):
        records[rec["evidence_id"]] = rec
    return bundle, records


def result(records, evidence_id):
    return records[evidence_id]["normalized_result"]


def human(n):
    if n is None:
        return "-"
    return f"{n:,}"


def top_segment(path):
    if "/" not in path:
        return "<root>"
    return path.split("/", 1)[0]


def path_depth(path):
    return path.count("/")


def children_of(prefix):
    """Immediate child names below prefix ('assets' or None for root)."""
    out = Counter()
    for entry in ENTRIES:
        p = entry["logical_path"]
        if prefix is not None:
            if not p.startswith(prefix + "/"):
                continue
            rest = p[len(prefix) + 1:]
        else:
            rest = p
        if not rest:
            continue
        child = rest.split("/", 1)[0]
        if "/" in rest:
            out["<dir>" + "/" + child] += 1
        else:
            out["<file>" + "/" + child] += 1
    return out


def summarize_group(paths, artifact_hashes):
    declared = 0
    compressed = 0
    for p in paths:
        e = BY_PATH[p]
        declared += e.get("declared_size") or 0
        compressed += e.get("compressed_size") or 0
    return {"entries": len(paths), "declared_bytes": declared,
            "compressed_bytes": compressed}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--evidence", default=DEFAULT_EVIDENCE)
    ap.add_argument("--output", default=DEFAULT_OUTPUT)
    args = ap.parse_args()

    bundle, records = load_records(args.evidence)
    package = result(records, EV_PACKAGE)
    inv = result(records, EV_INVENTORY)
    sig = result(records, EV_SIGNATURE)

    global ENTRIES, BY_PATH
    ENTRIES = [e for e in inv["occurrences"] if e["logical_path"] != "."]
    BY_PATH = {e["logical_path"]: e for e in ENTRIES}
    root = next(e for e in inv["occurrences"] if e["logical_path"] == ".")

    if inv["manifest"]["root_sha256"] != root.get("artifact_id") and False:
        pass
    root_sha = inv["manifest"]["root_sha256"]

    nodes = inv.get("nodes") or []
    artifact_hash = {}
    for n in nodes:
        aid = n.get("artifact_id")
        if aid and aid not in artifact_hash:
            artifact_hash[aid] = {"sha256": n.get("sha256"), "size": n.get("size"),
                                  "format": n.get("format")}

    # ---- top level -------------------------------------------------------
    top = {}
    for e in ENTRIES:
        seg = top_segment(e["logical_path"])
        top.setdefault(seg, []).append(e["logical_path"])
    top_level = []
    for seg, paths in sorted(top.items(), key=lambda kv: (-len(kv[1]), kv[0])):
        row = {"segment": seg, **summarize_group(paths, artifact_hash)}
        row["direct_files"] = sum(1 for p in paths if p.count("/") == 0)
        if seg != "<root>":
            row["direct_children"] = sorted({p.split("/")[1] for p in paths if p.count("/") >= 1})
        top_level.append(row)

    root_files = []
    for e in ENTRIES:
        if "/" not in e["logical_path"]:
            info = artifact_hash.get(e["artifact_id"], {})
            root_files.append({
                "path": e["logical_path"],
                "declared_size": e.get("declared_size"),
                "compressed_size": e.get("compressed_size"),
                "artifact_kind": e.get("artifact_kind"),
                "sha256": info.get("sha256"),
            })
    root_files.sort(key=lambda r: r["path"])

    # ---- DEX -------------------------------------------------------------
    dex = []
    for e in ENTRIES:
        if e["logical_path"].endswith(".dex"):
            info = artifact_hash.get(e["artifact_id"], {})
            dex.append({"path": e["logical_path"],
                        "declared_size": e["declared_size"],
                        "compressed_size": e["compressed_size"],
                        "sha256": info.get("sha256")})
    dex.sort(key=lambda r: r["path"])

    # ---- native libs / ABIs ---------------------------------------------
    abis = defaultdict(list)
    for e in ENTRIES:
        m = re.match(r"lib/([^/]+)/(.+\.so)$", e["logical_path"])
        if m:
            abis[m.group(1)].append({
                "path": e["logical_path"],
                "name": m.group(2),
                "declared_size": e["declared_size"],
                "compressed_size": e["compressed_size"],
                "sha256": artifact_hash.get(e["artifact_id"], {}).get("sha256"),
            })
    abi_summary = []
    for abi, libs in sorted(abis.items()):
        libs.sort(key=lambda r: -r["declared_size"])
        abi_summary.append({
            "abi": abi,
            "library_count": len(libs),
            "declared_bytes": sum(l["declared_size"] or 0 for l in libs),
            "compressed_bytes": sum(l["compressed_size"] or 0 for l in libs),
            "libraries": libs,
        })

    # ---- manifest XML ----------------------------------------------------
    manifest_xml = package["manifest"]["text"]
    try:
        root_el = ET.fromstring(manifest_xml)
        parse_status = "parsed"
    except ET.ParseError as exc:
        root_el = None
        parse_status = f"parse-error: {exc}"

    manifest = {"parse_status": parse_status}
    if root_el is not None:
        manifest["package"] = root_el.get("package")
        manifest["version_code"] = root_el.get(ANDROID + "versionCode")
        manifest["version_name"] = root_el.get(ANDROID + "versionName")
        manifest["compile_sdk"] = root_el.get(ANDROID + "compileSdkVersion")
        manifest["uses_permissions"] = [
            el.get(ANDROID + "name") for el in root_el.findall("uses-permission")
        ]
        manifest["uses_features"] = [
            {k.replace(NS, ""): v for k, v in el.attrib.items()}
            for el in root_el.findall("uses-feature")
        ]
        manifest["declared_permissions"] = [
            {"name": el.get(ANDROID + "name"),
             "protection_level": el.get(ANDROID + "protectionLevel")}
            for el in root_el.findall("permission")
        ]
        sdk_el = root_el.find("uses-sdk")
        if sdk_el is not None:
            manifest["min_sdk"] = sdk_el.get(ANDROID + "minSdkVersion")
            manifest["target_sdk"] = sdk_el.get(ANDROID + "targetSdkVersion")
        app_el = root_el.find("application")
        if app_el is not None:
            manifest["application"] = {
                "name": app_el.get(ANDROID + "name"),
                "label": app_el.get(ANDROID + "label"),
                "icon": app_el.get(ANDROID + "icon"),
                "allow_backup": app_el.get(ANDROID + "allowBackup"),
                "uses_cleartext_traffic": app_el.get(ANDROID + "usesCleartextTraffic"),
                "network_security_config": app_el.get(ANDROID + "networkSecurityConfig"),
                "app_component_factory": app_el.get(ANDROID + "appComponentFactory"),
                "lib_name": next((md.get(ANDROID + "value")
                                  for md in app_el.findall("meta-data")
                                  if md.get(ANDROID + "name") == "android.app.lib_name"), None),
            }

    # ---- components ------------------------------------------------------
    comp = package["components"]
    kinds = Counter()
    components = []
    for c in comp.get("items", []):
        kinds[c["kind"]] += 1
        components.append({k: c.get(k) for k in (
            "kind", "name", "declared_name", "exported", "exported_default",
            "permission", "process", "authorities", "actions", "categories",
            "target_activity")})
    launcher = [c["name"] for c in components
                if "android.intent.action.MAIN" in (c.get("actions") or [])
                and "android.intent.category.LAUNCHER" in (c.get("categories") or [])]
    component_summary = {
        "counts": dict(sorted(kinds.items())),
        "total": sum(kinds.values()),
        "launcher_activities": launcher,
        "exported_true": sum(1 for c in components if c.get("exported") is True),
        "items": components,
        "declaration_coverage": comp.get("declaration_coverage"),
        "component_summary_coverage": comp.get("component_summary_coverage"),
        "components": comp.get("components"),
    }

    # ---- dependency / vendor observations --------------------------------
    def matching(prefixes):
        hits = []
        for c in components:
            name = c.get("name") or ""
            if any(name.startswith(p) for p in prefixes):
                hits.append({"name": name, "kind": c["kind"], "exported": c.get("exported")})
        return sorted(hits, key=lambda r: r["name"])

    def files_matching(pattern):
        rx = re.compile(pattern)
        return [{"path": e["logical_path"], "declared_size": e["declared_size"],
                 "compressed_size": e["compressed_size"]}
                for e in ENTRIES if rx.search(e["logical_path"])]

    sdk_groups = [
        {"id": "tencent-msdk-gcloud", "label": "Tencent MSDK / GCloud",
         "component_prefixes": ["com.tencent.gcloud.msdk."],
         "file_pattern": r"(^|/)MSDK|msdk_|libMSDKCore\.so$|libgcloudcore\.so$"},
        {"id": "tencent-tpns-xg", "label": "Tencent TPNS / XG push",
         "component_prefixes": ["com.tencent.android.", "com.tencent.tpns."],
         "file_pattern": r"libtprt\.so$|XGPush"},
        {"id": "huawei-hms-agc", "label": "Huawei HMS / AGC",
         "component_prefixes": ["com.huawei.hms.", "com.huawei.agconnect.", "com.huawei.android."],
         "file_pattern": r"^assets/(hms|agconnect|updatesdk)|HMSCore-|agconnect-core\.properties$"},
        {"id": "oem-push", "label": "OEM push channels",
         "component_prefixes": ["com.meizu.", "com.vivo.push.", "com.heytap.msp."],
         "file_pattern": r"$^"},
        {"id": "tencent-gdt-ads", "label": "Tencent GDT ads",
         "component_prefixes": ["com.qq.e."],
         "file_pattern": r"$^"},
        {"id": "midas-payments", "label": "Midas payments",
         "component_prefixes": ["com.tencent.midas."],
         "file_pattern": r"MidasPay\.zip$"},
        {"id": "qq-wechat-login", "label": "QQ / WeChat login",
         "component_prefixes": ["com.tencent.connect.", "com.tencent.tauth."],
         "file_pattern": r"wxapi|WXEntryActivity"},
        {"id": "gcloud-voice", "label": "GCloudVoice",
         "component_prefixes": [],
         "file_pattern": r"^assets/GCloudVoice/|libGVoice\.so$"},
        {"id": "bugly", "label": "Bugly crash reporting",
         "component_prefixes": [],
         "file_pattern": r"libBugly\.so$|MSDKBuglyConfig\.json$"},
        {"id": "pikafish", "label": "Pikafish engine",
         "component_prefixes": [],
         "file_pattern": r"libpikafishso\.so$|pikafish\.nnue$"},
        {"id": "tdatamaster", "label": "TDataMaster",
         "component_prefixes": [],
         "file_pattern": r"libTDataMaster\.so$"},
        {"id": "anticheat", "label": "Anti-cheat native libraries (role inferred)",
         "component_prefixes": [],
         "file_pattern": r"libtersafe\.so$"},
        {"id": "cocos", "label": "Cocos runtime",
         "component_prefixes": ["com.cocos.lib."],
         "file_pattern": r"libcocos\.so$|^assets/src/cocos-js/|^assets/engines/|^org/cocos2dx/"},
        {"id": "httpdns-network", "label": "HTTPDNS / network",
         "component_prefixes": [],
         "file_pattern": r"lib(HttpDnsPlugin|httpdns|itophttpdns)\.so$|network-(common|framework-compat|grs)\.properties$"},
    ]
    for g in sdk_groups:
        g["components"] = matching(g["component_prefixes"])
        g["component_count"] = len(g["components"])
        g["files"] = files_matching(g["file_pattern"])
        g["file_count"] = len(g["files"])

    # ---- assets / res / meta-inf breakdown -------------------------------
    def direct_children(prefix):
        rows = defaultdict(list)
        for e in ENTRIES:
            p = e["logical_path"]
            if not p.startswith(prefix + "/"):
                continue
            rest = p[len(prefix) + 1:]
            if not rest:
                continue
            child = rest.split("/", 1)[0]
            rows[child].append(p)
        out = []
        for child, paths in rows.items():
            out.append({"child": child,
                        "is_dir": any(p.count("/") > prefix.count("/") + 1 for p in paths),
                        **summarize_group(paths, artifact_hash)})
        out.sort(key=lambda r: (-r["declared_bytes"], r["child"]))
        return out

    assets_children = direct_children("assets")
    res_children = direct_children("res")
    metainf_children = direct_children("META-INF")

    bundle_dirs = []
    for e in ENTRIES:
        m = re.match(r"assets/assets/([^/]+)/", e["logical_path"])
        if m:
            bundle_dirs.append((m.group(1), e["logical_path"]))
    bundle_groups = defaultdict(list)
    for name, p in bundle_dirs:
        bundle_groups[name].append(p)
    bundles = [{"bundle": k, **summarize_group(v, artifact_hash)}
               for k, v in bundle_groups.items()]
    bundles.sort(key=lambda r: (-r["entries"], r["bundle"]))

    # ---- signature -------------------------------------------------------
    schemes = sig.get("schemes") or {}
    signers = []
    for scheme_name, scheme in schemes.items():
        for s in scheme.get("signers") or []:
            cert = s.get("certificate") or {}
            signers.append({
                "scheme": scheme_name,
                "subject": cert.get("subject"),
                "issuer": cert.get("issuer"),
                "sha256_fingerprint": cert.get("sha256_fingerprint"),
                "not_before": cert.get("not_before"),
                "not_after": cert.get("not_after"),
                "public_key_algorithm": cert.get("public_key_algorithm"),
                "serial_number": cert.get("serial_number"),
            })
    signature = {
        "posture": sig.get("posture"),
        "runtime_execution": sig.get("runtime_execution"),
        "schemes_present": [k for k, v in schemes.items() if v.get("present")],
        "signers": signers,
        "source_stamp": sig.get("source_stamp"),
        "v1_files": {
            "manifest": (schemes.get("v1") or {}).get("has_manifest"),
            "block_files": (schemes.get("v1") or {}).get("block_files"),
            "signature_files": (schemes.get("v1") or {}).get("signature_files"),
        },
    }

    # ---- assemble --------------------------------------------------------
    summary = {
        "generator": {
            "script": "tools/rea/summarize_apk_inventory.py",
            "evidence_bundle": "tools/rea/evidence/session-full.json",
            "apk_input_path": "D:\\workspace\\xiangqi\\apk\\com.tencent.qqgame.xq_404060022.apk",
            "apk_read_by_script": False,
        },
        "artifact": {
            "sha256": root_sha,
            "reported_bytes": root.get("declared_size"),
            "root_format": inv["manifest"]["root_format"],
            "root_artifact_id": inv["manifest"]["root_artifact_id"],
            "inventory_evidence_id": EV_INVENTORY,
            "package_evidence_id": EV_PACKAGE,
            "inspection_evidence_id": EV_INSPECT,
            "signature_evidence_id": EV_SIGNATURE,
            "signature_view_evidence_id": EV_SIG_VIEW,
            "artifact_view_evidence_id": EV_ARTIFACT_VIEW,
        },
        "inventory_coverage": inv["coverage"],
        "inventory_manifest": inv["manifest"],
        "inventory_limitations": inv["limitations"],
        "entry_count_excluding_root": len(ENTRIES),
        "path_unique": len(BY_PATH) == len(ENTRIES),
        "top_level": top_level,
        "root_files": root_files,
        "dex": dex,
        "abis": abi_summary,
        "manifest": manifest,
        "package_record": {k: package.get(k) for k in (
            "package_name", "version_name", "version_code", "min_sdk", "target_sdk",
            "class_count", "resource_count", "engine", "signature_verification")},
        "components": component_summary,
        "sdk_groups": sdk_groups,
        "assets_children": assets_children,
        "assets_bundle_directories": bundles,
        "assets_bundle_directory_count": len(bundles),
        "res_children": res_children,
        "metainf_children": metainf_children,
        "signature": signature,
    }

    os.makedirs(os.path.dirname(os.path.abspath(args.output)), exist_ok=True)
    with open(args.output, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(summary, fh, indent=2, ensure_ascii=False, sort_keys=False)
        fh.write("\n")

    print(f"wrote {args.output}")
    print(f"entries={len(ENTRIES)} unique={len(BY_PATH)} root_sha={root_sha}")
    print("top-level:", ", ".join(f"{r['segment']}={r['entries']}" for r in top_level))
    print("dex:", ", ".join(f"{d['path']}={d['declared_size']}" for d in dex))
    print("abis:", ", ".join(f"{a['abi']}/{a['library_count']}" for a in abi_summary))
    print(f"permissions={len(manifest.get('uses_permissions', []))} "
          f"features={len(manifest.get('uses_features', []))} "
          f"declared_permissions={len(manifest.get('declared_permissions', []))}")
    print(f"assets_bundle_dirs={len(bundles)} assets_children={len(assets_children)} "
          f"res_children={len(res_children)}")


if __name__ == "__main__":
    main()
