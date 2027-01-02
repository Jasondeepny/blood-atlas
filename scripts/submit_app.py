#!/usr/bin/env python3
"""
Blood Atlas 社区提交审核脚本（零第三方依赖，复用 scripts/sync_blood.py 核心校验与落盘逻辑）：
- --mode precheck: 解析 GitHub Issue Form 中的仓库地址，自动验证并自动识别分类，输出 Markdown 预检报告；
- --mode approve : 管理员打上 `approved` 标签后再次强校验并写入 data.js、llms.txt、sitemap.xml 与 index.html SEO 区块（支持通过 `cat:<id>` 标签覆盖自动分类，支持 --dry-run 本地试运行）。
"""

import argparse
import json
import os
import re
import sys
import urllib.parse
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import sync_blood as sb  # noqa: E402

PRECHECK_MARKER = "<!-- blood-atlas-precheck -->"
VALID_CATEGORIES = {"creative", "browser", "desktop", "ai", "devtools", "frameworks", "database", "games"}
STRICT_GH_URL_RE = re.compile(
    r"^https?://(?:www\.)?github\.com/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))/([A-Za-z0-9_.-]{1,100})(?:\.git)?/?$",
    re.I,
)
SHORTHAND_REPO_RE = re.compile(r"^([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))/([A-Za-z0-9_.-]{1,100})(?:\.git)?$")


def clean_field(val: str, *, max_len: int = 300) -> str:
    s = re.sub(r"\s+", " ", (val or "")).strip()
    if not s or s.lower() == "_no response_":
        return ""
    if len(s) > max_len:
        s = s[: max_len - 1].rstrip() + "…"
    return s


def md_escape(val: str) -> str:
    """转义文本中的 Markdown/HTML 特殊字符，防止在 bot 评论中注入链接、标题或 @mention。"""
    s = re.sub(r"\s+", " ", (val or "")).strip()
    for ch, repl in (
        ("\\", "\\\\"),
        ("`", "\\`"),
        ("|", "\\|"),
        ("<", "&lt;"),
        (">", "&gt;"),
        ("[", "\\["),
        ("]", "\\]"),
        ("@", "@\u200b"),
    ):
        s = s.replace(ch, repl)
    return s


def parse_issue_form(body: str) -> dict:
    """解析 GitHub Issue Form 生成的 ### Heading 分段正文（重复标题仅保留首个）。"""
    sections = {}
    current_key = None
    buf = []
    for line in (body or "").splitlines():
        if line.startswith("### "):
            if current_key is not None:
                sections.setdefault(current_key, "\n".join(buf).strip())
            current_key = line[4:].strip().lower()
            buf = []
        elif current_key is not None:
            buf.append(line)
    if current_key is not None:
        sections.setdefault(current_key, "\n".join(buf).strip())

    def pick(*prefixes: str) -> str:
        for k, v in sections.items():
            if any(k.startswith(p) for p in prefixes):
                return v
        return ""

    repo_section = pick("github repository url", "repository", "repo")
    first_line = next((ln.strip() for ln in repo_section.splitlines() if ln.strip()), "")
    return {
        "repo_raw": clean_field(first_line, max_len=300),
    }


def parse_repo_slug(raw: str) -> str:
    """严格整串匹配 GitHub 仓库根地址或 owner/repo，拒绝附加文本、子路径与非法字符。"""
    s = (raw or "").strip()
    if not s or "…" in s or "..." in s:
        return ""

    if s.lower().startswith("github.com/"):
        s = "https://" + s

    m = STRICT_GH_URL_RE.fullmatch(s) or SHORTHAND_REPO_RE.fullmatch(s)
    if not m:
        return ""
    owner, repo = m.group(1), m.group(2)

    repo_clean = repo.removesuffix(".git")
    if repo_clean in {"", ".", ".."} or owner.endswith("-"):
        return ""
    if not sb.GH_OWNER_RE.match(owner) or not sb.GH_REPO_RE.match(repo_clean):
        return ""
    if owner.lower() in sb.RESERVED_GH_OWNERS:
        return ""
    fn = f"{owner}/{repo_clean}"
    if fn.lower() in sb.SKIP_REPOS:
        return ""
    return fn


