#!/usr/bin/env python3
"""
Generate mdbook SUMMARY.md with layered information architecture.

Edit the layout tables below when changing sidebar structure.
Run: python3 generate_summary.py  (or make summary)
"""

from __future__ import annotations

import re
from pathlib import Path


# ---------------------------------------------------------------------------
# Title helpers
# ---------------------------------------------------------------------------


def extract_title(file_path: Path) -> str:
    """Extract title from markdown file."""
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line.startswith("# "):
                    return line[2:].strip()
    except OSError:
        pass

    name = file_path.stem
    return name.replace("_", " ").replace("-", " ").title()


def docs_lang_from_path(file_path: Path) -> str:
    """Infer zh/en from docs tree path; default zh for ambiguous paths."""
    path_str = str(file_path.resolve()).replace("\\", "/")
    if "docs-en" in path_str.split("/"):
        return "en"
    return "zh"


def shorten_summary_title(file_path: Path, title: str, lang: str | None = None) -> str:
    """Shorten long headings for sidebar readability without changing document titles."""
    shortened = title.strip()
    path_str = str(file_path).replace("\\", "/")
    lang = lang or docs_lang_from_path(file_path)

    shortened = re.sub(r"（对齐[^）]+）", "", shortened)
    shortened = re.sub(r"\(aligned with [^)]+\)", "", shortened, flags=re.IGNORECASE)

    shared = [
        ("Remote Project Sync And Rule Reload SOP", "Project Sync SOP"),
        ("And Rescue Data Usage", "Rescue Usage"),
        ("Sources Configuration Guide", "Sources Guide"),
        ("Sinks Configuration Guide", "Sinks Guide"),
        ("Case-Insensitive Static Dictionary Lookup", "Static Dict Lookup"),
        ("Prefix Filtering for Strings", "Prefix Filter"),
        ("Complete Type System Example", "Type System Example"),
        ("Complete Feature Example", "Feature Example"),
        ("Semantic Dictionary Configuration", "Semantic Dictionary"),
        ("Connector Development Guide", "Connector Dev Guide"),
        ("Docs Aggregation Automation", "Docs Sync Automation"),
        ("Generator Usage", "Generator"),
        ("Runtime Usage", "Runtime"),
        ("Secure Variables and Environment Variables", "Secure Variables"),
        ("Wp-Monitor User Guide", "Wp-Monitor"),
        ("Wp-Monitor 使用指南", "Wp-Monitor"),
    ]
    zh_only = [
        ("运行时管理面使用说明", "运行时管理"),
        ("远程工程拉取与规则热更新 SOP", "工程热更新 SOP"),
        ("`wprescue` 与 rescue 数据使用指南", "`wprescue` 使用"),
        ("与 rescue 数据使用指南", "Rescue 使用"),
        ("项目工具使用指南", "项目工具"),
        ("Configuration Guide", "配置指南"),
        ("Quick Reference", "速查"),
        ("排障指南（Troubleshooting）", "排障指南"),
        ("用户建议 Q&A（产品能力与配置体验）", "用户建议 Q&A"),
        ("Function and Topic Index", "函数索引"),
        ("函数与专题索引", "函数索引"),
        ("Field Functions 函数索引", "函数索引"),
        ("忽略大小写静态字典查表", "静态字典查表"),
        ("结果反转包装函数", "结果反转"),
        ("表达式函数匹配", "函数匹配"),
        ("Processor 使用示例", "示例"),
        ("功能与 CLI 使用指南", "功能与 CLI"),
        ("CLI Usage Guide", "CLI"),
        ("Product Overview", "产品概览"),
        ("Core Concepts Quick Reference", "核心概念"),
        ("安全变量与环境变量", "安全变量"),
    ]
    en_only = [
        ("Configuration Guide", "Configuration"),
        ("Function and Topic Index", "Function Index"),
        ("Field Functions Index", "Function Index"),
        ("CLI Usage Guide", "CLI"),
        ("OML 管道函数完整参考", "OML Pipe Functions"),
        ("Strip BOM Processor 使用示例", "Strip BOM Example"),
    ]
    replacements = shared + (zh_only if lang == "zh" else en_only)
    for old, new in replacements:
        shortened = shortened.replace(old, new)

    if "/functions/" in path_str or "/examples/" in path_str:
        shortened = re.sub(r"\s*使用指南$", "", shortened)
        shortened = re.sub(r"\s*函数使用指南$", "", shortened)
        shortened = re.sub(r"\s*使用示例$", "", shortened)
        shortened = re.sub(
            r"\s*Function Usage Guide$", "", shortened, flags=re.IGNORECASE
        )
        shortened = re.sub(r"\s*Function Guide$", "", shortened, flags=re.IGNORECASE)
        shortened = re.sub(r"\s*Usage Guide$", "", shortened, flags=re.IGNORECASE)
        shortened = re.sub(r"\s*Example$", "", shortened, flags=re.IGNORECASE)

    if "/00-release/" in path_str:
        m = re.match(r"^WarpParse\s+(\d+(?:\.\d+)*)", shortened, flags=re.IGNORECASE)
        if m:
            shortened = (
                f"{m.group(1)} 更新说明" if lang == "zh" else f"{m.group(1)} Release Notes"
            )
        m = re.match(r"^(\d+(?:\.\d+)*)\s+Release Notes$", shortened, flags=re.IGNORECASE)
        if m:
            shortened = f"{m.group(1)} Release Notes"
        m = re.match(r"^(\d+(?:\.\d+)*)\s+更新说明$", shortened)
        if m and lang == "en":
            shortened = f"{m.group(1)} Release Notes"

    shortened = re.sub(r"\s{2,}", " ", shortened).strip(" -:：")
    return shortened or title


