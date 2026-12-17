"""Prepare association evidence; source and anchor checks do not grant approval."""

from __future__ import annotations

from collections import Counter
from functools import lru_cache
import json
from pathlib import Path
import re
import subprocess
import unicodedata

import prepare


PRACTICE_BASE = "a509402c0b5455d11ddc2b5fa83cc8c0d2e0692b"
PRACTICE_TARGET = "765c686696f161b328a846a91bceab24e84211d6"
EXCLUSIONS = {
    "11-llm-engineering/16-langgraph-state-machines/state-machine-orchestration.yaml":
        "u2-no-suitable-target-do-not-publish",
    "14-agent-engineering/13-langgraph-stateful-graphs/state-graph-orchestration.yaml":
        "u2-no-suitable-target-do-not-publish",
    "11-llm-engineering/17-agent-framework-tradeoffs/orchestration-abstraction.yaml":
        "u3-agent-framework-theory-mismatch-do-not-publish",
}
THEORY_ANCHOR_EDITS = {
    "10-llms-from-scratch/20-deepseek-v3-walkthrough/mla-moe-architecture.yaml": (
        "Multi-head Latent Attention (MLA)", "multi-head-latent-attention-mla",
        "Multi-Head Latent Attention (MLA)", "multi-head-latent-attention-mla",
    ),
    "17-infrastructure-and-production/17-disaggregated-prefill-decode/prefill-decode-pool-separation.yaml": (
        "Disaggregated Serving", "disaggregated-serving",
        "Disaggregated Prefill and Decode Serving", "disaggregated-prefill-and-decode-serving",
    ),
}
PRACTICE_ANCHOR_SELECTIONS = {
    "02-ml-fundamentals/15-time-series/sequential-dependence.yaml": {
        "sourceSha256": "283264485d86ce061f74965f9afca110d52ea2b455e8a32302869cc21319f6e3",
        "translationSha256": "cad7080679ad0a3d09781236ecbc20df9cbe5a45b11f028500df651709e0f236",
        "headingPath": ["Time Series Fundamentals", "The Concept", "Autocorrelation"],
        "slug": "autocorrelation",
        "translatedHeading": "### 自相关 <!-- learning-atlas: autocorrelation -->",
        "rationale": "卡片解释序列依赖与滞后副本的相关，落在概念部分的 ACF 定义；不是 Build It 下的实现。中文稳定标记也位于概念部分。此结论仅选择落点，不批准整卡。",
    },
}


@lru_cache(maxsize=None)
def source(repository, revision, path):
    return subprocess.check_output([
        "git", "--no-lazy-fetch", "-C", str(prepare.ROOT / repository),
        "show", f"{revision}:{path}",
    ]).decode("utf-8")


def block(document, label):
    matches = list(re.finditer(rf"^{label}:\n([\s\S]*?)(?=^[a-z][a-z_-]*:|\Z)", document, re.M))
    if len(matches) != 1:
        raise ValueError(f"expected one {label} block")
    return matches[0]


def scalar(document, name, indent=2):
    matches = re.findall(rf"^{' ' * indent}{name}: (.+)$", document, re.M)
    if len(matches) != 1:
        raise ValueError(f"expected one {name} field")
    value = matches[0]
    return json.loads(value) if value.startswith('"') else value


def source_fields(document, label):
    section = block(document, label)[1]
    return {name: scalar(section, name) for name in ("repository", "path", "revision", "sha256")}


def refresh(document, label, path, revision, fingerprint):
    section = block(document, label)
    updated = section[0]
    for name, value in {"path": path, "revision": revision, "sha256": fingerprint}.items():
        pattern = rf"^  {name}: .+$"
        if len(re.findall(pattern, updated, re.M)) != 1:
            raise ValueError(f"expected one {label}.{name} field")
        updated = re.sub(pattern, lambda match: f"  {name}: {value}", updated, flags=re.M)
    return document[:section.start()] + updated + document[section.end():]


def update_theory_anchor(document, relative):
    if relative not in THEORY_ANCHOR_EDITS:
        return document
    old_heading, old_slug, new_heading, new_slug = THEORY_ANCHOR_EDITS[relative]
    section = block(document, "theory")
    if scalar(section[1], "heading", 4) != old_heading or scalar(section[1], "slug", 4) != old_slug:
        raise ValueError(f"unexpected original theory anchor: {relative}")
    updated = re.sub(r"^    heading: .+$", lambda match: f"    heading: {new_heading}", section[0], flags=re.M)
    updated = re.sub(r"^    slug: .+$", lambda match: f"    slug: {new_slug}", updated, flags=re.M)
    return document[:section.start()] + updated + document[section.end():]


def heading_slug(title):
    title = re.sub(r"<[^>]+>", "", title)
    title = re.sub(r"[`*_]", "", title)
    title = unicodedata.normalize("NFKC", title).lower()
    return re.sub(r"[^\w]+", "-", title.replace("_", "-")).strip("-") or "section"


