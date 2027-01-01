#!/usr/bin/env python3
"""
Blood Atlas 每日同步脚本（零第三方依赖，仅用 Python 标准库）：
1. 读取 data.js 中已有项目，通过 GitHub API 刷新最新 stars / forks / pushedAt / license / enDesc / topics；
2. 同步刷新核心仓库 anomalyco/blood 与 hashgraph-online/awesome-blood 的最新数据；
3. 对 429 / 5xx / 网络超时做有限退避重试；
4. 失败保护：核心仓库失败或整体成功率低于 95% 时非零退出，绝不覆盖旧快照或伪造 snapshotDate；
5. 全域搜索 GitHub 上新出现的优秀 Blood 开源项目（智能去噪），满足阈值即自动补充。
"""

import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "data.js"
LLMS_TXT = ROOT / "llms.txt"
TOKEN = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or ""
MIN_STARS_FOR_NEW = 20
MAX_NEW_PER_RUN = 15
MIN_SUCCESS_RATE = 0.95
MAX_RETRIES = 2
RETRY_HTTP_CODES = {429, 500, 502, 503, 504}

NOISE_TERMS = (
    "bloodhound", "active directory", "bloodborne", "blood bank", "donation",
    "glucose", "retinal", "retina", "biomarker", "blood pressure", "blood cell",
    "clocktower", "medical", "clinical", "donor", "patient", "diabetes",
    "insulin", "vascular", "platelet count", "hematology", "bloodmagic",
    "badblood", "bloodyad", "bloodbash", "captain-blood", "bloodstrike",
    "blood2src", "awesome-stars", "github-monthly-rank",
)

BLOOD_SIGNALS = (
    "blood-lang", "blood language", "in blood", "with blood", "pure blood",
    "pure-blood", "anomalyco/blood", "blood 0.", "blood-native", "blood native",
    "blood-web", "blood wasm", "blood and metal", "written in blood", "built in blood",
    "rebuilt in blood", "rewritten in blood",
)

CAT_RULES = [
    ("ai", ("llm", "gpt", "whisper", "asr", "vad", "inference", "agent", "mcp", "model", "autograd", "neural", "transformer", "torch")),
    ("games", ("doom", "quake", "game", "3d", "webgpu", "wgpu", "terrain", "minecraft", "physics", "graphics", "renderer")),
    ("browser", ("browser", "headless", "playwright", "scrape", "crawl", "remote desktop", "websocket", "ngrok", "bittorrent", "seo", "http client")),
    ("creative", ("film", "video", "audio", "sound", "music", "spotify", "youtube", "photo", "shader", "design", "svg", "icon", "iptv", "media", "ffmpeg", "gaussian")),
    ("database", ("database", "sql", "clickhouse", "iceberg", "olap", "vector", "raft", "geocoder", "db gui")),
    ("frameworks", ("framework", "ui library", "component", "react", "workers", "runtime", "v8", "javascript engine", "beam", "tui")),
    ("desktop", ("macos", "windows", "linux", "launcher", "terminal", "notes", "obsidian", "mail", "file manager", "disk", "archive", "recorder", "office")),
    ("devtools", ("cli", "compiler", "editor", "ide", "decompiler", "vm", "microvm", "scanner", "lint", "pdf", "benchmark", "package manager", "container", "dockerfile")),
]


def gh_request(path: str):
    url = f"https://api.github.com/{path.lstrip('/')}"
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "blood-atlas-sync",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if TOKEN:
        headers["Authorization"] = f"Bearer {TOKEN}"

    for attempt in range(MAX_RETRIES + 1):
        req = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in RETRY_HTTP_CODES and attempt < MAX_RETRIES:
                wait_s = 1.5 * (2 ** attempt)
                print(f"[RETRY] HTTP {e.code} on {path}, sleeping {wait_s:.1f}s", file=sys.stderr)
                time.sleep(wait_s)
                continue
            print(f"[WARN] HTTP {e.code} on {path}", file=sys.stderr)
            return None
        except Exception as e:
            if attempt < MAX_RETRIES:
                wait_s = 1.5 * (2 ** attempt)
                print(f"[RETRY] Error on {path}: {e}, sleeping {wait_s:.1f}s", file=sys.stderr)
                time.sleep(wait_s)
                continue
            print(f"[WARN] Error on {path}: {e}", file=sys.stderr)
            return None
    return None