# ---------------------------------------------------------------------------
# Ignore / title overrides / sink groups
# ---------------------------------------------------------------------------

IGNORE_REL_PATHS = frozenset()


def is_logging_stub(path: Path) -> bool:
    """EN still has a short 05-logging redirect stub; zh uses 05 as the real page."""
    if path.name != "05-logging.md":
        return False
    try:
        text = path.read_text(encoding="utf-8")
    except OSError:
        return False
    return len(text) < 400 and "08-logging.md" in text


# Path → sidebar title (applied after shorten). Keys use forward slashes.
TITLE_OVERRIDES = {
    "zh": {
        "10-user/03-wpl/12-checker-guide.md": "规则检查器（工具与实现）",
        "10-user/03-wpl/functions/README.md": "WPL Field Function",
        "10-user/03-wpl/functions/function_index.md": "WPL 函数索引",
        "10-user/04-oml/functions/README.md": "OML Function",
        "10-user/09-faq/troubleshooting.md": "FAQ / 排障指南",
        "10-user/02-config/01-wparse.md": "Wparse 配置",
        "10-user/02-config/02-sources.md": "Sources 配置",
        "10-user/02-config/04-wpgen.md": "Wpgen 配置",
        "10-user/02-config/05-logging.md": "日志配置",
        "10-user/02-config/08-variables_and_sec_key.md": "安全变量",
        "10-user/05-connectors/02-sinks/12-file_sink.md": "File Sink",
        "10-user/05-connectors/02-sinks/27-arrow_ipc_sink.md": "Arrow IPC Sink",
        "10-user/05-connectors/02-sinks/28-arrow_file_sink.md": "Arrow File Sink",
        "10-user/10-monitor/guide.md": "Wp-Monitor",
        "10-user/04-oml/functions/privacy_pipes.md": "隐私管道",
        "10-user/12-wfusion/README.md": "WarpFusion / WFL",
        "10-user/12-wfusion/01-sink-filter.md": "Sink 按记录分流",
        "10-user/12-wfusion/02-severity-lifecycle.md": "severity 与生命周期",
        "10-user/12-wfusion/03-wfl-explain.md": "wfl explain",
        "10-user/12-wfusion/04-wfl-syntax.md": "WFL 语法参考",
        "10-user/12-wfusion/05-wfl-functions.md": "WFL 函数参考",
    },
    "en": {
        "10-user/03-wpl/09-checker-guide.md": "Rule Checker",
        "10-user/03-wpl/12-checker-guide.md": "Rule Checker",
        "10-user/03-wpl/functions/README.md": "WPL Field Function",
        "10-user/04-oml/functions/README.md": "OML Function",
        "10-user/09-faq/troubleshooting.md": "FAQ / Troubleshooting",
        "10-user/09-FQA/troubleshooting.md": "FAQ / Troubleshooting",
        "10-user/02-config/01-wparse.md": "Wparse Configuration",
        "10-user/02-config/02-sources.md": "Sources Configuration",
        "10-user/02-config/04-wpgen.md": "Wpgen Configuration",
        "10-user/02-config/05-logging.md": "Logging Configuration",
        "10-user/02-config/08-logging.md": "Logging Configuration",
        "10-user/02-config/08-variables_and_sec_key.md": "Secure Variables",
        "10-user/05-connectors/02-sinks/12-file_sink.md": "File Sink",
        "10-user/05-connectors/02-sinks/27-arrow_ipc_sink.md": "Arrow IPC Sink",
        "10-user/05-connectors/02-sinks/28-arrow_file_sink.md": "Arrow File Sink",
        "10-user/05-connectors/02-sinks/20-arrow_ipc_sink.md": "Arrow IPC Sink",
        "10-user/05-connectors/02-sinks/21-arrow_file_sink.md": "Arrow File Sink",
        "10-user/10-monitor/guide.md": "Wp-Monitor",
        "10-user/04-oml/functions/privacy_pipes.md": "Privacy Pipes",
        "10-user/04-oml/functions/function_index.md": "OML Function Index",
        "10-user/04-oml/functions/pipe_functions.md": "OML Pipe Functions",
        "10-user/03-wpl/examples/bom_clear_example.md": "Strip BOM Example",
        "10-user/05-connectors/README.md": "Connectors",
        "10-user/01-cli/overview/product.md": "Product Overview",
        "10-user/00-core-concepts.md": "Core Concepts",
        "10-user/01-cli/README.md": "CLI Usage Guide",
        "10-user/02-config/README.md": "Configuration Guide",
        "00-release/0.24.md": "0.24 Release Notes",
        "00-release/0.22.md": "0.22 Release Notes",
        "10-user/12-wfusion/README.md": "WarpFusion / WFL",
        "10-user/12-wfusion/01-sink-filter.md": "Per-record Sink Filter",
        "10-user/12-wfusion/02-severity-lifecycle.md": "severity and Lifecycle",
        "10-user/12-wfusion/03-wfl-explain.md": "wfl explain",
        "10-user/12-wfusion/04-wfl-syntax.md": "WFL Syntax Reference",
        "10-user/12-wfusion/05-wfl-functions.md": "WFL Functions Reference",
    },
}

