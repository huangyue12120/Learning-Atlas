#!/usr/bin/env python3
"""Prepare frozen U3 review packets without modifying published content."""

from __future__ import annotations

import argparse
import difflib
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import re
import subprocess
import textwrap
from urllib.parse import quote


DIRECTORY = Path(__file__).resolve().parent
ROOT = DIRECTORY.parents[1]
BASE = "9850ee574a370bc1cde59de98b394e953775b67d"
TARGET = "106eb29316ccc119d56becef3eba1d23dd107cae"
FENCE = re.compile(r"^```([^\n]*)\n(.*?)^```[^\n]*$", re.M | re.S)
EXTRA_PAIR = re.compile(r"<!-- u3:python-pair=(\d+) -->")
EXTRA_SINGLE = re.compile(r"<!-- u3:python=(\d+) -->")


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key: {key}")
        result[key] = value
    return result


def load_edits():
    result = {}
    paths = [DIRECTORY / "translation-edits.json", *sorted((DIRECTORY / "translation-batches").glob("*.json"))]
    known = {entry["theoryId"] for entry in identities() if entry["targetPath"]}
    for path in paths:
        batch = json.loads(path.read_text(), object_pairs_hook=unique_object)
        for theory_id, edits in batch.items():
            if theory_id not in known or theory_id in result:
                raise ValueError(f"unknown or duplicate theory edit: {theory_id}")
            if not isinstance(edits, list) or not edits or any(
                not isinstance(edit, list) or len(edit) != 2
                or any(not isinstance(value, str) or not value for value in edit)
                for edit in edits
            ):
                raise ValueError(f"invalid theory edits: {theory_id}")
            result[theory_id] = edits
    return result


@lru_cache(maxsize=None)
def source(revision, path):
    return subprocess.check_output([
        "git", "--no-lazy-fetch", "-C", str(ROOT / "maths-cs-ai-compendium"),
        "show", f"{revision}:{path}",
    ]).decode("utf-8")


def identities():
    raw = subprocess.check_output([
        "node", "--experimental-strip-types", "--input-type=module", "-e",
        'import {theoryIdentities} from "./apps/local-learning/src/theory-structure.ts"; '
        'console.log(JSON.stringify(theoryIdentities));',
    ], cwd=ROOT)
    return [entry for entry in json.loads(raw) if entry["basePath"]]


@lru_cache(maxsize=1)
def frozen_theory_inputs():
    frozen = json.loads((ROOT / "docs/issue-40-upstream-impact.json").read_text(), object_pairs_hook=unique_object)
    repository = next(row for row in frozen["repositories"] if row["repository"] == "maths-cs-ai-compendium")
    if repository["base"] != BASE or repository["target"] != TARGET:
        raise ValueError("theory revisions differ from the U0 freeze")
    return {row["path"]: row for row in repository["registered_sources"] if row["kind"] == "theory translation"}


def published_input(entry):
    path = Path("content/translations/theory") / entry["translationPath"]
    raw = (ROOT / path).read_bytes()
    record = frozen_theory_inputs()[str(path)]
    if record["source_path"] != entry["basePath"] or record["artifact_sha256"] != digest(raw):
        raise ValueError(f"published theory input differs from U0: {path}")
    if record["base_sha256"] != digest(source(BASE, entry["basePath"]).encode()):
        raise ValueError(f"theory base fingerprint differs from U0: {path}")
    return raw


def project_tabs(document):
    lines = document.splitlines(keepends=True)
    output = []
    index = 0
    while index < len(lines):
        match = re.match(r'^(\s*)=== "([^"]+)"\s*$', lines[index])
        if match is None:
            output.append(lines[index])
            index += 1
            continue
        indent = len(match[1])
        label = match[2]
        index += 1
        start = index
        while index < len(lines):
            line = lines[index]
            if line.strip() and len(line) - len(line.lstrip()) <= indent:
                break
            index += 1
        if "Rust" not in label:
            output.append(f"\n**{label}**\n\n")
            output.append(textwrap.dedent("".join(lines[start:index])))
        else:
            output.append("\n<!-- learning-atlas: upstream-non-python omitted=rust -->\n")
    return "".join(output)


