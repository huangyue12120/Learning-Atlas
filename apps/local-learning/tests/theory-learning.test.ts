import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { createApp, publishableTheoryDocument } from "../src/server.ts";
import { canonicalTheoryId, migrateTheoryLearning, theoryStateFor } from "../src/theory-learning.ts";
import { theoryStructure } from "../src/theory-structure.ts";

const moved = theoryStructure.bySource.get("chapter 09 - audio and speech/01. digital signal processing.md")!;
const lessonId = "practice/06-speech-and-audio/02-spectrograms-mel-features";
const query = (theoryId = moved.theoryId) => `?theoryId=${encodeURIComponent(theoryId)}`;
const emptyV3 = () => ({ schemaVersion: 3, learningStates: [], notes: [], tutorMessages: [], reviewItems: [], quizAttempts: [] });

async function fixture(context: TestContext, directory = mkdtempSync(join(tmpdir(), "atlas-theory-state-"))) {
  const app = createApp(directory);
  const server = createServer((request, response) => void app.handler(request, response));
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  context.after(async () => {
    await new Promise<void>(resolve => server.close(() => resolve()));
    app.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const baseUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const api = async (path: string, method = "GET", body?: unknown) => {
    const response = await fetch(baseUrl + path, {
      method,
      ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    });
    return { status: response.status, data: await response.json() };
  };
  const reading = async () => ({
    readingPosition: 840, readingPercent: 37.5, anchor: "离散傅里叶变换", anchorOffset: -90,
    fingerprint: (await api(`/api/theory/content${query()}`)).data.fingerprint, sourceLessonId: lessonId
  });
  return { api, directory, baseUrl, reading };
}

test("R0 migrates a pre-theory database without changing practice state and survives restart", () => {
  const directory = mkdtempSync(join(tmpdir(), "atlas-theory-migration-"));
  try {
    let database = new DatabaseSync(join(directory, "learning-atlas.sqlite"));
    database.exec("CREATE TABLE learning_state (lesson_id TEXT PRIMARY KEY, completed INTEGER NOT NULL DEFAULT 0, review INTEGER NOT NULL DEFAULT 0) STRICT");
    database.prepare("INSERT INTO learning_state VALUES (?, 1, 1)").run(lessonId);
    database.close();
    const app = createApp(directory);
    app.close();
    database = new DatabaseSync(join(directory, "learning-atlas.sqlite"));
    assert.equal(database.prepare("PRAGMA user_version").get()!.user_version, 1);
    assert.deepEqual({ ...database.prepare("SELECT * FROM learning_state").get() }, {
      lesson_id: lessonId, completed: 1, review: 1, reading_position: 0
    });
    database.prepare("INSERT INTO theory_learning_state (theory_id, completed, updated_at) VALUES (?, 1, ?)").run(moved.theoryId, new Date().toISOString());
    database.close();
    createApp(directory).close();
    database = new DatabaseSync(join(directory, "learning-atlas.sqlite"));
    assert.equal(theoryStateFor(database, moved.aliases[0]).completed, true);
    database.close();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("R0 rejects future database versions and normalizes aliases without inventing identities", () => {
  const database = new DatabaseSync(":memory:");
  try {
    database.exec("PRAGMA user_version = 2");
    assert.throws(() => migrateTheoryLearning(database), /高于当前应用/);
    assert.equal(canonicalTheoryId(moved.aliases[0]), moved.theoryId);
    assert.equal(canonicalTheoryId("theory/retired/01-old"), "theory/retired/01-old");
    for (const invalid of [null, "", "practice/01/02", "theory/../../secret"]) assert.throws(() => canonicalTheoryId(invalid), /标识无效/);
  } finally {
    database.close();
  }
});

test("R1 canonical theory reading and explicit flags never write practice state or its continue target", async context => {
  const { api, reading, directory } = await fixture(context);
  await api(`/api/learning-state?lessonId=${encodeURIComponent(lessonId)}`, "PUT", { completed: true, review: false });
  const before = (await api("/api/curriculum")).data.target;
  const snapshot = await reading();
  assert.match(snapshot.fingerprint, /^[a-f0-9]{64}$/);
  const saved = await api(`/api/theory/reading-position${query(moved.aliases[0])}`, "PUT", { ...snapshot, readingPercent: 100 });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.theoryId, moved.theoryId);
  assert.equal(saved.data.completed, false);
  assert.equal(saved.data.review, false);
  assert.equal((await api(`/api/theory/learning-state${query()}`, "PUT", { completed: true, review: true })).status, 200);
  const reread = await api(`/api/theory/reading-position${query()}`, "PUT", snapshot);
  assert.equal(reread.data.completed, true);
  assert.equal(reread.data.review, true);
  const curriculum = (await api("/api/curriculum")).data;
  assert.deepEqual(curriculum.target, before);
  assert.equal(curriculum.theoryLearning.states.length, 1);
  assert.equal(curriculum.theoryLearning.target.kind, "continue");
  assert.equal(curriculum.theoryLearning.target.readingPercent, 37.5);
  assert.equal(new URL(curriculum.theoryLearning.target.url, "http://localhost").searchParams.get("lessonId"), lessonId);
  const backup = (await api("/api/export?format=json")).data;
  assert.equal(backup.schemaVersion, 5);
  assert.equal(backup.theoryLearningStates[0].readingPosition, 840);
  assert.equal(backup.learningStates.length, 1);
  assert.equal(backup.learningStates[0].readingPosition, 0);
  const database = new DatabaseSync(join(directory, "learning-atlas.sqlite"));
  assert.equal(database.prepare("SELECT count(*) AS count FROM theory_learning_state").get()!.count, 1);
  database.close();
});

test("R0 v3/v4 imports preserve theory; v5 replaces and undo includes isolated theory state", async context => {
  const { api, reading, baseUrl } = await fixture(context);
  await api(`/api/theory/reading-position${query()}`, "PUT", await reading());
  await api(`/api/theory/learning-state${query()}`, "PUT", { completed: true, review: true });
  const original = (await api("/api/export?format=json")).data;
  for (const backup of [emptyV3(), { ...emptyV3(), schemaVersion: 4, readerDrafts: [] }]) {
    const imported = await api("/api/import", "POST", backup);
    assert.equal(imported.status, 200);
    assert.equal(imported.data.restored.theoryStatesPreserved, true);
    assert.deepEqual((await api("/api/export?format=json")).data.theoryLearningStates, original.theoryLearningStates);
  }
  const cleared = await api("/api/import", "POST", { ...original, theoryLearningStates: [] });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.data.restored.theoryStatesPreserved, false);
  assert.deepEqual((await api("/api/export?format=json")).data.theoryLearningStates, []);
  assert.equal((await api("/api/undo", "POST", cleared.data.undo)).status, 200);
  assert.deepEqual((await api("/api/export?format=json")).data.theoryLearningStates, original.theoryLearningStates);
  const imported = await api("/api/import", "POST", original);
  await api(`/api/theory/learning-state${query()}`, "PUT", { completed: false, review: true });
  assert.equal((await api("/api/undo", "POST", imported.data.undo)).status, 409);
  const markdown = await fetch(`${baseUrl}/api/export?format=markdown`).then(response => response.text());
  assert.match(markdown, /## 理论学习状态/);
  assert.match(markdown, /浏览位置 37.5%（不代表掌握）/);
  assert.match(markdown, /离散傅里叶变换/);
});

test("R0 v5 retains unavailable sources and normalizes imported aliases, but rejects duplicate or corrupt records atomically", async context => {
  const { api, reading } = await fixture(context);
  await api("/api/notes", "POST", { text: "不可丢失的实践笔记" });
  await api(`/api/theory/reading-position${query()}`, "PUT", await reading());
  const backup = (await api("/api/export?format=json")).data;
  const state = backup.theoryLearningStates[0];
  const missingId = "theory/retired-chapter/01-missing-note";
  const archivedId = "theory/chapter-19-applied-ai/01-ai-for-finance";
  const restored = await api("/api/import", "POST", {
    ...backup, theoryLearningStates: [
      { ...state, theoryId: moved.aliases[0] },
      { ...state, theoryId: missingId, lastReadAt: "2090-01-01T00:00:00.000Z", completed: true, review: true },
      { ...state, theoryId: archivedId }
    ]
  });
  assert.equal(restored.status, 200);
  assert.equal(restored.data.restored.unknownTheoryRecords, 1);
  const retained = (await api("/api/export?format=json")).data;
  assert.ok(retained.theoryLearningStates.some((row: any) => row.theoryId === moved.theoryId));
  assert.ok(!retained.theoryLearningStates.some((row: any) => row.theoryId === moved.aliases[0]));
  for (const theoryId of [missingId, archivedId]) {
    const reference = (await api(`/api/theory/resolve${query(theoryId)}`)).data;
    assert.equal(reference.status, "unavailable");
    assert.equal((await api(`/api/theory/learning-state${query(theoryId)}`)).status, 200);
    assert.equal((await api(`/api/theory/learning-state${query(theoryId)}`, "PUT", { completed: false, review: false })).status, 409);
    assert.equal((await api(`/api/theory/content${query(theoryId)}`)).status, 404);
  }
  assert.equal((await api("/api/curriculum")).data.theoryLearning.target.kind, "unavailable");
  for (const theoryLearningStates of [
    [{ ...state, theoryId: moved.theoryId }, { ...state, theoryId: moved.aliases[0] }],
    [{ ...state, completed: 1 }],
    [{ ...state, readingPercent: 101 }],
    [{ ...state, sourceLessonId: "theory/wrong/01-context" }],
    [{ ...state, updatedAt: "not-a-time" }],
    [{ ...state, fingerprint: "wrong" }],
    null
  ]) {
    assert.equal((await api("/api/import", "POST", { ...backup, theoryLearningStates })).status, 400);
    assert.deepEqual((await api("/api/export?format=json")).data.theoryLearningStates, retained.theoryLearningStates);
    assert.deepEqual((await api("/api/export?format=json")).data.notes, retained.notes);
  }
});

test("R1 rejects invalid input and old fingerprints without changing theory state", async context => {
  const { api, reading } = await fixture(context);
  const snapshot = await reading();
  await api(`/api/theory/reading-position${query()}`, "PUT", snapshot);
  const original = (await api(`/api/theory/learning-state${query()}`)).data;
  for (const invalid of [null, {}, { completed: "true", review: false }, { completed: false, review: 0 }]) {
    assert.equal((await api(`/api/theory/learning-state${query()}`, "PUT", invalid)).status, 400);
  }
  for (const invalid of [
    { readingPosition: -1 }, { readingPosition: 1.5 }, { readingPosition: 10_000_001 },
    { readingPercent: 101 }, { readingPercent: "50" }, { anchor: "bad\nanchor" },
    { anchorOffset: 1.5 }, { fingerprint: "bad" }, { sourceLessonId: "invalid" }
  ]) {
    assert.equal((await api(`/api/theory/reading-position${query()}`, "PUT", { ...snapshot, ...invalid })).status, 400);
  }
  assert.equal((await api(`/api/theory/reading-position${query()}`, "PUT", { ...snapshot, fingerprint: "0".repeat(64) })).status, 409);
  assert.deepEqual((await api(`/api/theory/learning-state${query()}`)).data, original);
  assert.equal((await api(`/api/theory/learning-state${query("theory/unknown/01-note")}`)).status, 404);
  assert.equal((await api("/api/theory/learning-state?theoryId=invalid")).status, 400);
});

test("R1 empty sources, heading-only and missing Chinese bodies never become learnable theory", context => {
  const directory = mkdtempSync(join(tmpdir(), "atlas-theory-empty-"));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  mkdirSync(directory, { recursive: true });
  const source = join(directory, "source.md");
  const translation = join(directory, "zh.md");
  const write = (body: string, translated: string) => {
    writeFileSync(source, body);
    writeFileSync(translation, `---\nsource:\n  repository: maths-cs-ai-compendium\n  path: chapter 01 - vectors/01. vector spaces.md\n  branch: main\n  sha256: ${createHash("sha256").update(body).digest("hex")}\nstatus: reviewed\n---\n${translated}`);
  };
  for (const [body, translated] of [
    ["", "# 中文\n\n不能填补空源。"], ["# Empty\n", "# 中文\n\n不能填补空源。"],
    ["# Source\n\nSource body.\n", ""], ["# Source\n\nSource body.\n", "# 中文\n\n<!-- 仅标题 -->"]
  ]) {
    write(body, translated);
    assert.equal(publishableTheoryDocument(source, translation), null);
  }
  write("# Source\n\nSource body.\n", "# 中文\n\n已审核正文。\n");
  assert.match(publishableTheoryDocument(source, translation)!.markdown, /已审核正文/);
  assert.ok(readFileSync(source, "utf8").includes("Source body"));
});