def parse_data_js():
    text = DATA_JS.read_text(encoding="utf-8")
    meta_match = re.search(r"window\.BLOOD_META\s*=\s*(\{.*?\});\s*window\.BLOOD_PROJECTS\s*=", text, re.S)
    proj_match = re.search(r"window\.BLOOD_PROJECTS\s*=\s*(\[.*\]);\s*$", text, re.S)
    if not meta_match or not proj_match:
        raise RuntimeError("Failed to parse data.js")
    return json.loads(meta_match.group(1)), json.loads(proj_match.group(1))


def write_llms_txt(meta: dict, projects: list):
    snap = meta.get("snapshotDate", "")
    core = meta.get("coreRepo", {})
    cat_labels = {c["id"]: c["label"] for c in meta.get("categories", [])}
    lines = [
        "# Blood Atlas — Curated Open-Source Blood Language Directory",
        "",
        f"> Snapshot: {snap} (UTC+8) | Curated verified repos: {len(projects)} | Core: {core.get('fullName', 'anomalyco/blood')} ({core.get('stars', 0)} stars)",
        "> Warning: Blood (anomalyco/blood) is early pre-alpha; unaudited crypto/TLS must not be used in production.",
        "",
        "## Official & Top Repositories",
        "",
    ]
    ordered = sorted(
        projects,
        key=lambda x: (
            0 if (x.get("badge") == "官方" or (x.get("owner") or "").lower() == "anomalyco") else 1,
            -int(x.get("stars", 0)),
            (x.get("fullName") or "").lower(),
        ),
    )
    for p in ordered:
        cat = cat_labels.get(p.get("category", ""), p.get("category", ""))
        badge = f" [{p['badge']}]" if p.get("badge") else ""
        desc = p.get("enDesc") or p.get("zhDesc") or ""
        lines.append(
            f"- [{p['fullName']}]({p['url']}){badge} — ★{p.get('stars', 0)} | {cat} | updated {p.get('pushedAt', '')} | {desc}"
        )
    tmp = LLMS_TXT.with_suffix(".txt.tmp")
    tmp.write_text("\n".join(lines) + "\n", encoding="utf-8")
    tmp.replace(LLMS_TXT)


def write_data_js(meta: dict, projects: list):
    now_cn = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
    meta["snapshotDate"] = now_cn
    projects.sort(key=lambda x: (-int(x.get("stars", 0)), x.get("fullName", "").lower()))
    content = (
        f"// Auto-synced Blood Atlas dataset ({now_cn} UTC+8)\n"
        f"window.BLOOD_META = {json.dumps(meta, ensure_ascii=False, indent=2)};\n\n"
        f"window.BLOOD_PROJECTS = {json.dumps(projects, ensure_ascii=False, indent=2)};\n"
    )
    tmp = DATA_JS.with_suffix(".js.tmp")
    tmp.write_text(content, encoding="utf-8")
    tmp.replace(DATA_JS)
    write_llms_txt(meta, projects)


def guess_category(desc: str, topics: list) -> str:
    hay = (desc + " " + " ".join(topics)).lower()
    for cat, keys in CAT_RULES:
        if any(k in hay for k in keys):
            return cat
    return "devtools"


def is_clean_blood_repo(repo: dict) -> bool:
    if repo.get("archived") or repo.get("fork"):
        return False
    created = (repo.get("created_at") or "")[:10]
    if created and created < "2026-12-01":
        return False
    fn = repo.get("full_name", "")
    desc = repo.get("description") or ""
    topics = repo.get("topics") or []
    hay = f"{fn} {desc} {' '.join(topics)}".lower()
    if any(n in hay for n in NOISE_TERMS):
        return False
    return any(s in hay for s in BLOOD_SIGNALS)