def prose(document):
    document = project_tabs(document)
    document = FENCE.sub(lambda match: "" if match[1].strip() == "python" else match[0], document)
    document = re.sub(r"^\*\*(?:PyTorch|JAX|Python|C|C\+\+)\*\*\s*$", "", document, flags=re.M)
    document = re.sub(r"^<!--.*?-->\s*$", "", document, flags=re.M)
    return [line.strip() for line in document.splitlines() if line.strip()]


def replace_python_examples(before, after, translated):
    original = [match for match in FENCE.finditer(before) if match[1].strip() == "python"]
    current = [match for match in FENCE.finditer(translated) if match[1].strip() == "python"]
    projected = project_tabs(after)
    updated = [match for match in FENCE.finditer(projected) if match[1].strip() == "python"]
    if not original and not current and not updated:
        return translated
    if len(original) != len(current):
        raise ValueError("Python example count requires explicit review")
    if len(updated) == len(original):
        for current_block, updated_block in reversed(list(zip(current, updated))):
            translated = translated[:current_block.start()] + updated_block[0] + translated[current_block.end():]
        return translated
    if len(updated) != 2 * len(original):
        raise ValueError("Python example count requires explicit review")
    for index in reversed(range(len(current))):
        replacement = "\n\n".join(
            f"**{label}**\n\n{updated[2 * index + offset][0]}"
            for offset, label in enumerate(("PyTorch", "JAX"))
        )
        match = current[index]
        translated = translated[:match.start()] + replacement + translated[match.end():]
    return translated


def apply_edits(translated, edits, theory_id):
    for old, new in edits:
        if old == "$body":
            metadata = re.match(r"\A---\n.*?\n---\n", translated, re.S)
            if metadata is None:
                raise ValueError(f"missing metadata in {theory_id}")
            translated = translated[:metadata.end()] + new.rstrip() + "\n"
            continue
        if old.startswith("$section:"):
            heading = old.removeprefix("$section:")
            level = len(heading) - len(heading.lstrip("#"))
            matches = list(re.finditer(rf"^{re.escape(heading)}$", translated, re.M))
            if level == 0 or len(matches) != 1:
                raise ValueError(f"expected one section in {theory_id}: {heading}")
            start = matches[0].start()
            end = re.search(rf"^#{{1,{level}}} ", translated[matches[0].end():], re.M)
            stop = matches[0].end() + end.start() if end else len(translated)
            translated = translated[:start] + new.rstrip() + "\n\n" + translated[stop:]
            continue
        if old == "$append":
            translated += "\n\n" + new + "\n"
            continue
        if translated.count(old) != 1:
            raise ValueError(f"expected one occurrence in {theory_id}: {old!r}")
        translated = translated.replace(old, new, 1)
    return translated


