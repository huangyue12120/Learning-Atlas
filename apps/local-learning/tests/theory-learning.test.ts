import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { createApp, publishableTheoryDocument } from "../src/server.ts";
import { canonicalTheoryId, migrateTheoryLearning, theoryStateFor } from "../src/theory-learning.ts";
import { theoryStructure } from "../src/theory-structure.ts";
import { loadTheoryAssessment } from "../src/theory-assessments.ts";
import { eventStream } from "../public/event-stream.js";
import { markdownSections } from "../public/heading-anchors.js";
import { fileURLToPath } from "node:url";

const moved = theoryStructure.bySource.get("chapter 09 - audio and speech/01. digital signal processing.md")!;
const lessonId = "practice/06-speech-and-audio/02-spectrograms-mel-features";
const query = (theoryId = moved.theoryId) => `?theoryId=${encodeURIComponent(theoryId)}`;
const emptyV3 = () => ({ schemaVersion: 3, learningStates: [], notes: [], tutorMessages: [], reviewItems: [], quizAttempts: [] });
const pilots = [
  "theory/chapter-01-vectors/01-vector-spaces",
  "theory/chapter-03-calculus/05-optimisation",
  "theory/chapter-04-statistics/03-sampling"
];
const repositoryDirectory = fileURLToPath(new URL("../../../", import.meta.url));
const sourceDirectory = join(repositoryDirectory, "maths-cs-ai-compendium");
const translationDirectory = join(repositoryDirectory, "content/translations/theory");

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
    assert.equal(database.prepare("PRAGMA user_version").get()!.user_version, 2);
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
    database.exec("PRAGMA user_version = 3");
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
  assert.equal(backup.schemaVersion, 6);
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

test("R2 upgrades a v1 theory database transactionally and preserves both existing datasets", context => {
  const directory = mkdtempSync(join(tmpdir(), "atlas-theory-v1-"));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const database = new DatabaseSync(join(directory, "learning-atlas.sqlite"));
  migrateTheoryLearning(database);
  database.prepare("INSERT INTO theory_learning_state (theory_id, completed, updated_at) VALUES (?, 1, ?)").run(moved.theoryId, new Date().toISOString());
  database.close();
  createApp(directory).close();
  createApp(directory).close();
  const reopened = new DatabaseSync(join(directory, "learning-atlas.sqlite"));
  try {
    assert.equal(reopened.prepare("PRAGMA user_version").get()!.user_version, 2);
    assert.equal(theoryStateFor(reopened, moved.theoryId).completed, true);
    for (const table of ["theory_notes", "theory_review_items", "theory_drafts", "theory_tutor_messages", "theory_quiz_attempts"]) {
      assert.equal(reopened.prepare(`SELECT count(*) AS count FROM ${table}`).get()!.count, 0);
    }
  } finally { reopened.close(); }
});

