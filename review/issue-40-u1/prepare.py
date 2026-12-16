#!/usr/bin/env python3
"""Build an isolated, partial U1 review package without changing published content."""

from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


DIRECTORY = Path(__file__).resolve().parent
ROOT = DIRECTORY.parents[1]
FREEZE_SHA256 = "5c9c9c257f3e17a95646294495c576b3478501f1097aeb83abe30250f4570532"


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key: {key}")
        result[key] = value
    return result


def load(name):
    return json.loads((DIRECTORY / name).read_text(encoding="utf-8"), object_pairs_hook=unique_object)


def assessment_inputs():
    return ["assessment-edits.json"] + [
        str(path.relative_to(DIRECTORY))
        for path in sorted((DIRECTORY / "assessment-batches").glob("*.json"))
    ]


def load_assessment_edits():
    combined = {}
    for name in assessment_inputs():
        batch = load(name)
        overlap = combined.keys() & batch.keys()
        if overlap:
            raise ValueError(f"duplicate assessment lessons in {name}: {sorted(overlap)}")
        combined.update(batch)
    return combined


def source(repository, revision, path):
    return subprocess.check_output(
        ["git", "--no-lazy-fetch", "-C", str(ROOT / repository), "show", f"{revision}:{path}"],
        env={**os.environ, "GIT_NO_LAZY_FETCH": "1"},
    )


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"expected exactly one occurrence: {old!r}")
    return text.replace(old, new)


def apply_edits(text, pairs):
    for old, new in pairs:
        text = replace_once(text, old, new)
    return text


def refresh_block(text, label, record, revision):
    match = re.search(rf"^{label}:\n([\s\S]*?)(?=^[a-z][a-z-]*:|\Z)", text, re.MULTILINE)
    if match is None:
        raise ValueError(f"missing source block: {label}")
    block = match[0]
    updated = replace_once(block, f"  revision: {record['revision']}\n", f"  revision: {revision}\n")
    updated = replace_once(updated, f"  sha256: {record['sha256']}\n", f"  sha256: {record['target_sha256']}\n")
    return text[:match.start()] + updated + text[match.end():]


def questions(raw):
    data = json.loads(raw)
    return data["questions"] if isinstance(data, dict) else data


def module(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / f"{name}.py")
    loaded = importlib.util.module_from_spec(spec)
    sys.modules[name] = loaded
    spec.loader.exec_module(loaded)
    return loaded


def update_assessment(local, old, new, edits, lesson):
    items = local["questions"]
    if len(old) != len(new) or len(new) != len(items):
        raise ValueError(f"question count changed: {lesson}")
    ids = [item["id"] for item in items]
    if len(set(ids)) != len(ids) or set(edits) - set(ids):
        raise ValueError(f"duplicate or unknown question ids: {lesson}")
    review = []
    for before, after, item in zip(old, new, items):
        replacement = edits.get(item["id"], {})
        if set(replacement) - {"question", "options", "explanation"}:
            raise ValueError(f"unsupported assessment edit: {lesson} {item['id']}")
        if item["stage"] != before["stage"] or item["correct"] != before["correct"]:
            raise ValueError(f"published question differs from base: {lesson} {item['id']}")
        if before["stage"] != after["stage"]:
            raise ValueError(f"stage changed; separate review required: {lesson} {item['id']}")
        for field in ("question", "options", "explanation"):
            if before.get(field) != after.get(field) and field not in replacement:
                raise ValueError(f"missing {field} translation: {lesson} {item['id']}")
        options = replacement.get("options", item["options"])
        if not isinstance(options, list) or len(options) != len(after["options"]):
            raise ValueError(f"option count mismatch: {lesson} {item['id']}")
        if any(not isinstance(option, str) or not option.strip() for option in options):
            raise ValueError(f"invalid option translation: {lesson} {item['id']}")
        if type(after["correct"]) is not int or not 0 <= after["correct"] < len(options):
            raise ValueError(f"invalid target correct index: {lesson} {item['id']}")
        if before["correct"] != after["correct"] and options == item["options"]:
            raise ValueError(f"changed correct index retains published option order: {lesson} {item['id']}")
        review.append({"id": item["id"], "baseCorrect": before["correct"],
                       "targetCorrect": after["correct"],
                       "changedFields": sorted(key for key in before.keys() | after.keys()
                                               if before.get(key) != after.get(key)),
                       "translatedFields": sorted(replacement)})
    for after, item in zip(new, items):
        item.update(edits.get(item["id"], {}))
        item["correct"] = after["correct"]
    return review


