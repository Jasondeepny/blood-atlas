#!/usr/bin/env python3
"""
Blood Atlas 自动同步脚本（零第三方 Python 依赖，仅用标准库 + 可选 webx CLI）：
1. 读取 data.js 中已有项目，并发刷新最新 stars / forks / pushedAt / license / topics（不覆盖已有定稿文案）；
2. 同步刷新核心仓库 anomalyco/blood 与 hashgraph-online/awesome-blood 的最新数据；
3. 对 429 / 5xx / 网络超时做有限退避重试；
4. 失败保护：核心仓库失败或已有项目刷新成功率低于 95% 时非零退出，绝不覆盖旧快照或伪造 snapshotDate；
5. 通过 webx 免费搜索池抓取 X.com 上的 Blood 热门/最新帖，经 FxTwitter 回读完整 GitHub 链接与互动量，
   再用 GitHub API 验真后按单项失败隔离自动入库（单条失败绝不阻塞整批）；
6. 辅以 GitHub 全域搜索补充高星 Blood 开源项目。
"""

import base64
import html as html_lib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_JS = ROOT / "data.js"
LLMS_TXT = ROOT / "llms.txt"
SITEMAP_XML = ROOT / "sitemap.xml"
INDEX_HTML = ROOT / "index.html"
SITE_URL = "https://bloodx.markertoown.com"
INDEXNOW_HOST = "bloodx.markertoown.com"
INDEXNOW_KEY = "2fb92ae3ffb006c7b2c8e41817feef14"
TOKEN = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or ""
WEBX_BIN = os.environ.get("WEBX_BIN") or shutil.which("webx") or ""

EN_CAT_LABELS = {
    "creative": "Creative & Media",
    "browser": "Browser & Net",
    "desktop": "Desktop Apps",
    "ai": "AI & Inference",
    "devtools": "DevTools & Sys",
    "frameworks": "Frameworks & UI",
    "database": "Database & Data",
    "games": "Games & 3D",
}

EN_BADGE_LABELS = {
    "官方": "Official",
    "热帖": "X Viral",
    "热门": "Trending",
}

MIN_STARS_FOR_GH = 20
MIN_STARS_FOR_X = 1
X_VIRAL_LIKES = 20
X_VIRAL_VIEWS = 3000
MAX_X_TWEETS = 30
MAX_NEW_PER_RUN = 20
MIN_SUCCESS_RATE = 0.95
MAX_RETRIES = 2
RETRY_HTTP_CODES = {429, 500, 502, 503, 504}
GH_WORKERS = 6
FX_WORKERS = 4

SKIP_REPOS = {"anomalyco/blood", "hashgraph-online/awesome-blood"}

RESERVED_GH_OWNERS = {
    "topics", "search", "explore", "settings", "orgs", "sponsors", "features",
    "pricing", "login", "signup", "join", "marketplace", "about", "contact",
    "security", "enterprise", "apps", "collections", "events", "trending",
    "notifications", "pulls", "issues", "codespaces", "copilot", "site", "blog",
}

NOISE_TERMS = (
    "bloodhound", "active directory", "bloodborne", "blood bank", "donation",
    "glucose", "retinal", "biomarker", "blood pressure", "blood cell",
    "clocktower", "medical", "clinical", "donor", "patient", "diabetes",
    "insulin", "vascular", "platelet count", "hematology", "bloodmagic",
    "badblood", "bloodyad", "bloodbash", "captain-blood", "bloodstrike",
    "blood2src", "awesome-stars", "github-monthly-rank",
)

# 严格词边界 + 编程语言特征，避免 "protein in blood" / "pure blood quiz" 等误报
BLOOD_SIGNAL_RE = re.compile(
    r"(?:"
    r"@blood_lang|"
    r"\bblood[-_]?lang\b|"
    r"#bloodlang\b|"
    r"anomalyco/blood\b|"
    r"\bblood\s+language\b|"
    r"\bblood[- ](?:native|web|wasm|compiler|runtime|sdk)\b|"
    r"\bblood\s+(?:0\.\d|and\s+metal)\b|"
    r"\b(?:written|built|rebuilt|rewritten|ported|implemented|coded|compiled)\s+(?:from\s+scratch\s+)?(?:in|with)\s+blood\b|"
    r"\bpure[- ]blood\s+(?:implementation|compiler|engine|runtime|library|framework|app|cli|tool|browser|server|client|wasm|sdk|parser|db|database|vm|game|audio|video)\b"
    r")",
    re.I,
)

X_SEARCH_QUERIES = [
    ("day", "written in Blood OR built in Blood OR blood_lang github.com"),
    ("week", "blood_lang OR BloodLang OR anomalyco/blood github.com"),
]