# Sink sidebar order by category (no draft separators; groups documented in sinks README).
# Unknown sink .md files are appended at the end.
SINK_GROUPS = [
    (
        "basics",
        {
            "zh": "基础与路由",
            "en": "Basics & Routing",
        },
        [
            "00-sinks_basics.md",
            "01-defaults.md",
            "02-routing.md",
        ],
    ),
    (
        "messaging",
        {
            "zh": "消息与日志通道",
            "en": "Messaging & Logs",
        },
        [
            "12-file_sink.md",
            "13-syslog_sink.md",
            "15-tcp_sink.md",
            "29-udp_sink.md",
            "18-kafka_sink.md",
            "22-http.md",
            "16-victorialogs.md",
        ],
    ),
    (
        "database",
        {
            "zh": "数据库与检索",
            "en": "Databases & Search",
        },
        [
            "19-mysql_sink.md",
            "23-postgresql_sink.md",
            "17-doris.md",
            "21-clickhouse.md",
            "20-elasticsearch_sink.md",
            "24-dmdb_sink.md",
        ],
    ),
    (
        "metrics",
        {
            "zh": "指标与可观测",
            "en": "Metrics & Observability",
        },
        [
            "14-prometheus_sink.md",
            "25-victoriametrics_sink.md",
        ],
    ),
    (
        "files",
        {
            "zh": "文件 / Arrow / 测试",
            "en": "Files / Arrow / Test",
        },
        [
            "27-arrow_ipc_sink.md",
            "28-arrow_file_sink.md",
            "20-arrow_ipc_sink.md",  # EN filename variant
            "21-arrow_file_sink.md",  # EN filename variant
            "26-count_sink.md",
        ],
    ),
]