def isolated_output(destination):
    return (not destination.exists() and not ROOT.is_relative_to(destination)
            and (not destination.is_relative_to(ROOT) or destination.is_relative_to(DIRECTORY)))


def update_evidence(mapping, translation, assessment, review, headings, normalize, lesson):
    inputs = {
        "mappingSha256": digest(mapping),
        "translationSha256": digest(translation),
        "assessmentSha256": digest(assessment),
    }
    if "inputSha256" in review:
        matches = review["inputSha256"] == digest(b"\0".join((mapping, translation, assessment)))
    else:
        matches = all(review.get(key) == value for key, value in inputs.items())
    if not matches:
        raise ValueError(f"evidence review fingerprints differ: {lesson}")
    data = json.loads(mapping, object_pairs_hook=unique_object)
    if data["lessonId"] != f"practice/{lesson}":
        raise ValueError(f"evidence lessonId differs: {lesson}")
    ids = {question["id"] for question in questions(assessment)}
    link_ids = [link["id"] for link in data["links"]]
    if len(link_ids) != len(set(link_ids)) or set(link_ids) != set(review["links"]):
        raise ValueError(f"evidence review requires every existing link: {lesson}")
    for link in data["links"]:
        edit = review["links"][link["id"]]
        if set(edit) - {"headingId", "quote", "reviewNote"}:
            raise ValueError(f"unsupported evidence edit: {lesson} {link['id']}")
        if not isinstance(edit.get("reviewNote"), str) or not edit["reviewNote"].strip():
            raise ValueError(f"missing evidence review note: {lesson} {link['id']}")
        link.update(edit)
        heading = headings.get(link["headingId"])
        if (link["id"] not in ids or link["status"] != "reviewed" or heading is None
                or len(link["quote"]) < 8 or normalize(link["quote"]) not in normalize(heading["source"])):
            raise ValueError(f"invalid evidence anchor or quote: {lesson} {link['id']}")
    data.update(translationSha256=inputs["translationSha256"], assessmentSha256=inputs["assessmentSha256"],
                reviewedBy="Codex 逐题核对候选测验与正文证据", reviewedAt=review["reviewedAt"])
    return data


def review_card(document, review, source_reader=source):
    if review.get("candidateSha256") != digest(document):
        raise ValueError("card review candidate fingerprint differs")
    if not isinstance(review.get("reviewNote"), str) or not review["reviewNote"].strip():
        raise ValueError("card review requires a semantic note")
    text = document.decode("utf-8")
    if not re.search(r"^status: draft$", text, re.MULTILINE):
        raise ValueError("card review must preserve draft status")
    for label in ("practice", "theory"):
        block = re.search(rf"^{label}:\n([\s\S]*?)(?=^[a-z][a-z-]*:|\Z)", text, re.MULTILINE)
        if block is None:
            raise ValueError(f"card review missing {label} source")
        fields = dict(re.findall(r"^  (repository|path|revision|sha256): (.+)$", block[1], re.MULTILINE))
        raw = source_reader(fields["repository"], fields["revision"], fields["path"])
        if digest(raw) != fields["sha256"]:
            raise ValueError(f"card review {label} source fingerprint differs")
        heading = re.search(r"^    heading: (.+)$", block[1], re.MULTILINE)
        if heading is None:
            raise ValueError(f"card review missing {label} heading")
        title = heading[1]
        if title.startswith('"'):
            title = json.loads(title)
        headings = re.findall(r"^#{1,6}\s+(.+?)\s*$", raw.decode("utf-8"), re.MULTILINE)
        if headings.count(title) != 1:
            raise ValueError(f"card review {label} heading must exist exactly once")