test("R2 canonical notes, reviews and drafts persist independently, and scoped deletes can be undone", async context => {
  const { api, directory, baseUrl } = await fixture(context);
  await api(`/api/notes?lessonId=${encodeURIComponent(lessonId)}`, "POST", { text: "实践笔记不应改变" });
  const practiceTarget = (await api("/api/curriculum")).data.target;
  const content = (await api(`/api/theory/content${query()}`)).data;
  const anchor = markdownSections(content.markdown).find(section => section.level === 2)!.id;
  const body = { text: "理论笔记：用自己的话描述频率。", anchor, fingerprint: content.fingerprint };
  const note = await api(`/api/theory/notes${query(moved.aliases[0])}`, "POST", body);
  assert.equal(note.status, 201);
  assert.equal(note.data.theoryId, moved.theoryId);
  assert.equal(note.data.anchor, anchor);
  const review = await api(`/api/theory/review-items${query()}`, "POST", body);
  assert.equal(review.status, 201);
  assert.equal((await api(`/api/theory/review-items${query()}`, "POST", body)).data.id, review.data.id);
  const draft = await api(`/api/theory/draft${query(moved.aliases[0])}`, "PUT", {
    fingerprint: content.fingerprint, noteText: "未保存的理论笔记", reviewText: "待确认的问题", tutorText: "助理问题草稿", anchor
  });
  assert.equal(draft.status, 200);
  assert.equal((await api(`/api/theory/draft${query()}`)).data.tutorText, "助理问题草稿");
  assert.equal((await api(`/api/theory/notes/${note.data.id}${query(pilots[0])}`, "DELETE")).status, 404);
  const deleted = await api(`/api/theory/notes/${note.data.id}${query()}`, "DELETE");
  assert.equal((await api(`/api/theory/notes${query()}`)).data.length, 0);
  assert.equal((await api("/api/undo", "POST", { ...deleted.data.undo, scope: `theory-notes:${pilots[0]}` })).status, 404);
  assert.equal((await api("/api/undo", "POST", deleted.data.undo)).status, 200);
  assert.equal((await api("/api/undo", "POST", deleted.data.undo)).status, 404);
  assert.equal((await api(`/api/theory/notes${query()}`)).data[0].text, body.text);
  const removedReview = await api(`/api/theory/review-items/${review.data.id}${query()}`, "DELETE");
  assert.equal((await api("/api/undo", "POST", removedReview.data.undo)).status, 200);
  assert.equal((await api(`/api/theory/review-items/${review.data.id}${query()}`, "PUT", {})).status, 200);
  assert.deepEqual((await api(`/api/theory/review-items${query()}`)).data, []);
  const backup = (await api("/api/export?format=json")).data;
  assert.equal(backup.theoryReviewItems[0].resolved, true);
  assert.ok(backup.theoryReviewItems[0].resolvedAt);
  assert.equal(backup.notes[0].text, "实践笔记不应改变");
  assert.equal(backup.theoryDrafts[0].theoryId, moved.theoryId);
  assert.equal(backup.theoryLearningStates.length, 0);
  assert.deepEqual((await api("/api/curriculum")).data.target, practiceTarget);
  createApp(directory).close();
  const reopened = new DatabaseSync(join(directory, "learning-atlas.sqlite"));
  try { assert.equal(reopened.prepare("SELECT count(*) AS count FROM theory_notes").get()!.count, 1); }
  finally { reopened.close(); }
  const markdown = await fetch(baseUrl + "/api/export?format=markdown").then(response => response.text());
  assert.match(markdown, /理论笔记/);
});

test("R2 refuses invalid content, fingerprints, anchors and drafts without damaging saved records", async context => {
  const { api } = await fixture(context);
  const content = (await api(`/api/theory/content${query()}`)).data;
  const valid = { text: "保留有效记录", fingerprint: content.fingerprint };
  await api(`/api/theory/notes${query()}`, "POST", valid);
  for (const invalid of [{ text: "" }, { text: " ".repeat(5) }, { text: "超".repeat(2001) }, { text: "\u0000" }, { anchor: "../escape" }, { anchor: "nonexistent-section" }]) {
    assert.equal((await api(`/api/theory/notes${query()}`, "POST", { ...valid, ...invalid })).status, 400);
  }
  assert.equal((await api(`/api/theory/notes${query()}`, "POST", { ...valid, fingerprint: "0".repeat(64) })).status, 409);
  assert.equal((await api(`/api/theory/draft${query()}`, "PUT", { fingerprint: content.fingerprint, answers: { malformed: -1 } })).status, 400);
  assert.equal((await api(`/api/theory/draft${query()}`, "PUT", { fingerprint: content.fingerprint, tutorText: "超".repeat(4001) })).status, 400);
  const fallback = (await api("/api/curriculum")).data.theory.flatMap((chapter: any) => chapter.notes).find((note: any) => note.readKind === "external");
  for (const path of ["notes", "review-items", "draft", "tutor/messages", "quiz/attempts"]) {
    assert.equal((await api(`/api/theory/${path}${query(fallback.theoryId)}`, path === "draft" ? "PUT" : "POST", valid)).status, 409);
  }
  assert.equal((await api(`/api/theory/notes${query()}`)).data.length, 1);
});