# Config files under 02-config (zh: 05-logging real; en may still have 08-logging).
CONFIG_ORDER = [
    "01-wparse.md",
    "02-sources.md",
    "03-sinks.md",
    "04-wpgen.md",
    "05-logging.md",
    "08-logging.md",
    "06-semantic_dict.md",
    "07-knowdb_config.md",
    "08-variables_and_sec_key.md",
]

# WPL top-level files (before functions/); checker forced last separately.
# Include legacy EN names so untranslated trees still order correctly.
WPL_FILE_ORDER = [
    "01-quickstart.md",
    "02-wpl_basics.md",
    "01-wpl_basics.md",
    "03-core-concepts.md",
    "02-core-concepts.md",
    "04-wpl_example.md",
    "02-wpl_example.md",
    "05-practical-guide.md",
    "03-practical-guide.md",
    "06-wpl_pipe_functions.md",
    "03-wpl_pipe_functions.md",
    "07-language-reference.md",
    "04-language-reference.md",
    "08-functions-reference.md",
    "05-functions-reference.md",
    "09-grammar-reference.md",
    "06-grammar-reference.md",
    "10-complete-types-example.md",
    "07-complete-types-example.md",
    "11-sep-pattern.md",
    "08-sep-pattern.md",
]

WPL_CHECKER_NAMES = frozenset({"12-checker-guide.md", "09-checker-guide.md"})
FAQ_DIR_CANDIDATES = ("10-user/09-faq", "10-user/09-FQA")

def should_ignore(path: Path, docs_root: Path | None = None) -> bool:
    """Check if path should be ignored from SUMMARY.

    Match by path *parts* so absolute paths like ``.../wp/git/wp-docs/...``
    are not false-positives for ``.git``.
    """
    if path.name == "SUMMARY.md":
        return True
    if path.name.startswith("generate_") and path.suffix == ".py":
        return True

    ignore_dirs = {".git", "target", "node_modules", "__pycache__", "book", "theme"}
    if any(part in ignore_dirs for part in path.parts):
        return True

    if is_logging_stub(path):
        return True

    if docs_root is not None:
        try:
            rel = path.relative_to(docs_root).as_posix()
            if rel in IGNORE_REL_PATHS:
                return True
        except ValueError:
            pass
    return False


def release_sort_key(path_obj: Path):
    """Sort release notes by version descending."""
    stem = path_obj.stem
    parts = []
    for token in stem.split("."):
        try:
            parts.append(int(token))
        except ValueError:
            parts.append(-1)
    return tuple(parts)


# ---------------------------------------------------------------------------
# Rendering helpers
# ---------------------------------------------------------------------------


def link_title(docs_root: Path, rel: str, lang: str) -> str:
    overrides = TITLE_OVERRIDES.get(lang, {})
    if rel in overrides:
        return overrides[rel]
    path = docs_root / rel
    return shorten_summary_title(path, extract_title(path), lang)


def line_file(indent: str, docs_root: Path, rel: str, lang: str) -> str | None:
    path = docs_root / rel
    if not path.is_file() or should_ignore(path, docs_root):
        return None
    title = link_title(docs_root, rel, lang)
    return f"{indent}- [{title}]({rel})"


def sort_by_preferred(names: list[str], preferred: list[str]) -> list[str]:
    """Order names by preferred list; leftovers sorted alphabetically at end."""
    pref_index = {n: i for i, n in enumerate(preferred)}
    known = [n for n in preferred if n in names]
    unknown = sorted(n for n in names if n not in pref_index)
    return known + unknown


def expand_dir_flat_files(
    docs_root: Path,
    dir_rel: str,
    indent: str,
    lang: str,
    preferred: list[str] | None = None,
    exclude_names: frozenset[str] | None = None,
) -> list[str]:
    """List .md files directly under dir_rel (no README), optionally ordered."""
    lines: list[str] = []
    dir_path = docs_root / dir_rel
    if not dir_path.is_dir():
        return lines

    exclude_names = exclude_names or frozenset()
    names = []
    for item in dir_path.iterdir():
        if not item.is_file() or item.suffix != ".md" or item.name in {"README.md", "index.md"}:
            continue
        if item.name in exclude_names:
            continue
        if should_ignore(item, docs_root):
            continue
        names.append(item.name)

    if preferred:
        names = sort_by_preferred(names, preferred)
    else:
        names = sorted(names)

    for name in names:
        rel = f"{dir_rel}/{name}"
        line = line_file(indent, docs_root, rel, lang)
        if line:
            lines.append(line)
    return lines