def prepare(destination):
    freeze = (ROOT / "docs/issue-40-upstream-impact.json").read_bytes()
    if digest(freeze) != FREEZE_SHA256:
        raise ValueError("U0 frozen manifest changed")
    manifest = json.loads(freeze)["repositories"][0]
    repository, base, target = (manifest[key] for key in ("repository", "base", "target"))
    records = [row for row in manifest["registered_sources"] if row["target_state"] == "changed"]
    translation_edits = load("translation-edits.json")
    evidence_translation_edits = load("evidence-translation-edits.json")
    evidence_edits = load("evidence-edits.json")
    evidence_batch = load("evidence-batch.json")
    if evidence_edits.keys() & evidence_batch.keys():
        raise ValueError("duplicate evidence lessons across review inputs")
    evidence_edits.update(evidence_batch)
    for path in sorted((DIRECTORY / "evidence-batches").glob("*.json")):
        batch = load(str(path.relative_to(DIRECTORY)))
        if evidence_edits.keys() & batch.keys():
            raise ValueError("duplicate evidence lessons across review batches")
        evidence_edits.update(batch)
    assessment_edits = load_assessment_edits()
    card_edits = load("card-edits.json")
    card_reviews = load("card-reviews.json")
    structural = module("check_translation_correspondence")
    assessment_check = module("check_assessment_correspondence")
    evidence = module("assessment_review")
    cards = module("check_theory_cards")
    changes = []
    failures = []
    source_bytes = {}
    queue = []
    totals = {"changedQuestions": 0, "changedCorrectIndices": 0, "changedExplanations": 0}
    changed_fields = set()
    reviewed_assessments = set()
    assessment_reviews = []

    def stage(relative, text, kind, state):
        output = destination / relative
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(text, encoding="utf-8")
        changes.append({"path": relative, "kind": kind, "status": state,
                        "base_artifact_sha256": digest((ROOT / relative).read_bytes()),
                        "candidate_sha256": digest(output.read_bytes())})
        return output

    for row in records:
        original = (ROOT / row["path"]).read_bytes()
        if digest(original) != row["artifact_sha256"]:
            raise ValueError(f"published artifact differs from U0: {row['path']}")
        raw = source_bytes.setdefault(row["source_path"], source(repository, target, row["source_path"]))
        if digest(raw) != row["target_sha256"]:
            raise ValueError(f"target source mismatch: {row['source_path']}")
        text = original.decode("utf-8")
        if row["kind"] == "practice translation":
            lesson = "/".join(Path(row["path"]).parts[-3:-1])
            text = apply_edits(text, translation_edits[lesson])
            text = refresh_block(text, "source", row, target)
            errors = structural.differences(structural.structure(raw.decode()), structural.structure(text), text)
            failures.extend(f"{row['path']}: {error}" for error in errors)
            stage(row["path"], text, row["kind"], "agent-delta-reviewed")
        elif row["kind"] == "assessment":
            old = questions(source(repository, base, row["source_path"]))
            new = questions(raw)
            local = json.loads(text)
            if len(old) != len(new) or len(new) != len(local["questions"]):
                raise ValueError(f"question count changed: {row['path']}")
            counts = {"changedQuestions": 0, "changedCorrectIndices": 0, "changedExplanations": 0}
            for before, after in zip(old, new):
                changed_fields.update(key for key in before.keys() | after.keys() if before.get(key) != after.get(key))
                counts["changedQuestions"] += before != after
                counts["changedCorrectIndices"] += before["correct"] != after["correct"]
                counts["changedExplanations"] += before.get("explanation") != after.get("explanation")
            for key in totals:
                totals[key] += counts[key]
            lesson = "/".join(Path(row["path"]).parts[-3:-1])
            done = lesson in assessment_edits
            queue.append({"path": row["path"], "source_path": row["source_path"],
                          "base_sha256": row["base_sha256"], "target_sha256": row["target_sha256"],
                          "status": "agent-delta-reviewed" if done else "pending-semantic-review", **counts})
            if not done:
                continue
            review = update_assessment(local, old, new, assessment_edits[lesson], lesson)
            reviewed_assessments.add(lesson)
            assessment_reviews.append({"path": row["path"], "questions": review})
            local["source"].update(revision=target, sha256=row["target_sha256"])
            stage(row["path"], json.dumps(local, ensure_ascii=False, indent=2) + "\n", row["kind"], "agent-delta-reviewed")
        else:
            relative = str(Path(row["path"]).relative_to("content/theory-links"))
            text = apply_edits(text, card_edits.get(relative, []))
            text = refresh_block(text, "practice", row, target)
            text = replace_once(text, "status: approved\n", "status: draft\n")
            stage(row["path"], text, row["kind"], "pending-human-two-source-review")

    if set(assessment_edits) != reviewed_assessments:
        raise ValueError(f"assessment edits outside frozen queue: {sorted(set(assessment_edits) - reviewed_assessments)}")

    for lesson in (
        "14-agent-engineering/01-the-agent-loop", "15-autonomous-systems/22-cais-caisi-societal-risk",
        "18-ethics-safety-alignment/18-frontier-safety-frameworks-rsp-pf-fsf",
        "18-ethics-safety-alignment/28-alignment-research-ecosystem",
    ):
        relative = f"content/workspace-templates/{lesson}/EXERCISES.md"
        text = (ROOT / relative).read_text(encoding="utf-8")
        if lesson.startswith("14-"):
            text = replace_once(text, "python3 code/main.py", "python3 main.py\npython3 -m unittest discover -s tests -v")
            text += "\n## 计算器边界\n\n目标快照改用 AST 白名单计算，不再调用 eval。仅接受数字、加减乘除、括号和一元负号；拒绝幂运算、名称与函数调用。表达式长度最多 100 字符，各步结果绝对值不超过 1e12。验证除零、语法错误和越界输入都返回可观察的错误，再确认示例智能体仍得到 138.0。\n\n以上命令在阅读器创建的私人工作区根目录执行；嵌套 tests/ 会随 code/ 递归复制。旧工作区不会覆盖已存在的 main.py 或测试，建议另建学习数据目录验证新版实现，勿删除学习者修改。\n"
        else:
            text = text.replace("python3 code/main.py", "python3 main.py")
            text = text.replace("CAIS、CAISI", "CAIS、CAISSI（原 CAISI）")
            text += "\n以上命令在阅读器创建的私人工作区根目录执行。目标快照将美国政府中心名称更新为 CAISSI（原 CAISI）；不要混同于非营利组织 CAIS。已有工作区文件不会自动覆盖；请在新学习数据目录中验证更新。\n"
        stage(relative, text, "workspace guide", "agent-delta-reviewed")

    cards.ROOT = destination
    cards.THEORY_LINKS = destination / "content/theory-links"
    reviewed_cards = set()
    for row in changes:
        candidate = destination / row["path"]
        if row["kind"] == "theory link / practice":
            text = candidate.read_text(encoding="utf-8")
            errors = cards.validate(candidate) + cards.validate_practice_anchor(candidate, text, True)
            failures.extend(f"{row['path']}: {error}" for error in errors)
            relative = str(Path(row["path"]).relative_to("content/theory-links"))
            if relative in card_reviews:
                review_card(candidate.read_bytes(), card_reviews[relative])
                reviewed_cards.add(relative)
    if set(card_reviews) != reviewed_cards:
        raise ValueError("card reviews outside frozen queue")

    if set(evidence_translation_edits) - evidence_edits.keys():
        raise ValueError("supplemental translations require a completed evidence review")
    for lesson, pairs in evidence_translation_edits.items():
        relative = f"content/translations/practice/{lesson}/zh.md"
        if (destination / relative).exists():
            raise ValueError(f"put frozen translation changes in translation-edits.json: {lesson}")
        original = (ROOT / relative).read_text(encoding="utf-8")
        text = apply_edits(original, pairs)
        errors = structural.differences(structural.structure(original), structural.structure(text), text)
        failures.extend(f"{relative}: {error}" for error in errors)
        stage(relative, text, "evidence translation supplement", "agent-evidence-reviewed")

    evidence_queue = []
    reviewed_evidence = set()
    affected_lessons = sorted({"/".join(Path(row["path"]).parts[-3:-1]) for row in records
                               if row["kind"] in {"practice translation", "assessment"}})
    for lesson in affected_lessons:
        mapping = ROOT / f"content/assessment-links/practice/{lesson}/links.json"
        if not mapping.is_file():
            continue
        translation = f"content/translations/practice/{lesson}/zh.md"
        assessment = f"content/assessments/practice/{lesson}/zh.json"
        candidate_translation = destination / translation
        candidate_assessment = destination / assessment
        translation_bytes = (candidate_translation if candidate_translation.is_file() else ROOT / translation).read_bytes()
        parts = {part["headingId"]: part for part in evidence.sections(structural.body(translation_bytes.decode("utf-8")))}
        raw_mapping = mapping.read_bytes()
        data = json.loads(raw_mapping)
        status = "pending-fingerprint-and-semantic-review"
        relative = str(mapping.relative_to(ROOT))
        if lesson in evidence_edits:
            if any(row["path"] == assessment and row["status"] == "pending-semantic-review" for row in queue):
                raise ValueError(f"evidence review requires a completed assessment review: {lesson}")
            assessment_bytes = (candidate_assessment if candidate_assessment.is_file() else ROOT / assessment).read_bytes()
            data = update_evidence(raw_mapping, translation_bytes, assessment_bytes, evidence_edits[lesson],
                                   parts, evidence.plain, lesson)
            status = "agent-evidence-reviewed"
            stage(relative, json.dumps(data, ensure_ascii=False, indent=2) + "\n", "assessment evidence", status)
            reviewed_evidence.add(lesson)
        missing = [link["id"] for link in data["links"] if link["headingId"] not in parts
                   or evidence.plain(link["quote"]) not in evidence.plain(parts[link["headingId"]]["source"])]
        evidence_queue.append({"path": relative,
                               "status": status, "artifact_sha256": digest(raw_mapping),
                               "translationCandidate": candidate_translation.is_file(),
                               "assessmentCandidate": candidate_assessment.is_file(),
                               "reviewedLinkCount": sum(link.get("status") == "reviewed" for link in data["links"]),
                               "missingQuotes": missing})
    if set(evidence_edits) != reviewed_evidence:
        raise ValueError(f"evidence edits outside frozen queue: {sorted(set(evidence_edits) - reviewed_evidence)}")

    with tempfile.TemporaryDirectory(prefix="atlas-u1-quiz-") as temporary:
        upstream = Path(temporary)
        for relative, raw in source_bytes.items():
            output = upstream / relative
            output.parent.mkdir(parents=True, exist_ok=True)
            output.write_bytes(raw)
        assessment_check.UPSTREAM_REPOSITORIES[repository] = upstream
        for row in changes:
            if row["kind"] == "assessment":
                errors, warnings = assessment_check.check(destination / row["path"])
                failures.extend(f"{row['path']}: {error}" for error in errors)
                row["correspondenceWarnings"] = warnings

    result = {"frozenManifestSha256": FREEZE_SHA256, "repository": repository, "base": base, "target": target,
              "reviewedBy": "Codex delta review; not external human approval", "reviewedOn": "2026-12-13",
              "status": "partial-review-only-not-publishable", "questionChanges": totals, "changedQuestionFields": sorted(changed_fields),
              "reviewInputs": {name: digest((DIRECTORY / name).read_bytes()) for name in
                               ["prepare.py", "translation-edits.json", "card-edits.json",
                                "card-reviews.json", "evidence-translation-edits.json", "evidence-edits.json", "evidence-batch.json", *assessment_inputs(),
                                *[str(path.relative_to(DIRECTORY)) for path in sorted((DIRECTORY / "evidence-batches").glob("*.json"))]]},
              "artifacts": changes, "assessmentQueue": queue, "assessmentReviews": assessment_reviews,
              "evidenceQueue": evidence_queue, "validationFailures": failures}
    result["cardReviews"] = [{"path": relative, "status": "agent-two-source-reviewed-pending-human-approval",
                              **card_reviews[relative]} for relative in sorted(reviewed_cards)]
    (destination / "inventory.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"artifacts": len(changes), "assessmentsReviewed": len(assessment_edits), "assessmentsPending": len(queue) - len(assessment_edits), "failures": failures}, ensure_ascii=False))
    if failures:
        raise ValueError("review candidate failed structural checks")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="new isolated directory; never the published content tree")
    args = parser.parse_args()
    destination = args.output.resolve()
    if not isolated_output(destination):
        parser.error("output must be a new isolated directory")
    destination.mkdir(parents=True)
    prepare(destination)


if __name__ == "__main__":
    main()
