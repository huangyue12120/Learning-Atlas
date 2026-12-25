import type { DatabaseSync } from "node:sqlite";
import { RequestError } from "./security.ts";
import { canonicalTheoryId } from "./theory-learning.ts";

export type TheoryNoteRecord = {
  id: number;
  theoryId: string;
  anchor: string;
  text: string;
  createdAt: string;
  contentFingerprint: string;
  stale?: boolean;
};

export type TheoryReviewRecord = TheoryNoteRecord & {
  resolved: boolean;
  resolvedAt: string | null;
};

export type TheoryTutorRecord = {
  id: number;
  theoryId: string;
  role: "user" | "assistant";
  text: string;
  anchor: string;
  createdAt: string;
  contentFingerprint: string;
  stale?: boolean;
};

export type TheoryDraft = {
  anchor: string;
  noteText: string;
  tutorText: string;
  reviewText: string;
  answers: Record<string, number>;
  predictions: Record<string, number>;
  openCards: string[];
  quizFingerprint: string;
};

export type TheoryQuizAttempt = {
  id?: number;
  theoryId: string;
  quizFingerprint: string;
  score: number;
  total: number;
  answers: number[];
  createdAt: string;
  stale?: boolean;
};

const text = (value: unknown, maximum: number, label: string, optional = false) => {
  if (optional && (value === undefined || value === null)) return "";
  if (typeof value !== "string" || value.length > maximum || (!optional && value.trim().length === 0) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) {
    throw new RequestError(400, `${label} 必须是有效文本。`);
  }
  return value;
};

const fingerprint = (value: unknown, optional = false) => {
  if (optional && value === undefined) return "";
  if (typeof value !== "string" || !/^[a-f0-9]{64}$/.test(value)) throw new RequestError(400, "正文指纹无效。");
  return value;
};

export function createTheoryLearnerTables(database: DatabaseSync) {
  if (Number(database.prepare("PRAGMA user_version").get()!.user_version) >= 2) return;
  database.exec("SAVEPOINT theory_learner_migration");
  try {
    database.exec(`
    CREATE TABLE IF NOT EXISTS theory_notes (
      id INTEGER PRIMARY KEY,
      theory_id TEXT NOT NULL,
      anchor TEXT NOT NULL DEFAULT '',
      text TEXT NOT NULL,
      created_at TEXT NOT NULL,
      content_fingerprint TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS theory_review_items (
      id INTEGER PRIMARY KEY,
      theory_id TEXT NOT NULL,
      anchor TEXT NOT NULL DEFAULT '',
      text TEXT NOT NULL,
      created_at TEXT NOT NULL,
      resolved INTEGER NOT NULL DEFAULT 0 CHECK(resolved IN (0, 1)),
      resolved_at TEXT,
      content_fingerprint TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS theory_drafts (
      theory_id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      content_fingerprint TEXT NOT NULL,
      updated_at TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS theory_tutor_messages (
      id INTEGER PRIMARY KEY,
      theory_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
      text TEXT NOT NULL,
      anchor TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      content_fingerprint TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS theory_quiz_attempts (
      id INTEGER PRIMARY KEY,
      theory_id TEXT NOT NULL,
      quiz_fingerprint TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      answers TEXT NOT NULL,
      created_at TEXT NOT NULL
    ) STRICT;
    PRAGMA user_version = 2;
    `);
    database.exec("RELEASE theory_learner_migration");
  } catch (error) {
    database.exec("ROLLBACK TO theory_learner_migration; RELEASE theory_learner_migration");
    throw error;
  }
}

function safeTheoryId(value: unknown) {
  return canonicalTheoryId(value);
}

function safeAnchor(value: unknown) {
  const anchor = text(value ?? "", 500, "小节定位", true);
  if (!/^[\p{Letter}\p{Number}-]*$/u.test(anchor)) throw new RequestError(400, "小节定位无效。");
  return anchor;
}

function safeTimestamp(value: unknown, label = "时间") {
  const valueText = text(value, 100, label);
  if (!Number.isFinite(Date.parse(valueText))) throw new RequestError(400, `${label}无效。`);
  return new Date(valueText).toISOString();
}

