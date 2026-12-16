from contextlib import redirect_stdout, redirect_stderr
from datetime import date, timedelta
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import acceptance
import check_packet
import prepare


class AcceptanceTests(unittest.TestCase):
    def setUp(self):
        self.temporary = TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.output = Path(self.temporary.name)
        self.theories = [
            {"theoryId": "theory/target", "targetPath": "target.md", "baseSha256": "base",
             "targetSha256": "target", "candidateSha256": "candidate"},
            {"theoryId": "theory/archive", "targetPath": None, "baseSha256": "historical",
             "targetSha256": None, "candidateSha256": "preserved"},
        ]
        self.associations = [
            {"path": "card.yaml", "candidateSha256": "card", "practiceTranslationSha256": "zh",
             "u1InventorySha256": "u1", "practice": {"sha256": "practice"}, "theory": {"sha256": "theory"},
             "blockers": []},
            {"path": "held.yaml", "candidateSha256": "held", "practiceTranslationSha256": "held-zh",
             "u1InventorySha256": "u1", "practice": {"sha256": "practice"}, "theory": {"sha256": "theory"},
             "blockers": ["u2-no-suitable-target-do-not-publish"]},
        ]
        self.write("inventory.json", self.theories)
        self.write("associations.json", self.associations)
        self.write("production.json", {"status": "draft-packets-not-semantic-acceptance"})
        folder = self.output / "theory/target"
        folder.mkdir(parents=True)
        source = "# Source\n\n$x=1$\n\n![Diagram](image.svg)\n\n```python\nprint(1)\n```\n"
        (folder / "target.md").write_text(source)
        (folder / "candidate-zh.md").write_text(source)
        self.path = self.output / "acceptance.json"

    def write(self, name, document):
        (self.output / name).write_text(json.dumps(document))

    def completed(self):
        document = acceptance.template(self.output)
        for record in document["theories"] + document["associations"]:
            record["decision"] = {
                "theory/target": "accept-target", "theory/archive": "preserve-archive",
                "card.yaml": "accept-for-u5", "held.yaml": "exclude-from-u5",
            }[record.get("theoryId", record.get("path"))]
            record["reviewer"] = "Test fixture maintainer"
            record["reviewedOn"] = date.today().isoformat()
            for check in record["checks"].values():
                check.update(status="verified", evidence="Synthetic test evidence; no production acceptance.")
        return document

    def validate(self, document):
        self.write("acceptance.json", document)
        return acceptance.check(self.output, self.path)["errors"]

    def test_template_binds_all_packet_inputs_and_never_claims_review(self):
        document = acceptance.template(self.output)
        for name in ("inventory", "associations", "production"):
            self.assertEqual(document["packet"][name + "Sha256"],
                             prepare.digest((self.output / (name + ".json")).read_bytes()))
        for record in document["theories"] + document["associations"]:
            self.assertEqual(record["decision"], "pending")
            self.assertIsNone(record["reviewer"])
            self.assertTrue(all(check["status"] == "pending" for check in record["checks"].values()))
        self.assertTrue(self.validate(document))

    def test_complete_review_fixture_passes_without_changing_candidates_or_decisions(self):
        before = (self.output / "inventory.json").read_bytes(), (self.output / "associations.json").read_bytes()
        self.assertEqual(self.validate(self.completed()), [])
        self.assertEqual(before, ((self.output / "inventory.json").read_bytes(),
                                  (self.output / "associations.json").read_bytes()))

    def test_missing_unknown_and_duplicate_reviews_are_rejected(self):
        for collection, key in (("theories", "theoryId"), ("associations", "path")):
            for mutation in ("missing", "duplicate", "unknown"):
                with self.subTest(collection=collection, mutation=mutation):
                    document = self.completed()
                    if mutation == "missing":
                        document[collection].pop()
                    elif mutation == "duplicate":
                        document[collection].append(document[collection][0])
                    else:
                        document[collection][0][key] = "unknown"
                    self.assertTrue(any("exactly once" in error for error in self.validate(document)))

    def test_stale_individual_and_packet_fingerprints_are_rejected(self):
        for collection, field in (
            ("theories", "candidateSha256"), ("theories", "baseSha256"), ("theories", "targetSha256"),
            ("associations", "candidateSha256"), ("associations", "practiceSha256"),
            ("associations", "theorySha256"), ("associations", "practiceTranslationSha256"),
            ("associations", "u1InventorySha256"),
        ):
            with self.subTest(collection=collection, field=field):
                document = self.completed()
                document[collection][0][field] = "stale"
                self.assertTrue(any(field in error for error in self.validate(document)))
        for field in ("base", "target", "productionSha256", "inventorySha256", "associationsSha256"):
            with self.subTest(field=field):
                document = self.completed()
                document["packet"][field] = "stale"
                self.assertTrue(any("packet revisions or fingerprints" in error for error in self.validate(document)))

    def test_fixed_u2_exclusion_and_archive_decisions_cannot_be_overridden(self):
        document = self.completed()
        document["associations"][1]["decision"] = "accept-for-u5"
        self.assertTrue(any("held.yaml: expected decision exclude-from-u5" in error for error in self.validate(document)))
        document = self.completed()
        document["theories"][1]["decision"] = "accept-target"
        self.assertTrue(any("preserve-archive" in error for error in self.validate(document)))

    def test_new_semantic_exclusion_cannot_be_overridden(self):
        self.associations[1]["blockers"] = ["u3-agent-framework-theory-mismatch-do-not-publish"]
        self.write("associations.json", self.associations)
        document = self.completed()
        self.assertEqual(self.validate(document), [])
        document["associations"][1]["decision"] = "accept-for-u5"
        self.assertTrue(any("held.yaml: expected decision exclude-from-u5" in error
                            for error in self.validate(document)))

    def test_each_review_requires_reviewer_date_and_evidence(self):
        for collection in ("theories", "associations"):
            for field, value in (("reviewer", " "), ("reviewedOn", None), ("reviewedOn", "2026-1-1"),
                                 ("reviewedOn", (date.today() + timedelta(days=1)).isoformat())):
                with self.subTest(collection=collection, field=field, value=value):
                    document = self.completed()
                    document[collection][0][field] = value
                    self.assertTrue(self.validate(document))
            for field in ("status", "evidence"):
                with self.subTest(collection=collection, field=field):
                    document = self.completed()
                    next(iter(document[collection][0]["checks"].values()))[field] = ""
                    self.assertTrue(self.validate(document))

    def test_not_applicable_is_allowed_only_for_absent_theory_features(self):
        for name in acceptance.TARGET_CHECKS:
            with self.subTest(name=name):
                document = self.completed()
                document["theories"][0]["checks"][name]["status"] = "not-applicable"
                self.assertTrue(self.validate(document))
        folder = self.output / "theory/target"
        for name in ("target.md", "candidate-zh.md"):
            (folder / name).write_text("# Plain prose\n")
        document = self.completed()
        for name in ("formulas", "python", "visuals", "links"):
            document["theories"][0]["checks"][name]["status"] = "not-applicable"
        self.assertEqual(self.validate(document), [])
        document["theories"][1]["checks"]["compatibility"]["status"] = "not-applicable"
        self.assertTrue(self.validate(document))

    def test_not_applicable_cannot_skip_any_association_check(self):
        for name in acceptance.ASSOCIATION_CHECKS:
            with self.subTest(name=name):
                document = self.completed()
                document["associations"][0]["checks"][name]["status"] = "not-applicable"
                self.assertTrue(self.validate(document))

    def test_math_fences_and_inline_svg_cannot_be_declared_absent(self):
        folder = self.output / "theory/target"
        for language in ("math", "latex"):
            with self.subTest(language=language):
                source = f"# Source\n```{language}\nx=1\n```\n<svg></svg>\n"
                for name in ("target.md", "candidate-zh.md"):
                    (folder / name).write_text(source)
                document = self.completed()
                for name in ("formulas", "visuals"):
                    document["theories"][0]["checks"][name]["status"] = "not-applicable"
                errors = self.validate(document)
                self.assertTrue(any("/formulas:" in error for error in errors))
                self.assertTrue(any("/visuals:" in error for error in errors))

    def test_template_cli_refuses_to_overwrite_existing_reviews(self):
        self.write("acceptance.json", self.completed())
        before = self.path.read_bytes()
        with patch("sys.argv", ["acceptance.py", str(self.output), "--output", str(self.path)]), \
                self.assertRaises(FileExistsError):
            acceptance.main()
        self.assertEqual(self.path.read_bytes(), before)

    def test_missing_duplicate_key_and_malformed_records_fail_closed(self):
        self.assertTrue(acceptance.check(self.output, self.path)["errors"])
        for raw in ('{"schemaVersion":1,"schemaVersion":1}', '[]', '{}'):
            self.path.write_text(raw)
            self.assertTrue(acceptance.check(self.output, self.path)["errors"])
        for collection, value in (("theories", {}), ("associations", [None]), ("theories", [{"theoryId": []}])):
            with self.subTest(collection=collection, value=value):
                document = self.completed()
                document[collection] = value
                self.assertTrue(self.validate(document))
        document = self.completed()
        document["theories"][0]["decision"] = []
        document["theories"][0]["checks"]["python"]["status"] = {}
        self.assertTrue(self.validate(document))

    def test_complete_cli_requires_u1_even_with_accepted_records(self):
        with patch("sys.argv", ["check_packet.py", str(self.output), "--require-complete"]), \
                patch.object(check_packet, "check", return_value={"errors": []}), \
                patch.object(acceptance, "check", return_value={"errors": []}), redirect_stdout(io.StringIO()):
            self.assertTrue(check_packet.main())

    def test_complete_cli_combines_structure_two_source_and_acceptance_failures(self):
        for failure in ("structure", "associations", "acceptance", None):
            with self.subTest(failure=failure), \
                    patch("sys.argv", ["check_packet.py", str(self.output), "--require-complete",
                                       "--u1-packet", str(self.output), "--acceptance", str(self.path)]), \
                    patch.object(check_packet, "check", return_value={"errors": ["failed"] if failure == "structure" else []}), \
                    patch("associations.check", return_value={"errors": ["failed"] if failure == "associations" else []}), \
                    patch.object(acceptance, "check", return_value={"errors": ["failed"] if failure == "acceptance" else []}), \
                    redirect_stdout(io.StringIO()):
                self.assertEqual(check_packet.main(), failure is not None)

    def test_acceptance_option_cannot_be_silently_ignored(self):
        with patch("sys.argv", ["check_packet.py", str(self.output), "--acceptance", str(self.path)]), \
                redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as raised:
            check_packet.main()
        self.assertEqual(raised.exception.code, 2)


if __name__ == "__main__":
    unittest.main()