def anchor_evidence(document, label, upstream):
    section = block(document, label)[1]
    heading = scalar(section, "heading", 4)
    slug = scalar(section, "slug", 4)
    titles = re.findall(r"^#{1,6}\s+(.+?)\s*$", prepare.FENCE.sub("", upstream), re.M)
    counts = Counter()
    identifiers = []
    for title in titles:
        base = heading_slug(title)
        counts[base] += 1
        identifiers.append(base if counts[base] == 1 else f"{base}-{counts[base] - 1}")
    return {
        "heading": heading,
        "slug": slug,
        "headingOccurrences": titles.count(heading),
        "slugOccurrences": identifiers.count(slug),
        "headingSlugMatches": any(title == heading and identifier == slug
                                  for title, identifier in zip(titles, identifiers)),
    }


def practice_anchor_selection(relative, evidence, upstream, translation):
    selection = PRACTICE_ANCHOR_SELECTIONS.get(relative)
    if selection is None:
        return None
    if (prepare.digest(upstream.encode()) != selection["sourceSha256"]
            or prepare.digest(translation.encode()) != selection["translationSha256"]
            or evidence["heading"] != selection["headingPath"][-1]
            or evidence["slug"] != selection["slug"]
            or not evidence["headingSlugMatches"]
            or translation.splitlines().count(selection["translatedHeading"]) != 1):
        raise ValueError(f"practice anchor selection inputs changed: {relative}")
    stack = []
    matches = []
    for match in re.finditer(r"^(#{1,6})\s+(.+?)\s*$", prepare.FENCE.sub("", upstream), re.M):
        level, title = len(match[1]), match[2]
        while stack and stack[-1][0] >= level:
            stack.pop()
        stack.append((level, title))
        if title == evidence["heading"]:
            matches.append([value for _, value in stack])
    if matches.count(selection["headingPath"]) != 1:
        raise ValueError(f"practice anchor selection outline changed: {relative}")
    return selection


def checked_u1(root):
    root = root.resolve()
    if root.is_relative_to(prepare.ROOT):
        raise ValueError("U1 input must be an isolated packet")
    inventory = json.loads((root / "inventory.json").read_text(), object_pairs_hook=prepare.unique_object)
    freeze = prepare.ROOT / "docs/issue-40-upstream-impact.json"
    if (inventory.get("repository") != "ai-engineering-from-scratch"
            or inventory.get("base") != PRACTICE_BASE or inventory.get("target") != PRACTICE_TARGET
            or inventory.get("frozenManifestSha256") != prepare.digest(freeze.read_bytes())):
        raise ValueError("U1 packet must use the frozen Issue #40 practice inputs")
    artifacts = inventory["artifacts"]
    paths = [row["path"] for row in artifacts]
    if len(paths) != len(set(paths)):
        raise ValueError("duplicate U1 artifacts")
    frozen = json.loads(freeze.read_text(), object_pairs_hook=prepare.unique_object)
    practice_repository = next(row for row in frozen["repositories"]
                               if row["repository"] == "ai-engineering-from-scratch")
    required = {row["path"] for row in practice_repository["registered_sources"]
                if row["target_state"] == "changed" and row["kind"] in {
                    "practice translation", "theory link / practice",
                }}
    if not required.issubset(paths):
        raise ValueError("U1 packet omits changed practice translations or associations")
    for row in artifacts:
        relative = Path(row["path"])
        if relative.is_absolute() or ".." in relative.parts or relative.parts[0] != "content":
            raise ValueError("invalid U1 artifact path")
        if prepare.digest((prepare.ROOT / relative).read_bytes()) != row["base_artifact_sha256"]:
            raise ValueError(f"U1 published input changed: {relative}")
        if prepare.digest((root / relative).read_bytes()) != row["candidate_sha256"]:
            raise ValueError(f"U1 candidate digest differs: {relative}")
    return {row["path"]: row for row in artifacts}, prepare.digest((root / "inventory.json").read_bytes())


