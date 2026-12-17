#!/usr/bin/env python3
"""Check all existing assessment inputs and report missing translations together."""

import json
from pathlib import Path

import prepare


def main():
    frozen = (prepare.ROOT / "docs/issue-40-upstream-impact.json").read_bytes()
    if prepare.digest(frozen) != prepare.FREEZE_SHA256:
        raise ValueError("U0 frozen manifest changed")
    manifest = json.loads(frozen)["repositories"][0]
    edits = prepare.load_assessment_edits()
    failures = []
    pending = []
    for row in manifest["registered_sources"]:
        if row["kind"] != "assessment" or row["target_state"] != "changed":
            continue
        lesson = "/".join(Path(row["path"]).parts[-3:-1])
        if lesson not in edits:
            pending.append(lesson)
            continue
        before = prepare.questions(prepare.source(manifest["repository"], manifest["base"], row["source_path"]))
        after = prepare.questions(prepare.source(manifest["repository"], manifest["target"], row["source_path"]))
        local = json.loads((prepare.ROOT / row["path"]).read_bytes())
        for old, new, item in zip(before, after, local["questions"]):
            for field in ("question", "options", "explanation"):
                if old.get(field) != new.get(field) and field not in edits[lesson].get(item["id"], {}):
                    failures.append({"lesson": lesson, "id": item["id"], "field": field, "target": new[field]})
        try:
            prepare.update_assessment(local, before, after, edits[lesson], lesson)
        except ValueError as error:
            if not any(failure["lesson"] == lesson for failure in failures):
                failures.append({"lesson": lesson, "error": str(error)})
    print(json.dumps({"inputLessons": len(edits), "pending": pending, "failures": failures}, ensure_ascii=False, indent=2))
    return bool(failures)


if __name__ == "__main__":
    raise SystemExit(main())
