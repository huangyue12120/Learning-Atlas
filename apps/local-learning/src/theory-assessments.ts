import { createHash } from "node:crypto";
import { join } from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { RequestError } from "./security.ts";
import { canonicalTheoryId } from "./theory-learning.ts";
import { theoryStructure } from "./theory-structure.ts";
import { markdownSections } from "../public/heading-anchors.js";

export type TheoryAssessmentEvidence = {
  heading: string;
  anchor: string;
  quote: string;
  reviewNote: string;
};

export type TheoryAssessmentQuestion = {
  id: string;
  stage: "pre" | "check" | "post";
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  evidence: TheoryAssessmentEvidence;
};

export type TheoryAssessment = {
  status: "reviewed";
  theoryId: string;
  source: { repository: string; path: string; revision: string; sha256: string };
  fingerprint: string;
  questions: TheoryAssessmentQuestion[];
};

function normalized(value: string) { return value.replace(/[\s`*_]/g, ""); }

function assessmentPath(root: string, theoryId: string) {
  return join(root, "content/assessments/theory", theoryId.replace(/^theory\//, ""), "zh.json");
}

export function theoryAssessmentFingerprint(questions: TheoryAssessmentQuestion[]) {
  return createHash("sha256").update(JSON.stringify(questions)).digest("hex");
}

export function loadTheoryAssessment(root: string, requestedTheoryId: string, sourceDirectory: string, translationDirectory: string): TheoryAssessment | null {
  let theoryId: string;
  try { theoryId = canonicalTheoryId(requestedTheoryId); } catch { return null; }
  const file = assessmentPath(root, theoryId);
  if (!existsSync(file)) return null;
  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as any;
    if (raw.status !== "reviewed" || raw.kind !== "theory-assessment" || raw.theoryId !== theoryId || !raw.source ||
      typeof raw.reviewedBy !== "string" || !raw.reviewedBy.trim() || raw.reviewedBy.length > 200 ||
      typeof raw.reviewedAt !== "string" || !Number.isFinite(Date.parse(raw.reviewedAt)) ||
      typeof raw.translationSha256 !== "string" || !Array.isArray(raw.questions) || raw.questions.length < 1 || raw.questions.length > 50) return null;
    const sourcePath = theoryStructure.byId.get(theoryId)?.targetPath;
    if (!sourcePath || raw.source.path !== sourcePath || !/^[a-f0-9]{40}$/.test(raw.source.revision ?? "")) return null;
    const sourceFile = join(sourceDirectory, sourcePath);
    if (raw.source.repository !== "maths-cs-ai-compendium" || !existsSync(sourceFile) || typeof raw.source.sha256 !== "string") return null;
    const sourceHash = createHash("sha256").update(readFileSync(sourceFile)).digest("hex");
    if (sourceHash !== raw.source.sha256) return null;
    const translationFile = join(translationDirectory, theoryId.replace(/^theory\//, ""), "zh.md");
    if (!existsSync(translationFile)) return null;
    const translation = readFileSync(translationFile, "utf8");
    if (createHash("sha256").update(translation).digest("hex") !== raw.translationSha256) return null;
    const document = translation.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!document || !/^status: reviewed$/m.test(document[1]) || !document[1].includes(`  sha256: ${sourceHash}`) ||
      !document[1].includes(`  path: ${sourcePath}`) || !document[1].includes("  branch: main") ||
      !document[1].includes("  repository: maths-cs-ai-compendium")) return null;
    const body = document[2];
    const sections = markdownSections(body);
    const hasBody = (value: string) => Boolean(value.replace(/<!--[\s\S]*?-->/g, "").replace(/^#{1,6}\s.*$/gm, "").trim());
    if (!hasBody(body) || !hasBody(readFileSync(sourceFile, "utf8")) || body.includes("待中文复核")) return null;
    const questions = raw.questions as TheoryAssessmentQuestion[];
    const valid = questions.every(question => question && typeof question.id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(question.id) &&
      ["pre", "check", "post"].includes(question.stage) && typeof question.question === "string" && question.question.length > 0 && question.question.length <= 1_000 &&
      Array.isArray(question.options) && question.options.length >= 2 && question.options.length <= 8 && question.options.every((option: unknown) => typeof option === "string" && option.length > 0 && option.length <= 500) &&
      Number.isInteger(question.correct) && question.correct >= 0 && question.correct < question.options.length && typeof question.explanation === "string" && question.explanation.length > 0 && question.explanation.length <= 2_000 &&
      question.evidence && typeof question.evidence.heading === "string" && /^[a-zA-Z0-9\u3400-\u9fff][^\u0000-\u001f]{0,200}$/.test(question.evidence.heading) &&
      typeof question.evidence.anchor === "string" && /^[\p{Letter}\p{Number}-]{1,200}$/u.test(question.evidence.anchor) && typeof question.evidence.quote === "string" && question.evidence.quote.length >= 8 && question.evidence.quote.length <= 1_000 &&
      typeof question.evidence.reviewNote === "string" && question.evidence.reviewNote.trim().length > 0 &&
      sections.some(section => section.id === question.evidence.anchor && section.title === question.evidence.heading && normalized(section.markdown).includes(normalized(question.evidence.quote))));
    if (!valid || new Set(questions.map(question => question.id)).size !== questions.length) return null;
    return {
      status: "reviewed",
      theoryId,
      source: { repository: raw.source.repository, path: sourcePath, revision: typeof raw.source.revision === "string" ? raw.source.revision : "", sha256: raw.source.sha256 },
      fingerprint: createHash("sha256").update(`${sourceHash}\n${body}\n${theoryAssessmentFingerprint(questions)}`).digest("hex"),
      questions
    };
  } catch { return null; }
}

export function publicTheoryAssessment(assessment: TheoryAssessment | null) {
  if (!assessment) return { status: "unavailable" as const, fingerprint: "", questions: [] };
  return { status: assessment.status, fingerprint: assessment.fingerprint, questions: assessment.questions.map(({ id, stage, question, options }) => ({ id, stage, question, options })) };
}

export function selectedTheoryQuizAnswers(assessment: TheoryAssessment, answers: Record<string, unknown>) {
  const selected = assessment.questions.map(question => answers[question.id]);
  if (selected.some((answer, index) => !Number.isInteger(answer) || (answer as number) < 0 || (answer as number) >= assessment.questions[index].options.length)) {
    throw new RequestError(400, "请完成每一道理论题后再提交。");
  }
  return selected as number[];
}

export function theoryAssessmentResult(assessment: TheoryAssessment, selected: number[]) {
  const results = assessment.questions.map((question, index) => ({
    id: question.id,
    stage: question.stage,
    selected: selected[index],
    correctOption: question.correct,
    correct: selected[index] === question.correct,
    explanation: question.explanation,
    evidence: question.evidence
  }));
  return { score: results.filter(result => result.correct).length, total: results.length, results };
}