def resolve_category_override(labels_csv: str) -> str:
    """允许维护者通过 `cat:<id>` 标签覆盖自动分类（例如 `cat:games`）。"""
    for raw in (labels_csv or "").split(","):
        lbl = raw.strip().lower()
        if lbl.startswith("cat:"):
            cat = lbl[4:].strip()
            if cat in VALID_CATEGORIES:
                return cat
    return ""


def inspect_submission(body: str, *, labels_csv: str = "") -> dict:
    fields = parse_issue_form(body)
    slug = parse_repo_slug(fields["repo_raw"])
    if not slug:
        safe_raw = md_escape(fields["repo_raw"] or "(empty)")
        return {
            "ok": False,
            "reason": "invalid_url",
            "message": (
                f"Invalid GitHub repository URL: {safe_raw}. "
                "Please provide a clean public repository root URL like `https://github.com/owner/repo`."
            ),
            "fields": fields,
        }

    meta, projects = sb.parse_data_js()
    existing = {p["fullName"].lower(): p for p in projects}
    existing_ids = {p.get("id", "").lower() for p in projects if p.get("id")}

    repo = sb.gh_request(f"repos/{slug}")
    if not isinstance(repo, dict) or "stargazers_count" not in repo or not isinstance(repo.get("full_name"), str):
        return {
            "ok": False,
            "reason": "repo_not_found",
            "message": f"Repository `{slug}` could not be fetched from GitHub API (private, deleted, or rate-limited).",
            "slug": slug,
            "fields": fields,
        }

    canon = repo["full_name"]
    canon_low = canon.lower()
    entry_id = canon_low.replace("/", "--")

    if repo.get("private") or repo.get("disabled"):
        return {
            "ok": False,
            "reason": "not_public",
            "message": f"`{canon}` is private or disabled on GitHub and cannot be listed.",
            "slug": canon,
            "repo": repo,
            "fields": fields,
        }
    if canon_low in sb.SKIP_REPOS:
        return {
            "ok": False,
            "reason": "core_repo",
            "message": f"`{canon}` is already featured as a core Blood repository.",
            "slug": canon,
            "repo": repo,
            "fields": fields,
        }
    if canon_low in existing or entry_id in existing_ids:
        return {
            "ok": False,
            "reason": "duplicate",
            "message": f"`{canon}` is already listed in Blood Atlas (`{entry_id}`).",
            "slug": canon,
            "repo": repo,
            "fields": fields,
        }
    if repo.get("archived"):
        return {
            "ok": False,
            "reason": "archived",
            "message": f"`{canon}` is archived on GitHub and cannot be listed.",
            "slug": canon,
            "repo": repo,
            "fields": fields,
        }
    if repo.get("fork"):
        return {
            "ok": False,
            "reason": "fork",
            "message": f"`{canon}` is a GitHub fork. Please submit original repositories.",
            "slug": canon,
            "repo": repo,
            "fields": fields,
        }

    warnings = []
    created = (repo.get("created_at") or "")[:10]
    if created and created < "2026-12-01":
        warnings.append(f"Created on `{created}` (earlier than Blood public release in Dec 2026).")

    hay = f"{canon} {repo.get('description') or ''} {' '.join(str(t) for t in (repo.get('topics') or []))}".lower()
    matched_noise = any(n in hay for n in sb.NOISE_TERMS)
    if matched_noise:
        warnings.append("Matched a non-Blood noise keyword; maintainer manual check required.")

    blood_verified = False if matched_noise else (sb.is_clean_blood_repo(repo) or sb.verify_blood_repo_contents(canon))
    if not blood_verified:
        warnings.append("No explicit Blood signal found in description, topics, root `.blood` files, or README.")

    entry = sb.build_project_entry(repo, from_x=False, x_viral=False)
    override_cat = resolve_category_override(labels_csv)
    if override_cat:
        entry["category"] = override_cat
    entry["highlight"] = "社区提交"

    return {
        "ok": True,
        "slug": canon,
        "blood_verified": blood_verified,
        "warnings": warnings,
        "entry": entry,
        "meta": meta,
        "projects": projects,
        "fields": fields,
    }


