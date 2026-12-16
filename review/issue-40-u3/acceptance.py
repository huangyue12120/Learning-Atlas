#!/usr/bin/env python3
"""Bind maintainer acceptance records to an isolated U3 packet."""

from __future__ import annotations

import argparse
from collections import Counter
from datetime import date
import json
from pathlib import Path
import re

import prepare


THEORY_BINDINGS = ("theoryId", "baseSha256", "targetSha256", "candidateSha256")
ASSOCIATION_BINDINGS = ("path", "candidateSha256", "practiceTranslationSha256", "u1InventorySha256")
TARGET_CHECKS = ("semantics", "structure", "formulas", "python", "visuals", "links")
ARCHIVE_CHECKS = ("historicalBytes", "compatibility", "unavailableState")
ASSOCIATION_CHECKS = ("practiceEvidence", "theoryEvidence", "anchors", "cardSemantics")


def read_json(path):
    return json.loads(path.read_text(), object_pairs_hook=prepare.unique_object)


def pending_record(bindings, checks):
    return {
        **bindings, "decision": "pending", "reviewer": None, "reviewedOn": None,
        "checks": {name: {"status": "pending", "evidence": ""} for name in checks},
    }


def template(output):
    theories = read_json(output / "inventory.json")
    associations = read_json(output / "associations.json")
    return {
        "schemaVersion": 1,
        "packet": {
            "base": prepare.BASE, "target": prepare.TARGET,
            **{name + "Sha256": prepare.digest((output / (name + ".json")).read_bytes())
               for name in ("inventory", "associations", "production")},
        },
        "theories": [
            pending_record({name: record[name] for name in THEORY_BINDINGS},
                           TARGET_CHECKS if record["targetPath"] else ARCHIVE_CHECKS)
            for record in theories
        ],
        "associations": [
            pending_record({
                **{name: record[name] for name in ASSOCIATION_BINDINGS},
                "practiceSha256": record["practice"]["sha256"],
                "theorySha256": record["theory"]["sha256"],
            }, ASSOCIATION_CHECKS)
            for record in associations
        ],
    }


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def index_records(records, key, expected, label, errors):
    if not isinstance(records, list) or any(not isinstance(record, dict) for record in records):
        errors.append(f"{label}: expected a list of review records")
        return {}
    identities = [record.get(key) for record in records]
    if any(not isinstance(identity, str) for identity in identities):
        errors.append(f"{label}: invalid {key}")
        return {}
    if Counter(identities) != Counter(record[key] for record in expected):
        errors.append(f"{label}: review identities must match the packet exactly once")
    return {record[key]: record for record in records}


def validate_review(record, expected, decisions, optional_checks, label, errors):
    for name, value in expected.items():
        if name != "checks" and name not in {"decision", "reviewer", "reviewedOn"}:
            if type(record.get(name)) is not type(value) or record.get(name) != value:
                errors.append(f"{label}: stale or missing {name}")
    if not isinstance(record.get("decision"), str) or record["decision"] not in decisions:
        errors.append(f"{label}: expected decision {' or '.join(sorted(decisions))}")
    if not nonempty(record.get("reviewer")):
        errors.append(f"{label}: maintainer reviewer is required")
    try:
        reviewed_on = date.fromisoformat(record.get("reviewedOn", ""))
        if reviewed_on.isoformat() != record["reviewedOn"] or reviewed_on > date.today():
            raise ValueError
    except (TypeError, ValueError):
        errors.append(f"{label}: reviewedOn must be a completed review date (YYYY-MM-DD)")
    checks = record.get("checks")
    if not isinstance(checks, dict) or set(checks) != set(expected["checks"]):
        errors.append(f"{label}: review checks must match the required checks exactly")
        return
    for name, check in checks.items():
        allowed = {"verified", "not-applicable"} if name in optional_checks else {"verified"}
        if (not isinstance(check, dict) or not isinstance(check.get("status"), str)
                or check["status"] not in allowed or not nonempty(check.get("evidence"))):
            errors.append(f"{label}/{name}: evidence and {' or '.join(sorted(allowed))} status are required")


def optional_theory_checks(output, record):
    if record["targetPath"] is None:
        return set()
    folder = output / record["theoryId"]
    document = (folder / "target.md").read_text() + "\n" + (folder / "candidate-zh.md").read_text()
    prose = prepare.FENCE.sub("", document)
    optional = set()
    if not any(match[1].strip() == "python" for match in prepare.FENCE.finditer(prepare.project_tabs(document))):
        optional.add("python")
    math_fences = any(match[1].strip() in {"math", "latex"} for match in prepare.FENCE.finditer(document))
    if not math_fences and not re.search(r"\$|\\\[|\\\(", prose):
        optional.add("formulas")
    if not re.search(r"!\[|<img\b|<svg\b|```\s*mermaid\b", document, re.I):
        optional.add("visuals")
    if not re.search(r"!?\[[^\]]*\]\(|https?://|<a\b", document):
        optional.add("links")
    return optional


def check(output, path):
    errors = []
    try:
        actual = read_json(path)
        expected = template(output)
        theories = read_json(output / "inventory.json")
        associations = read_json(output / "associations.json")
    except (OSError, ValueError, KeyError, TypeError) as error:
        return {"theories": 0, "associations": 0, "errors": [f"acceptance inputs unavailable or invalid: {error}"]}
    if not isinstance(actual, dict):
        return {"theories": 0, "associations": 0, "errors": ["acceptance must be a JSON object"]}
    if type(actual.get("schemaVersion")) is not int or actual["schemaVersion"] != 1:
        errors.append("acceptance schemaVersion must be 1")
    if actual.get("packet") != expected["packet"]:
        errors.append("acceptance packet revisions or fingerprints differ")
    reviewed_theories = index_records(actual.get("theories"), "theoryId", expected["theories"], "theories", errors)
    reviewed_associations = index_records(actual.get("associations"), "path", expected["associations"], "associations", errors)
    for original, binding in zip(theories, expected["theories"]):
        identity = original["theoryId"]
        if identity in reviewed_theories:
            validate_review(reviewed_theories[identity], binding,
                            {"accept-target" if original["targetPath"] else "preserve-archive"},
                            optional_theory_checks(output, original), identity, errors)
    for original, binding in zip(associations, expected["associations"]):
        identity = original["path"]
        if identity in reviewed_associations:
            decisions = {"exclude-from-u5"} if original["blockers"] else {"accept-for-u5", "exclude-from-u5"}
            validate_review(reviewed_associations[identity], binding, decisions, set(), identity, errors)
    return {"theories": len(reviewed_theories), "associations": len(reviewed_associations), "errors": errors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("packet", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    document = template(args.packet.resolve())
    with args.output.open("x") as destination:
        destination.write(json.dumps(document, ensure_ascii=False, indent=2) + "\n")
    print(f"Prepared pending acceptance records in {args.output}")


if __name__ == "__main__":
    main()