function normalizeDraft(value: unknown): TheoryDraft {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new RequestError(400, "理论阅读草稿必须是对象。");
  const data = value as Record<string, unknown>;
  const result: TheoryDraft = {
    anchor: safeAnchor(data.anchor),
    noteText: text(data.noteText ?? "", 2_000, "笔记草稿", true),
    tutorText: text(data.tutorText ?? "", 4_000, "助理草稿", true),
    reviewText: text(data.reviewText ?? "", 1_000, "复习草稿", true),
    answers: {}, predictions: {}, openCards: [],
    quizFingerprint: data.quizFingerprint === "" || data.quizFingerprint === undefined ? "" : fingerprint(data.quizFingerprint)
  };
  for (const key of ["answers", "predictions"] as const) {
    const values = data[key] ?? {};
    if (!values || typeof values !== "object" || Array.isArray(values) || Object.keys(values).length > 100) throw new RequestError(400, "理论测验草稿无效。");
    for (const [id, choice] of Object.entries(values)) {
      if (!/^[a-zA-Z0-9_-]{1,150}$/.test(id) || !Number.isInteger(choice) || (choice as number) < 0 || (choice as number) > 99) {
        throw new RequestError(400, "理论测验草稿选项无效。");
      }
      result[key][id] = choice as number;
    }
  }
  const openCards = data.openCards ?? [];
  if (!Array.isArray(openCards) || openCards.length > 200 || !openCards.every(item => typeof item === "string" && /^[a-z0-9-]{1,150}$/.test(item))) {
    throw new RequestError(400, "理论卡草稿无效。");
  }
  result.openCards = openCards as string[];
  return result;
}

export function emptyTheoryDraft(): TheoryDraft {
  return { anchor: "", noteText: "", tutorText: "", reviewText: "", answers: {}, predictions: {}, openCards: [], quizFingerprint: "" };
}

export function theoryDraft(database: DatabaseSync, theoryId: string, currentFingerprint: string, quizFingerprint = "") {
  theoryId = safeTheoryId(theoryId);
  const row = database.prepare("SELECT data, content_fingerprint AS fingerprint, updated_at AS updatedAt FROM theory_drafts WHERE theory_id = ?").get(theoryId) as { data: string; fingerprint: string; updatedAt: string } | undefined;
  if (!row) return { ...emptyTheoryDraft(), fingerprint: currentFingerprint, quizFingerprint, updatedAt: null, stale: false };
  let draft: TheoryDraft;
  try { draft = normalizeDraft(JSON.parse(row.data)); } catch { draft = emptyTheoryDraft(); }
  const stale = row.fingerprint !== currentFingerprint;
  if (stale) draft = { ...emptyTheoryDraft() };
  const quizStale = draft.quizFingerprint !== quizFingerprint;
  if (quizStale) draft = { ...draft, answers: {}, predictions: {} };
  return { ...draft, fingerprint: currentFingerprint, quizFingerprint, updatedAt: row.updatedAt, stale, quizStale };
}

export function saveTheoryDraft(database: DatabaseSync, theoryId: string, value: unknown, currentFingerprint: string, quizFingerprint = "") {
  theoryId = safeTheoryId(theoryId);
  const data = normalizeDraft(value);
  const supplied = (value as Record<string, unknown>).fingerprint;
  if (supplied !== currentFingerprint) throw new RequestError(409, "正文已更新，请刷新；旧草稿不会覆盖当前内容。");
  if (data.quizFingerprint !== quizFingerprint) throw new RequestError(409, "题库已更新，请刷新后重新作答。");
  const updatedAt = new Date().toISOString();
  database.prepare(`INSERT INTO theory_drafts (theory_id, data, content_fingerprint, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(theory_id) DO UPDATE SET data = excluded.data, content_fingerprint = excluded.content_fingerprint, updated_at = excluded.updated_at`)
    .run(theoryId, JSON.stringify(data), currentFingerprint, updatedAt);
  return { ...data, fingerprint: currentFingerprint, updatedAt, stale: false };
}