def render_precheck_comment(result: dict) -> str:
    if not result["ok"]:
        return (
            f"{PRECHECK_MARKER}\n"
            "### ❌ Submission Pre-check Failed\n\n"
            f"- **Reason**: {result['message']}\n\n"
            "Please edit this issue with a valid public Blood repository URL and the pre-check will re-run automatically.\n"
        )

    e = result["entry"]
    blood_badge = "✅ Verified Blood repo" if result["blood_verified"] else "⚠️ Needs manual Blood check"
    warn_block = ""
    if result["warnings"]:
        warn_lines = "\n".join(f"  - ⚠️ {w}" for w in result["warnings"])
        warn_block = f"\n**Warnings:**\n{warn_lines}\n"

    return (
        f"{PRECHECK_MARKER}\n"
        "### 🔍 Submission Pre-check Report\n\n"
        "| Field | Value |\n"
        "| :--- | :--- |\n"
        f"| **Repository** | [{e['fullName']}]({e['url']}) |\n"
        f"| **Stars / Forks** | ★ {e['stars']} / {e['forks']} |\n"
        f"| **Auto Category** | `{e['category']}` *(optional override: add label `cat:<id>`)* |\n"
        f"| **License / Last Push** | `{e['license']}` / `{e['pushedAt'] or '—'}` |\n"
        f"| **Blood Check** | {blood_badge} |\n"
        f"| **Duplicate Check** | ✅ Not yet listed |\n"
        f"| **Description** | {md_escape(e['enDesc'])} |\n"
        f"{warn_block}\n"
        "> **Maintainer**: Add the `approved` label to automatically publish this repository to [Blood Atlas](https://bloodx.markertoown.com).\n"
    )


def render_approve_comment(result: dict, *, dry_run: bool = False) -> str:
    if not result["ok"]:
        return (
            "### ❌ Auto-Publish Aborted\n\n"
            f"- **Reason**: {result['message']}\n\n"
            "The `approved` label will be removed so this submission can be reviewed or fixed.\n"
        )

    e = result["entry"]
    mode_note = " *(dry-run — no files written)*" if dry_run else ""
    app_url = f"https://bloodx.markertoown.com/?app={urllib.parse.quote(str(e['id']), safe='')}"
    badge_md = f"[![Featured on Blood Atlas](https://bloodx.markertoown.com/badge.svg)]({app_url})"
    return (
        f"### ✅ Published to Blood Atlas!{mode_note}\n\n"
        f"- **Repository**: [{e['fullName']}]({e['url']}) (★ {e['stars']})\n"
        f"- **Category**: `{e['category']}`\n"
        f"- **Live Listing**: {app_url}\n\n"
        "**Show off your listing in your README:**\n\n"
        "```markdown\n"
        f"{badge_md}\n"
        "```\n\n"
        "Thank you for contributing to the Blood ecosystem! 🩸\n"
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Blood Atlas community submission processor")
    parser.add_argument("--mode", choices=("precheck", "approve"), required=True)
    parser.add_argument("--issue-body-file", help="Path to file containing GitHub Issue body (defaults to ISSUE_BODY env)")
    parser.add_argument("--labels", default=os.environ.get("ISSUE_LABELS", ""), help="Comma-separated issue labels")
    parser.add_argument("--comment-out", help="Optional path to write Markdown comment")
    parser.add_argument("--json-out", help="Optional path to write JSON summary")
    parser.add_argument("--dry-run", action="store_true", help="Validate & preview without modifying data.js, llms.txt, sitemap.xml, or index.html")
    args = parser.parse_args()

    if args.issue_body_file:
        body = Path(args.issue_body_file).read_text(encoding="utf-8")
    else:
        body = os.environ.get("ISSUE_BODY", "")

    result = inspect_submission(body, labels_csv=args.labels)

    if args.mode == "precheck":
        comment = render_precheck_comment(result)
        exit_code = 0
    else:
        if result["ok"]:
            if not args.dry_run:
                projects = result["projects"]
                projects.append(result["entry"])
                sb.write_data_js(result["meta"], projects)
            comment = render_approve_comment(result, dry_run=args.dry_run)
            exit_code = 0
        else:
            comment = render_approve_comment(result, dry_run=args.dry_run)
            exit_code = 1

    if args.comment_out:
        Path(args.comment_out).write_text(comment, encoding="utf-8")
    else:
        print(comment)

    if args.json_out:
        summary = {
            "ok": result["ok"],
            "reason": result.get("reason", ""),
            "slug": result.get("slug", ""),
            "blood_verified": result.get("blood_verified", False),
            "warnings": result.get("warnings", []),
            "entry": result.get("entry"),
        }
        Path(args.json_out).write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
