#!/usr/bin/env python3
"""Validate isolated U3 packets against frozen sources, not the published tree."""

from __future__ import annotations

import argparse
import ast
from collections import Counter
import json
from pathlib import Path
import re
import sys

import prepare


sys.path.insert(0, str(prepare.ROOT / "scripts"))
import check_translation_correspondence as correspondence


PSEUDOCODE = {
    ("chapter 19 - CUDA and GPU programming/03. triton, TPUs and pallax.md", 2):
        "27aa20b25ddcf9e427364784be6e53d532887d38633b2e91a0f526839daddaf8",
}
PSEUDOCODE_NOTICE = "编者注：下列自动调优片段是上游占位伪代码，签名与函数体中的 `...` 需要补齐，不能直接执行。"


def field(document, name):
    matches = re.findall(rf"^\s*{re.escape(name)}: (.+)$", document, re.M)
    if len(matches) != 1:
        raise ValueError(f"expected exactly one metadata field: {name}")
    return matches[0]


def validate_candidate(record, document, upstream):
    errors = []
    for name, expected in {
        "kind": "theory-translation",
        "repository": "maths-cs-ai-compendium",
        "path": record["targetPath"],
        "branch": "main",
        "revision": prepare.TARGET,
        "sha256": prepare.digest(upstream.encode()),
        "status": "draft",
    }.items():
        try:
            if field(document, name) != expected:
                errors.append(f"incorrect {name}")
        except ValueError as error:
            errors.append(str(error))
    if "<!-- u3:" in document:
        errors.append("unexpanded U3 production marker")
    projected = prepare.project_tabs(upstream)
    structural_document = correspondence.OMITTED_NON_PYTHON.sub(
        lambda match: f"```{match[1]}\n```" if match[1] != "python" else match[0],
        document,
    )
    errors.extend(correspondence.differences(
        correspondence.structure(projected),
        correspondence.structure(structural_document),
        structural_document,
    ))
    source_python = [match[2] for match in prepare.FENCE.finditer(projected) if match[1].strip() == "python"]
    translated_python = [match[2] for match in prepare.FENCE.finditer(document) if match[1].strip() == "python"]
    if source_python != translated_python:
        errors.append("Python examples differ from frozen target or are reordered")
    for index, program in enumerate(translated_python):
        if PSEUDOCODE.get((record["targetPath"], index)) == prepare.digest(program.encode()):
            if PSEUDOCODE_NOTICE not in document:
                errors.append(f"Python example {index + 1} requires the explicit upstream pseudocode notice")
            continue
        try:
            ast.parse(program)
        except SyntaxError as error:
            errors.append(f"Python example {index + 1} syntax: {error}")
    return errors


