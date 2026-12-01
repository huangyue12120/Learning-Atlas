#!/usr/bin/env python3
"""Generate a review-ready Markdown report for upstream source changes."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from manage_upstreams import ROOT, Submodule, tracked_submodules
from published_scope import THEORY_REPOSITORY, expected_adaptation, is_theory_note


UPSTREAM_URLS = {
    "ai-engineering-from-scratch": "https://github.com/rohitg00/ai-engineering-from-scratch",
    "maths-cs-ai-compendium": "https://github.com/HenryNdubuaku/intelligent-systems-compendium",
}
FRONT_MATTER = re.compile(r"\A---\r?\n(?P<body>.*?)\r?\n---\r?\n", re.DOTALL)
SOURCE_BLOCK = re.compile(
    r"^(?P<label>source|practice|theory):\s*\n(?P<body>[\s\S]*?)(?=^[a-z][a-z0-9-]*:\s*$|\Z)",
    re.MULTILINE,
)
FIELD = re.compile(r"^\s{2}(?P<key>repository|path|revision|sha256):\s*(?P<value>.*?)\s*$", re.MULTILINE)
MAX_REPORT_BYTES = 60_000
MAX_DIFF_PER_FILE_CHARS = 12_000
MAX_COMMIT_LINES = 30
MAX_SUMMARY_GAP_ROWS = 60
TRUNCATION_NOTICE = (
    "\n\n> Issue 正文已达到大小上限或单文件 diff 上限；完整文件清单、来源映射和 diff "
    "见本次 Actions 运行的 `upstream-source-report` 附件，或使用各上游 compare 链接查看。"
)
OUTPUT_TRAILING_NEWLINE = "\n"
RELEVANCE_MARKER = "upstream-freshness-relevant"


@dataclass(frozen=True)
class Artifact:
    path: str
    kind: str
    repository: str
    source_path: str
    revision: str
    sha256: str


@dataclass(frozen=True)
class Change:
    status: str
    old_path: str | None
    new_path: str | None

    @property
    def display_path(self) -> str:
        if self.old_path and self.new_path and self.old_path != self.new_path:
            return f"{self.old_path} → {self.new_path}"
        return self.new_path or self.old_path or "(unknown path)"

    @property
    def paths(self) -> tuple[str, ...]:
        return tuple(path for path in (self.old_path, self.new_path) if path)


@dataclass(frozen=True)
class Snapshot:
    module: Submodule
    base: str
    target: str
    changes: tuple[Change, ...]


def git(module: Path, *arguments: str, check: bool = True) -> bytes:
    completed = subprocess.run(
        ["git", "-C", str(module), *arguments],
        cwd=ROOT,
        check=False,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if check and completed.returncode != 0:
        detail = completed.stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"git {' '.join(arguments)} failed: {detail}")
    return completed.stdout


def git_text(module: Path, *arguments: str) -> str:
    return git(module, *arguments).decode("utf-8", errors="replace").strip()


def source_fields(block: str) -> dict[str, str]:
    return {match["key"]: match["value"].strip().strip('"') for match in FIELD.finditer(block)}


def add_artifact(artifacts: list[Artifact], path: Path, kind: str, label: str, document: str) -> None:
    match = next((candidate for candidate in SOURCE_BLOCK.finditer(document) if candidate["label"] == label), None)
    if not match:
        return
    fields = source_fields(match.group("body"))
    required = {"repository", "path"}
    if not required.issubset(fields):
        return
    artifacts.append(
        Artifact(
            path=path.relative_to(ROOT).as_posix(),
            kind=kind,
            repository=fields["repository"],
            source_path=fields["path"],
            revision=fields.get("revision", "unknown"),
            sha256=fields.get("sha256", ""),
        )
    )


def load_artifacts() -> list[Artifact]:
    artifacts: list[Artifact] = []
    translation_root = ROOT / "content" / "translations"
    for path in sorted(translation_root.glob("**/zh.md")):
        document = path.read_text(encoding="utf-8")
        front_matter = FRONT_MATTER.match(document)
        if front_matter:
            kind = "practice translation" if "/practice/" in path.as_posix() else "theory translation"
            add_artifact(artifacts, path, kind, "source", front_matter.group("body"))

    for path in sorted((ROOT / "content" / "assessments").glob("**/zh.json")):
        try:
            source = json.loads(path.read_text(encoding="utf-8")).get("source", {})
        except (OSError, json.JSONDecodeError, AttributeError):
            continue
        if not isinstance(source, dict) or not source.get("repository") or not source.get("path"):
            continue
        artifacts.append(
            Artifact(
                path=path.relative_to(ROOT).as_posix(),
                kind="assessment",
                repository=str(source["repository"]),
                source_path=str(source["path"]),
                revision=str(source.get("revision", "unknown")),
                sha256=str(source.get("sha256", "")),
            )
        )

    for path in sorted((ROOT / "content" / "theory-links").glob("**/*.yaml")):
        document = path.read_text(encoding="utf-8")
        add_artifact(artifacts, path, "theory link / practice", "practice", document)
        add_artifact(artifacts, path, "theory link / theory", "theory", document)
    return artifacts


def parse_changes(output: bytes) -> tuple[Change, ...]:
    parts = output.decode("utf-8", errors="replace").split("\0")
    changes: list[Change] = []
    index = 0
    while index < len(parts):
        status = parts[index]
        index += 1
        if not status:
            continue
        code = status[:1]
        if code in {"R", "C"}:
            if index + 1 >= len(parts):
                raise RuntimeError(f"incomplete rename record: {status}")
            changes.append(Change(status, parts[index], parts[index + 1]))
            index += 2
        else:
            if index >= len(parts):
                raise RuntimeError(f"missing path for change record: {status}")
            path = parts[index]
            index += 1
            changes.append(Change(status, path, None if code == "D" else path))
    return tuple(changes)


def snapshot(module: Submodule) -> Snapshot | None:
    base = git_text(module.path, "rev-parse", "HEAD")
    target = git_text(module.path, "rev-parse", f"origin/{module.branch}")
    if base == target:
        return None
    changes = parse_changes(git(module.path, "diff", "--name-status", "--find-renames", "-z", base, target))
    return Snapshot(module, base, target, changes)


def blob(module: Path, revision: str, path: str) -> bytes | None:
    result = subprocess.run(
        ["git", "-C", str(module), "show", f"{revision}:{path}"],
        cwd=ROOT,
        check=False,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    return result.stdout if result.returncode == 0 else None


def digest(value: bytes | None) -> str:
    return hashlib.sha256(value).hexdigest() if value is not None else ""


def diff(module: Path, base: str, target: str, change: Change) -> str:
    paths = [path for path in change.paths]
    return git(
        module,
        "diff",
        "--no-ext-diff",
        "--find-renames",
        "--unified=12",
        base,
        target,
        "--",
        *paths,
    ).decode("utf-8", errors="replace").strip()


def markdown_cell(value: str) -> str:
    return value.replace("|", "\\|").replace("\n", " ")


def artifact_index(artifacts: list[Artifact]) -> dict[tuple[str, str], list[Artifact]]:
    index: dict[tuple[str, str], list[Artifact]] = {}
    for artifact in artifacts:
        index.setdefault((artifact.repository, artifact.source_path), []).append(artifact)
    return index


def changed_artifacts(snapshot: Snapshot, index: dict[tuple[str, str], list[Artifact]]) -> list[Artifact]:
    result: dict[tuple[str, str], Artifact] = {}
    for change in snapshot.changes:
        for path in change.paths:
            for artifact in index.get((snapshot.module.name, path), []):
                result[(artifact.path, artifact.kind)] = artifact
    return sorted(result.values(), key=lambda artifact: (artifact.path, artifact.kind))


@dataclass(frozen=True)
class AdaptationGap:
    """A published upstream lesson file that has no local Chinese adaptation."""

    status: str
    source_path: str
    kind: str
    expected_path: str


def local_file_exists(relative_path: str) -> bool:
    return (ROOT / relative_path).is_file()


def adaptation_gaps(snapshot: Snapshot, index: dict[tuple[str, str], list[Artifact]]) -> list[AdaptationGap]:
    """Return lesson docs, quizzes and Python code in published phases that would arrive unadapted.

    Coverage monitoring only inspects the pinned snapshot, so without this check
    a new lesson in an already published phase would stay invisible until the
    submodule pointer moved. Deleted files are excluded: losing the source of a
    recorded artifact is reported through ``changed_artifacts`` instead.
    Workspace guides have no source fingerprint and count as present when the
    guide file exists; several changed ``.py`` files of one lesson give one gap.
    """

    gaps: dict[tuple[str, str], AdaptationGap] = {}
    for change in snapshot.changes:
        path = change.new_path
        if not path or change.status.startswith("D"):
            continue
        expected = expected_adaptation(path)
        if expected is None:
            continue
        kind, expected_path = expected
        present = local_file_exists(expected_path) if kind == "workspace guide" else index.get((snapshot.module.name, path))
        if present:
            continue
        gaps.setdefault((kind, expected_path), AdaptationGap(change.status, path, kind, expected_path))
    order = {"practice translation": 0, "assessment": 1, "workspace guide": 2}
    return sorted(gaps.values(), key=lambda gap: (order[gap.kind], gap.source_path))


def new_theory_notes(snapshot: Snapshot, index: dict[tuple[str, str], list[Artifact]]) -> list[str]:
    """Return theory notes added upstream that have no Chinese translation.

    This is informational: the theory catalog lists every upstream note and
    falls back to the official English ``main`` until a reviewed translation
    exists, so a new note never breaks the published reader.
    """

    if snapshot.module.name != THEORY_REPOSITORY:
        return []
    return sorted(
        change.new_path
        for change in snapshot.changes
        if change.new_path and change.status.startswith(("A", "R", "C"))
        and is_theory_note(change.new_path)
        and not index.get((snapshot.module.name, change.new_path))
    )


def render_theory_notes(notes: list[str], limit: int | None = None) -> list[str]:
    if not notes:
        return []
    shown = notes if limit is None else notes[:limit]
    lines = [
        "",
        "### 新增理论笔记（仅供参考）",
        "",
        f"上游新增 {len(notes)} 篇理论笔记。同步后它们会出现在首页理论目录中，并以官方英文 `main` 原文打开；"
        "这不阻断发布，也不单独触发审核。需要中文全文时，再按理论译文流程补充。",
        "",
        *(f"- `{markdown_cell(note)}`" for note in shown),
    ]
    if len(shown) < len(notes):
        lines.extend(["", f"> 另有 {len(notes) - len(shown)} 篇，请查看完整报告附件。"])
    return lines


def has_relevant_changes(snapshots: list[Snapshot], artifacts: list[Artifact]) -> bool:
    """Return whether an upstream diff needs Chinese content review.

    The freshness check is intentionally broader than the review gate: upstream
    repositories contain sites, tooling, and other files that are not copied into
    Learning Atlas.  A content-review trigger is either a changed path explicitly
    recorded by a translation, assessment, or theory-link source, or a lesson
    document or quiz in a published phase that has no local adaptation yet.
    """

    index = artifact_index(artifacts)
    return any(changed_artifacts(snapshot, index) or adaptation_gaps(snapshot, index) for snapshot in snapshots)


def render_gaps(gaps: list[AdaptationGap], limit: int | None = None) -> list[str]:
    if not gaps:
        return []
    labels = {"practice translation": "实践译文", "assessment": "中文测验", "workspace guide": "练习指南"}
    counts = {kind: sum(gap.kind == kind for gap in gaps) for kind in labels}
    lines = [
        "",
        "### 已开放 Phase 中缺少中文适配的上游课程",
        "",
        f"同步到目标 revision 后，已开放 Phase 会缺少 {counts['practice translation']} 篇中文实践译文、"
        f"{counts['assessment']} 份中文测验和 {counts['workspace guide']} 份练习指南。"
        "请先补齐这些中文改编，再合入 submodule 指针。",
        "",
        "| 状态 | 类型 | 上游文件 | 建议的中文路径 |",
        "| --- | --- | --- | --- |",
    ]
    shown = gaps if limit is None else gaps[:limit]
    lines.extend(
        f"| `{markdown_cell(gap.status)}` | {labels[gap.kind]} | `{markdown_cell(gap.source_path)}` | `{gap.expected_path}` |"
        for gap in shown
    )
    if len(shown) < len(gaps):
        lines.extend(["", f"> 另有 {len(gaps) - len(shown)} 项，请查看完整报告附件。"])
    return lines


def diagnosis(module: Submodule, snapshot: Snapshot, artifact: Artifact) -> tuple[str, str]:
    current = blob(module.path, snapshot.base, artifact.source_path)
    target = blob(module.path, snapshot.target, artifact.source_path)
    current_hash = digest(current)
    target_hash = digest(target)
    if target is None:
        return "原文在目标 revision 中已删除", target_hash
    if artifact.sha256 and current_hash != artifact.sha256:
        return "锁定快照已有 SHA-256 漂移", target_hash
    if artifact.sha256 and target_hash != artifact.sha256:
        return "确认 SHA-256 漂移，需要更新并人工复核", target_hash
    return "目标文件内容未造成已记录指纹漂移", target_hash


def render_snapshot(snapshot: Snapshot, index: dict[tuple[str, str], list[Artifact]]) -> tuple[str, str, int]:
    module = snapshot.module
    linked = changed_artifacts(snapshot, index)
    linked_by_source: dict[str, list[Artifact]] = {}
    for artifact in linked:
        linked_by_source.setdefault(artifact.source_path, []).append(artifact)

    compare_url = f"{UPSTREAM_URLS.get(module.name, '')}/compare/{snapshot.base}...{snapshot.target}"
    lines = [
        f"## `{module.name}`",
        "",
        f"- 锁定 revision：`{snapshot.base}`",
        f"- 上游 `{module.branch}`：`{snapshot.target}`",
        f"- 对比：{compare_url}",
        "",
        "### 原文改动文件",
        "",
        "| 状态 | 上游文件 | 关联的本地内容 |",
        "| --- | --- | --- |",
    ]
    for change in snapshot.changes:
        references: list[str] = []
        for path in change.paths:
            references.extend(
                f"`{artifact.path}`（{artifact.kind}）"
                for artifact in linked_by_source.get(path, [])
            )
        unique_references = list(dict.fromkeys(references))
        lines.append(
            f"| `{markdown_cell(change.status)}` | `{markdown_cell(change.display_path)}` | "
            f"{'; '.join(unique_references) if unique_references else '无已记录的中文内容关联'} |"
        )

    if linked:
        lines.extend(
            [
                "",
                "### SHA-256 指纹影响",
                "",
                "| 本地内容 | 原文路径 | 已记录 revision | 已记录 SHA-256 | 目标 SHA-256 | 判断 |",
                "| --- | --- | --- | --- | --- | --- |",
            ]
        )
        for artifact in linked:
            result, target_hash = diagnosis(module, snapshot, artifact)
            lines.append(
                f"| `{artifact.path}`（{artifact.kind}） | `{markdown_cell(artifact.source_path)}` | "
                f"`{artifact.revision}` | `{artifact.sha256 or '未记录'}` | "
                f"`{target_hash or '文件不存在'}` | {result} |"
            )
    else:
        lines.extend(
            [
                "",
                "> 当前上游提交没有命中已记录的译文、测验或理论关联来源；已开放 Phase 中的新增课程见下方单独列表。",
            ]
        )

    lines.extend(render_gaps(adaptation_gaps(snapshot, index)))
    lines.extend(render_theory_notes(new_theory_notes(snapshot, index)))

    commits = git_text(module.path, "log", "--format=%h%x09%ad%x09%s", "--date=short", f"{snapshot.base}..{snapshot.target}")
    commit_lines = commits.splitlines()
    if len(commit_lines) > MAX_COMMIT_LINES:
        remaining = len(commit_lines) - MAX_COMMIT_LINES
        commit_lines = [
            *commit_lines[:MAX_COMMIT_LINES],
            f"... 另有 {remaining} 个提交，请打开上方 compare 链接查看。",
        ]
    lines.extend(["", "### 上游提交", "", "```text", "\n".join(commit_lines) or "（无提交摘要）", "```"])
    return "\n".join(lines), module.name, len(linked)


def render_report(
    snapshots: list[Snapshot], artifacts: list[Artifact], *, max_bytes: int | None = MAX_REPORT_BYTES
) -> str:
    if not snapshots:
        return (
            "# 上游原文更新待审核\n\n"
            f"<!-- {RELEVANCE_MARKER}: false -->\n\n"
            "当前没有检测到领先于锁定快照的上游提交。"
        )

    key = ";".join(f"{item.module.name}:{item.base}:{item.target}" for item in snapshots)
    index = artifact_index(artifacts)
    relevant = has_relevant_changes(snapshots, artifacts)
    sections: list[str] = []
    for item in snapshots:
        section, _, _ = render_snapshot(item, index)
        sections.append(section)

    header = [
        "# 上游原文更新待审核",
        "",
        f"<!-- upstream-freshness-key: {key} -->",
        f"<!-- {RELEVANCE_MARKER}: {'true' if relevant else 'false'} -->",
        "",
        f"检测日期：{date.today().isoformat()}",
        "",
        "上游分支已经领先于 Learning Atlas 当前锁定的 submodule revision。"
        "本 Issue 只记录事实和待审核范围，不会自动覆盖中文内容或自动批准理论关联。",
        "",
        "如果下表出现“确认 SHA-256 漂移”，说明目标 revision 的英文原文已不同于本地内容元数据中记录的指纹；"
        "请逐项更新译文、测验或理论关联，并完成人工复核后再同步 submodule 指针。",
        "",
    ]
    review_steps = [
        "",
        "## 建议处理顺序",
        "",
        "1. 阅读上游对比链接和下方 diff，确认改动是否影响学习语义。",
        "2. 更新受影响的中文内容及其 `revision` / `sha256`，保留结构对应关系。",
        "3. 运行 `python3 scripts/check_translation_correspondence.py`、"
        "`python3 scripts/check_source_fingerprints.py` 和应用测试。",
        "4. 合入 submodule 指针后，下一次每日检查会自动关闭本 Issue；也可以在验证通过后手动关闭。",
    ]

    report = "\n".join([*header, *sections, *review_steps])
    detail_prefix = "\n\n## 具体位置与内容差异\n\n"
    report_limit = sys.maxsize if max_bytes is None else max_bytes
    reserved_bytes = len((detail_prefix + TRUNCATION_NOTICE + OUTPUT_TRAILING_NEWLINE).encode("utf-8"))
    summary_truncated = len(report.encode("utf-8")) + reserved_bytes > report_limit
    if summary_truncated:
        summaries: list[str] = []
        for item in snapshots:
            module = item.module
            compare_url = f"{UPSTREAM_URLS.get(module.name, '')}/compare/{item.base}...{item.target}"
            summaries.append(
                f"## `{module.name}`\n\n"
                f"- 锁定 revision：`{item.base}`\n"
                f"- 上游 `{module.branch}`：`{item.target}`\n"
                f"- 对比：{compare_url}\n"
                f"- 原文改动文件：{len(item.changes)}；关联的本地内容：{len(changed_artifacts(item, index))}；"
                f"缺少中文适配：{len(adaptation_gaps(item, index))}；新增理论笔记：{len(new_theory_notes(item, index))}"
                + "\n".join(["", *render_gaps(adaptation_gaps(item, index), MAX_SUMMARY_GAP_ROWS)])
                + "\n".join(["", *render_theory_notes(new_theory_notes(item, index), MAX_SUMMARY_GAP_ROWS)])
            )
        report = "\n".join([*header, *summaries, *review_steps])
    detail_budget = report_limit - len(
        (report + detail_prefix + TRUNCATION_NOTICE + OUTPUT_TRAILING_NEWLINE).encode("utf-8")
    )
    details: list[str] = []
    details_truncated = summary_truncated
    for item in snapshots:
        ordered_changes = sorted(
            item.changes,
            key=lambda change: not any(index.get((item.module.name, path)) for path in change.paths),
        )
        for change in ordered_changes:
            paths = change.paths
            should_include = any(
                path.startswith("phases/") or path.startswith("chapter ")
                for path in paths
            ) or any(index.get((item.module.name, path)) for path in paths)
            if not should_include or detail_budget <= 0:
                if should_include:
                    details_truncated = True
                continue
            content = diff(item.module.path, item.base, item.target, change)
            if not content:
                continue
            if max_bytes is not None and len(content) > MAX_DIFF_PER_FILE_CHARS:
                content = content[:MAX_DIFF_PER_FILE_CHARS]
                details_truncated = True
            candidate = (
                f"### `{item.module.name}` · `{change.display_path}`\n\n"
                f"````diff\n{content}\n````"
            )
            candidate_bytes = len(candidate.encode("utf-8"))
            separator_bytes = 2 if details else 0
            if candidate_bytes + separator_bytes <= detail_budget:
                details.append(candidate)
                detail_budget -= candidate_bytes + separator_bytes
                continue
            details_truncated = True
            if detail_budget <= 1_000:
                continue
            heading = f"### `{item.module.name}` · `{change.display_path}`\n\n````diff\n"
            footer = "\n... diff 已截断；请打开上方 compare 链接查看完整内容。\n````"
            content_budget = detail_budget - separator_bytes - len((heading + footer).encode("utf-8"))
            if content_budget > 0:
                shortened = content.encode("utf-8")[:content_budget].decode("utf-8", errors="ignore")
                details.append(heading + shortened + footer)
                detail_budget = 0
    if details:
        report += detail_prefix + "\n\n".join(details)
    if details_truncated:
        report += TRUNCATION_NOTICE
    if len((report + OUTPUT_TRAILING_NEWLINE).encode("utf-8")) > report_limit:
        raise ValueError("Upstream report exceeds its byte limit")
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--full-output",
        type=Path,
        help="write the complete report to an additional file for an Actions artifact",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("upstream-report.md"),
        help="Markdown output path (default: upstream-report.md)",
    )
    args = parser.parse_args()
    try:
        modules = tracked_submodules()
        snapshots = [item for module in modules if (item := snapshot(module))]
        artifacts = load_artifacts()
        if args.full_output:
            full_output = args.full_output if args.full_output.is_absolute() else ROOT / args.full_output
            full_output.write_text(
                render_report(snapshots, artifacts, max_bytes=None) + OUTPUT_TRAILING_NEWLINE,
                encoding="utf-8",
            )
        report = render_report(snapshots, artifacts)
        output = args.output if args.output.is_absolute() else ROOT / args.output
        output.write_text(report + OUTPUT_TRAILING_NEWLINE, encoding="utf-8")
        if snapshots:
            print(f"Wrote upstream change report: {output}")
        else:
            print("No upstream changes found; wrote an empty review report.")
        return 0
    except (OSError, RuntimeError, ValueError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
