import type { DatabaseSync } from "node:sqlite";
import { RequestError } from "./security.ts";
import { theoryStructure } from "./theory-structure.ts";

export type TheoryLearningState = {
  theoryId: string;
  completed: boolean;
  review: boolean;
  readingPosition: number;
  readingPercent: number;
  anchor: string;
  anchorOffset: number;
  fingerprint: string;
  sourceLessonId: string | null;
  lastReadAt: string | null;
  updatedAt: string | null;
};

const stateColumns = `theory_id AS theoryId, completed, review, reading_position AS readingPosition,
  reading_percent AS readingPercent, anchor, anchor_offset AS anchorOffset, fingerprint,
  source_lesson_id AS sourceLessonId, last_read_at AS lastReadAt, updated_at AS updatedAt`;

export function canonicalTheoryId(value: unknown) {
  if (typeof value !== "string" || value.length > 200 || !/^theory\/[a-z0-9-]+\/[a-z0-9-]+$/.test(value)) {
    throw new RequestError(400, "理论标识无效。");
  }
  return theoryStructure.byId.get(value)?.theoryId ?? value;
}

export function migrateTheoryLearning(database: DatabaseSync) {
  const version = Number((database.prepare("PRAGMA user_version").get() as { user_version: number }).user_version);
  if (version > 1) throw new Error("学习数据库版本高于当前应用，请使用更新版本打开。");
  if (version === 1) return;
  database.exec("BEGIN IMMEDIATE");
  try {
    database.exec(`CREATE TABLE theory_learning_state (
      theory_id TEXT PRIMARY KEY,
      completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
      review INTEGER NOT NULL DEFAULT 0 CHECK(review IN (0, 1)),
      reading_position INTEGER NOT NULL DEFAULT 0,
      reading_percent REAL NOT NULL DEFAULT 0,
      anchor TEXT NOT NULL DEFAULT '',
      anchor_offset INTEGER NOT NULL DEFAULT 0,
      fingerprint TEXT NOT NULL DEFAULT '',
      source_lesson_id TEXT,
      last_read_at TEXT,
      updated_at TEXT NOT NULL
    ) STRICT;
    PRAGMA user_version = 1;`);
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

function stateFromRow(row: Record<string, any>): TheoryLearningState {
  return { ...row, completed: row.completed === 1, review: row.review === 1 } as TheoryLearningState;
}

export function theoryLearningStates(database: DatabaseSync) {
  return database.prepare(`SELECT ${stateColumns} FROM theory_learning_state ORDER BY theory_id`)
    .all().map(row => stateFromRow(row));
}

export function theoryStateFor(database: DatabaseSync, theoryId: string): TheoryLearningState {
  theoryId = canonicalTheoryId(theoryId);
  const row = database.prepare(`SELECT ${stateColumns} FROM theory_learning_state WHERE theory_id = ?`).get(theoryId);
  return row ? stateFromRow(row) : {
    theoryId, completed: false, review: false, readingPosition: 0, readingPercent: 0,
    anchor: "", anchorOffset: 0, fingerprint: "", sourceLessonId: null, lastReadAt: null, updatedAt: null
  };
}

export function saveTheoryFlags(database: DatabaseSync, theoryId: string, body: Record<string, unknown> | null) {
  if (typeof body?.completed !== "boolean" || typeof body.review !== "boolean") {
    throw new RequestError(400, "理解与复习状态必须是布尔值。");
  }
  theoryId = canonicalTheoryId(theoryId);
  database.prepare(`INSERT INTO theory_learning_state (theory_id, completed, review, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(theory_id) DO UPDATE SET completed = excluded.completed, review = excluded.review, updated_at = excluded.updated_at`)
    .run(theoryId, Number(body.completed), Number(body.review), new Date().toISOString());
  return theoryStateFor(database, theoryId);
}

export function theoryReadingFrom(body: Record<string, unknown> | null, allowEmptyFingerprint = false) {
  const readingPosition = body?.readingPosition;
  const readingPercent = body?.readingPercent;
  const anchor = body?.anchor;
  const anchorOffset = body?.anchorOffset;
  const fingerprint = body?.fingerprint;
  const sourceLessonId = body?.sourceLessonId;
  if (typeof readingPosition !== "number" || !Number.isSafeInteger(readingPosition) || readingPosition < 0 || readingPosition > 10_000_000 ||
      typeof readingPercent !== "number" || !Number.isFinite(readingPercent) || readingPercent < 0 || readingPercent > 100 ||
      typeof anchor !== "string" || anchor.length > 500 || /[\u0000-\u001f]/.test(anchor) ||
      typeof anchorOffset !== "number" || !Number.isSafeInteger(anchorOffset) || Math.abs(anchorOffset) > 10_000_000 ||
      typeof fingerprint !== "string" || !(/^[a-f0-9]{64}$/.test(fingerprint) || (allowEmptyFingerprint && fingerprint === "")) ||
      !(sourceLessonId === null || (typeof sourceLessonId === "string" && sourceLessonId.length <= 200 && /^practice\/[a-z0-9-]+\/[a-z0-9-]+$/.test(sourceLessonId)))) {
    throw new RequestError(400, "理论阅读位置、百分比、锚点、正文指纹或来源课程无效。");
  }
  return { readingPosition, readingPercent: Math.round(readingPercent * 10) / 10, anchor, anchorOffset, fingerprint, sourceLessonId };
}

export function saveTheoryReading(database: DatabaseSync, theoryId: string, reading: ReturnType<typeof theoryReadingFrom>) {
  theoryId = canonicalTheoryId(theoryId);
  const timestamp = new Date().toISOString();
  database.prepare(`INSERT INTO theory_learning_state
    (theory_id, reading_position, reading_percent, anchor, anchor_offset, fingerprint, source_lesson_id, last_read_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(theory_id) DO UPDATE SET reading_position = excluded.reading_position, reading_percent = excluded.reading_percent,
      anchor = excluded.anchor, anchor_offset = excluded.anchor_offset, fingerprint = excluded.fingerprint,
      source_lesson_id = excluded.source_lesson_id, last_read_at = excluded.last_read_at, updated_at = excluded.updated_at`)
    .run(theoryId, reading.readingPosition, reading.readingPercent, reading.anchor, reading.anchorOffset, reading.fingerprint,
      reading.sourceLessonId, timestamp, timestamp);
  return theoryStateFor(database, theoryId);
}

export function restoredTheoryStates(rows: Record<string, unknown>[]) {
  const seen = new Set<string>();
  return rows.map(row => {
    const theoryId = canonicalTheoryId(row.theoryId);
    if (seen.has(theoryId)) throw new RequestError(400, "理论备份包含重复标识或指向同一条目的别名。");
    seen.add(theoryId);
    if (typeof row.completed !== "boolean" || typeof row.review !== "boolean" ||
        typeof row.updatedAt !== "string" || !Number.isFinite(Date.parse(row.updatedAt)) ||
        !(row.lastReadAt === null || (typeof row.lastReadAt === "string" && Number.isFinite(Date.parse(row.lastReadAt))))) {
      throw new RequestError(400, "理论备份包含无效状态或时间。");
    }
    return {
      theoryId, completed: row.completed, review: row.review, ...theoryReadingFrom(row, true),
      updatedAt: new Date(row.updatedAt).toISOString(), lastReadAt: row.lastReadAt === null ? null : new Date(row.lastReadAt).toISOString()
    } satisfies TheoryLearningState;
  });
}

export function replaceTheoryStates(database: DatabaseSync, states: TheoryLearningState[]) {
  database.exec("DELETE FROM theory_learning_state");
  const insert = database.prepare(`INSERT INTO theory_learning_state
    (theory_id, completed, review, reading_position, reading_percent, anchor, anchor_offset, fingerprint, source_lesson_id, last_read_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const state of states) {
    insert.run(state.theoryId, Number(state.completed), Number(state.review), state.readingPosition, state.readingPercent,
      state.anchor, state.anchorOffset, state.fingerprint, state.sourceLessonId, state.lastReadAt, state.updatedAt);
  }
}