def project_examples(before, after, published, edits, theory_id):
    try:
        projected = project_tabs(after)
        updated = [match for match in FENCE.finditer(projected) if match[1].strip() == "python"]
        single_markers = list(map(int, EXTRA_SINGLE.findall("\n".join(new for _, new in edits))))
        if single_markers:
            if len(set(single_markers)) != len(single_markers) or any(index >= len(updated) for index in single_markers):
                raise ValueError(f"invalid additional Python example in {theory_id}")
            if any(EXTRA_PAIR.search(new) for _, new in edits):
                raise ValueError(f"mixed Python marker formats in {theory_id}")
            for index in sorted(single_markers, reverse=True):
                match = updated[index]
                projected = projected[:match.start()] + projected[match.end():]
            translated = apply_edits(replace_python_examples(before, projected, published), edits, theory_id)
            return EXTRA_SINGLE.sub(lambda match: updated[int(match[1])][0], translated)
        markers = EXTRA_PAIR.findall("\n".join(new for _, new in edits))
        if not markers:
            return apply_edits(replace_python_examples(before, after, published), edits, theory_id)
        original_count = sum(match[1].strip() == "python" for match in FENCE.finditer(before))
        expected = list(range(original_count, len(updated) // 2))
        if len(updated) % 2 or sorted(map(int, markers)) != expected or not expected:
            raise ValueError(f"unaccounted additional Python examples in {theory_id}")
        truncated = projected[:updated[2 * original_count].start()]
        translated = replace_python_examples(before, truncated, published)
        translated = apply_edits(translated, edits, theory_id)

        def expand(match):
            pair_index = int(match[1])
            return "\n\n".join(
                f"**{label}**\n\n{updated[2 * pair_index + offset][0]}"
                for offset, label in enumerate(("PyTorch", "JAX"))
            )

        return EXTRA_PAIR.sub(expand, translated)
    except ValueError as error:
        raise ValueError(f"{theory_id}: {error}") from error


def candidate(entry, all_edits=None):
    record = packet(entry)
    published = published_input(entry).decode("utf-8")
    if entry["targetPath"] is None:
        return published, "archived-preserved"
    edits = (load_edits() if all_edits is None else all_edits).get(entry["theoryId"])
    if record["proseDiff"] and not edits:
        return None, "prose-review-required"
    before = source(BASE, entry["basePath"])
    after = source(TARGET, entry["targetPath"])
    translated = project_examples(before, after, published, edits or [], entry['theoryId'])
    translated = re.sub(r"^  path: .+$", f"  path: {entry['targetPath']}", translated, count=1, flags=re.M)
    translated = re.sub(r"^  revision: .+$", f"  revision: {TARGET}", translated, count=1, flags=re.M)
    translated = re.sub(r"^  sha256: .+$", f"  sha256: {record['targetSha256']}", translated, count=1, flags=re.M)
    translated = re.sub(r"^status: reviewed$", "status: draft", translated, count=1, flags=re.M)
    if '=== "Jacobi (Rust)"' in after:
        url = "https://github.com/HenryNdubuaku/intelligent-systems-compendium/blob/main/" + quote(entry["targetPath"], safe="/")
        translated += f"\n> 非 Python 实现不在本地学习路径中维护；可在[上游原文的 Jacobi（Rust）示例]({url})中追溯。\n"
    return translated, "prose-edited-review-required" if edits else "python-updated-prose-identical"


def packet(entry):
    before = source(BASE, entry["basePath"])
    after = source(TARGET, entry["targetPath"]) if entry["targetPath"] else ""
    return {
        **entry,
        "baseSha256": digest(before.encode()),
        "targetSha256": digest(after.encode()) if entry["targetPath"] else None,
        "proseDiff": "\n".join(difflib.unified_diff(prose(before), prose(after), n=2)),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--u1-packet", type=Path)
    args = parser.parse_args()
    output = args.output.resolve()
    if output.exists() or output.is_relative_to(ROOT) or ROOT.is_relative_to(output):
        raise ValueError("output must be a new isolated directory")
    output.mkdir(parents=True)
    all_edits = load_edits()
    records = []
    for entry in identities():
        record = packet(entry)
        records.append(record)
        folder = output / entry["theoryId"]
        folder.mkdir(parents=True)
        (folder / "base.md").write_text(source(BASE, entry["basePath"]))
        (folder / "published-zh.md").write_bytes(published_input(entry))
        if entry["targetPath"]:
            (folder / "target.md").write_text(source(TARGET, entry["targetPath"]))
        (folder / "prose.diff").write_text(record["proseDiff"])
        translated, state = candidate(entry, all_edits)
        record["state"] = state
        if translated is not None:
            (folder / "candidate-zh.md").write_text(translated)
            record["candidateSha256"] = digest(translated.encode())
    (output / "inventory.json").write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")
    inputs = [DIRECTORY / "translation-edits.json", *sorted((DIRECTORY / "translation-batches").glob("*.json")),
              *sorted(DIRECTORY.glob("*.py")), ROOT / "apps/local-learning/src/theory-structure.ts",
              ROOT / "docs/issue-40-upstream-impact.json"]
    production = {
        "base": BASE,
        "target": TARGET,
        "status": "draft-packets-not-semantic-acceptance",
        "inputs": {str(path.relative_to(ROOT)): digest(path.read_bytes()) for path in inputs},
        "inventorySha256": digest((output / "inventory.json").read_bytes()),
    }
    if args.u1_packet:
        import associations

        associations.write(output, args.u1_packet.resolve())
        production["associationsSha256"] = digest((output / "associations.json").read_bytes())
    (output / "production.json").write_text(json.dumps(production, ensure_ascii=False, indent=2) + "\n")
    if args.u1_packet:
        import acceptance

        (output / "acceptance.json").write_text(json.dumps(acceptance.template(output), ensure_ascii=False, indent=2) + "\n")
    print(f"Prepared {len(records)} frozen U3 packets in {output}")


if __name__ == "__main__":
    main()