def expand_release(docs_root: Path, lang: str) -> list[str]:
    """00-release: README children with version notes descending + wp-monitor."""
    lines: list[str] = []
    indent = ""
    root = "00-release"
    readme = docs_root / root / "README.md"
    if not readme.exists():
        return lines

    title = "更新说明" if lang == "zh" else "Release Notes"
    lines.append(f"{indent}- [{title}]({root}/README.md)")
    child = indent + "  "

    files = []
    for item in (docs_root / root).iterdir():
        if item.is_file() and item.suffix == ".md" and item.name != "README.md":
            if not should_ignore(item, docs_root):
                files.append(item)
    files.sort(key=release_sort_key, reverse=True)
    for f in files:
        rel = f"{root}/{f.name}"
        line = line_file(child, docs_root, rel, lang)
        if line:
            lines.append(line)

    # Nested dirs (wp-monitor)
    for sub in sorted((docs_root / root).iterdir(), key=lambda p: p.name.lower()):
        if not sub.is_dir():
            continue
        md_files = [
            f
            for f in sub.rglob("*.md")
            if not should_ignore(f, docs_root)
        ]
        if not md_files:
            continue
        # Prefer release.md or README
        preferred = None
        for name in ("release.md", "README.md"):
            cand = sub / name
            if cand.exists():
                preferred = cand
                break
        if preferred is None:
            preferred = sorted(md_files, key=lambda p: p.name)[0]
        rel = preferred.relative_to(docs_root).as_posix()
        line = line_file(child, docs_root, rel, lang)
        if line:
            lines.append(line)

    return lines


def expand_report(docs_root: Path, lang: str) -> list[str]:
    """20-report: flat-ish listing of md files (including knowledge/)."""
    lines: list[str] = []
    indent = ""
    root = "20-report"
    dir_path = docs_root / root
    if not dir_path.is_dir():
        return lines

    lines.extend(expand_dir_flat_files(docs_root, root, indent, lang))

    for sub in sorted(dir_path.iterdir(), key=lambda p: p.name.lower()):
        if not sub.is_dir():
            continue
        sub_rel = f"{root}/{sub.name}"
        readme = sub / "README.md"
        if readme.exists():
            title = shorten_summary_title(readme, extract_title(readme), lang)
            lines.append(f"{indent}- [{title}]({sub_rel}/README.md)")
            lines.extend(
                expand_dir_flat_files(docs_root, sub_rel, indent + "  ", lang)
            )
        else:
            lines.extend(expand_dir_flat_files(docs_root, sub_rel, indent, lang))
    return lines


def expand_dev(docs_root: Path, lang: str) -> list[str]:
    return expand_dir_flat_files(docs_root, "30-dev", "", lang)


def expand_config(docs_root: Path, indent: str, lang: str) -> list[str]:
    lines: list[str] = []
    root = "10-user/02-config"
    readme = docs_root / root / "README.md"
    if not readme.exists():
        return lines
    title = link_title(docs_root, f"{root}/README.md", lang)
    lines.append(f"{indent}- [{title}]({root}/README.md)")
    child = indent + "  "

    existing = {
        p.name
        for p in (docs_root / root).iterdir()
        if p.is_file() and p.suffix == ".md" and p.name != "README.md"
    }
    ordered = sort_by_preferred(list(existing), CONFIG_ORDER)
    for name in ordered:
        rel = f"{root}/{name}"
        if rel in IGNORE_REL_PATHS:
            continue
        line = line_file(child, docs_root, rel, lang)
        if line:
            lines.append(line)
    return lines


