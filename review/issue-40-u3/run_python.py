#!/usr/bin/env python3
"""Execute frozen Python examples individually and retain failures as evidence."""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
import os
from pathlib import Path
import subprocess
import time

import prepare


BOOTSTRAP = """
import os
import resource
import runpy
resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
resource.setrlimit(resource.RLIMIT_FSIZE, (16777216, 16777216))
runpy.run_path("example.py", run_name="__main__")
"""


def execute(task):
    record, index, program, args = task
    folder = args.output / record["theoryId"] / f"python-{index + 1:02d}"
    folder.mkdir(parents=True)
    (folder / "example.py").write_text(program)
    environment = {
        **os.environ,
        "MPLBACKEND": "Agg",
        "MPLCONFIGDIR": str(folder / "matplotlib"),
        "XDG_CACHE_HOME": str(folder / "cache"),
        "CUDA_VISIBLE_DEVICES": "",
        "JAX_PLATFORMS": "cpu",
        "OMP_NUM_THREADS": "1",
        "OPENBLAS_NUM_THREADS": "1",
        "MKL_NUM_THREADS": "1",
        "TOKENIZERS_PARALLELISM": "false",
    }
    started = time.monotonic()
    with (folder / "stdout.txt").open("w") as stdout, (folder / "stderr.txt").open("w") as stderr:
        try:
            process = subprocess.run(
                [str(args.python), "-c", BOOTSTRAP], cwd=folder, env=environment,
                stdin=subprocess.DEVNULL, stdout=stdout, stderr=stderr, timeout=args.timeout,
            )
            status = "passed" if process.returncode == 0 else "failed"
            returncode = process.returncode
        except subprocess.TimeoutExpired:
            status, returncode = "timeout", None
    result = {
        "theoryId": record["theoryId"], "index": index + 1,
        "candidateSha256": record["candidateSha256"],
        "programSha256": prepare.digest(program.encode()),
        "status": status, "returncode": returncode,
        "seconds": round(time.monotonic() - started, 3),
        "stdout": (folder / "stdout.txt").read_text(errors="replace"),
        "stderr": (folder / "stderr.txt").read_text(errors="replace"),
    }
    (folder / "result.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
    print(f'{record["theoryId"]}/python-{index + 1:02d}: {status}', flush=True)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("packet", type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--python", required=True, type=Path)
    parser.add_argument("--timeout", type=int, default=30)
    parser.add_argument("--workers", type=int, default=2)
    args = parser.parse_args()
    args.packet = args.packet.resolve()
    args.output = args.output.resolve()
    args.python = args.python.absolute()
    if args.output.exists() or args.output.is_relative_to(prepare.ROOT):
        parser.error("output must be a new directory outside the repository")
    args.output.mkdir(parents=True)
    records = json.loads((args.packet / "inventory.json").read_text())
    tasks = [
        (record, index, program, args)
        for record in records if record["targetPath"]
        for index, program in enumerate(
            match[2] for match in prepare.FENCE.finditer(
                (args.packet / record["theoryId"] / "candidate-zh.md").read_text()
            ) if match[1].strip() == "python"
        )
    ]
    with ThreadPoolExecutor(max_workers=args.workers) as executor:
        results = list(executor.map(execute, tasks))
    report = {
        "reviewedOn": date.today().isoformat(),
        "python": str(args.python),
        "mode": "individual unchanged examples; CPU; Agg; closed stdin",
        "timeoutSeconds": args.timeout,
        "inventorySha256": prepare.digest((args.packet / "inventory.json").read_bytes()),
        "results": results,
    }
    (args.output / "results.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