function noteFromRow(row: any, currentFingerprint?: string): TheoryNoteRecord {
  return { id: Number(row.id), theoryId: row.theoryId, anchor: row.anchor, text: row.text, createdAt: row.createdAt, contentFingerprint: row.contentFingerprint, ...(currentFingerprint !== undefined ? { stale: row.contentFingerprint !== currentFingerprint } : {}) };
}

export function theoryNotesFor(database: DatabaseSync, theoryId: string, currentFingerprint?: string) {
  theoryId = safeTheoryId(theoryId);
  return (database.prepare(`SELECT id, theory_id AS theoryId, anchor, text, created_at AS createdAt, content_fingerprint AS contentFingerprint FROM theory_notes WHERE theory_id = ? ORDER BY id DESC`).all(theoryId) as any[]).map(row => noteFromRow(row, currentFingerprint));
}

export function createTheoryNote(database: DatabaseSync, theoryId: string, body: Record<string, unknown> | null, currentFingerprint: string) {
  theoryId = safeTheoryId(theoryId);
  const noteText = text(body?.text, 2_000, "笔记");
  const anchor = safeAnchor(body?.anchor);
  const createdAt = new Date().toISOString();
  const result = database.prepare("INSERT INTO theory_notes (theory_id, anchor, text, created_at, content_fingerprint) VALUES (?, ?, ?, ?, ?)").run(theoryId, anchor, noteText, createdAt, currentFingerprint);
  return { id: Number(result.lastInsertRowid), theoryId, anchor, text: noteText, createdAt, contentFingerprint: currentFingerprint } satisfies TheoryNoteRecord;
}

function reviewFromRow(row: any, currentFingerprint?: string): TheoryReviewRecord {
  return { ...noteFromRow(row, currentFingerprint), resolved: row.resolved === 1, resolvedAt: row.resolvedAt };
}

export function theoryReviewItemsFor(database: DatabaseSync, theoryId: string, currentFingerprint?: string, includeResolved = false) {
  theoryId = safeTheoryId(theoryId);
  return (database.prepare(`SELECT id, theory_id AS theoryId, anchor, text, created_at AS createdAt, resolved, resolved_at AS resolvedAt, content_fingerprint AS contentFingerprint FROM theory_review_items WHERE theory_id = ? ${includeResolved ? "" : "AND resolved = 0"} ORDER BY id DESC`).all(theoryId) as any[]).map(row => reviewFromRow(row, currentFingerprint));
}

export function createTheoryReviewItem(database: DatabaseSync, theoryId: string, body: Record<string, unknown> | null, currentFingerprint: string) {
  theoryId = safeTheoryId(theoryId);
  const reviewText = text(body?.text, 1_000, "复习内容");
  const anchor = safeAnchor(body?.anchor);
  const existing = theoryReviewItemsFor(database, theoryId, currentFingerprint).find(item => !item.stale && item.text === reviewText && item.anchor === anchor);
  if (existing) return existing;
  const createdAt = new Date().toISOString();
  const result = database.prepare("INSERT INTO theory_review_items (theory_id, anchor, text, created_at, content_fingerprint) VALUES (?, ?, ?, ?, ?)").run(theoryId, anchor, reviewText, createdAt, currentFingerprint);
  return { id: Number(result.lastInsertRowid), theoryId, anchor, text: reviewText, createdAt, resolved: false, resolvedAt: null, contentFingerprint: currentFingerprint } satisfies TheoryReviewRecord;
}

export function resolveTheoryReviewItem(database: DatabaseSync, theoryId: string, id: number) {
  theoryId = safeTheoryId(theoryId);
  const resolvedAt = new Date().toISOString();
  const result = database.prepare("UPDATE theory_review_items SET resolved = 1, resolved_at = ? WHERE id = ? AND theory_id = ? AND resolved = 0").run(resolvedAt, id, theoryId);
  if (!result.changes) throw new RequestError(404, "理论复习项不存在。");
  return { resolvedAt };
}

