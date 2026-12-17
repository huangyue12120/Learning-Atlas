import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import associations
import prepare


class AssociationTests(unittest.TestCase):
    def document(self):
        return (
            "kind: theory-link\nstatus: approved\npractice:\n"
            "  repository: ai-engineering-from-scratch\n  path: lesson/docs/en.md\n"
            "  revision: old-practice\n  sha256: practice-digest\n"
            "  anchor:\n    heading: The Concept\n    slug: the-concept\n"
            "card:\n  title: 中文卡片\ntheory:\n"
            "  repository: maths-cs-ai-compendium\n  path: old/theory.md\n"
            "  revision: old-theory\n  sha256: theory-digest\n"
            "  anchor:\n    heading: Graphs\n    slug: graphs\n"
        )

    def test_refresh_is_scoped_to_one_source_block_and_preserves_card_and_anchor(self):
        document = self.document()
        refreshed = associations.refresh(document, "theory", "new/theory.md", "target", "digest")
        self.assertEqual(associations.source_fields(refreshed, "practice"),
                         associations.source_fields(document, "practice"))
        self.assertEqual(associations.source_fields(refreshed, "theory"), {
            "repository": "maths-cs-ai-compendium", "path": "new/theory.md",
            "revision": "target", "sha256": "digest",
        })
        self.assertIn("card:\n  title: 中文卡片\n", refreshed)
        self.assertIn("    heading: Graphs\n    slug: graphs\n", refreshed)

    def test_duplicate_and_missing_fields_are_rejected(self):
        for document in (self.document() + "theory:\n  path: duplicate\n",
                         self.document().replace("  sha256: theory-digest\n", ""),
                         self.document().replace("  sha256: theory-digest\n", "  sha256: first\n  sha256: second\n")):
            with self.subTest(document=document), self.assertRaises(ValueError):
                associations.refresh(document, "theory", "new.md", "new", "new")

    def test_theory_anchor_edit_is_explicit_and_does_not_change_practice_slug(self):
        relative = "17-infrastructure-and-production/17-disaggregated-prefill-decode/prefill-decode-pool-separation.yaml"
        document = self.document().replace("heading: Graphs", "heading: Disaggregated Serving")
        document = document.replace("slug: graphs", "slug: disaggregated-serving")
        updated = associations.update_theory_anchor(document, relative)
        self.assertIn("heading: Disaggregated Prefill and Decode Serving", updated)
        self.assertIn("slug: disaggregated-prefill-and-decode-serving", updated)
        self.assertIn("slug: the-concept", updated)
        self.assertEqual(associations.update_theory_anchor(document, "other.yaml"), document)
        with self.assertRaisesRegex(ValueError, "unexpected original theory anchor"):
            associations.update_theory_anchor(self.document(), relative)

    def test_anchors_require_exact_heading_and_corresponding_slug(self):
        document = self.document()
        evidence = associations.anchor_evidence(document, "theory", "# Graphs\n")
        self.assertEqual(evidence["headingOccurrences"], 1)
        self.assertTrue(evidence["headingSlugMatches"])
        missing = associations.anchor_evidence(document, "theory", "# Different\n")
        self.assertFalse(missing["headingSlugMatches"])
        duplicate = associations.anchor_evidence(document, "theory", "# Graphs\n## Graphs\n")
        self.assertEqual(duplicate["headingOccurrences"], 2)
        wrong_slug = associations.anchor_evidence(document.replace("slug: graphs", "slug: unrelated"),
                                                  "theory", "# Graphs\n# Unrelated\n")
        self.assertEqual(wrong_slug["slugOccurrences"], 1)
        self.assertFalse(wrong_slug["headingSlugMatches"])

    def test_code_fences_do_not_create_headings(self):
        evidence = associations.anchor_evidence(self.document(), "theory", "```python\n# Graphs\n```\n")
        self.assertEqual(evidence["headingOccurrences"], 0)

    def test_explicit_practice_selection_binds_source_translation_and_outline(self):
        upstream = "# Lesson\n## Concept\n### Graphs\n## Build It\n### Graphs\n"
        translation = "### 图 <!-- learning-atlas: graphs -->\n"
        selection = {
            "sourceSha256": prepare.digest(upstream.encode()),
            "translationSha256": prepare.digest(translation.encode()),
            "headingPath": ["Lesson", "Concept", "Graphs"], "slug": "graphs",
            "translatedHeading": translation.strip(), "rationale": "Concept, not implementation",
        }
        evidence = associations.anchor_evidence(self.document(), "theory", upstream)
        with patch.dict(associations.PRACTICE_ANCHOR_SELECTIONS, {"card.yaml": selection}):
            self.assertEqual(associations.practice_anchor_selection("card.yaml", evidence, upstream, translation), selection)
            for source, translated in ((upstream + "changed", translation), (upstream, translation + "changed")):
                with self.subTest(source=source), self.assertRaisesRegex(ValueError, "inputs changed"):
                    associations.practice_anchor_selection("card.yaml", evidence, source, translated)
            with patch.dict(selection, {"headingPath": ["Lesson", "Missing", "Graphs"]}):
                with self.assertRaisesRegex(ValueError, "outline changed"):
                    associations.practice_anchor_selection("card.yaml", evidence, upstream, translation)
            with patch.dict(evidence, {"slug": "graphs-1"}):
                with self.assertRaisesRegex(ValueError, "inputs changed"):
                    associations.practice_anchor_selection("card.yaml", evidence, upstream, translation)
        self.assertIsNone(associations.practice_anchor_selection("other.yaml", evidence, upstream, translation))

    def test_quoted_headings_unicode_and_duplicate_slugs(self):
        document = self.document().replace("heading: Graphs", 'heading: "Graphs & trees"')
        document = document.replace("slug: graphs", "slug: graphs-trees")
        evidence = associations.anchor_evidence(document, "theory", "# Graphs & trees\n")
        self.assertTrue(evidence["headingSlugMatches"])
        self.assertEqual(associations.heading_slug("`ＡＩ` — 中文_标题"), "ai-中文标题")

    def test_u1_input_is_bound_to_manifest_and_artifact_bytes(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary) / "published"
            packet = Path(temporary) / "packet"
            relative = "content/example.md"
            for directory in (root, packet):
                (directory / relative).parent.mkdir(parents=True)
            (root / relative).write_text("published")
            (packet / relative).write_text("candidate")
            manifest = root / "docs/issue-40-upstream-impact.json"
            manifest.parent.mkdir()
            manifest.write_text(json.dumps({"repositories": [{
                "repository": "ai-engineering-from-scratch", "registered_sources": [{
                    "path": relative, "target_state": "changed", "kind": "practice translation",
                }],
            }]}))
            inventory = {
                "repository": "ai-engineering-from-scratch", "base": associations.PRACTICE_BASE,
                "target": associations.PRACTICE_TARGET,
                "frozenManifestSha256": prepare.digest(manifest.read_bytes()),
                "artifacts": [{"path": relative,
                               "base_artifact_sha256": prepare.digest(b"published"),
                               "candidate_sha256": prepare.digest(b"candidate")}],
            }
            (packet / "inventory.json").write_text(json.dumps(inventory))
            with patch.object(prepare, "ROOT", root):
                self.assertIn(relative, associations.checked_u1(packet)[0])
                (packet / relative).write_text("changed")
                with self.assertRaisesRegex(ValueError, "candidate digest differs"):
                    associations.checked_u1(packet)
                inventory["target"] = "wrong-target"
                (packet / "inventory.json").write_text(json.dumps(inventory))
                with self.assertRaisesRegex(ValueError, "frozen Issue #40"):
                    associations.checked_u1(packet)
                inventory["target"] = associations.PRACTICE_TARGET
                inventory["artifacts"] = []
                (packet / "inventory.json").write_text(json.dumps(inventory))
                with self.assertRaisesRegex(ValueError, "omits changed practice"):
                    associations.checked_u1(packet)

    def test_packet_check_detects_evidence_and_decision_tampering(self):
        record = {"path": "phase/lesson/card.yaml", "migration": "relocated",
                  "disposition": "exclude-from-u5", "blockers": ["u2-no-suitable-target-do-not-publish"]}
        documents = {"candidate.yaml": "status: draft\n"}
        with TemporaryDirectory() as temporary, patch.object(associations, "packets", return_value=iter([(record, documents)])):
            output = Path(temporary)
            associations.write(output, output)
            with patch.object(associations, "packets", return_value=iter([(record, documents)])):
                self.assertEqual(associations.check(output, output)["errors"], [])
            (output / "associations" / record["path"] / "candidate.yaml").write_text("status: approved\n")
            with patch.object(associations, "packets", return_value=iter([(record, documents)])):
                self.assertTrue(associations.check(output, output)["errors"])
            (output / "associations.json").write_text("[]")
            with patch.object(associations, "packets", return_value=iter([(record, documents)])):
                self.assertTrue(any("inventory differs" in error for error in associations.check(output, output)["errors"]))


if __name__ == "__main__":
    unittest.main()