def expand_sources(docs_root: Path, indent: str, lang: str) -> list[str]:
    lines: list[str] = []
    root = "10-user/05-connectors/01-sources"
    readme = docs_root / root / "README.md"
    if not readme.exists():
        # Still list files if any
        return expand_dir_flat_files(docs_root, root, indent, lang)
    title = shorten_summary_title(readme, extract_title(readme), lang)
    lines.append(f"{indent}- [{title}]({root}/README.md)")
    lines.extend(expand_dir_flat_files(docs_root, root, indent + "  ", lang))
    return lines


def expand_sinks(docs_root: Path, indent: str, lang: str) -> list[str]:
    lines: list[str] = []
    root = "10-user/05-connectors/02-sinks"
    dir_path = docs_root / root
    if not dir_path.is_dir():
        return lines

    readme = dir_path / "README.md"
    if readme.exists():
        title = shorten_summary_title(readme, extract_title(readme), lang)
        lines.append(f"{indent}- [{title}]({root}/README.md)")
        child = indent + "  "
    else:
        child = indent

    existing = {
        p.name
        for p in dir_path.iterdir()
        if p.is_file() and p.suffix == ".md" and p.name != "README.md"
        and not should_ignore(p, docs_root)
    }
    # Group order without draft separators (categories live in sinks README).
    claimed: set[str] = set()
    child_indent = child
    for _key, _labels, filenames in SINK_GROUPS:
        for name in filenames:
            if name not in existing or name in claimed:
                continue
            claimed.add(name)
            line = line_file(child_indent, docs_root, f"{root}/{name}", lang)
            if line:
                lines.append(line)

    for name in sorted(existing - claimed):
        line = line_file(child_indent, docs_root, f"{root}/{name}", lang)
        if line:
            lines.append(line)

    return lines


def expand_connectors(docs_root: Path, indent: str, lang: str) -> list[str]:
    lines: list[str] = []
    root = "10-user/05-connectors"
    readme = docs_root / root / "README.md"
    if not readme.exists():
        return lines
    title = link_title(docs_root, f"{root}/README.md", lang)
    lines.append(f"{indent}- [{title}]({root}/README.md)")
    child = indent + "  "
    lines.extend(expand_sources(docs_root, child, lang))
    lines.extend(expand_sinks(docs_root, child, lang))
    return lines


def expand_wpl(docs_root: Path, indent: str, lang: str) -> list[str]:
    lines: list[str] = []
    root = "10-user/03-wpl"
    readme = docs_root / root / "README.md"
    if not readme.exists():
        return lines
    title = shorten_summary_title(readme, extract_title(readme), lang)
    lines.append(f"{indent}- [{title}]({root}/README.md)")
    child = indent + "  "

    existing = {
        p.name
        for p in (docs_root / root).iterdir()
        if p.is_file() and p.suffix == ".md" and p.name != "README.md"
        and not should_ignore(p, docs_root)
    }
    checkers = [n for n in existing if n in WPL_CHECKER_NAMES]

    ordered = sort_by_preferred(
        [n for n in existing if n not in WPL_CHECKER_NAMES],
        WPL_FILE_ORDER,
    )
    for name in ordered:
        line = line_file(child, docs_root, f"{root}/{name}", lang)
        if line:
            lines.append(line)

    # examples/
    examples = docs_root / root / "examples"
    if examples.is_dir():
        for name in sorted(
            p.name
            for p in examples.iterdir()
            if p.is_file() and p.suffix == ".md" and not should_ignore(p, docs_root)
        ):
            line = line_file(child, docs_root, f"{root}/examples/{name}", lang)
            if line:
                lines.append(line)

    # functions/
    func_root = f"{root}/functions"
    func_readme = docs_root / func_root / "README.md"
    if func_readme.exists():
        ftitle = link_title(docs_root, f"{func_root}/README.md", lang)
        lines.append(f"{child}- [{ftitle}]({func_root}/README.md)")
        wpl_func_order = [
            "function_index.md",
            "chars_replace.md",
            "digit_range.md",
            "field_reference.md",
            "groups.md",
            "not.md",
            "regex_match.md",
            "separator.md",
            "starts_with.md",
        ]
        lines.extend(
            expand_dir_flat_files(
                docs_root,
                func_root,
                child + "  ",
                lang,
                preferred=wpl_func_order,
            )
        )

    # checker last
    for name in sort_by_preferred(checkers, ["12-checker-guide.md", "09-checker-guide.md"]):
        line = line_file(child, docs_root, f"{root}/{name}", lang)
        if line:
            lines.append(line)

    return lines


