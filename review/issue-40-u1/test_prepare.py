import copy
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import prepare


class AssessmentPreparationTests(unittest.TestCase):
    def setUp(self):
        self.before = [{"stage": "pre", "question": "Which one?", "options": ["Right", "Wrong"],
                        "correct": 0, "explanation": "The first option is right."}]
        self.after = copy.deepcopy(self.before)
        self.after[0].update(options=["Wrong, expanded", "Right, expanded"], correct=1)
        self.local = {"questions": [{"id": "choice", "stage": "pre", "question": "哪一个正确？",
                                     "options": ["正确项", "错误项"], "correct": 0,
                                     "explanation": "第一项正确。"}]}
        self.edits = {"choice": {"options": ["扩写后的错误项", "扩写后的正确项"]}}

    def update(self):
        return prepare.update_assessment(self.local, self.before, self.after, self.edits, "test/lesson")

    def test_explicit_options_follow_target_positions_and_correct_index(self):
        review = self.update()
        self.assertEqual(self.local["questions"][0]["options"], ["扩写后的错误项", "扩写后的正确项"])
        self.assertEqual(self.local["questions"][0]["correct"], 1)
        self.assertEqual(review[0]["baseCorrect"], 0)
        self.assertEqual(review[0]["targetCorrect"], 1)
        self.assertEqual(review[0]["changedFields"], ["correct", "options"])

    def test_reordering_alone_still_requires_explicit_review(self):
        self.after[0]["options"] = ["Wrong", "Right"]
        self.edits = {}
        with self.assertRaisesRegex(ValueError, "missing options translation"):
            self.update()

    def test_unknown_question_id_cannot_silently_count_as_review(self):
        self.edits["q1"] = self.edits.pop("choice")
        with self.assertRaisesRegex(ValueError, "unknown question ids"):
            self.update()

    def test_explicit_but_unchanged_options_cannot_follow_changed_correct_index(self):
        self.edits["choice"]["options"] = copy.deepcopy(self.local["questions"][0]["options"])
        with self.assertRaisesRegex(ValueError, "retains published option order"):
            self.update()
        self.assertEqual(self.local["questions"][0]["correct"], 0)

    def test_correct_only_change_requires_separate_option_review(self):
        self.after[0]["options"] = self.before[0]["options"][:]
        self.edits = {}
        with self.assertRaisesRegex(ValueError, "retains published option order"):
            self.update()

    def test_duplicate_question_id_is_rejected(self):
        self.before *= 2
        self.after *= 2
        self.local["questions"] *= 2
        with self.assertRaisesRegex(ValueError, "duplicate"):
            self.update()

    def test_original_correct_index_must_match_frozen_base(self):
        self.local["questions"][0]["correct"] = 1
        with self.assertRaisesRegex(ValueError, "differs from base"):
            self.update()

    def test_count_changes_require_separate_review(self):
        self.after.append(copy.deepcopy(self.after[0]))
        with self.assertRaisesRegex(ValueError, "question count changed"):
            self.update()

    def test_missing_explanation_translation_is_rejected(self):
        self.after[0]["explanation"] = "New explanation."
        with self.assertRaisesRegex(ValueError, "missing explanation translation"):
            self.update()

    def test_missing_question_translation_is_rejected(self):
        self.after[0]["question"] = "A different question?"
        with self.assertRaisesRegex(ValueError, "missing question translation"):
            self.update()

    def test_stage_change_cannot_be_implicitly_approved(self):
        self.after[0]["stage"] = "post"
        with self.assertRaisesRegex(ValueError, "stage changed"):
            self.update()

    def test_incorrect_option_count_is_rejected(self):
        self.edits["choice"]["options"] = ["只有一项"]
        with self.assertRaisesRegex(ValueError, "option count mismatch"):
            self.update()

    def test_invalid_target_correct_index_is_rejected(self):
        self.after[0]["correct"] = 2
        with self.assertRaisesRegex(ValueError, "invalid target correct index"):
            self.update()

    def test_answer_index_cannot_be_supplied_by_edit(self):
        self.edits["choice"]["correct"] = 0
        with self.assertRaisesRegex(ValueError, "unsupported assessment edit"):
            self.update()

    def test_output_cannot_enter_published_or_upstream_trees(self):
        for relative in ("content/u1-new", "apps/u1-new", "ai-engineering-from-scratch/u1-new"):
            with self.subTest(relative=relative):
                self.assertFalse(prepare.isolated_output(prepare.ROOT / relative))
        self.assertFalse(prepare.isolated_output(prepare.ROOT))
        self.assertFalse(prepare.isolated_output(prepare.ROOT.parent))

    def test_new_temporary_output_is_allowed_but_existing_directory_is_not(self):
        with tempfile.TemporaryDirectory() as temporary:
            self.assertTrue(prepare.isolated_output(Path(temporary) / "candidate"))
            self.assertFalse(prepare.isolated_output(Path(temporary)))

    def test_duplicate_json_keys_are_rejected_at_any_depth(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON key"):
            prepare.json.loads('{"lesson": {"q1": {}, "q1": {}}}',
                               object_pairs_hook=prepare.unique_object)

    def test_batches_are_loaded_in_order_and_tracked_as_inputs(self):
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            (directory / "assessment-edits.json").write_text('{"first": {}}')
            batches = directory / "assessment-batches"
            batches.mkdir()
            (batches / "b.json").write_text('{"third": {}}')
            (batches / "a.json").write_text('{"second": {}}')
            with patch.object(prepare, "DIRECTORY", directory):
                self.assertEqual(prepare.assessment_inputs(), [
                    "assessment-edits.json", "assessment-batches/a.json", "assessment-batches/b.json",
                ])
                self.assertEqual(list(prepare.load_assessment_edits()), ["first", "second", "third"])

    def test_batches_cannot_override_reviewed_lessons(self):
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            (directory / "assessment-edits.json").write_text('{"same": {}}')
            batches = directory / "assessment-batches"
            batches.mkdir()
            (batches / "duplicate.json").write_text('{"same": {}}')
            with patch.object(prepare, "DIRECTORY", directory):
                with self.assertRaisesRegex(ValueError, "duplicate assessment lessons"):
                    prepare.load_assessment_edits()


class CardReviewTests(unittest.TestCase):
    def setUp(self):
        self.raw = b"# Concept\n\nSource material.\n"
        block = ("  repository: repo\n  path: note.md\n  revision: frozen\n"
                 f"  sha256: {prepare.digest(self.raw)}\n  anchor:\n    heading: Concept\n")
        self.document = (f"status: draft\npractice:\n{block}theory:\n{block}").encode()
        self.review = {"candidateSha256": prepare.digest(self.document), "reviewNote": "Sources support this context."}

    def update(self):
        prepare.review_card(self.document, self.review, lambda *arguments: self.raw)

    def test_both_frozen_sources_and_headings_are_checked(self):
        self.update()
        self.raw += b"changed"
        with self.assertRaisesRegex(ValueError, "source fingerprint differs"):
            self.update()

    def test_changed_candidate_invalidates_review(self):
        self.document += b"\n"
        with self.assertRaisesRegex(ValueError, "candidate fingerprint differs"):
            self.update()

    def test_agent_review_cannot_approve_card(self):
        self.document = self.document.replace(b"status: draft", b"status: approved")
        self.review["candidateSha256"] = prepare.digest(self.document)
        with self.assertRaisesRegex(ValueError, "preserve draft"):
            self.update()

    def test_missing_heading_is_rejected(self):
        self.document = self.document.replace(b"heading: Concept", b"heading: Missing")
        self.review["candidateSha256"] = prepare.digest(self.document)
        with self.assertRaisesRegex(ValueError, "heading must exist"):
            self.update()


class EvidencePreparationTests(unittest.TestCase):
    def setUp(self):
        self.mapping = b'{"lessonId":"practice/test/lesson","links":[{"id":"answer","status":"reviewed","headingId":"concept","quote":"evidence supports answer"}]}'
        self.translation = b"translation"
        self.assessment = b'{"questions":[{"id":"answer"}]}'
        self.review = {
            "inputSha256": prepare.digest(b"\0".join((self.mapping, self.translation, self.assessment))),
            "reviewedAt": "2026-12-13",
            "links": {"answer": {"reviewNote": "The complete question and evidence agree."}},
        }

    def update(self):
        return prepare.update_evidence(
            self.mapping, self.translation, self.assessment, self.review,
            {"concept": {"source": "evidence supports answer"}}, str, "test/lesson",
        )

    def test_combined_input_digest_binds_all_three_files(self):
        self.assertEqual(self.update()["assessmentSha256"], prepare.digest(self.assessment))
        for attribute in ("mapping", "translation", "assessment"):
            original = getattr(self, attribute)
            with self.subTest(attribute=attribute):
                setattr(self, attribute, original + b" ")
                with self.assertRaisesRegex(ValueError, "fingerprints differ"):
                    self.update()
                setattr(self, attribute, original)

    def test_every_link_requires_an_explicit_review_note(self):
        self.review["links"]["answer"] = {}
        with self.assertRaisesRegex(ValueError, "missing evidence review note"):
            self.update()

    def test_partial_link_review_is_rejected(self):
        self.review["links"] = {}
        with self.assertRaisesRegex(ValueError, "requires every existing link"):
            self.update()


if __name__ == "__main__":
    unittest.main()