TWEET_ID_RE = re.compile(r"https?://(?:www\.)?(?:x|twitter)\.com/[^/\s]+/status/(\d+)", re.I)
GH_REPO_URL_RE = re.compile(
    r"https?://(?:www\.)?github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+)(/[^\s\"'<>)\]]*)?(\?[^\s\"'<>)\]]*)?",
    re.I,
)
GH_OWNER_RE = re.compile(r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$")
GH_REPO_RE = re.compile(r"^[A-Za-z0-9_.-]{1,100}$")
GH_DISALLOWED_SUBPATHS = ("/issues", "/pull", "/pulls", "/commit", "/commits", "/discussions", "/actions", "/wiki")

CAT_RULES = [
    ("ai", ("llm", "gpt", "whisper", "asr", "vad", "inference", "agent", "mcp", "model", "autograd", "neural", "transformer", "torch", "vision", "ocr", "dictation")),
    ("games", ("doom", "quake", "game", "3d", "webgpu", "wgpu", "terrain", "minecraft", "physics", "graphics", "renderer")),
    ("browser", ("browser", "headless", "playwright", "scrape", "crawl", "remote desktop", "websocket", "ngrok", "bittorrent", "seo", "http client", "graphql")),
    ("creative", ("film", "video", "audio", "sound", "music", "spotify", "youtube", "photo", "shader", "design", "svg", "icon", "iptv", "media", "ffmpeg", "gaussian", "rgb")),
    ("database", ("database", "sql", "clickhouse", "iceberg", "olap", "vector", "raft", "geocoder", "db gui")),
    ("frameworks", ("framework", "ui library", "component", "react", "workers", "runtime", "v8", "javascript engine", "beam", "tui")),
    ("desktop", ("macos", "windows", "linux", "launcher", "terminal", "notes", "obsidian", "mail", "file manager", "disk", "archive", "recorder", "office")),
    ("devtools", ("cli", "compiler", "editor", "ide", "decompiler", "vm", "microvm", "scanner", "lint", "pdf", "benchmark", "package manager", "container", "dockerfile")),
]


def safe_int(val, default: int = 0) -> int:
    try:
        return int(val)
    except (TypeError, ValueError):
        return default


def http_json(url: str, headers: dict, *, timeout: int = 20, retries: int = MAX_RETRIES, label: str = ""):
    tag = label or url
    for attempt in range(retries + 1):
        req = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code in RETRY_HTTP_CODES and attempt < retries:
                wait_s = 1.5 * (2 ** attempt)
                print(f"[RETRY] HTTP {e.code} on {tag}, sleeping {wait_s:.1f}s", file=sys.stderr)
                time.sleep(wait_s)
                continue
            print(f"[WARN] HTTP {e.code} on {tag}", file=sys.stderr)
            return None
        except Exception as e:
            if attempt < retries:
                wait_s = 1.5 * (2 ** attempt)
                print(f"[RETRY] Error on {tag}: {e}, sleeping {wait_s:.1f}s", file=sys.stderr)
                time.sleep(wait_s)
                continue
            print(f"[WARN] Error on {tag}: {e}", file=sys.stderr)
            return None
    return None


def gh_request(path: str):
    url = f"https://api.github.com/{path.lstrip('/')}"
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "blood-atlas-sync",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if TOKEN:
        headers["Authorization"] = f"Bearer {TOKEN}"
    return http_json(url, headers, timeout=20, retries=MAX_RETRIES, label=path)


def fxtwitter_fetch(tweet_id: str):
    url = f"https://api.fxtwitter.com/i/status/{tweet_id}"
    headers = {
        "Accept": "application/json",
        "User-Agent": "blood-atlas-sync",
    }
    data = http_json(url, headers, timeout=12, retries=1, label=f"fxtwitter/{tweet_id}")
    if isinstance(data, dict) and isinstance(data.get("tweet"), dict):
        return data["tweet"]
    return None


def is_blood_tweet(tw: dict) -> bool:
    text = tw.get("text") or ""
    if not isinstance(text, str):
        return False
    low = text.lower()
    if any(n in low for n in NOISE_TERMS):
        return False
    return bool(BLOOD_SIGNAL_RE.search(text))


def extract_github_repos_from_tweet(tw: dict) -> list:
    chunks = []
    if isinstance(tw.get("text"), str):
        chunks.append(tw["text"])
    raw_text = tw.get("raw_text")
    if isinstance(raw_text, dict):
        facets = raw_text.get("facets")
        if isinstance(facets, list):
            for facet in facets:
                if isinstance(facet, dict) and facet.get("type") == "url":
                    repl = facet.get("replacement")
                    if isinstance(repl, str) and repl:
                        chunks.append(repl)

    seen = set()
    repos = []
    for chunk in chunks:
        for m in GH_REPO_URL_RE.finditer(chunk):
            full_match = m.group(0)
            tail = chunk[m.end():m.end() + 3]
            if "…" in full_match or "..." in full_match or tail.startswith("…") or tail.startswith("..."):
                continue
            owner, repo, subpath, query = m.group(1), m.group(2), m.group(3) or "", m.group(4) or ""
            repo_clean = repo.rstrip(".,;:!?\"'").removesuffix(".git")
            if repo_clean in {"", ".", ".."}:
                continue
            if not GH_OWNER_RE.match(owner) or not GH_REPO_RE.match(repo_clean):
                continue
            if owner.lower() in RESERVED_GH_OWNERS:
                continue
            sub_low = subpath.lower()
            if any(sub_low.startswith(p) for p in GH_DISALLOWED_SUBPATHS):
                continue
            if "tab=issues" in query.lower() or "tab=pulls" in query.lower():
                continue
            fn = f"{owner}/{repo_clean}"
            low = fn.lower()
            if low in SKIP_REPOS or low in seen:
                continue
            seen.add(low)
            repos.append(fn)
    return repos


def discover_x_candidates() -> dict:
    """用 webx 免费池搜索 X 帖，再并发经 FxTwitter 回读完整 GitHub 链接与互动量（按单项隔离失败）。"""
    if not WEBX_BIN or not Path(WEBX_BIN).exists():
        print("[INFO] WEBX_BIN not available; skipping X discovery.", file=sys.stderr)
        return {}

    tweet_ids = []
    seen_ids = set()
    for recency, query in X_SEARCH_QUERIES:
        cmd = [
            WEBX_BIN, "search",
            "-site", "x.com",
            "-recency", recency,
            "-limit", "20",
            "-format", "json",
            query,
        ]
        try:
            proc = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        except Exception as e:
            print(f"[WARN] webx search ({recency}) failed: {e}", file=sys.stderr)
            continue
        if proc.returncode != 0:
            err = (proc.stderr or proc.stdout or "").strip()[:200]
            print(f"[WARN] webx search ({recency}) exited {proc.returncode}: {err}", file=sys.stderr)
            continue
        try:
            payload = json.loads(proc.stdout)
            data = payload.get("data") if isinstance(payload, dict) else None
            hits = data.get("hits") if isinstance(data, dict) else None
            if not isinstance(hits, list):
                print(f"[WARN] webx ({recency}) unexpected hits payload", file=sys.stderr)
                continue
            providers = data.get("providers_used") if isinstance(data, dict) else []
        except Exception as e:
            print(f"[WARN] webx JSON parse failed ({recency}): {e}", file=sys.stderr)
            continue

        print(f"[X] webx search ({recency}) via {providers}: {len(hits)} hits")
        for hit in hits:
            try:
                if not isinstance(hit, dict):
                    continue
                url = hit.get("url")
                if not isinstance(url, str):
                    continue
                m = TWEET_ID_RE.search(url)
                if not m:
                    continue
                tid = m.group(1)
                if tid not in seen_ids:
                    seen_ids.add(tid)
                    tweet_ids.append(tid)
            except Exception as e:
                print(f"[WARN] Isolated webx hit parse error: {e}", file=sys.stderr)
                continue

    target_ids = tweet_ids[:MAX_X_TWEETS]
    fetched_tweets = {}
    if target_ids:
        with ThreadPoolExecutor(max_workers=FX_WORKERS) as pool:
            futs = {tid: pool.submit(fxtwitter_fetch, tid) for tid in target_ids}
            for tid, fut in futs.items():
                try:
                    tw = fut.result()
                    if isinstance(tw, dict):
                        fetched_tweets[tid] = tw
                except Exception as e:
                    print(f"[WARN] fxtwitter exception on {tid}: {e}", file=sys.stderr)

    candidates = {}
    for tid in target_ids:
        tw = fetched_tweets.get(tid)
        if not tw:
            continue
        try:
            if not is_blood_tweet(tw):
                continue
            likes = safe_int(tw.get("likes"), 0)
            retweets = safe_int(tw.get("retweets"), 0)
            views = safe_int(tw.get("views"), 0)
            tweet_url = tw.get("url") if isinstance(tw.get("url"), str) else f"https://x.com/i/status/{tid}"
            repos_in_tweet = extract_github_repos_from_tweet(tw)
            is_single_launch = len(repos_in_tweet) <= 2
            for fn in repos_in_tweet:
                low = fn.lower()
                prev = candidates.get(low)
                cand_score = (1 if is_single_launch else 0, likes, views)
                prev_score = (1 if prev["singleLaunch"] else 0, prev["likes"], prev["views"]) if prev else None
                if not prev or cand_score > prev_score:
                    candidates[low] = {
                        "fullName": fn,
                        "likes": likes,
                        "retweets": retweets,
                        "views": views,
                        "singleLaunch": is_single_launch,
                        "tweetUrl": tweet_url,
                    }
        except Exception as e:
            print(f"[WARN] Isolated tweet parse error on {tid}: {e}", file=sys.stderr)
            continue

    print(
        f"[X] tweets_found={len(tweet_ids)}, fetched={len(fetched_tweets)}/{len(target_ids)}, "
        f"github_candidates={len(candidates)}"
    )
    return candidates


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
    lines = [
        "# Blood Atlas — Curated Open-Source Blood Language Directory",
        "",
        f"> Site: {SITE_URL} | Snapshot: {snap} (UTC+8) | Curated verified repos: {len(projects)} | Core: {core.get('fullName', 'anomalyco/blood')} ({core.get('stars', 0)} stars)",
        "> Warning: Blood (anomalyco/blood) is early pre-alpha; unaudited crypto/TLS must not be used in production.",
        "",
        "## Official & Top Repositories",
        "",
    ]
    ordered = sorted(
        projects,
        key=lambda x: (
            0 if (x.get("badge") == "官方" or (x.get("owner") or "").lower() == "anomalyco") else 1,
            -safe_int(x.get("stars"), 0),
            (x.get("fullName") or "").lower(),
        ),
    )
    for p in ordered:
        cat_id = p.get("category", "")
        cat = EN_CAT_LABELS.get(cat_id, cat_id)
        raw_badge = p.get("badge") or ""
        en_badge = EN_BADGE_LABELS.get(raw_badge, raw_badge)
        badge = f" [{en_badge}]" if en_badge else ""
        raw_desc = p.get("enDesc") or p.get("zhDesc") or ""
        desc = re.sub(r"\s+", " ", str(raw_desc)).strip()
        lines.append(
            f"- [{p['fullName']}]({p['url']}){badge} — ★{safe_int(p.get('stars'), 0)} | {cat} | updated {p.get('pushedAt', '')} | {desc}"
        )
    tmp = LLMS_TXT.with_suffix(".txt.tmp")
    tmp.write_text("\n".join(lines) + "\n", encoding="utf-8")
    tmp.replace(LLMS_TXT)


def write_sitemap_xml(meta: dict):
    snap = meta.get("snapshotDate") or datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        "  <url>\n"
        f"    <loc>{SITE_URL}/</loc>\n"
        f"    <lastmod>{snap}</lastmod>\n"
        "    <changefreq>daily</changefreq>\n"
        "    <priority>1.0</priority>\n"
        "  </url>\n"
        "  <url>\n"
        f"    <loc>{SITE_URL}/llms.txt</loc>\n"
        f"    <lastmod>{snap}</lastmod>\n"
        "    <changefreq>daily</changefreq>\n"
        "    <priority>0.6</priority>\n"
        "  </url>\n"
        "</urlset>\n"
    )
    tmp = SITEMAP_XML.with_suffix(".xml.tmp")
    tmp.write_text(xml, encoding="utf-8")
    tmp.replace(SITEMAP_XML)