def expand_wfusion(docs_root: Path, indent: str, lang: str) -> list[str]:
    lines: list[str] = []
    root = "10-user/12-wfusion"
    readme = docs_root / root / "README.md"
    if not readme.exists():
        return lines
    title = link_title(docs_root, f"{root}/README.md", lang)
    lines.append(f"{indent}- [{title}]({root}/README.md)")
    child = indent + "  "
    preferred = [
        "04-wfl-syntax.md",
        "05-wfl-functions.md",
        "01-sink-filter.md",
        "02-severity-lifecycle.md",
        "03-wfl-explain.md",
    ]
    lines.extend(
        expand_dir_flat_files(
            docs_root, root, child, lang, preferred=preferred
        )
    )
    return lines


def expand_oml(docs_root: Path, indent: str, lang: str) -> list[str]:
    lines: list[str] = []
    root = "10-user/04-oml"
    readme = docs_root / root / "README.md"
    if not readme.exists():
        return lines
    title = shorten_summary_title(readme, extract_title(readme), lang)
    lines.append(f"{indent}- [{title}]({root}/README.md)")
    child = indent + "  "

    # Prefer numeric order for top-level oml docs
    oml_order = [
        "01-quickstart.md",
        "02-core-concepts.md",
        "03-practical-guide.md",
        "04-functions-reference.md",
        "05-integration.md",
        "06-grammar-reference.md",
        "07-complete-example.md",
    ]
    lines.extend(
        expand_dir_flat_files(
            docs_root, root, child, lang, preferred=oml_order
        )
    )

    func_root = f"{root}/functions"
    func_readme = docs_root / func_root / "README.md"
    if func_readme.exists():
        ftitle = link_title(docs_root, f"{func_root}/README.md", lang)
        lines.append(f"{child}- [{ftitle}]({func_root}/README.md)")
        preferred = [
            "function_index.md",
            "calc.md",
            "extract_main_word.md",
            "extract_subject_object.md",
            "lookup_nocase.md",
            "map_to.md",
            "match_functions.md",
            "privacy_pipes.md",
            "starts_with.md",
            "static_blocks.md",
        ]
        lines.extend(
            expand_dir_flat_files(
                docs_root, func_root, child + "  ", lang, preferred=preferred
            )
        )
    return lines


def expand_cli(docs_root: Path, indent: str, lang: str) -> list[str]:
    lines: list[str] = []
    root = "10-user/01-cli"
    readme = docs_root / root / "README.md"
    if not readme.exists():
        return lines
    title = link_title(docs_root, f"{root}/README.md", lang)
    lines.append(f"{indent}- [{title}]({root}/README.md)")
    child = indent + "  "

    # Flatten CLI tool docs; product overview lives under 使用指南 (part_user_guide).
    preferred_files = [
        "cli/index.md",
        "cli/runtime.md",
        "cli/project.md",
        "cli/generator.md",
        "cli/rescue.md",
        "operations/admin.md",
        "operations/project-sync.md",
    ]
    skip_rels = {"overview/product.md"}
    existing_rels = []
    base = docs_root / root
    for f in base.rglob("*.md"):
        if f.name == "README.md":
            continue
        if should_ignore(f, docs_root):
            continue
        rel_under = f.relative_to(base).as_posix()
        if rel_under in skip_rels:
            continue
        existing_rels.append(rel_under)

    ordered = sort_by_preferred(existing_rels, preferred_files)
    for rel_under in ordered:
        rel = f"{root}/{rel_under}"
        line = line_file(child, docs_root, rel, lang)
        if line:
            lines.append(line)
    return lines


# ---------------------------------------------------------------------------
# Part layouts
# ---------------------------------------------------------------------------


def part_user_guide(docs_root: Path, lang: str) -> list[str]:
    """Merged 使用指南 + 入门: hub, product overview, then getting-started path."""
    indent = ""
    order = [
        "10-user/README.md",
        "10-user/01-cli/overview/product.md",
        "10-user/01-getting-started.md",
        "10-user/00-core-concepts.md",
        "10-user/06-warp-parse-vs-vector.md",
    ]
    lines = []
    for rel in order:
        line = line_file(indent, docs_root, rel, lang)
        if line:
            lines.append(line)
    return lines