test("R3 theory tutor uses bounded reviewed section evidence, independent history, explicit modes and atomic complete turns", async context => {
  const { api, baseUrl } = await fixture(context);
  const packets: any[] = [];
  const model = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    const packet = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    packets.push(packet);
    const prompt = packet.messages.at(-1).content;
    if (prompt === "HTTP失败") { response.writeHead(503); response.end(); return; }
    if (prompt === "空回复") { response.setHeader("content-type", "application/json"); response.end(JSON.stringify({ choices: [{ message: { content: " " } }] })); return; }
    if (packet.stream) {
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.write(`data: ${JSON.stringify({ choices: [{ delta: { content: "先想一想：" } }] })}\n\n`);
      if (prompt === "断流") { response.end(); return; }
      if (prompt === "无效流") { response.end("data: {broken}\n\n"); return; }
      if (prompt === "截断") { response.end(`data: ${JSON.stringify({ choices: [{ finish_reason: "length" }] })}\n\n`); return; }
      if (prompt === "取消") {
        await new Promise(resolve => setTimeout(resolve, 150));
        if (response.destroyed) return;
      }
      response.end(`data: ${JSON.stringify({ choices: [{ delta: { content: "哪个定义能支持你的判断？" }, finish_reason: "stop" }] })}\n\ndata: [DONE]\n\n`);
      return;
    }
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify({ choices: [{ message: { content: prompt === "空回复" ? " " : "请先指出正文中的一个定义。" }, finish_reason: "stop" }] }));
  });
  await new Promise<void>(resolve => model.listen(0, "127.0.0.1", resolve));
  context.after(() => new Promise<void>(resolve => model.close(() => resolve())));
  await api("/api/model-config", "PUT", { baseUrl: `http://127.0.0.1:${(model.address() as { port: number }).port}`, model: "theory-fixture", apiKey: "test-local-key" });
  const content = (await api(`/api/theory/content${query()}`)).data;
  const section = markdownSections(content.markdown).find(section => section.level === 2)!;
  const body = { text: "请解释当前小节", fingerprint: content.fingerprint, context: { anchor: section.id, sectionTitle: "不信任的客户端标题" }, mode: "explanation" };
  await api(`/api/notes?lessonId=${encodeURIComponent(lessonId)}`, "POST", { text: "不允许进入理论上下文的实践笔记" });
  const explained = await api(`/api/theory/tutor/messages${query()}`, "POST", body);
  assert.equal(explained.status, 201);
  assert.equal(explained.data.userMessage.theoryId, moved.theoryId);
  assert.equal(explained.data.assistantMessage.anchor, section.id);
  assert.match(packets[0].messages[0].content, /明确要求完整解释/);
  assert.ok(packets[0].messages[0].content.includes(section.title));
  assert.ok(packets[0].messages[0].content.includes(section.markdown.slice(0, 200)));
  assert.ok(packets[0].messages[0].content.length < 7500);
  assert.ok(!JSON.stringify(packets[0]).includes("不允许进入理论上下文"));
  assert.ok(!JSON.stringify(packets[0]).includes("不信任的客户端标题"));
  const open = (text: string, signal?: AbortSignal) => fetch(`${baseUrl}/api/theory/tutor/messages/stream${query()}`, {
    method: "POST", signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, text, mode: "socratic" })
  });
  const successful: any[] = [];
  for await (const event of eventStream(await open("给我提示"))) successful.push({ event: event.event, data: JSON.parse(event.data) });
  assert.deepEqual(successful.map(event => event.event), ["start", "delta", "delta", "done"]);
  assert.match(packets[1].messages[0].content, /最小提示/);
  assert.equal(packets[1].messages[1].role, "user");
  assert.equal(packets[1].messages[2].role, "assistant");
  assert.equal((await api(`/api/theory/tutor/messages${query()}`)).data.length, 4);
  for (const prompt of ["HTTP失败", "断流", "无效流", "截断", "空回复"]) {
    const events: any[] = [];
    for await (const event of eventStream(await open(prompt))) events.push(event);
    assert.equal(events.at(-1).event, "error", prompt);
    assert.equal((await api(`/api/theory/tutor/messages${query()}`)).data.length, 4, prompt);
  }
  const controller = new AbortController();
  const stream = await open("取消", controller.signal);
  for await (const event of eventStream(stream)) {
    if (event.event === "delta") { controller.abort(); break; }
  }
  await new Promise(resolve => setTimeout(resolve, 250));
  assert.equal((await api(`/api/theory/tutor/messages${query()}`)).data.length, 4);
  assert.equal((await api(`/api/theory/tutor/messages${query()}`, "POST", { ...body, context: { anchor: "removed-section" } })).status, 400);
  assert.equal((await api(`/api/theory/tutor/messages${query()}`, "POST", { ...body, fingerprint: "a".repeat(64) })).status, 409);
  assert.deepEqual((await api(`/api/tutor/messages?lessonId=${encodeURIComponent(lessonId)}`)).data, []);
  assert.deepEqual((await api(`/api/theory/review-items${query()}`)).data, []);
  const cleared = await api(`/api/theory/tutor/messages${query()}`, "DELETE");
  assert.equal((await api("/api/undo", "POST", cleared.data.undo)).status, 200);
  const removed = await api(`/api/theory/tutor/messages/${explained.data.assistantMessage.id}${query()}`, "DELETE");
  assert.equal((await api("/api/undo", "POST", removed.data.undo)).status, 200);
  assert.equal((await api(`/api/theory/tutor/messages${query()}`)).data.length, 4);
});