def packets(u1_root):
    artifacts, inventory_sha = checked_u1(u1_root)
    identity_by_source = {entry["basePath"]: entry for entry in prepare.identities()}
    links = prepare.ROOT / "content/theory-links"
    paths = sorted(links.glob("**/*.yaml"))
    if len(paths) != 311:
        raise ValueError("expected exactly 311 published associations")
    freeze = json.loads((prepare.ROOT / "docs/issue-40-upstream-impact.json").read_text(),
                        object_pairs_hook=prepare.unique_object)
    repository = next(row for row in freeze["repositories"] if row["repository"] == "maths-cs-ai-compendium")
    frozen_artifacts = {row["path"]: row["artifact_sha256"] for row in repository["registered_sources"]}
    for path in paths:
        relative = str(path.relative_to(links))
        artifact_path = str(path.relative_to(prepare.ROOT))
        published = path.read_text()
        if frozen_artifacts.get(artifact_path) != prepare.digest(path.read_bytes()):
            raise ValueError(f"published association differs from U0: {relative}")
        document = (u1_root / artifact_path).read_text() if artifact_path in artifacts else published
        original_theory = source_fields(published, "theory")
        original_practice = source_fields(published, "practice")
        for label, original in (("theory", original_theory), ("practice", original_practice)):
            base_revision = prepare.BASE if label == "theory" else PRACTICE_BASE
            original_bytes = source(original["repository"], base_revision, original["path"]).encode()
            if prepare.digest(original_bytes) != original["sha256"]:
                raise ValueError(f"published {label} fingerprint differs: {relative}")
        identity = identity_by_source[original_theory["path"]]
        if identity["targetPath"] is None:
            raise ValueError(f"association cannot silently bind an archived identity: {relative}")
        practice = source_fields(document, "practice")
        if practice["path"] != original_practice["path"] or practice["repository"] != "ai-engineering-from-scratch":
            raise ValueError(f"unexpected U1 practice identity change: {relative}")
        if source_fields(document, "theory") != original_theory:
            raise ValueError(f"unexpected U1 theory identity change: {relative}")
        theory_target = source("maths-cs-ai-compendium", prepare.TARGET, identity["targetPath"])
        practice_target = source("ai-engineering-from-scratch", PRACTICE_TARGET, practice["path"])
        document = refresh(document, "theory", identity["targetPath"], prepare.TARGET,
                           prepare.digest(theory_target.encode()))
        document = refresh(document, "practice", practice["path"], PRACTICE_TARGET,
                           prepare.digest(practice_target.encode()))
        document = update_theory_anchor(document, relative)
        if len(re.findall(r"^status: (?:approved|draft)$", document, re.M)) != 1:
            raise ValueError(f"invalid association status: {relative}")
        document = re.sub(r"^status: (?:approved|draft)$", "status: draft", document, flags=re.M)
        practice_anchor = anchor_evidence(document, "practice", practice_target)
        theory_anchor = anchor_evidence(document, "theory", theory_target)
        translation_path = "content/translations/practice/" + "/".join(path.relative_to(links).parts[:2]) + "/zh.md"
        translation = (u1_root if translation_path in artifacts else prepare.ROOT) / translation_path
        translation_raw = translation.read_text()
        translated_slugs = re.findall(r"^#{1,6}[^\n]*<!--\s*learning-atlas:\s*([a-z0-9-]+)\s*-->\s*$",
                                      translation_raw, re.M)
        anchor_selection = practice_anchor_selection(relative, practice_anchor, practice_target, translation_raw)
        blockers = []
        if practice_anchor["headingOccurrences"] != 1 and anchor_selection is None:
            blockers.append("practice-heading-review-required")
        if theory_anchor["headingOccurrences"] != 1 or not theory_anchor["headingSlugMatches"]:
            blockers.append("theory-anchor-review-required")
        if translated_slugs.count(practice_anchor["slug"]) != 1:
            blockers.append("practice-translation-anchor-review-required")
        if relative in EXCLUSIONS:
            blockers.append(EXCLUSIONS[relative])
        record = {
            "path": relative,
            "theoryId": identity["theoryId"],
            "migration": "same-path" if identity["basePath"] == identity["targetPath"] else "relocated",
            "publishedSha256": prepare.digest(published.encode()),
            "candidateSha256": prepare.digest(document.encode()),
            "u1CandidateSha256": artifacts.get(artifact_path, {}).get("candidate_sha256"),
            "u1InventorySha256": inventory_sha,
            "practiceTranslationSha256": prepare.digest(translation_raw.encode()),
            "practiceTranslationAnchorOccurrences": translated_slugs.count(practice_anchor["slug"]),
            "practice": source_fields(document, "practice"),
            "theory": source_fields(document, "theory"),
            "practiceAnchor": practice_anchor,
            "practiceAnchorSelection": anchor_selection,
            "theoryAnchor": theory_anchor,
            "blockers": blockers,
            "semanticReview": "pending",
            "associationApproved": False,
            "disposition": "exclude-from-u5" if relative in EXCLUSIONS else "pending-two-source-review",
        }
        yield record, {"published.yaml": published, "candidate.yaml": document,
                       "practice-target.md": practice_target, "theory-target.md": theory_target,
                       "practice-zh.md": translation_raw}


def write(output, u1_root):
    records = []
    for record, documents in packets(u1_root):
        records.append(record)
        folder = output / "associations" / record["path"]
        folder.mkdir(parents=True)
        for name, document in documents.items():
            (folder / name).write_text(document)
    (output / "associations.json").write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n")
    return records


def check(output, u1_root):
    actual = json.loads((output / "associations.json").read_text(), object_pairs_hook=prepare.unique_object)
    expected = list(packets(u1_root))
    errors = []
    if actual != [record for record, _ in expected]:
        errors.append("association inventory differs from frozen inputs and U2 decisions")
    for record, documents in expected:
        folder = output / "associations" / record["path"]
        for name, document in documents.items():
            path = folder / name
            if not path.is_file() or path.read_bytes() != document.encode():
                errors.append(f"association evidence differs: {record['path']}/{name}")
    return {
        "entries": len(actual),
        "migrations": dict(Counter(row["migration"] for row in actual)),
        "dispositions": dict(Counter(row["disposition"] for row in actual)),
        "blockers": dict(Counter(reason for row in actual for reason in row["blockers"])),
        "errors": errors,
    }