def part_ops(docs_root: Path, lang: str) -> list[str]:
    indent = ""
    lines = []
    line = line_file(indent, docs_root, "10-user/10-monitor/guide.md", lang)
    if line:
        lines.append(line)

    faq_dir = None
    for cand in FAQ_DIR_CANDIDATES:
        if (docs_root / cand).is_dir():
            faq_dir = cand
            break

    if faq_dir:
        preferred = ["troubleshooting.md", "user_suggestions_qa.md"]
        existing = {
            p.name
            for p in (docs_root / faq_dir).iterdir()
            if p.is_file() and p.suffix == ".md" and not should_ignore(p, docs_root)
        }
        for name in sort_by_preferred(list(existing), preferred):
            line = line_file(indent, docs_root, f"{faq_dir}/{name}", lang)
            if line:
                lines.append(line)

    line = line_file(indent, docs_root, "10-user/11-skills/wp-skills.md", lang)
    if line:
        lines.append(line)
    return lines


def part_advanced(docs_root: Path, lang: str) -> list[str]:
    indent = ""
    lines = []
    for rel in (
        "10-user/07-wpl-learning-objectives.md",
        "10-user/08-hands-on-tutorials.md",
    ):
        line = line_file(indent, docs_root, rel, lang)
        if line:
            lines.append(line)
    return lines


def part_runtime_config(docs_root: Path, lang: str) -> list[str]:
    lines: list[str] = []
    lines.extend(expand_cli(docs_root, "", lang))
    lines.extend(expand_config(docs_root, "", lang))
    lines.extend(expand_connectors(docs_root, "", lang))
    return lines


def part_languages(docs_root: Path, lang: str) -> list[str]:
    lines: list[str] = []
    lines.extend(expand_wpl(docs_root, "", lang))
    lines.extend(expand_oml(docs_root, "", lang))
    lines.extend(expand_wfusion(docs_root, "", lang))
    return lines


PARTS = {
    "zh": [
        ("更新说明", expand_release),
        ("使用指南", part_user_guide),
        ("运行与配置", part_runtime_config),
        ("规则语言", part_languages),
        ("运维与排障", part_ops),
        ("进阶练习", part_advanced),
        ("报告", expand_report),
        ("开发", expand_dev),
    ],
    "en": [
        ("Release Notes", expand_release),
        ("User Guide", part_user_guide),
        ("Runtime & Configuration", part_runtime_config),
        ("Rule Languages", part_languages),
        ("Operations & Troubleshooting", part_ops),
        ("Advanced Practice", part_advanced),
        ("Reports", expand_report),
        ("Development", expand_dev),
    ],
}


# ---------------------------------------------------------------------------
# Generate
# ---------------------------------------------------------------------------


def generate_summary(docs_root: Path, lang: str) -> str:
    """Generate SUMMARY.md content for one language tree."""
    lines = [
        "# Summary",
        "",
        "<!-- Generated by generate_summary.py — edit layout in that script. -->",
        "",
        "[首页](README.md)" if lang == "zh" else "[Home](README.md)",
        "",
    ]

    parts = PARTS[lang]
    for part_title, builder in parts:
        body = builder(docs_root, lang)
        # Filter None accidentally
        body = [b for b in body if b]
        if not body:
            continue
        lines.append(f"# {part_title}")
        lines.append("")
        lines.extend(body)
        lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def main() -> None:
    base_dir = Path(__file__).parent
    lang_map = {"docs-zh": "zh", "docs-en": "en"}

    for lang_dir, lang in lang_map.items():
        docs_root = base_dir / lang_dir
        if not docs_root.exists():
            print(f"Skipping {lang_dir}: directory not found")
            continue

        summary_content = generate_summary(docs_root, lang)
        summary_path = docs_root / "SUMMARY.md"
        summary_path.write_text(summary_content, encoding="utf-8")

        print(f"Generated {summary_path}")
        print("-" * 40)
        print(summary_content)
        print()


if __name__ == "__main__":
    main()