def _replace_marker_block(doc: str, start_marker: str, end_marker: str, replacement: str) -> str:
    pattern = re.compile(re.escape(start_marker) + r"[\s\S]*?" + re.escape(end_marker))
    if not pattern.search(doc):
        print(f"[WARN] SEO marker not found in index.html: {start_marker.strip()}", file=sys.stderr)
        return doc
    return pattern.sub(lambda _: f"{start_marker}\n{replacement}\n{end_marker}", doc, count=1)


def update_index_seo(meta: dict, projects: list):
    if not INDEX_HTML.exists():
        return
    doc = INDEX_HTML.read_text(encoding="utf-8")
    count = len(projects)
    count_label = f"{count}+"
    snap = meta.get("snapshotDate") or datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")

    meta_block = (
        f'  <meta name="description" content="Curated directory of {count_label} verified open-source applications, tools, and frameworks built in the Blood programming language (anomalyco/blood). Synced every 2 hours from X &amp; GitHub." />\n'
        '  <meta property="og:type" content="website" />\n'
        '  <meta property="og:site_name" content="Blood Atlas" />\n'
        f'  <meta property="og:url" content="{SITE_URL}/" />\n'
        '  <meta property="og:title" content="Blood Atlas — Curated Blood Open-Source Apps" />\n'
        f'  <meta property="og:description" content="Explore {count_label} verified open-source apps, tools, and frameworks written in Blood — synced every 2 hours from X &amp; GitHub." />\n'
        f'  <meta property="og:image" content="{SITE_URL}/og-image.png" />\n'
        '  <meta property="og:image:width" content="1200" />\n'
        '  <meta property="og:image:height" content="630" />\n'
        '  <meta property="og:image:alt" content="Blood Atlas — Curated Open-Source Apps Built in Blood" />\n'
        '  <meta name="twitter:card" content="summary_large_image" />\n'
        '  <meta name="twitter:creator" content="@marktoown" />\n'
        '  <meta name="twitter:title" content="Blood Atlas — Curated Blood Open-Source Apps" />\n'
        '  <meta name="twitter:description" content="Open-source gems built in Blood: from a 34 KB WASM DOOM port to a zero-Chromium browser and 1.2 MB remote desktop." />\n'
        f'  <meta name="twitter:image" content="{SITE_URL}/og-image.png" />'
    )

    top_projects = sorted(
        projects,
        key=lambda x: (-safe_int(x.get("stars"), 0), (x.get("fullName") or "").lower()),
    )
    item_list_elements = []
    for idx, p in enumerate(top_projects[:15], start=1):
        desc = re.sub(r"\s+", " ", str(p.get("enDesc") or p.get("zhDesc") or "")).strip()[:220]
        app_id = urllib.parse.quote(str(p.get("id") or ""), safe="")
        item_list_elements.append(
            {
                "@type": "ListItem",
                "position": idx,
                "item": {
                    "@type": ["SoftwareApplication", "SoftwareSourceCode"],
                    "name": p.get("fullName") or p.get("name") or "",
                    "description": desc,
                    "applicationCategory": EN_CAT_LABELS.get(p.get("category", ""), "DeveloperApplication"),
                    "operatingSystem": "Cross-platform",
                    "url": f"{SITE_URL}/?app={app_id}",
                    "codeRepository": p.get("url") or "",
                    "programmingLanguage": "Blood",
                    "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
                },
            }
        )

    jsonld = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": f"{SITE_URL}/#website",
                "name": "Blood Atlas",
                "alternateName": "Blood Open-Source Directory",
                "url": f"{SITE_URL}/",
                "description": f"Curated directory of {count_label} verified open-source apps, tools, and frameworks built in the Blood programming language.",
                "inLanguage": ["en", "zh-CN"],
                "potentialAction": {
                    "@type": "SearchAction",
                    "target": f"{SITE_URL}/?q={{search_term_string}}",
                    "query-input": "required name=search_term_string",
                },
            },
            {
                "@type": "CollectionPage",
                "@id": f"{SITE_URL}/#directory",
                "url": f"{SITE_URL}/",
                "name": "Blood Atlas — Curated Blood Open-Source Apps",
                "isPartOf": {"@id": f"{SITE_URL}/#website"},
                "dateModified": snap,
                "mainEntity": {
                    "@type": "ItemList",
                    "name": "Top Verified Blood Open-Source Repositories",
                    "numberOfItems": count,
                    "itemListElement": item_list_elements,
                },
            },
        ],
    }
    jsonld_str = json.dumps(jsonld, ensure_ascii=False, indent=2).replace("<", "\\u003c")
    jsonld_block = f'  <script type="application/ld+json" id="seo-jsonld">\n{jsonld_str}\n  </script>'

    noscript_items = []
    for p in top_projects[:30]:
        fn = html_lib.escape(str(p.get("fullName") or ""))
        raw_url = str(p.get("url") or "").strip()
        if not raw_url.startswith(("https://", "http://")):
            continue
        url = html_lib.escape(raw_url, quote=True)
        stars = safe_int(p.get("stars"), 0)
        cat = html_lib.escape(EN_CAT_LABELS.get(p.get("category", ""), p.get("category", "")))
        desc = html_lib.escape(re.sub(r"\s+", " ", str(p.get("enDesc") or p.get("zhDesc") or "")).strip()[:180])
        noscript_items.append(
            f'          <li><a href="{url}">{fn}</a> (★{stars} · {cat}) — {desc}</li>'
        )
    noscript_block = (
        '    <noscript>\n'
        '      <section class="noscript-directory" aria-label="Curated Blood Open-Source Projects">\n'
        f'        <h2>Top Blood Open-Source Repositories ({count} Verified)</h2>\n'
        f'        <p>Enable JavaScript for interactive search, filtering, and category pulse, or view the full plain-text index at <a href="{SITE_URL}/llms.txt">llms.txt</a>.</p>\n'
        '        <ul>\n'
        + "\n".join(noscript_items)
        + "\n        </ul>\n"
        '      </section>\n'
        '    </noscript>'
    )

    updated = _replace_marker_block(doc, "  <!-- SEO_META_START -->", "  <!-- SEO_META_END -->", meta_block)
    updated = _replace_marker_block(updated, "  <!-- SEO_JSONLD_START -->", "  <!-- SEO_JSONLD_END -->", jsonld_block)
    updated = _replace_marker_block(updated, "    <!-- SEO_NOSCRIPT_START -->", "    <!-- SEO_NOSCRIPT_END -->", noscript_block)
    updated = re.sub(
        r'(<strong id="hero-project-count">)\d+( verified repos</strong>)',
        rf"\g<1>{count}\g<2>",
        updated,
        count=1,
    )
    updated = re.sub(
        r'(<span class="kpi-num mono-num" id="stat-count">)\d+(</span>)',
        rf"\g<1>{count}\g<2>",
        updated,
        count=1,
    )
    updated = re.sub(
        r'(<span class="eyebrow-micro" id="dir-eyebrow">FULL ARCHIVE · )\d+( REPOS</span>)',
        rf"\g<1>{count}\g<2>",
        updated,
        count=1,
    )
    updated = re.sub(
        r'(<span class="results-pill mono-num" id="results-summary">显示 )\d+ / \d+(</span>)',
        rf"\g<1>{count} / {count}\g<2>",
        updated,
        count=1,
    )
    if updated != doc:
        tmp = INDEX_HTML.with_suffix(".html.tmp")
        tmp.write_text(updated, encoding="utf-8")
        tmp.replace(INDEX_HTML)


