import unittest
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import prepare
import check_packet


class ProjectionTests(unittest.TestCase):
    def test_published_theory_input_is_bound_to_u0_artifact_and_base_source(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary)
            relative = "content/translations/theory/chapter/note/zh.md"
            path = root / relative
            path.parent.mkdir(parents=True)
            path.write_bytes(b"published")
            entry = {"translationPath": "chapter/note/zh.md", "basePath": "source.md"}
            frozen = {relative: {"source_path": "source.md", "artifact_sha256": prepare.digest(b"published"),
                                 "base_sha256": prepare.digest(b"source")}}
            with patch.object(prepare, "ROOT", root), patch.object(prepare, "frozen_theory_inputs", return_value=frozen), \
                    patch.object(prepare, "source", return_value="source"):
                self.assertEqual(prepare.published_input(entry), b"published")
                frozen[relative]["base_sha256"] = "wrong"
                with self.assertRaisesRegex(ValueError, "base fingerprint differs"):
                    prepare.published_input(entry)
                path.write_bytes(b"changed")
                with self.assertRaisesRegex(ValueError, "published theory input differs"):
                    prepare.published_input(entry)

    def test_indented_tabs_preserve_both_python_variants_and_exclude_rust(self):
        document = ('1. Task\n\n    === "PyTorch"\n\n        ```python\n        import torch\n        ```\n'
                    '\n    === "JAX"\n\n        ```python\n        import jax\n        ```\n'
                    '\n    === "Jacobi (Rust)"\n\n        ```rust\n        use jacobi;\n        ```\n\n## End\n')
        projected = prepare.project_tabs(document)
        self.assertIn('```python\nimport torch\n```', projected)
        self.assertIn('```python\nimport jax\n```', projected)
        self.assertNotIn("jacobi", projected)
        self.assertIn("<!-- learning-atlas: upstream-non-python omitted=rust -->", projected)
        self.assertTrue(projected.endswith("## End\n"))
        self.assertEqual(prepare.prose(document), ["1. Task", "## End"])

    def test_python_replacement_does_not_mutate_translated_prose(self):
        before = "# Source\n```python\nprint(1)\n```\n"
        after = ('# Source\n=== "PyTorch"\n\n    ```python\n    print(2)\n    ```\n'
                 '=== "JAX"\n\n    ```python\n    print(3)\n    ```\n')
        translated = "# 中文\n```python\nprint(1)\n```\n末尾。\n"
        result = prepare.replace_python_examples(before, after, translated)
        self.assertTrue(result.startswith("# 中文\n"))
        self.assertTrue(result.endswith("\n末尾。\n"))
        self.assertIn("print(2)", result)
        self.assertIn("print(3)", result)
        self.assertNotIn("print(1)", result)

    def test_example_count_change_is_not_silently_accepted(self):
        with self.assertRaisesRegex(ValueError, "count requires explicit review"):
            prepare.replace_python_examples("", "```python\nprint(1)\n```", "")

    def test_added_pair_cannot_be_silently_dropped(self):
        before = "```python\nprint(1)\n```\n"
        after = "\n".join(f"```python\nprint({index})\n```" for index in range(4))
        with self.assertRaisesRegex(ValueError, "count requires explicit review"):
            prepare.replace_python_examples(before, after, before)
        result = prepare.project_examples(before, after, before, [
            ["print(0)", "print(0)"],
            ["**JAX**\n\n```python\nprint(1)\n```", "**JAX**\n\n```python\nprint(1)\n```\n\n新增练习\n\n<!-- u3:python-pair=1 -->"],
        ], "test")
        self.assertEqual(result.count("```python"), 4)
        self.assertIn("print(3)", result)
        self.assertNotIn("<!-- u3:", result)

    def test_single_python_variant_is_supported(self):
        result = prepare.replace_python_examples("```python\nold()\n```", "```python\nnew()\n```", "```python\nold()\n```")
        self.assertEqual(result, "```python\nnew()\n```")

    def test_added_single_example_is_inserted_at_explicit_location(self):
        before = "```python\nold()\n```\n## End"
        after = "```python\nnew()\n```\n```python\nadded()\n```\n## End"
        result = prepare.project_examples(before, after, before, [
            ["## End", "<!-- u3:python=1 -->\n## End"],
        ], "test")
        self.assertEqual(result, after)
        for marker in ("2", "1 --><!-- u3:python=1"):
            with self.subTest(marker=marker), self.assertRaisesRegex(ValueError, "invalid additional"):
                prepare.project_examples(before, after, before, [
                    ["## End", f"<!-- u3:python={marker} -->"],
                ], "test")

    def test_duplicate_and_missing_edits_are_rejected(self):
        for translated in ("absent", "repeated repeated"):
            with self.subTest(translated=translated), self.assertRaisesRegex(ValueError, "expected one occurrence"):
                prepare.apply_edits(translated, [["repeated", "replacement"]], "test")

    def test_section_and_body_replacements_are_explicit_and_preserve_metadata(self):
        document = "---\nstatus: draft\n---\n# Title\n## First\nold\n### Nested\nold\n## Last\nkeep\n"
        self.assertEqual(prepare.apply_edits(document, [["$section:## First", "## First\nnew"]], "test"),
                         "---\nstatus: draft\n---\n# Title\n## First\nnew\n\n## Last\nkeep\n")
        self.assertEqual(prepare.apply_edits(document, [["$body", "# New"]], "test"),
                         "---\nstatus: draft\n---\n# New\n")
        with self.assertRaisesRegex(ValueError, "expected one section"):
            prepare.apply_edits(document, [["$section:## Absent", "new"]], "test")
        with self.assertRaisesRegex(ValueError, "missing metadata"):
            prepare.apply_edits("body", [["$body", "new"]], "test")

    def test_prose_comparison_does_not_discard_math_or_non_python_programs(self):
        for language in ("math", "bash", "cpp", ""):
            with self.subTest(language=language):
                self.assertNotEqual(prepare.prose(f"```{language}\nbefore\n```"),
                                    prepare.prose(f"```{language}\nafter\n```"))

    def test_duplicate_json_keys_are_rejected_recursively(self):
        with self.assertRaisesRegex(ValueError, "duplicate JSON key"):
            json.loads('{"outer":{"same":1,"same":2}}', object_pairs_hook=prepare.unique_object)

    def test_batches_reject_unknown_duplicate_and_invalid_entries(self):
        with TemporaryDirectory() as temporary:
            directory = Path(temporary)
            batches = directory / "translation-batches"
            batches.mkdir()
            primary = directory / "translation-edits.json"
            primary.write_text('{"known":[["old","new"]]}')
            with patch.object(prepare, "DIRECTORY", directory), patch.object(prepare, "identities", return_value=[
                {"theoryId": "known", "targetPath": "target"},
            ]):
                self.assertEqual(prepare.load_edits(), {"known": [["old", "new"]]})
                for content in ('{"known":[["again","new"]]}', '{"unknown":[["old","new"]]}'):
                    (batches / "batch.json").write_text(content)
                    with self.assertRaisesRegex(ValueError, "unknown or duplicate"):
                        prepare.load_edits()
                (batches / "batch.json").write_text('{}')
                for edits in ([], [["", "new"]], [["old"]], "invalid"):
                    primary.write_text(json.dumps({"known": edits}))
                    with self.assertRaisesRegex(ValueError, "invalid theory edits"):
                        prepare.load_edits()

    def test_candidate_gate_rejects_old_path_wrong_digest_and_reviewed(self):
        upstream = "# Source\n\n```python\nprint(1)\n```\n"
        record = {"targetPath": "new/path.md"}
        document = ("---\nkind: theory-translation\nsource:\n  repository: maths-cs-ai-compendium\n"
                    f"  path: new/path.md\n  branch: main\n  revision: {prepare.TARGET}\n"
                    f"  sha256: {prepare.digest(upstream.encode())}\nstatus: draft\n---\n"
                    "# 中文\n\n```python\nprint(1)\n```\n")
        self.assertEqual(check_packet.validate_candidate(record, document, upstream), [])
        for old, new, expected in (
            ("path: new/path.md", "path: old/path.md", "incorrect path"),
            (prepare.digest(upstream.encode()), "0" * 64, "incorrect sha256"),
            ("status: draft", "status: reviewed", "incorrect status"),
            ("print(1)", "print(2)", "Python examples differ"),
        ):
            with self.subTest(expected=expected):
                self.assertTrue(any(expected in error for error in check_packet.validate_candidate(
                    record, document.replace(old, new), upstream,
                )))

    def test_non_python_omission_preserves_position_among_repeated_languages(self):
        upstream = "```rust\nfirst()\n```\n```python\nprint(1)\n```\n```rust\nlast()\n```\n"
        record = {"targetPath": "new/path.md"}
        metadata = ("---\nkind: theory-translation\nsource:\n  repository: maths-cs-ai-compendium\n"
                    f"  path: new/path.md\n  branch: main\n  revision: {prepare.TARGET}\n"
                    f"  sha256: {prepare.digest(upstream.encode())}\nstatus: draft\n---\n")
        omitted = "<!-- learning-atlas: upstream-non-python omitted=rust -->"
        document = metadata + upstream.replace("```rust\nlast()\n```", omitted)
        self.assertEqual(check_packet.validate_candidate(record, document, upstream), [])
        reordered = metadata + "```rust\nfirst()\n```\n" + omitted + "\n```python\nprint(1)\n```\n"
        self.assertTrue(any("fenced-block roles differ" in error
                            for error in check_packet.validate_candidate(record, reordered, upstream)))

    def test_pseudocode_exception_is_bound_to_source_index_digest_and_notice(self):
        program = "def placeholder(...):\n    ...\n"
        upstream = f"# Source\n```python\n{program}```\n"
        record = {"targetPath": "example.md"}
        document = ("---\nkind: theory-translation\nsource:\n  repository: maths-cs-ai-compendium\n"
                    f"  path: example.md\n  branch: main\n  revision: {prepare.TARGET}\n"
                    f"  sha256: {prepare.digest(upstream.encode())}\nstatus: draft\n---\n" + upstream)
        with patch.object(check_packet, "PSEUDOCODE", {("example.md", 0): prepare.digest(program.encode())}):
            self.assertTrue(any("pseudocode notice" in error for error in
                                check_packet.validate_candidate(record, document, upstream)))
            annotated = document + check_packet.PSEUDOCODE_NOTICE
            self.assertEqual(check_packet.validate_candidate(record, annotated, upstream), [])
            with patch.object(check_packet, "PSEUDOCODE", {}):
                self.assertTrue(any("syntax" in error for error in
                                    check_packet.validate_candidate(record, annotated, upstream)))
            changed = annotated.replace("placeholder", "modified")
            self.assertTrue(any("syntax" in error for error in
                                check_packet.validate_candidate(record, changed, upstream)))


if __name__ == "__main__":
    unittest.main()
