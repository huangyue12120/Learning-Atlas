#!/usr/bin/env python3
"""Print complete question and section evidence for a bounded review batch."""

import argparse
import json
from pathlib import Path

import prepare


def packet(candidate, lesson, compact=False):
    relative = Path("content")
    mapping = (prepare.ROOT / relative / "assessment-links/practice" / lesson / "links.json").read_bytes()
    translation_path = relative / "translations/practice" / lesson / "zh.md"
    translation = (candidate / translation_path if (candidate / translation_path).is_file()
                   else prepare.ROOT / translation_path).read_bytes()
    assessment_path = relative / "assessments/practice" / lesson / "zh.json"
    assessment = (candidate / assessment_path if (candidate / assessment_path).is_file()
                  else prepare.ROOT / assessment_path).read_bytes()
    structural = prepare.module("check_translation_correspondence")
    evidence = prepare.module("assessment_review")
    sections = {part["headingId"]: part["source"] for part in evidence.sections(structural.body(translation.decode()))}
    questions = {question["id"]: question for question in prepare.questions(assessment)}
    print(f"LESSON {lesson}\nINPUT {prepare.digest(bytes([0]).join((mapping, translation, assessment)))}")
    printed = set()
    for link in json.loads(mapping)["links"]:
        question = questions[link["id"]]
        print(f"ID {link['id']} CORRECT {question['correct']}\nQ {question['question']}")
        for index, option in enumerate(question["options"]):
            if not compact or index == question["correct"]:
                print(f"{index}: {option}")
        print(f"EXPLANATION {question['explanation']}\nANCHOR {link['headingId']}\nQUOTE {link['quote']}")
        if not compact and link["headingId"] not in printed:
            print(sections.get(link["headingId"], "MISSING SECTION"))
            printed.add(link["headingId"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidate", type=Path, required=True)
    parser.add_argument("--compact", action="store_true")
    parser.add_argument("lessons", nargs="+")
    args = parser.parse_args()
    for lesson in args.lessons:
        packet(args.candidate, lesson, args.compact)