def write_data_js(meta: dict, projects: list):
    now_cn = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d")
    meta["snapshotDate"] = now_cn
    projects.sort(key=lambda x: (-safe_int(x.get("stars"), 0), x.get("fullName", "").lower()))
    content = (
        f"// Auto-synced Blood Atlas dataset ({now_cn} UTC+8)\n"
        f"window.BLOOD_META = {json.dumps(meta, ensure_ascii=False, indent=2)};\n\n"
        f"window.BLOOD_PROJECTS = {json.dumps(projects, ensure_ascii=False, indent=2)};\n"
    )
    tmp = DATA_JS.with_suffix(".js.tmp")
    tmp.write_text(content, encoding="utf-8")
    tmp.replace(DATA_JS)
    write_llms_txt(meta, projects)
    write_sitemap_xml(meta)
    update_index_seo(meta, projects)


def guess_category(desc: str, topics: list) -> str:
    hay = (desc + " " + " ".join(topics)).lower()
    for cat, keys in CAT_RULES:
        if any(k in hay for k in keys):
            return cat
    return "devtools"


def has_base_eligibility(repo: dict) -> bool:
    if repo.get("archived") or repo.get("fork"):
        return False
    created = (repo.get("created_at") or "")[:10]
    if created and created < "2026-12-01":
        return False
    fn = repo.get("full_name") or ""
    desc = repo.get("description") or ""
    topics = repo.get("topics") or []
    hay = f"{fn} {desc} {' '.join(str(t) for t in topics)}".lower()
    if any(n in hay for n in NOISE_TERMS):
        return False
    return True


