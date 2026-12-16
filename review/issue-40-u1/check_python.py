#!/usr/bin/env python3
"""Run available frozen U1 Python sources without fetching or moving submodules."""

import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

from prepare import FREEZE_SHA256, ROOT, digest, isolated_output, source


def execute(command, directory):
    try:
        result = subprocess.run(command, cwd=directory, capture_output=True, text=True, timeout=30)
        return {"command": command, "status": "passed" if result.returncode == 0 else "failed",
                "returncode": result.returncode, "stdout": result.stdout, "stderr": result.stderr}
    except subprocess.TimeoutExpired:
        return {"command": command, "status": "timeout"}


def verify():
    raw = (ROOT / "docs/issue-40-upstream-impact.json").read_bytes()
    if digest(raw) != FREEZE_SHA256:
        raise ValueError("U0 frozen manifest changed")
    manifest = json.loads(raw)["repositories"][0]
    repository, target = manifest["repository"], manifest["target"]
    records = []
    commands = []
    with tempfile.TemporaryDirectory(prefix="atlas-u1-python-check-") as temporary:
        workspace = Path(temporary)
        for change in manifest["practice_catalog"]["python_changes"]:
            path = change["new_path"]
            blob = subprocess.check_output(
                ["git", "--no-lazy-fetch", "-C", str(ROOT / repository), "rev-parse", f"{target}:{path}"],
                text=True,
            ).strip()
            record = {"path": path, "blob": blob}
            records.append(record)
            try:
                content = source(repository, target, path)
            except subprocess.CalledProcessError:
                record["status"] = "missing-object-not-fetched"
                continue
            destination = workspace / path
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_bytes(content)
            record.update(status="available", sha256=digest(content))
        for record in records:
            if record["status"] != "available":
                continue
            path = Path(record["path"])
            if path.name == "main.py":
                result = execute([sys.executable, "-B", "main.py"], (workspace / path).parent)
            elif path.name == "test_main.py":
                result = execute([sys.executable, "-B", "-m", "unittest", "discover", "-s", "tests", "-v"],
                                 (workspace / path).parent.parent)
                if result["status"] == "passed" and "Ran 0 tests" in result["stderr"]:
                    result["status"] = "failed-zero-tests"
            else:
                raise ValueError(f"unreviewed Python entry: {path}")
            commands.append({"source_path": record["path"], **result})
    complete = all(record["status"] == "available" for record in records)
    complete = complete and len(commands) == len(records) and all(command["status"] == "passed" for command in commands)
    return {"frozenManifestSha256": FREEZE_SHA256, "target": target, "networkFetch": False,
            "status": "passed" if complete else "incomplete-or-failed", "sources": records, "commands": commands}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True, help="new isolated JSON report path")
    args = parser.parse_args()
    output = args.output.resolve()
    if not isolated_output(output):
        parser.error("output must be a new isolated file")
    result = verify()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"status": result["status"], "sources": len(result["sources"]),
                      "commandsPassed": sum(command["status"] == "passed" for command in result["commands"]),
                      "missingObjects": [record["blob"] for record in result["sources"]
                                         if record["status"] != "available"]}, ensure_ascii=False))
    return 0 if result["status"] == "passed" else 1


if __name__ == "__main__":
    sys.exit(main())