test("R4 all three reviewed pilot quizzes hide solutions until submission and return evidence within real source sections", async context => {
  const { api } = await fixture(context);
  for (const theoryId of pilots) {
    const content = (await api(`/api/theory/content${query(theoryId)}`)).data;
    const published = (await api(`/api/theory/quiz${query(theoryId)}`)).data;
    const assessment = loadTheoryAssessment(repositoryDirectory, theoryId, sourceDirectory, translationDirectory)!;
    assert.ok(assessment, theoryId);
    assert.equal(published.status, "reviewed");
    assert.equal(published.questions.length, 3);
    assert.ok(!JSON.stringify(published).match(/correct|explanation|evidence|reviewNote/));
    const answers = Object.fromEntries(assessment.questions.map(question => [question.id, question.correct]));
    assert.equal((await api(`/api/theory/quiz/attempts${query(theoryId)}`, "POST", { fingerprint: content.fingerprint, quizFingerprint: published.fingerprint, answers: {} })).status, 400);
    assert.equal((await api(`/api/theory/quiz/attempts${query(theoryId)}`, "POST", { fingerprint: content.fingerprint, quizFingerprint: "a".repeat(64), answers })).status, 409);
    const selected = { ...answers, [assessment.questions[0].id]: (assessment.questions[0].correct + 1) % assessment.questions[0].options.length };
    assert.equal((await api(`/api/theory/draft${query(theoryId)}`, "PUT", { fingerprint: content.fingerprint, quizFingerprint: published.fingerprint, predictions: selected, answers: selected })).status, 200);
    assert.equal((await api(`/api/theory/quiz/attempts${query(theoryId)}`)).data.length, 0);
    const submitted = await api(`/api/theory/quiz/attempts${query(theoryId)}`, "POST", { fingerprint: content.fingerprint, quizFingerprint: published.fingerprint, answers: selected, score: 3 });
    assert.equal(submitted.status, 201);
    assert.equal(submitted.data.score, 2);
    assert.equal(submitted.data.total, 3);
    for (const result of submitted.data.results) {
      const section = markdownSections(content.markdown).find(section => section.id === result.evidence.anchor)!;
      assert.equal(section.title, result.evidence.heading);
      const normalize = (value: string) => value.replace(/[\s`*_]/g, "");
      assert.ok(normalize(section.markdown).includes(normalize(result.evidence.quote)));
      assert.ok(result.explanation);
    }
    const history = (await api(`/api/theory/quiz/attempts${query(theoryId)}`)).data;
    assert.equal(history[0].results.length, 3);
    assert.equal(history[0].stale, false);
    const state = (await api(`/api/theory/learning-state${query(theoryId)}`)).data;
    assert.equal(state.completed, false);
    assert.equal(state.review, false);
    assert.deepEqual((await api(`/api/theory/review-items${query(theoryId)}`)).data, []);
    const wrong = submitted.data.results[0];
    await api(`/api/theory/review-items${query(theoryId)}`, "POST", { fingerprint: content.fingerprint, text: assessment.questions[0].question, anchor: wrong.evidence.anchor });
    assert.equal((await api(`/api/theory/review-items${query(theoryId)}`)).data.length, 1);
  }
  assert.equal((await api(`/api/theory/quiz${query()}`)).data.status, "unavailable");
});

test("R4 assessment publication rejects unreviewed, stale, invalid and incorrectly located evidence", context => {
  const directory = mkdtempSync(join(tmpdir(), "atlas-theory-assessment-"));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const theoryId = pilots[0];
  const sourcePath = theoryStructure.byId.get(theoryId)!.targetPath!;
  const relative = theoryId.replace(/^theory\//, "");
  const assessmentPath = join(directory, "content/assessments/theory", relative, "zh.json");
  const sourceFile = join(directory, "source", sourcePath);
  const translationFile = join(directory, "translations", relative, "zh.md");
  for (const path of [assessmentPath, sourceFile, translationFile]) mkdirSync(dirname(path), { recursive: true });
  const original = JSON.parse(readFileSync(join(repositoryDirectory, "content/assessments/theory", relative, "zh.json"), "utf8"));
  const source = readFileSync(join(sourceDirectory, sourcePath), "utf8");
  const translation = readFileSync(join(translationDirectory, relative, "zh.md"), "utf8");
  writeFileSync(sourceFile, source);
  writeFileSync(translationFile, translation);
  const load = () => loadTheoryAssessment(directory, theoryId, join(directory, "source"), join(directory, "translations"));
  writeFileSync(assessmentPath, JSON.stringify(original));
  assert.ok(load());
  for (const change of [
    (data: any) => { data.status = "draft"; },
    (data: any) => { data.reviewedBy = ""; },
    (data: any) => { data.questions[0].correct = 4; },
    (data: any) => { data.questions[0].evidence.anchor = "nonexistent-section"; },
    (data: any) => { data.questions[0].evidence.heading = "不属于该证据的标题"; },
    (data: any) => { data.questions[0].evidence.quote = "没有在正文中出现的证据不能通过"; },
    (data: any) => { data.questions.push(data.questions[0]); },
    (data: any) => { data.source.sha256 = "a".repeat(64); },
    (data: any) => { data.translationSha256 = "b".repeat(64); }
  ]) {
    const modified = structuredClone(original);
    change(modified);
    writeFileSync(assessmentPath, JSON.stringify(modified));
    assert.equal(load(), null);
  }
  writeFileSync(assessmentPath, JSON.stringify(original));
  writeFileSync(translationFile, translation + "\n正文变更\n");
  assert.equal(load(), null);
  writeFileSync(translationFile, translation);
  writeFileSync(sourceFile, source + "\nSource changed.\n");
  assert.equal(load(), null);
});

test("R2–R4 schema 6 backup roundtrips every isolated dataset; legacy imports preserve newer theory data and undo restores them", async context => {
  const { api, baseUrl } = await fixture(context);
  const theoryId = pilots[0];
  const content = (await api(`/api/theory/content${query(theoryId)}`)).data;
  const quiz = (await api(`/api/theory/quiz${query(theoryId)}`)).data;
  const anchor = markdownSections(content.markdown)[0].id;
  const common = { fingerprint: content.fingerprint, anchor };
  await api(`/api/theory/notes${query(theoryId)}`, "POST", { ...common, text: "备份中的笔记" });
  await api(`/api/theory/review-items${query(theoryId)}`, "POST", { ...common, text: "备份中的复习项" });
  await api(`/api/theory/draft${query(theoryId)}`, "PUT", { ...common, noteText: "保留草稿", quizFingerprint: quiz.fingerprint, answers: { [quiz.questions[0].id]: 0 }, predictions: { [quiz.questions[0].id]: 1 } });
  await api(`/api/theory/quiz/attempts${query(theoryId)}`, "POST", { ...common, quizFingerprint: quiz.fingerprint, answers: Object.fromEntries(quiz.questions.map((question: any) => [question.id, 0])) });
  const backup = (await api("/api/export?format=json")).data;
  backup.theoryTutorMessages = [{ id: 1, theoryId, role: "assistant", text: "保留历史", anchor, createdAt: new Date().toISOString(), contentFingerprint: content.fingerprint }];
  assert.equal(backup.schemaVersion, 6);
  const firstImport = await api("/api/import", "POST", backup);
  assert.equal(firstImport.status, 200);
  for (const schemaVersion of [3, 4, 5]) {
    const imported = await api("/api/import", "POST", { ...backup, schemaVersion });
    assert.equal(imported.status, 200);
    assert.equal(imported.data.restored.theoryLearnerDataPreserved, true);
    const actual = (await api("/api/export?format=json")).data;
    for (const key of ["theoryNotes", "theoryReviewItems", "theoryDrafts", "theoryTutorMessages", "theoryQuizAttempts"]) assert.deepEqual(actual[key], backup[key], key);
  }
  const exportedMarkdown = await fetch(`${baseUrl}/api/export?format=markdown`).then(response => response.text());
  for (const text of ["备份中的笔记", "备份中的复习项", "保留历史", "保留草稿", theoryId]) assert.ok(exportedMarkdown.includes(text), text);
  assert.ok(!exportedMarkdown.includes("apiKey"));
  const emptied = await api("/api/import", "POST", { ...backup, theoryNotes: [], theoryReviewItems: [], theoryDrafts: [], theoryTutorMessages: [], theoryQuizAttempts: [] });
  assert.equal(emptied.status, 200);
  assert.equal((await api(`/api/theory/notes${query(theoryId)}`)).data.length, 0);
  assert.equal((await api("/api/undo", "POST", emptied.data.undo)).status, 200);
  for (const write of [
    () => api(`/api/theory/notes${query(theoryId)}`, "POST", { ...common, text: "导入后的新笔记" }),
    () => api(`/api/theory/draft${query(theoryId)}`, "PUT", { ...common, quizFingerprint: quiz.fingerprint, tutorText: "新草稿" }),
    () => api(`/api/theory/review-items${query(theoryId)}`, "POST", { ...common, text: "新复习项" }),
    () => api(`/api/theory/quiz/attempts${query(theoryId)}`, "POST", { ...common, quizFingerprint: quiz.fingerprint, answers: Object.fromEntries(quiz.questions.map((question: any) => [question.id, 1])) })
  ]) {
    const imported = await api("/api/import", "POST", backup);
    assert.equal(imported.status, 200);
    assert.ok((await write()).status < 300);
    assert.equal((await api("/api/undo", "POST", imported.data.undo)).status, 409);
  }
  const before = (await api("/api/export?format=json")).data;
  for (const invalid of [
    { theoryNotes: null },
    { theoryNotes: [...backup.theoryNotes, ...backup.theoryNotes] },
    { theoryNotes: [{ ...backup.theoryNotes[0], contentFingerprint: "bad" }] },
    { theoryDrafts: [...backup.theoryDrafts, ...backup.theoryDrafts] },
    { theoryReviewItems: [{ ...backup.theoryReviewItems[0], resolved: true, resolvedAt: null }] },
    { theoryTutorMessages: [{ ...backup.theoryTutorMessages[0], role: "system" }] },
    { theoryQuizAttempts: [{ ...backup.theoryQuizAttempts[0], score: 100 }] }
  ]) {
    assert.equal((await api("/api/import", "POST", { ...backup, ...invalid })).status, 400);
    const after = (await api("/api/export?format=json")).data;
    delete after.exportedAt;
    const expected = { ...before };
    delete expected.exportedAt;
    assert.deepEqual(after, expected);
  }
});

test("R2–R4 stale body and quiz fingerprints never silently restore old drafts, solutions or unavailable-source records", async context => {
  const { api } = await fixture(context);
  const theoryId = pilots[0];
  const content = (await api(`/api/theory/content${query(theoryId)}`)).data;
  const quiz = (await api(`/api/theory/quiz${query(theoryId)}`)).data;
  await api(`/api/theory/draft${query(theoryId)}`, "PUT", { fingerprint: content.fingerprint, quizFingerprint: quiz.fingerprint, noteText: "正文未变化时保留", answers: { [quiz.questions[0].id]: 0 } });
  await api(`/api/theory/notes${query(theoryId)}`, "POST", { fingerprint: content.fingerprint, text: "旧正文的持久笔记" });
  await api(`/api/theory/quiz/attempts${query(theoryId)}`, "POST", { fingerprint: content.fingerprint, quizFingerprint: quiz.fingerprint, answers: Object.fromEntries(quiz.questions.map((question: any) => [question.id, 0])) });
  const backup = (await api("/api/export?format=json")).data;
  backup.theoryDrafts[0].data.quizFingerprint = "a".repeat(64);
  backup.theoryQuizAttempts[0].quizFingerprint = "a".repeat(64);
  await api("/api/import", "POST", backup);
  const quizStale = (await api(`/api/theory/draft${query(theoryId)}`)).data;
  assert.equal(quizStale.noteText, "正文未变化时保留");
  assert.deepEqual(quizStale.answers, {});
  assert.equal(quizStale.quizStale, true);
  const attempt = (await api(`/api/theory/quiz/attempts${query(theoryId)}`)).data[0];
  assert.equal(attempt.stale, true);
  assert.equal(attempt.results, undefined);
  backup.theoryDrafts[0].fingerprint = "b".repeat(64);
  backup.theoryNotes[0].contentFingerprint = "b".repeat(64);
  const missingId = "theory/removed-source/01-preserved-note";
  backup.theoryNotes.push({ ...backup.theoryNotes[0], id: 2, theoryId: missingId });
  await api("/api/import", "POST", backup);
  const bodyStale = (await api(`/api/theory/draft${query(theoryId)}`)).data;
  assert.equal(bodyStale.stale, true);
  assert.equal(bodyStale.noteText, "");
  assert.equal((await api(`/api/theory/notes${query(theoryId)}`)).data[0].stale, true);
  assert.equal((await api(`/api/theory/resolve${query(missingId)}`)).data.status, "unavailable");
  assert.equal((await api(`/api/theory/notes${query(missingId)}`)).data[0].theoryId, missingId);
  assert.equal((await api(`/api/theory/notes${query(missingId)}`, "POST", { fingerprint: content.fingerprint, text: "不可写" })).status, 409);
});