def is_clean_blood_repo(repo: dict) -> bool:
    if not has_base_eligibility(repo):
        return False
    fn = repo.get("full_name") or ""
    desc = repo.get("description") or ""
    topics = repo.get("topics") or []
    hay = f"{fn} {desc} {' '.join(str(t) for t in topics)}"
    return bool(BLOOD_SIGNAL_RE.search(hay))


def verify_blood_repo_contents(fn: str) -> bool:
    """对 X 发现但 GitHub 简介偏短的仓库，检查根目录 .blood/配置 或 README 是否真为 Blood 项目。"""
    contents = gh_request(f"repos/{fn}/contents")
    if isinstance(contents, list):
        for item in contents:
            if not isinstance(item, dict):
                continue
            name = (item.get("name") or "").lower()
            if name.endswith(".blood") or name in {"blood.toml", "blood.json", "build.blood", "main.blood"}:
                return True
    readme = gh_request(f"repos/{fn}/readme")
    if isinstance(readme, dict) and isinstance(readme.get("content"), str):
        try:
            text = base64.b64decode(readme["content"]).decode("utf-8", "ignore")[:8000]
            if any(n in text.lower() for n in NOISE_TERMS):
                return False
            if BLOOD_SIGNAL_RE.search(text):
                return True
        except Exception:
            return False
    return False