export function deleteTheoryRecord(database: DatabaseSync, table: "theory_notes" | "theory_review_items", theoryId: string, id: number) {
  theoryId = safeTheoryId(theoryId);
  return database.prepare(`DELETE FROM ${table} WHERE id = ? AND theory_id = ?`).run(id, theoryId).changes > 0;
}

export function theoryTutorMessagesFor(database: DatabaseSync, theoryId: string, currentFingerprint?: string) {
  theoryId = safeTheoryId(theoryId);
  return (database.prepare("SELECT id, theory_id AS theoryId, role, text, anchor, created_at AS createdAt, content_fingerprint AS contentFingerprint FROM theory_tutor_messages WHERE theory_id = ? ORDER BY id").all(theoryId) as any[]).map(row => ({ ...noteFromRow(row, currentFingerprint), role: row.role } as TheoryTutorRecord));
}

export function saveTheoryTutorMessage(database: DatabaseSync, theoryId: string, role: "user" | "assistant", value: string, anchor: string, contentFingerprint: string) {
  theoryId = safeTheoryId(theoryId);
  value = text(value, 4_000, "助理消息");
  anchor = safeAnchor(anchor);
  const createdAt = new Date().toISOString();
  const result = database.prepare("INSERT INTO theory_tutor_messages (theory_id, role, text, anchor, created_at, content_fingerprint) VALUES (?, ?, ?, ?, ?, ?)").run(theoryId, role, value, anchor, createdAt, contentFingerprint);
  return { id: Number(result.lastInsertRowid), theoryId, role, text: value, anchor, createdAt, contentFingerprint } satisfies TheoryTutorRecord;
}

export function clearTheoryTutorMessages(database: DatabaseSync, theoryId: string) {
  theoryId = safeTheoryId(theoryId);
  return database.prepare("DELETE FROM theory_tutor_messages WHERE theory_id = ?").run(theoryId).changes;
}

export function deleteTheoryTutorMessage(database: DatabaseSync, theoryId: string, id: number) {
  theoryId = safeTheoryId(theoryId);
  return database.prepare("DELETE FROM theory_tutor_messages WHERE id = ? AND theory_id = ?").run(id, theoryId).changes > 0;
}

export function theoryQuizAttemptsFor(database: DatabaseSync, theoryId: string, quizFingerprint?: string) {
  theoryId = safeTheoryId(theoryId);
  return (database.prepare("SELECT id, theory_id AS theoryId, quiz_fingerprint AS quizFingerprint, score, total, answers, created_at AS createdAt FROM theory_quiz_attempts WHERE theory_id = ? ORDER BY id DESC").all(theoryId) as any[]).flatMap(row => {
    try { return [{ id: Number(row.id), theoryId: row.theoryId, quizFingerprint: row.quizFingerprint, score: row.score, total: row.total, answers: JSON.parse(row.answers), createdAt: row.createdAt, stale: quizFingerprint !== undefined ? row.quizFingerprint !== quizFingerprint : false } satisfies TheoryQuizAttempt]; }
    catch { return []; }
  });
}

