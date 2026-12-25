import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createApp, selectedQuizAnswers } from "../src/server.ts";
import { eventStream } from "../public/event-stream.js";
import { createUndoStore } from "../src/undo.ts";

async function fixture(t: any) {
  const directory = mkdtempSync(join(tmpdir(), "atlas-remediation-"));
  const app = createApp(directory), server = createServer((q, s) => void app.handler(q, s));
  await new Promise<void>(r => server.listen(0, "127.0.0.1", r));
  t.after(() => { server.close(); app.close(); rmSync(directory, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  const api = async (path: string, method = "GET", body?: unknown) => {
    const response = await fetch(base + path, { method, ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) });
    return { status: response.status, data: await response.json() };
  };
  return { api, directory, base };
}
const emptyV3 = () => ({ schemaVersion: 3, learningStates: [], notes: [], tutorMessages: [], reviewItems: [], quizAttempts: [] });
const dataOnly = ({ exportedAt, ...data }: any) => data;

test("v3/v4 backup retains unknown lessons and drafts; invalid and failed imports roll back", async t => {
  const { api } = await fixture(t);
  await api("/api/notes", "POST", { text: "原笔记" });
  const original = dataOnly((await api("/api/export?format=json")).data);
  const backup: any = emptyV3();
  backup.notes.push({ lessonId: "practice/removed-phase/01-removed-lesson", text: "旧课笔记", createdAt: new Date().toISOString() });
  const imported = await api("/api/import", "POST", backup);
  assert.equal(imported.status, 200); assert.equal(imported.data.restored.unknownLessonRecords, 1);
  assert.equal((await api("/api/export?format=json")).data.notes[0].text, "旧课笔记");
  assert.equal((await api("/api/undo", "POST", imported.data.undo)).status, 200);
  assert.deepEqual(dataOnly((await api("/api/export?format=json")).data), original);
  const invalid = { ...backup, notes: [{ text: 4 }] };
  assert.equal((await api("/api/import", "POST", invalid)).status, 400);
  const duplicate = { lessonId: "practice/missing/01-lesson", completed: false, review: false, readingPosition: 0 };
  assert.equal((await api("/api/import", "POST", { ...emptyV3(), learningStates: [duplicate, duplicate] })).status, 400);
  assert.deepEqual(dataOnly((await api("/api/export?format=json")).data), original);
  const draft = (await api("/api/reader-draft")).data;
  assert.equal((await api("/api/reader-draft", "PUT", { ...draft, noteText: "v4 草稿" })).status, 200);
  const v4 = (await api("/api/export?format=json")).data;
  assert.equal(v4.schemaVersion, 6);
  v4.schemaVersion = 4;
  delete v4.theoryLearningStates;
  assert.equal(v4.schemaVersion, 4); assert.equal(v4.readerDrafts[0].data.noteText, "v4 草稿");
  await api("/api/import", "POST", v4);
  assert.equal((await api("/api/reader-draft")).data.noteText, "v4 草稿");
  const op = await api("/api/import", "POST", emptyV3());
  await api("/api/notes", "POST", { text: "导入后的新记录" });
  assert.equal((await api("/api/undo", "POST", op.data.undo)).status, 409);
  assert.equal((await api("/api/notes")).data[0].text, "导入后的新记录");
});

test("delete undo is scoped, single use, expires server-side, and never overwrites reused ids", async t => {
  const { api, directory } = await fixture(t);
  const note = (await api("/api/notes", "POST", { text: "可撤销笔记" })).data;
  const wrongLesson = "practice/01-math-foundations/01-linear-algebra-intuition";
  assert.equal((await api(`/api/notes/${note.id}?lessonId=${wrongLesson}`, "DELETE")).status, 404);
  const deleted = (await api(`/api/notes/${note.id}`, "DELETE")).data;
  assert.equal((await api("/api/undo", "POST", { ...deleted.undo, scope: "import" })).status, 404);
  assert.equal((await api("/api/undo", "POST", deleted.undo)).status, 200);
  assert.equal((await api("/api/undo", "POST", deleted.undo)).status, 404);
  const again = (await api(`/api/notes/${note.id}`, "DELETE")).data;
  await api("/api/notes", "POST", { text: "新笔记" });
  assert.equal((await api("/api/undo", "POST", again.undo)).status, 409);
  const database = new DatabaseSync(join(directory, "learning-atlas.sqlite"));
  let time = 1000;
  const undo = createUndoStore(database, () => time);
  const operation = undo.perform("notes:test", [{ table: "notes", lessonId: "test" }], () => {});
  time += 60_001;
  assert.throws(() => undo.restore(operation.undo.token, "notes:test"), /超过 60 秒/);
  database.close();
});

test("prediction drafts neither score nor change mastery; review insertion requires explicit request and is idempotent", async t => {
  const { api } = await fixture(t);
  const lessonId = "practice/01-math-foundations/01-linear-algebra-intuition";
  const lessonQuery = `?lessonId=${encodeURIComponent(lessonId)}`;
  const quiz = (await api(`/api/quiz${lessonQuery}`)).data;
  assert.ok(quiz.questions.every((q: any) => ["pre", "check", "post"].includes(q.stage) && q.correct === undefined));
  const draft = (await api(`/api/reader-draft${lessonQuery}`)).data;
  const pre = quiz.questions.find((q: any) => q.stage === "pre");
  assert.ok(pre);
  await api(`/api/reader-draft${lessonQuery}`, "PUT", { ...draft, predictions: { [pre.id]: 0 } });
  assert.deepEqual((await api(`/api/learning-state${lessonQuery}`)).data, { completed: false, review: false });
  assert.equal((await api(`/api/quiz/attempts${lessonQuery}`)).data, null);
  assert.deepEqual((await api(`/api/review-items${lessonQuery}`)).data, []);
  const answers = Object.fromEntries(quiz.questions.map((q: any) => [q.id, 0]));
  const result = (await api(`/api/quiz/attempts${lessonQuery}`, "POST", { answers })).data;
  assert.ok(result.results.every((r: any) => Number.isInteger(r.correctOption)));
  const text = "确认复习本题";
  const first = (await api(`/api/review-items${lessonQuery}`, "POST", { text })).data;
  const second = (await api(`/api/review-items${lessonQuery}`, "POST", { text })).data;
  assert.equal(first.id, second.id); assert.equal((await api(`/api/review-items${lessonQuery}`)).data.length, 1);
});

test("quiz answer validation follows each question's actual option count", () => {
  const quiz: any = { status: "reviewed", questions: [{ id: "two", options: ["a", "b"] }, { id: "five", options: ["a", "b", "c", "d", "e"] }] };
  assert.deepEqual(selectedQuizAnswers(quiz, { two: 1, five: 4 }), [1, 4]);
  assert.throws(() => selectedQuizAnswers(quiz, { two: 2, five: 3 }), /完成每一道/);
});


test("streaming tutor emits deltas, bounds context, and never persists broken or cancelled turns", async t => {
  const { api, base } = await fixture(t);
  let mode = "success", payload: any;
  const model = createServer(async (q, s) => {
    const chunks = []; for await (const chunk of q) chunks.push(chunk);
    payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (mode === "html" || mode === "invalid-json" || mode === "invalid-shape") {
      s.setHeader("content-type", mode === "html" ? "text/html" : "application/json");
      s.end(mode === "html" ? "<html>provider error</html>" : mode === "invalid-json" ? "not JSON" : JSON.stringify({ choices: [{ message: { content: { invalid: true } } }] })); return;
    }
    s.setHeader("content-type", "text/event-stream");
    s.write(`data: ${JSON.stringify({ choices: [{ delta: { content: "中文提示" } }] })}\r\n\r\n`);
    if (mode === "broken") { s.end(); return; }
    const timer = setTimeout(() => s.end(`data: ${JSON.stringify({ choices: [{ delta: { content: "：请先验证。" }, finish_reason: "stop" }] })}\n\ndata: [DONE]\n\n`), mode === "cancel" ? 2000 : 50);
    s.on("close", () => clearTimeout(timer));
  });
  await new Promise<void>(resolve => model.listen(0, "127.0.0.1", resolve)); t.after(() => model.close());
  await api("/api/model-config", "PUT", { baseUrl: `http://127.0.0.1:${(model.address() as any).port}`, model: "stub" });
  const open = (signal?: AbortSignal) => fetch(base + "/api/tutor/messages/stream", { method: "POST", signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "如何验证？", context: { sectionTitle: "学习目标" } }) });
  const events = [];
  for await (const event of eventStream(await open())) events.push({ event: event.event, data: JSON.parse(event.data) });
  assert.ok(events.some(event => event.event === "delta")); assert.equal(events.at(-1)?.event, "done");
  assert.equal(payload.stream, true); assert.ok(payload.messages[0].content.length < 11000);
  assert.equal((await api("/api/tutor/messages")).data.length, 2);
  for (mode of ["html", "invalid-json", "invalid-shape"]) {
    const errors = []; for await (const event of eventStream(await open())) errors.push(JSON.parse(event.data));
    assert.match(errors.at(-1).error, /^[\u3400-\u9fff]/);
    assert.doesNotMatch(errors.at(-1).error, /Unexpected|provider error|not JSON/);
    assert.equal((await api("/api/tutor/messages")).data.length, 2);
  }
  mode = "broken";
  const failures = []; for await (const event of eventStream(await open())) failures.push(event.event);
  assert.equal(failures.at(-1), "error"); assert.equal((await api("/api/tutor/messages")).data.length, 2);
  mode = "cancel"; const controller = new AbortController();
  try { for await (const event of eventStream(await open(controller.signal))) if (event.event === "delta") { controller.abort(); break; } } catch {}
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.equal((await api("/api/tutor/messages")).data.length, 2);
});