def build_project_entry(r: dict, *, from_x: bool = False, x_viral: bool = False) -> dict:
    fn = r["full_name"]
    owner_obj = r.get("owner") or {}
    owner_login = owner_obj.get("login") or fn.split("/")[0]
    avatar_url = owner_obj.get("avatar_url") or ""
    stars = safe_int(r.get("stargazers_count"), 0)
    forks = safe_int(r.get("forks_count"), 0)
    desc = re.sub(r"\s+", " ", (r.get("description") or "")).strip()
    en_desc = desc or f"{r['name']} — Open-source project built in Blood."
    topics = [str(t) for t in (r.get("topics") or [])][:5]
    cat = guess_category(en_desc, topics)
    # 注意：与 data.js 和 app.js 契约对齐，X 热帖徽章固定为 "热帖"
    if owner_login.lower() == "anomalyco":
        badge = "官方"
    elif x_viral:
        badge = "热帖"
    elif stars >= 200:
        badge = "热门"
    else:
        badge = ""
    return {
        "id": fn.lower().replace("/", "--"),
        "fullName": fn,
        "name": r["name"],
        "owner": owner_login,
        "avatar": avatar_url,
        "stars": stars,
        "forks": forks,
        "url": r["html_url"],
        "homepage": r.get("homepage") or "",
        "license": (r.get("license") or {}).get("spdx_id") or "—",
        "pushedAt": (r.get("pushed_at") or "")[:10],
        "createdAt": (r.get("created_at") or "")[:10],
        "category": cat,
        "zhTitle": r["name"],
        "zhDesc": desc or "社区新发现的 Blood 开源项目（待补充中文简介）。",
        "enDesc": en_desc,
        "badge": badge,
        "highlight": "X 发现" if from_x else "新收录",
        "topics": topics,
    }