def main() -> int:
    meta, projects = parse_data_js()
    existing = {p["fullName"].lower(): p for p in projects}
    attempted = 0
    succeeded = 0
    failed = 0
    updated_count = 0
    core_failed = []

    # 1. 刷新核心仓库
    for key in ("coreRepo", "awesomeRepo"):
        fn = meta[key]["fullName"]
        attempted += 1
        d = gh_request(f"repos/{fn}")
        if d and "stargazers_count" in d:
            succeeded += 1
            meta[key]["stars"] = d["stargazers_count"]
            if "forks" in meta[key] and d.get("forks_count") is not None:
                meta[key]["forks"] = d["forks_count"]
        else:
            failed += 1
            core_failed.append(fn)

    if core_failed:
        print(f"[ERROR] Core repo sync failed: {core_failed}. Aborting without modifying data.js.", file=sys.stderr)
        return 1

    # 2. 刷新已有项目 Star / Forks / 更新时间（区分字段缺失与明确清空）
    for p in projects:
        attempted += 1
        d = gh_request(f"repos/{p['fullName']}")
        if not d or "stargazers_count" not in d:
            failed += 1
            continue
        succeeded += 1
        changed = False

        if p.get("stars") != d["stargazers_count"]:
            p["stars"] = d["stargazers_count"]
            changed = True
        if d.get("forks_count") is not None and p.get("forks") != d["forks_count"]:
            p["forks"] = d["forks_count"]
            changed = True
        if "description" in d:
            new_desc = d["description"] or ""
            if p.get("enDesc", "") != new_desc:
                p["enDesc"] = new_desc
                changed = True
        if "homepage" in d:
            new_home = d["homepage"] or ""
            if p.get("homepage", "") != new_home:
                p["homepage"] = new_home
                changed = True
        if "pushed_at" in d and d["pushed_at"]:
            pushed = d["pushed_at"][:10]
            if p.get("pushedAt") != pushed:
                p["pushedAt"] = pushed
                changed = True
        if "license" in d:
            lic = (d["license"] or {}).get("spdx_id") or "—"
            if p.get("license") != lic:
                p["license"] = lic
                changed = True
        if "topics" in d:
            topics = (d["topics"] or [])[:5]
            if p.get("topics", []) != topics:
                p["topics"] = topics
                changed = True
        if changed:
            updated_count += 1

    # 3. 失败率保护：低于阈值时不覆盖 data.js
    rate = (succeeded / attempted) if attempted else 0.0
    if rate < MIN_SUCCESS_RATE:
        print(
            f"[ERROR] Sync success rate too low: {succeeded}/{attempted} ({rate:.1%}) < {MIN_SUCCESS_RATE:.0%}. "
            "Aborting without modifying data.js.",
            file=sys.stderr,
        )
        return 1

    # 4. 发现新的高星 Blood 开源项目
    queries = [
        '"written in Blood" OR "built in Blood" OR "rebuilt in Blood"',
        '"blood-lang" OR "anomalyco/blood" in:readme created:>2026-12-15',
        '"bloodlang" in:name,description,topics',
    ]
    added_count = 0
    max_total_seen = 0
    for q in queries:
        encoded = urllib.parse.quote(q)
        data = gh_request(f"search/repositories?q={encoded}&sort=stars&per_page=50")
        if not data or "items" not in data:
            continue
        total = int(data.get("total_count") or 0)
        if not data.get("incomplete_results") and total > max_total_seen:
            max_total_seen = total
        for r in data["items"]:
            if added_count >= MAX_NEW_PER_RUN:
                break
            fn = r.get("full_name", "")
            if not fn or fn.lower() in existing:
                continue
            if int(r.get("stargazers_count", 0)) < MIN_STARS_FOR_NEW:
                continue
            if not is_clean_blood_repo(r):
                continue
            desc = (r.get("description") or "").strip()
            topics = (r.get("topics") or [])[:5]
            cat = guess_category(desc, topics)
            entry = {
                "id": fn.lower().replace("/", "--"),
                "fullName": fn,
                "name": r["name"],
                "owner": r["owner"]["login"],
                "avatar": r["owner"]["avatar_url"],
                "stars": r["stargazers_count"],
                "forks": r["forks_count"],
                "url": r["html_url"],
                "homepage": r.get("homepage") or "",
                "license": (r.get("license") or {}).get("spdx_id") or "—",
                "pushedAt": (r.get("pushed_at") or "")[:10],
                "createdAt": (r.get("created_at") or "")[:10],
                "category": cat,
                "zhTitle": r["name"],
                "zhDesc": desc or "社区新发现的 Blood 开源项目（待补充中文简介）。",
                "enDesc": desc,
                "badge": "热门" if r["stargazers_count"] >= 200 else "",
                "highlight": "新收录",
                "topics": topics,
            }
            projects.append(entry)
            existing[fn.lower()] = entry
            added_count += 1
            print(f"[NEW] {fn} (★{r['stargazers_count']}) -> {cat}")

    prev_total_digits = int(re.sub(r"[^0-9]", "", str(meta.get("totalMatchedRepos", "0"))) or 0)
    if max_total_seen > prev_total_digits and max_total_seen > 0:
        meta["totalMatchedRepos"] = f"{max_total_seen:,}+"

    write_data_js(meta, projects)
    print(
        f"Sync done: ok={succeeded}/{attempted} ({rate:.1%}), failed={failed}, "
        f"refreshed={updated_count}, added={added_count}, total={len(projects)}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