export function saveTheoryQuizAttempt(database: DatabaseSync, attempt: TheoryQuizAttempt) {
  const theoryId = safeTheoryId(attempt.theoryId);
  if (!/^[a-f0-9]{64}$/.test(attempt.quizFingerprint) || !Number.isInteger(attempt.score) || !Number.isInteger(attempt.total) || attempt.total < 1 || attempt.total > 50 || attempt.score < 0 || attempt.score > attempt.total || !Array.isArray(attempt.answers) || attempt.answers.length !== attempt.total || !attempt.answers.every(answer => Number.isInteger(answer) && answer >= 0 && answer < 8)) throw new RequestError(400, "理论测验结果无效。");
  const createdAt = new Date().toISOString();
  const result = database.prepare("INSERT INTO theory_quiz_attempts (theory_id, quiz_fingerprint, score, total, answers, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(theoryId, attempt.quizFingerprint, attempt.score, attempt.total, JSON.stringify(attempt.answers), createdAt);
  return { ...attempt, id: Number(result.lastInsertRowid), theoryId, createdAt };
}

export function exportedTheoryNotes(database: DatabaseSync) { return database.prepare("SELECT id, theory_id AS theoryId, anchor, text, created_at AS createdAt, content_fingerprint AS contentFingerprint FROM theory_notes ORDER BY theoryId, id").all() as TheoryNoteRecord[]; }
export function exportedTheoryReviewItems(database: DatabaseSync) { return (database.prepare("SELECT id, theory_id AS theoryId, anchor, text, created_at AS createdAt, resolved, resolved_at AS resolvedAt, content_fingerprint AS contentFingerprint FROM theory_review_items ORDER BY theoryId, id").all() as any[]).map(row => reviewFromRow(row)); }
export function exportedTheoryTutorMessages(database: DatabaseSync) { return database.prepare("SELECT id, theory_id AS theoryId, role, text, anchor, created_at AS createdAt, content_fingerprint AS contentFingerprint FROM theory_tutor_messages ORDER BY theoryId, id").all() as TheoryTutorRecord[]; }
export function exportedTheoryDrafts(database: DatabaseSync) { return (database.prepare("SELECT theory_id AS theoryId, data, content_fingerprint AS fingerprint, updated_at AS updatedAt FROM theory_drafts ORDER BY theoryId").all() as any[]).map(row => ({ theoryId: row.theoryId, data: normalizeDraft(JSON.parse(row.data)), fingerprint: row.fingerprint, updatedAt: row.updatedAt })); }
export function exportedTheoryQuizAttempts(database: DatabaseSync) { return theoryQuizAttemptsForExport(database); }
function theoryQuizAttemptsForExport(database: DatabaseSync) { return (database.prepare("SELECT id, theory_id AS theoryId, quiz_fingerprint AS quizFingerprint, score, total, answers, created_at AS createdAt FROM theory_quiz_attempts ORDER BY theoryId, id").all() as any[]).map(row => ({ ...row, id: Number(row.id), answers: JSON.parse(row.answers) })); }

export function restoreTheoryLearnerRows(database: DatabaseSync, data: { notes: any[]; reviewItems: any[]; drafts: any[]; tutorMessages: any[]; quizAttempts: any[] }) {
  const parseRows = (rows: unknown, key: string) => {
    if (!Array.isArray(rows) || rows.length > 10_000) throw new RequestError(400, `${key} 必须是不超过 10000 条记录的数组。`);
    if (rows.some(row => !row || typeof row !== "object" || Array.isArray(row))) throw new RequestError(400, `${key} 的记录必须是对象。`);
    if (key !== "theoryDrafts" && (rows.some(row => !Number.isSafeInteger(row.id) || row.id < 1) || new Set(rows.map(row => row.id)).size !== rows.length)) {
      throw new RequestError(400, `${key} 的记录标识无效或重复。`);
    }
    return rows;
  };
  const notes = parseRows(data.notes, "theoryNotes").map(row => ({ id: row.id, theoryId: safeTheoryId(row.theoryId), anchor: safeAnchor(row.anchor), text: text(row.text, 2_000, "笔记"), createdAt: safeTimestamp(row.createdAt), contentFingerprint: fingerprint(row.contentFingerprint) }));
  const reviewItems = parseRows(data.reviewItems, "theoryReviewItems").map(row => {
    if (typeof row.resolved !== "boolean") throw new RequestError(400, "理论复习项状态无效。");
    const resolvedAt = row.resolved ? safeTimestamp(row.resolvedAt) : null;
    if (!row.resolved && row.resolvedAt !== null) throw new RequestError(400, "未完成理论复习项不能有完成时间。");
    return { id: row.id, theoryId: safeTheoryId(row.theoryId), anchor: safeAnchor(row.anchor), text: text(row.text, 1_000, "复习内容"), createdAt: safeTimestamp(row.createdAt), resolved: row.resolved, resolvedAt, contentFingerprint: fingerprint(row.contentFingerprint) };
  });
  const drafts = parseRows(data.drafts, "theoryDrafts").map(row => ({ theoryId: safeTheoryId(row.theoryId), data: normalizeDraft(row.data), fingerprint: fingerprint(row.fingerprint), updatedAt: safeTimestamp(row.updatedAt) }));
  if (new Set(drafts.map(row => row.theoryId)).size !== drafts.length) throw new RequestError(400, "不能重复导入同一篇理论的草稿。");
  const tutorMessages = parseRows(data.tutorMessages, "theoryTutorMessages").map(row => {
    if (row.role !== "user" && row.role !== "assistant") throw new RequestError(400, "理论助理消息角色无效。");
    return { id: row.id, theoryId: safeTheoryId(row.theoryId), role: row.role, text: text(row.text, 4_000, "助理消息"), anchor: safeAnchor(row.anchor), createdAt: safeTimestamp(row.createdAt), contentFingerprint: fingerprint(row.contentFingerprint) };
  });
  const quizAttempts = parseRows(data.quizAttempts, "theoryQuizAttempts").map(row => {
    if (!Array.isArray(row.answers) || !row.answers.every((answer: unknown) => Number.isInteger(answer) && (answer as number) >= 0 && (answer as number) < 8) || !Number.isInteger(row.score) || !Number.isInteger(row.total) || row.total < 1 || row.total > 50 || row.answers.length !== row.total || row.score < 0 || row.score > row.total) throw new RequestError(400, "理论测验记录无效。");
    return { id: row.id, theoryId: safeTheoryId(row.theoryId), quizFingerprint: fingerprint(row.quizFingerprint), score: row.score, total: row.total, answers: row.answers, createdAt: safeTimestamp(row.createdAt) };
  });
  database.exec("DELETE FROM theory_notes; DELETE FROM theory_review_items; DELETE FROM theory_drafts; DELETE FROM theory_tutor_messages; DELETE FROM theory_quiz_attempts;");
  const noteInsert = database.prepare("INSERT INTO theory_notes (id, theory_id, anchor, text, created_at, content_fingerprint) VALUES (?, ?, ?, ?, ?, ?)");
  notes.forEach(row => noteInsert.run(row.id, row.theoryId, row.anchor, row.text, row.createdAt, row.contentFingerprint));
  const reviewInsert = database.prepare("INSERT INTO theory_review_items (id, theory_id, anchor, text, created_at, resolved, resolved_at, content_fingerprint) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  reviewItems.forEach(row => reviewInsert.run(row.id, row.theoryId, row.anchor, row.text, row.createdAt, Number(row.resolved), row.resolvedAt, row.contentFingerprint));
  const draftInsert = database.prepare("INSERT INTO theory_drafts (theory_id, data, content_fingerprint, updated_at) VALUES (?, ?, ?, ?)");
  drafts.forEach(row => draftInsert.run(row.theoryId, JSON.stringify(row.data), row.fingerprint, row.updatedAt));
  const messageInsert = database.prepare("INSERT INTO theory_tutor_messages (id, theory_id, role, text, anchor, created_at, content_fingerprint) VALUES (?, ?, ?, ?, ?, ?, ?)");
  tutorMessages.forEach(row => messageInsert.run(row.id, row.theoryId, row.role, row.text, row.anchor, row.createdAt, row.contentFingerprint));
  const attemptInsert = database.prepare("INSERT INTO theory_quiz_attempts (id, theory_id, quiz_fingerprint, score, total, answers, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
  quizAttempts.forEach(row => attemptInsert.run(row.id, row.theoryId, row.quizFingerprint, row.score, row.total, JSON.stringify(row.answers), row.createdAt));
  return { notes: notes.length, reviewItems: reviewItems.length, drafts: drafts.length, tutorMessages: tutorMessages.length, quizAttempts: quizAttempts.length };
}

export function hasTheoryLearnerData(database: DatabaseSync, theoryId: string) {
  return ["theory_notes", "theory_review_items", "theory_drafts", "theory_tutor_messages", "theory_quiz_attempts"]
    .some(table => Boolean(database.prepare(`SELECT 1 FROM ${table} WHERE theory_id = ? LIMIT 1`).get(theoryId)));
}