def ping_indexnow() -> int:
    """Notify IndexNow (Bing, DuckDuckGo, Yandex, ChatGPT search) of updated canonical URLs."""
    key_file = ROOT / f"{INDEXNOW_KEY}.txt"
    if not key_file.exists():
        print(f"[WARN] IndexNow key file missing: {key_file.name}", file=sys.stderr)
        return 1
    payload = json.dumps(
        {
            "host": INDEXNOW_HOST,
            "key": INDEXNOW_KEY,
            "keyLocation": f"{SITE_URL}/{INDEXNOW_KEY}.txt",
            "urlList": [f"{SITE_URL}/", f"{SITE_URL}/llms.txt"],
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        "https://api.indexnow.org/indexnow",
        data=payload,
        headers={
            "Content-Type": "application/json; charset=utf-8",
            "User-Agent": "blood-atlas-sync/1.0",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            print(f"[IndexNow] Submitted 2 URLs -> HTTP {resp.status}")
            return 0
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", "ignore")[:200]
        except Exception:
            pass
        print(f"[WARN] IndexNow HTTP {e.code}: {body}", file=sys.stderr)
        return 1
    except Exception as e:
        print(f"[WARN] IndexNow request failed: {e}", file=sys.stderr)
        return 1


def main() -> int:
    if "--ping-indexnow" in sys.argv[1:]:
        return ping_indexnow()
    dry_run = "--dry-run" in sys.argv[1:]
    seo_only = "--seo-only" in sys.argv[1:]
    meta, projects = parse_data_js()
    if seo_only:
        write_llms_txt(meta, projects)
        write_sitemap_xml(meta)
        update_index_seo(meta, projects)
        print(f"SEO artifacts refreshed for {len(projects)} projects (snapshot={meta.get('snapshotDate', '')}).")
        return 0
    existing = {p["fullName"].lower(): p for p in projects}
    existing_ids = {p.get("id", "").lower() for p in projects if p.get("id")}
    core_failed = []

    # 1. 刷新核心仓库（必须全部成功）
    for key in ("coreRepo", "awesomeRepo"):
        fn = meta[key]["fullName"]
        d = gh_request(f"repos/{fn}")
        if isinstance(d, dict) and "stargazers_count" in d:
            meta[key]["stars"] = safe_int(d["stargazers_count"], meta[key].get("stars", 0))
            if "forks" in meta[key] and d.get("forks_count") is not None:
                meta[key]["forks"] = safe_int(d["forks_count"], meta[key].get("forks", 0))
        else:
            core_failed.append(fn)

    if core_failed:
        print(f"[ERROR] Core repo sync failed: {core_failed}. Aborting without modifying data.js.", file=sys.stderr)
        return 1

    # 2. 并发刷新已有项目指标（不覆盖已有定稿 zhTitle / zhDesc / enDesc）
    refreshed_data = {}
    with ThreadPoolExecutor(max_workers=GH_WORKERS) as pool:
        futs = [(idx, pool.submit(gh_request, f"repos/{p['fullName']}")) for idx, p in enumerate(projects)]
        for idx, fut in futs:
            try:
                refreshed_data[idx] = fut.result()
            except Exception as e:
                print(f"[WARN] Refresh exception on {projects[idx]['fullName']}: {e}", file=sys.stderr)
                refreshed_data[idx] = None

    attempted = len(projects)
    succeeded = 0
    failed = 0
    updated_count = 0

    for idx, p in enumerate(projects):
        d = refreshed_data.get(idx)
        if not isinstance(d, dict) or "stargazers_count" not in d:
            failed += 1
            continue
        succeeded += 1
        changed = False

        # 若仓库在 GitHub 改名，将规范名也登记到 existing 避免后续重复入库
        canon = d.get("full_name")
        if isinstance(canon, str) and canon:
            existing.setdefault(canon.lower(), p)

        new_stars = safe_int(d["stargazers_count"], p.get("stars", 0))
        if p.get("stars") != new_stars:
            p["stars"] = new_stars
            changed = True
        if d.get("forks_count") is not None:
            new_forks = safe_int(d["forks_count"], p.get("forks", 0))
            if p.get("forks") != new_forks:
                p["forks"] = new_forks
                changed = True
        # 已有定稿项目的非空 enDesc 绝不被覆写；仅在缺失时补全
        if not (p.get("enDesc") or "").strip() and isinstance(d.get("description"), str):
            new_desc = re.sub(r"\s+", " ", d["description"]).strip()
            if new_desc:
                p["enDesc"] = new_desc
                changed = True
        if "homepage" in d:
            new_home = d["homepage"] or ""
            if p.get("homepage", "") != new_home:
                p["homepage"] = new_home
                changed = True
        if isinstance(d.get("pushed_at"), str) and d["pushed_at"]:
            pushed = d["pushed_at"][:10]
            if p.get("pushedAt") != pushed:
                p["pushedAt"] = pushed
                changed = True
        if "license" in d:
            lic = (d["license"] or {}).get("spdx_id") or "—"
            if p.get("license") != lic:
                p["license"] = lic
                changed = True
        if isinstance(d.get("topics"), list):
            topics = [str(t) for t in d["topics"]][:5]
            if p.get("topics", []) != topics:
                p["topics"] = topics
                changed = True
        if changed:
            updated_count += 1

    # 3. 失败率保护：仅按已有项目刷新成功率判定，低于阈值绝不覆盖 data.js
    rate = (succeeded / attempted) if attempted else 1.0
    if rate < MIN_SUCCESS_RATE:
        print(
            f"[ERROR] Sync success rate too low: {succeeded}/{attempted} ({rate:.1%}) < {MIN_SUCCESS_RATE:.0%}. "
            "Aborting without modifying data.js.",
            file=sys.stderr,
        )
        return 1

    added_count = 0
    x_added = 0
    x_promoted = 0

    # 4. 从 X.com（webx + FxTwitter）发现新项目并经 GitHub 验真（单项失败隔离）
    x_candidates = discover_x_candidates()
    for low, info in sorted(
        x_candidates.items(),
        key=lambda kv: (-kv[1]["likes"], -kv[1]["views"], kv[0]),
    ):
        is_viral = bool(info.get("singleLaunch")) and (
            info["likes"] >= X_VIRAL_LIKES or info["views"] >= X_VIRAL_VIEWS
        )
        if low in existing:
            if is_viral and not existing[low].get("badge"):
                existing[low]["badge"] = "热帖"
                x_promoted += 1
                print(f"[X-VIRAL] {existing[low]['fullName']} (❤️{info['likes']} 👁{info['views']})")
            continue
        if added_count >= MAX_NEW_PER_RUN:
            continue
        try:
            r = gh_request(f"repos/{info['fullName']}")
            if not isinstance(r, dict) or "stargazers_count" not in r or not isinstance(r.get("full_name"), str):
                continue
            canon_low = r["full_name"].lower()
            entry_id = canon_low.replace("/", "--")
            if canon_low in existing or canon_low in SKIP_REPOS or entry_id in existing_ids:
                if canon_low in existing and is_viral and not existing[canon_low].get("badge"):
                    existing[canon_low]["badge"] = "热帖"
                    x_promoted += 1
                    print(f"[X-VIRAL] {existing[canon_low]['fullName']} (❤️{info['likes']} 👁{info['views']})")
                continue
            if safe_int(r.get("stargazers_count"), 0) < MIN_STARS_FOR_X:
                continue
            if not has_base_eligibility(r):
                continue
            if not is_clean_blood_repo(r) and not verify_blood_repo_contents(r["full_name"]):
                print(f"[X-SKIP] Not verified as Blood repo: {r['full_name']}")
                continue
            entry = build_project_entry(r, from_x=True, x_viral=is_viral)
            projects.append(entry)
            existing[canon_low] = entry
            existing_ids.add(entry["id"])
            added_count += 1
            x_added += 1
            print(
                f"[NEW-X] {r['full_name']} (★{entry['stars']}, ❤️{info['likes']}, 👁{info['views']}) -> {entry['category']}"
            )
        except Exception as e:
            print(f"[WARN] Isolated X candidate error on {info['fullName']}: {e}", file=sys.stderr)
            continue

    # 5. 补充发现 GitHub 上的高星 Blood 开源项目（单项失败隔离）
    queries = [
        '"written in Blood" OR "built in Blood" OR "rebuilt in Blood"',
        '"blood-lang" OR "anomalyco/blood" in:readme created:>2026-12-15',
        '"bloodlang" in:name,description,topics',
    ]
    max_total_seen = 0
    for q in queries:
        encoded = urllib.parse.quote(q)
        data = gh_request(f"search/repositories?q={encoded}&sort=stars&per_page=50")
        if not isinstance(data, dict) or not isinstance(data.get("items"), list):
            continue
        total = safe_int(data.get("total_count"), 0)
        if not data.get("incomplete_results") and total > max_total_seen:
            max_total_seen = total
        for r in data["items"]:
            if added_count >= MAX_NEW_PER_RUN:
                break
            try:
                if not isinstance(r, dict):
                    continue
                fn = r.get("full_name") or ""
                if not fn:
                    continue
                canon_low = fn.lower()
                entry_id = canon_low.replace("/", "--")
                if canon_low in existing or canon_low in SKIP_REPOS or entry_id in existing_ids:
                    continue
                if safe_int(r.get("stargazers_count"), 0) < MIN_STARS_FOR_GH:
                    continue
                if not is_clean_blood_repo(r):
                    continue
                entry = build_project_entry(r, from_x=False, x_viral=False)
                projects.append(entry)
                existing[canon_low] = entry
                existing_ids.add(entry["id"])
                added_count += 1
                print(f"[NEW-GH] {fn} (★{entry['stars']}) -> {entry['category']}")
            except Exception as e:
                print(f"[WARN] Isolated GH candidate error: {e}", file=sys.stderr)
                continue

    prev_total_digits = safe_int(re.sub(r"[^0-9]", "", str(meta.get("totalMatchedRepos", "0"))), 0)
    if max_total_seen > prev_total_digits and max_total_seen > 0:
        meta["totalMatchedRepos"] = f"{max_total_seen:,}+"

    if not dry_run:
        write_data_js(meta, projects)
    print(
        f"Sync done{' (dry-run)' if dry_run else ''}: ok={succeeded}/{attempted} ({rate:.1%}), failed={failed}, "
        f"refreshed={updated_count}, added={added_count} (x={x_added}, gh={added_count - x_added}), "
        f"x_promoted={x_promoted}, total={len(projects)}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