def check(output):
    records = json.loads((output / "inventory.json").read_text(), object_pairs_hook=prepare.unique_object)
    production = json.loads((output / "production.json").read_text(), object_pairs_hook=prepare.unique_object)
    expected = {entry["theoryId"]: entry for entry in prepare.identities()}
    if len(records) != 104 or Counter(record["theoryId"] for record in records) != Counter(expected.keys()):
        raise ValueError("inventory must cover exactly 104 unique U2 base identities")
    errors = []
    expected_inputs = [prepare.DIRECTORY / "translation-edits.json",
                       *sorted((prepare.DIRECTORY / "translation-batches").glob("*.json")),
                       *sorted(prepare.DIRECTORY.glob("*.py")),
                       prepare.ROOT / "apps/local-learning/src/theory-structure.ts",
                       prepare.ROOT / "docs/issue-40-upstream-impact.json"]
    if production.get("inputs") != {str(path.relative_to(prepare.ROOT)): prepare.digest(path.read_bytes())
                                    for path in expected_inputs}:
        errors.append("production input fingerprints differ")
    if production.get("base") != prepare.BASE or production.get("target") != prepare.TARGET:
        errors.append("production revisions differ")
    if production.get("status") != "draft-packets-not-semantic-acceptance":
        errors.append("production packet cannot claim semantic acceptance")
    if production.get("inventorySha256") != prepare.digest((output / "inventory.json").read_bytes()):
        errors.append("production inventory fingerprint differs")
    association_path = output / "associations.json"
    if association_path.exists() and production.get("associationsSha256") != prepare.digest(association_path.read_bytes()):
        errors.append("production associations fingerprint differs")
    states = Counter()
    candidates = 0
    all_edits = prepare.load_edits()
    for record in records:
        theory_id = record["theoryId"]
        identity = expected[theory_id]
        folder = output / theory_id
        states[record["state"]] += 1
        for name, value in identity.items():
            if record.get(name) != value:
                errors.append(f"{theory_id}: identity mismatch: {name}")
        base = prepare.source(prepare.BASE, identity["basePath"])
        published = (prepare.ROOT / "content/translations/theory" / identity["translationPath"]).read_bytes()
        if (folder / "base.md").read_bytes() != base.encode() or record["baseSha256"] != prepare.digest(base.encode()):
            errors.append(f"{theory_id}: frozen base mismatch")
        if (folder / "published-zh.md").read_bytes() != published:
            errors.append(f"{theory_id}: published input mismatch")
        path = folder / "candidate-zh.md"
        if identity["targetPath"] is None:
            if record["state"] != "archived-preserved" or record["targetSha256"] is not None:
                errors.append(f"{theory_id}: archived identity cannot inherit target metadata")
            if not path.exists() or path.read_bytes() != published:
                errors.append(f"{theory_id}: archive must preserve published bytes")
        else:
            upstream = prepare.source(prepare.TARGET, identity["targetPath"])
            if (folder / "target.md").read_bytes() != upstream.encode() or record["targetSha256"] != prepare.digest(upstream.encode()):
                errors.append(f"{theory_id}: frozen target mismatch")
            if record["state"] == "prose-review-required":
                if path.exists() or "candidateSha256" in record:
                    errors.append(f"{theory_id}: incomplete prose cannot claim a candidate")
            elif record["state"] in {"prose-edited-review-required", "python-updated-prose-identical"}:
                candidates += 1
                if not path.exists():
                    errors.append(f"{theory_id}: candidate missing")
                else:
                    errors.extend(f"{theory_id}: {error}" for error in validate_candidate(record, path.read_text(), upstream))
            else:
                errors.append(f"{theory_id}: unknown review state")
        if path.exists() and record.get("candidateSha256") != prepare.digest(path.read_bytes()):
            errors.append(f"{theory_id}: candidate digest mismatch")
        regenerated, state = prepare.candidate(identity, all_edits)
        if state != record["state"] or (regenerated is not None and (
                not path.exists() or path.read_bytes() != regenerated.encode())):
            errors.append(f"{theory_id}: candidate differs from the versioned production recipe")
    return {"entries": len(records), "targetCandidates": candidates, "states": dict(states), "errors": errors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--require-complete", action="store_true")
    parser.add_argument("--u1-packet", type=Path)
    parser.add_argument("--acceptance", type=Path)
    args = parser.parse_args()
    if args.acceptance and not args.require_complete:
        parser.error("--acceptance requires --require-complete")
    result = check(args.output.resolve())
    if args.u1_packet:
        import associations

        result["associations"] = associations.check(args.output.resolve(), args.u1_packet.resolve())
        result["errors"].extend(result["associations"]["errors"])
    if args.require_complete:
        import acceptance

        if not args.u1_packet:
            result["errors"].append("U3 completion requires --u1-packet for two-source association validation")
        acceptance_path = args.acceptance or args.output / "acceptance.json"
        result["acceptance"] = acceptance.check(args.output.resolve(), acceptance_path.resolve())
        result["errors"].extend(result["acceptance"]["errors"])
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return bool(result["errors"])


if __name__ == "__main__":
    sys.exit(main())
