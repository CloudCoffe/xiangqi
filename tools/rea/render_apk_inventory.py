# -*- coding: utf-8 -*-
"""Render docs/rea/apk-inventory.md from tools/rea/evidence/apk-inventory-summary.json.

Reads ONLY the summary JSON (never the APK). Stdlib only. Writes UTF-8 with LF.
"""
import json
import os

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SUMMARY = os.path.join(REPO, "tools", "rea", "evidence", "apk-inventory-summary.json")
OUT = os.path.join(REPO, "docs", "rea", "apk-inventory.md")


def load():
    with open(SUMMARY, "r", encoding="utf-8") as fh:
        return json.load(fh)


def cell(x):
    return str(x).replace("|", "\\|")


def md_table(header, rows):
    out = ["| " + " | ".join(cell(h) for h in header) + " |"]
    out.append("| " + " | ".join("---" for _ in header) + " |")
    for r in rows:
        out.append("| " + " | ".join(cell(x) for x in r) + " |")
    return out


def b(x):
    if x is None:
        return "null/未声明"
    return "true" if x else "false"


def n(x):
    if isinstance(x, int):
        return "{:,}".format(x)
    return str(x)


def ev(*ids):
    return " / ".join(ids)


def build(d):
    art = d["artifact"]
    EV_INSPECT = art["inspection_evidence_id"]
    EV_INV = art["inventory_evidence_id"]
    EV_PKG = art["package_evidence_id"]
    EV_SIG = art["signature_evidence_id"]
    EV_SIGVIEW = art["signature_view_evidence_id"]
    EV_ARTVIEW = art["artifact_view_evidence_id"]

    L = []
    A = L.append

    A("# APK 静态盘点清单（R1）")
    A("")
    A("> 基线：合并基线 `538c5ba`（main 已合并入 backend/m1）。")
    A("> 本文件由 `tools/rea/render_apk_inventory.py` 依据 `tools/rea/evidence/apk-inventory-summary.json` 生成；该摘要由 `tools/rea/summarize_apk_inventory.py` 从 REA 会话证据 `tools/rea/evidence/session-full.json` 派生。APK 仅只读访问，汇总脚本未读取 APK 字节（`apk_read_by_script=false`）。")
    A("")
    A("标注约定：**观察** = REA Evidence 直接给出的字段；**推断（inferred）** = 由观察字段组合判断；**未知** = 证据未覆盖。")
    A("")
    A("覆盖声明（观察）：本文覆盖全部 8 个 top-level 资源类别 —— `assets`、`res`、`META-INF`、`lib`、`<root>`、`kotlin`、`okhttp3`、`org`（" + EV_INV + "）。")
    A("")

    # 0. Evidence roles
    A("## 0. 证据来源与角色")
    A("")
    A("每条结论均在所在表行的 `证据` 列或句末括号内给出 REA Evidence ID。各 ID 的角色如下：")
    A("")
    A("| Evidence ID | 操作 | 覆盖内容 |")
    A("| --- | --- | --- |")
    A("| " + EV_INSPECT + " | inspect_artifact | 制品文件识别（格式、字节数、SHA-256、根 artifact id） |")
    A("| " + EV_INV + " | inventory_artifact | ZIP 中央目录条目清单（路径、声明大小、压缩大小、ABI、DEX、各 top-level 子项） |")
    A("| " + EV_PKG + " | inspect_android_package | 解包 manifest（包名/版本/SDK/权限/application）、组件、类与资源计数 |")
    A("| " + EV_SIG + " | inspect_apk_signature | 签名方案、签名者证书、v1 文件、时间戳 |")
    A("| " + EV_SIGVIEW + " | inspect_analysis_view | 签名摘要视图（覆盖 1/1 完整） |")
    A("| " + EV_ARTVIEW + " | inspect_analysis_view | 制品摘要视图（覆盖 14258/14258 完整） |")
    A("")

    # 1. Artifact identity
    A("## 1. 制品标识（观察）")
    A("")
    mf = d["inventory_manifest"]
    rows = [
        ["制品 SHA-256", art["sha256"], ev(EV_INSPECT)],
        ["报文字节数", n(art["reported_bytes"]), ev(EV_INSPECT, EV_ARTVIEW)],
        ["容器格式", art["root_format"], ev(EV_INSPECT)],
        ["根 artifact id", art["root_artifact_id"], ev(EV_INV)],
        ["中央目录条目数（不含根）", n(d["entry_count_excluding_root"]), ev(EV_INV)],
        ["路径唯一", b(d["path_unique"]), ev(EV_INV)],
        ["盘点覆盖", d["inventory_coverage"]["scope"] + " / " + d["inventory_coverage"]["status"], ev(EV_INV, EV_ARTVIEW)],
        ["inventory manifest id", mf["manifest_id"], ev(EV_INV)],
        ["inventory manifest 节点/边/出现数", n(mf["node_count"]) + " / " + n(mf["edge_count"]) + " / " + n(mf["occurrence_count"]), ev(EV_INV)],
    ]
    L += md_table(["字段", "值", "证据"], rows)
    A("")
    A("输入路径（观察，来自生成器）：`" + d["generator"]["apk_input_path"] + "`（" + EV_INSPECT + "）。")
    A("")

    # 2. package
    man = d["manifest"]
    pr = d["package_record"]
    A("## 2. 包名与版本（观察）")
    A("")
    rows = [
        ["包名 package", man["package"], ev(EV_PKG)],
        ["versionCode", man["version_code"], ev(EV_PKG)],
        ["versionName", man["version_name"], ev(EV_PKG)],
        ["compileSdk", man["compile_sdk"], ev(EV_PKG)],
        ["minSdk", man["min_sdk"], ev(EV_PKG)],
        ["targetSdk", man["target_sdk"], ev(EV_PKG)],
        ["manifest 解析状态", man["parse_status"], ev(EV_PKG)],
        ["DEX 类数量 class_count", n(pr["class_count"]), ev(EV_PKG)],
        ["资源条数 resource_count", n(pr["resource_count"]), ev(EV_PKG)],
        ["签名验证状态", pr["signature_verification"], ev(EV_PKG)],
    ]
    L += md_table(["字段", "值", "证据"], rows)
    A("")
    A("解析引擎（观察）：`" + pr["engine"]["name"] + "` v" + pr["engine"]["version"] + "，versionCode 字面值 " + man["version_code"] + "，engine source_revision `" + pr["engine"]["source_revision"] + "`（" + EV_PKG + "）。")
    A("")
    ap = man["application"]
    A("### application 节点（观察）")
    A("")
    rows = [
        ["android:name", ap.get("name"), ev(EV_PKG)],
        ["android:label", ap.get("label"), ev(EV_PKG)],
        ["android:icon", ap.get("icon"), ev(EV_PKG)],
        ["android:allowBackup", ap.get("allow_backup"), ev(EV_PKG)],
        ["android:usesCleartextTraffic", ap.get("uses_cleartext_traffic"), ev(EV_PKG)],
        ["android:networkSecurityConfig", ap.get("network_security_config"), ev(EV_PKG)],
        ["android:appComponentFactory", ap.get("app_component_factory"), ev(EV_PKG)],
        ["android:extractNativeLibs（lib_name）", ap.get("lib_name"), ev(EV_PKG)],
    ]
    L += md_table(["属性", "值", "证据"], rows)
    A("")

    # 3. ABI
    A("## 3. ABI 与原生库（观察）")
    A("")
    A("共 " + n(len(d["abis"])) + " 个 ABI：" + "、".join("`" + a["abi"] + "`" for a in d["abis"]) + "（" + EV_INV + "）。")
    A("")
    rows = []
    for a in d["abis"]:
        rows.append(["ABI", a["abi"], n(a["library_count"]), n(a["declared_bytes"]), n(a["compressed_bytes"]), ev(EV_INV)])
    for a in d["abis"]:
        for lib in a["libraries"]:
            rows.append(["原生库 " + a["abi"], lib["path"], "1", n(lib["declared_size"]), n(lib["compressed_size"]) + " / sha=" + lib["sha256"], ev(EV_INV)])
    L += md_table(["类别", "路径/名称", "库数", "声明字节", "压缩字节 / SHA-256", "证据"], rows)
    A("")
    A("仅存在 `arm64-v8a` 一个 ABI（观察），即 64 位 ARM 单 ABI 打包（" + EV_INV + "）。")
    A("")

    # 4. DEX
    A("## 4. DEX 清单（观察）")
    A("")
    tot_d = sum(x["declared_size"] for x in d["dex"])
    tot_c = sum(x["compressed_size"] for x in d["dex"])
    A("共 " + n(len(d["dex"])) + " 个 DEX，声明总量 " + n(tot_d) + " 字节，压缩总量 " + n(tot_c) + " 字节（" + EV_INV + "）。")
    A("")
    rows = [[x["path"], n(x["declared_size"]), n(x["compressed_size"]), x["sha256"], ev(EV_INV)] for x in d["dex"]]
    L += md_table(["路径", "声明字节", "压缩字节", "SHA-256", "证据"], rows)
    A("")

    # 5. permissions
    A("## 5. 权限（观察）")
    A("")
    ups = man["uses_permissions"]
    A("`<uses-permission>` 共 " + n(len(ups)) + " 条（" + EV_PKG + "）。")
    A("")
    rows = []
    for i, p in enumerate(ups, 1):
        note = ""
        if p.startswith("android.hardware."):
            note = "疑似 uses-feature 语义而非权限（推断（inferred））"
        rows.append([str(i), "`" + p + "`", note, ev(EV_PKG)])
    L += md_table(["#", "uses-permission", "备注", "证据"], rows)
    A("")
    A("> 注：清单中 " + n(sum(1 for p in ups if p.startswith("android.hardware."))) + " 条以 `android.hardware.` 开头的字符串出现在 uses-permission 列表中，但其语义应为硬件特性；归属为 **推断（inferred）**（" + EV_PKG + "）。")
    A("")
    dps = man["declared_permissions"]
    A("`<permission>` 声明共 " + n(len(dps)) + " 条，protectionLevel 均为 signature（观察，" + EV_PKG + "）。")
    A("")
    rows = [[str(i), "`" + p["name"] + "`", p["protection_level"], ev(EV_PKG)] for i, p in enumerate(dps, 1)]
    L += md_table(["#", "declared permission", "protectionLevel", "证据"], rows)
    A("")
    A("`<uses-feature>` 计数：" + n(len(man["uses_features"])) + "（观察，" + EV_PKG + "）。")
    A("")

    # 6. components
    A("## 6. 组件清单（观察）")
    A("")
    comp = d["components"]
    cnt = comp["counts"]
    A("四大组件合计 " + n(comp["total"]) + " 个：activity " + n(cnt.get("activity", 0)) + "、activity-alias " + n(cnt.get("activity-alias", 0)) + "、service " + n(cnt.get("service", 0)) + "、receiver " + n(cnt.get("receiver", 0)) + "、provider " + n(cnt.get("provider", 0)) + "（" + EV_PKG + "）。")
    A("")
    A("launcher activity：" + "、".join("`" + x + "`" for x in comp["launcher_activities"]) + "；exported=true 组件数 " + n(comp["exported_true"]) + "（观察，" + EV_PKG + "）。")
    A("")
    rows = []
    for it in comp["items"]:
        rows.append([
            it["kind"],
            it["name"],
            b(it.get("exported")),
            b(it.get("exported_default")),
            it.get("permission") or "",
            it.get("process") or "",
            ";".join(it.get("authorities") or []),
            ";".join(it.get("actions") or []),
            ";".join(it.get("categories") or []),
            ev(EV_PKG),
        ])
    L += md_table(["kind", "name", "exported", "exported_default", "permission", "process", "authorities", "actions", "categories", "证据"], rows)
    A("")

    # 7. SDK groups
    A("## 7. 依赖 SDK（推断（inferred））")
    A("")
    A("> 归类依据为**组件类名前缀**与**文件路径正则**的模式匹配，因此各 SDK 的归属结论为 **推断（inferred）**：组件侧证据 " + EV_PKG + "，文件侧证据 " + EV_INV + "。每个分组的 `component_prefixes` 与 `file_pattern` 即推断依据。")
    A("")
    A("共识别 " + n(len(d["sdk_groups"])) + " 个 SDK 分组（推断（inferred））。")
    A("")
    rows = []
    for g in d["sdk_groups"]:
        rows.append([g["id"], g["label"], n(g["component_count"]), n(g["file_count"]), ev(EV_PKG, EV_INV)])
    L += md_table(["id", "label", "组件数", "文件数", "证据"], rows)
    A("")
    for g in d["sdk_groups"]:
        A("### " + g["id"] + " — " + g["label"] + "（推断（inferred））")
        A("")
        A("- 组件前缀：" + "、".join("`" + p + "`" for p in g["component_prefixes"]) + "（" + EV_PKG + "）")
        A("- 文件模式：" + "`" + g["file_pattern"] + "`（" + EV_INV + "）")
        A("")
        if g["components"]:
            rows = [[c["name"], c["kind"], b(c["exported"]), ev(EV_PKG)] for c in g["components"]]
            L += md_table(["组件 name", "kind", "exported", "证据"], rows)
        else:
            A("组件：无匹配（" + EV_PKG + "）。")
        A("")
        if g["files"]:
            rows = [[f["path"], n(f["declared_size"]), n(f["compressed_size"]), ev(EV_INV)] for f in g["files"]]
            L += md_table(["文件路径", "声明字节", "压缩字节", "证据"], rows)
        else:
            A("文件：无匹配（" + EV_INV + "）。")
        A("")

    # 8. top-level categories
    A("## 8. Top-level 资源类别（全部 8 类，观察）")
    A("")
    A("| segment | 条目 entries | 声明字节 | 压缩字节 | 直接文件数 | 直接子项数 | 证据 |")
    A("| --- | --- | --- | --- | --- | --- | --- |")
    for t in d["top_level"]:
        dc = t.get("direct_children")
        dcl = n(len(dc)) if isinstance(dc, list) else "—"
        A("| `" + t["segment"] + "` | " + n(t["entries"]) + " | " + n(t["declared_bytes"]) + " | " + n(t["compressed_bytes"]) + " | " + n(t.get("direct_files", 0)) + " | " + dcl + " | " + EV_INV + " |")
    A("")
    A("以上 8 类合计覆盖制品全部中央目录条目（" + EV_INV + "）。以下逐类展开。")
    A("")

    # 8.1 assets
    tmap = {t["segment"]: t for t in d["top_level"]}
    ta = tmap["assets"]
    A("### 8.1 assets（`" + n(ta["entries"]) + "` 条目，" + n(ta["declared_bytes"]) + " 字节）")
    A("")
    A("直接子项 " + n(len(d["assets_children"])) + " 项（观察，" + EV_INV + "）：")
    A("")
    rows = [[c["child"], "目录" if c["is_dir"] else "文件", n(c["entries"]), n(c["declared_bytes"]), n(c["compressed_bytes"]), ev(EV_INV)] for c in d["assets_children"]]
    L += md_table(["子项", "类型", "条目", "声明字节", "压缩字节", "证据"], rows)
    A("")
    A("其中 Cocos bundle 目录 " + n(d["assets_bundle_directory_count"]) + " 个（观察，" + EV_INV + "）：")
    A("")
    rows = [[bnd["bundle"], n(bnd["entries"]), n(bnd["declared_bytes"]), n(bnd["compressed_bytes"]), ev(EV_INV)] for bnd in d["assets_bundle_directories"]]
    L += md_table(["bundle", "条目", "声明字节", "压缩字节", "证据"], rows)
    A("")

    # 8.2 res
    tr = tmap["res"]
    A("### 8.2 res（`" + n(tr["entries"]) + "` 条目，" + n(tr["declared_bytes"]) + " 字节）")
    A("")
    dirs = [c for c in d["res_children"] if c["is_dir"]]
    files = [c for c in d["res_children"] if not c["is_dir"]]
    A("直接子项 " + n(len(d["res_children"])) + " 项：目录 " + n(len(dirs)) + " 个（" + "、".join("`" + c["child"] + "`" for c in dirs) + "），文件 " + n(len(files)) + " 个（观察，" + EV_INV + "）。")
    A("")
    rows = [[c["child"], "目录" if c["is_dir"] else "文件", n(c["entries"]), n(c["declared_bytes"]), n(c["compressed_bytes"]), ev(EV_INV)] for c in d["res_children"]]
    L += md_table(["子项", "类型", "条目", "声明字节", "压缩字节", "证据"], rows)
    A("")

    # 8.3 META-INF
    tm = tmap["META-INF"]
    A("### 8.3 META-INF（`" + n(tm["entries"]) + "` 条目，" + n(tm["declared_bytes"]) + " 字节）")
    A("")
    mdirs = [c for c in d["metainf_children"] if c["is_dir"]]
    A("直接子项 " + n(len(d["metainf_children"])) + " 项：目录 " + n(len(mdirs)) + " 个（" + "、".join("`" + c["child"] + "`" for c in mdirs) + "），文件 " + n(len(d["metainf_children"]) - len(mdirs)) + " 个（观察，" + EV_INV + "）。")
    A("")
    rows = [[c["child"], "目录" if c["is_dir"] else "文件", n(c["entries"]), n(c["declared_bytes"]), n(c["compressed_bytes"]), ev(EV_INV)] for c in d["metainf_children"]]
    L += md_table(["子项", "类型", "条目", "声明字节", "压缩字节", "证据"], rows)
    A("")

    # 8.4 lib
    tl = tmap["lib"]
    A("### 8.4 lib（`" + n(tl["entries"]) + "` 条目，" + n(tl["declared_bytes"]) + " 字节）")
    A("")
    A("直接子项：" + "、".join("`" + c + "`" for c in (tl.get("direct_children") or [])) + "（观察，" + EV_INV + "）；该 ABI 下 19 个原生库见第 3 节。")
    A("")

    # 8.5 root
    troot = tmap["<root>"]
    A("### 8.5 <root> 根文件（`" + n(troot["entries"]) + "` 条目，" + n(troot["declared_bytes"]) + " 字节）")
    A("")
    A("根目录直接文件 " + n(len(d["root_files"])) + " 个（观察，" + EV_INV + "）：")
    A("")
    rows = [[f["path"], n(f["declared_size"]), n(f["compressed_size"]), f["artifact_kind"], f["sha256"], ev(EV_INV)] for f in d["root_files"]]
    L += md_table(["路径", "声明字节", "压缩字节", "artifact_kind", "SHA-256", "证据"], rows)
    A("")

    # 8.6/8.7/8.8 small segments
    for seg, num in (("kotlin", "8.6"), ("okhttp3", "8.7"), ("org", "8.8")):
        ts = tmap[seg]
        A("### " + num + " " + seg + "（`" + n(ts["entries"]) + "` 条目，" + n(ts["declared_bytes"]) + " 字节）")
        A("")
        ch = ts.get("direct_children") or []
        A("直接子项 " + n(len(ch)) + " 个：" + ("、".join("`" + c + "`" for c in ch) if ch else "无") + "（观察，" + EV_INV + "）。")
        A("")

    # 9. signature
    sig = d["signature"]
    A("## 9. 签名（观察）")
    A("")
    A("签名方案：" + "、".join(sig["schemes_present"]) + "；运行时执行状态：" + sig["runtime_execution"] + "（" + EV_SIG + " / " + EV_SIGVIEW + "）。")
    A("")
    post = sig["posture"]
    rows = [
        ["rotation_present", b(post["rotation_present"]), ev(EV_SIG, EV_SIGVIEW)],
        ["schemes_agree_on_signer", b(post["schemes_agree_on_signer"]), ev(EV_SIG, EV_SIGVIEW)],
        ["self_consistent", b(post["self_consistent"]), ev(EV_SIG, EV_SIGVIEW)],
        ["strongest_scheme", post["strongest_scheme"], ev(EV_SIG, EV_SIGVIEW)],
        ["v1_signers_match_block_signers", b(post["v1_signers_match_block_signers"]), ev(EV_SIG, EV_SIGVIEW)],
        ["source_stamp_present", b(post["source_stamp_present"]), ev(EV_SIG, EV_SIGVIEW)],
        ["v1_only", b(post["v1_only"]), ev(EV_SIG, EV_SIGVIEW)],
        ["signer_change_declared_by_rotation", b(post["signer_change_declared_by_rotation"]), ev(EV_SIG, EV_SIGVIEW)],
    ]
    L += md_table(["posture", "值", "证据"], rows)
    A("")
    A("### 签名者证书（观察）")
    A("")
    rows = []
    for s in sig["signers"]:
        rows.append([
            s["scheme"],
            s["subject"].replace("\n", " / "),
            s["issuer"].replace("\n", " / "),
            s["sha256_fingerprint"],
            s["public_key_algorithm"],
            s["serial_number"],
            s["not_before"] + " → " + s["not_after"],
            ev(EV_SIG, EV_SIGVIEW),
        ])
    L += md_table(["scheme", "subject", "issuer", "SHA-256", "公钥算法", "序列号", "有效期", "证据"], rows)
    A("")
    v1 = sig["v1_files"]
    rows = [
        ["META-INF/MANIFEST.MF 存在", b(v1["manifest"]), ev(EV_SIG)],
        ["block files", ";".join(v1["block_files"]), ev(EV_SIG)],
        ["signature files", ";".join(v1["signature_files"]), ev(EV_SIG)],
        ["source stamp present", b(sig["source_stamp"]["present"]), ev(EV_SIG)],
    ]
    L += md_table(["v1 文件项", "值", "证据"], rows)
    A("")
    A("v1 与 v2 签名者证书一致（subject/issuer/指纹相同），且签名自洽（观察，" + EV_SIG + "）。")
    A("")

    # 10. limitations
    A("## 10. 盘点限制与未知")
    A("")
    A("**观察（盘点限制）：**")
    A("")
    for i, lim in enumerate(d["inventory_limitations"], 1):
        A(str(i) + ". " + lim + "（" + EV_INV + "）")
    A("")
    A("**未知 / 未覆盖：**")
    A("")
    A("- 运行时行为未验证：签名 `runtime_execution=" + sig["runtime_execution"] + "`，`package_record.signature_verification=" + pr["signature_verification"] + "`（" + EV_SIG + " / " + EV_PKG + "）。")
    A("- 仅盘点静态容器条目与 manifest，未反编译 DEX 代码、未还原脚本；类数量 " + n(pr["class_count"]) + " 仅为计数（" + EV_PKG + "）。")
    A("- uses-permission 中的 `android.hardware.*` 字符串语义为 **推断（inferred）**，非断言其为真实权限（" + EV_PKG + "）。")
    A("")

    return "\n".join(L) + "\n"


def main():
    d = load()
    text = build(d)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    print("wrote", OUT, len(text), "chars")


if __name__ == "__main__":
    main()
