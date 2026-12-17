import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { buildTheoryCatalog, createApp, indexTheoryCatalog, resolveTheoryReference, theoryContentFor } from "../src/server.ts";
import { createTheoryStructure, planTheorySourceMigration, theoryBaseRevision, theoryIdentities, theorySlug, theoryStructure, theoryTargetRevision } from "../src/theory-structure.ts";

const root = new URL("../../../", import.meta.url);
const frozen = JSON.parse(readFileSync(new URL("docs/issue-40-upstream-impact.json", root), "utf8"))
  .repositories.find((entry: { repository: string }) => entry.repository === "maths-cs-ai-compendium");
const moved = theoryStructure.bySource.get("chapter 09 - audio and speech/01. digital signal processing.md")!;

function writeFixture(path: string, body: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
}

function translated(body: string, path: string, status = "reviewed") {
  return `---\nkind: theory-translation\nsource:\n  repository: maths-cs-ai-compendium\n  path: ${path}\n  branch: main\n  revision: ${theoryTargetRevision}\n  sha256: ${createHash("sha256").update(body).digest("hex")}\nstatus: ${status}\n---\n# 中文测试\n\n已核对的测试正文。\n`;
}

test("U2 identities cover exactly the frozen 104 base and 139 target paths without collisions", () => {
  assert.equal(frozen.base, theoryBaseRevision);
  assert.equal(frozen.target, theoryTargetRevision);
  for (const [field, paths] of [["basePath", frozen.theory_catalog.base_notes], ["targetPath", frozen.theory_catalog.target_notes.map((entry: { path: string }) => entry.path)]] as const) {
    assert.deepEqual(theoryIdentities.map(entry => entry[field]).filter(Boolean).sort(), [...paths].sort());
  }
  assert.equal(theoryIdentities.filter(entry => entry.basePath === entry.targetPath).length, 40);
  assert.equal(theoryIdentities.filter(entry => entry.basePath && entry.targetPath && entry.basePath !== entry.targetPath).length, 55);
  assert.equal(theoryIdentities.filter(entry => !entry.targetPath).length, 9);
  assert.equal(theoryIdentities.filter(entry => !entry.basePath).length, 44);
  for (const entry of theoryIdentities.filter(entry => entry.basePath)) {
    const expected = `theory/${entry.basePath!.replace(/\.md$/, "").split("/").map(theorySlug).join("/")}`;
    assert.equal(entry.theoryId, expected);
    assert.ok(existsSync(new URL(`content/translations/theory/${entry.translationPath}`, root)));
  }
  for (const entry of theoryIdentities) {
    for (const path of entry.relatedPaths) assert.ok(theoryStructure.bySource.get(path)?.targetPath);
  }
  assert.throws(() => createTheoryStructure([moved, moved]), /Duplicate theory identifier/);
  assert.throws(() => createTheoryStructure([moved, { ...moved, theoryId: "other", aliases: [] }]), /Duplicate theory source/);
});

test("U2 plans all 311 association sources without approving or silently rebinding cards", () => {
  const sources = frozen.registered_sources.filter((entry: { kind: string }) => entry.kind === "theory link / theory");
  assert.equal(sources.length, 311);
  const plans = sources.map((entry: { source_path: string }) => planTheorySourceMigration(entry.source_path));
  assert.equal(plans.filter((plan: any) => plan?.disposition === "relocated").length, 139);
  assert.equal(plans.filter((plan: any) => plan?.disposition === "unchanged-path").length, 172);
  assert.ok(plans.every((plan: any) => plan?.targetPath && plan.requiresContentReview && !plan.associationApproved));
  assert.equal(planTheorySourceMigration("unknown.md"), null);
});

test("U2 builds all 26 target chapters and resolves stable IDs, aliases, archived and missing sources", (context) => {
  const directory = mkdtempSync(join(tmpdir(), "atlas-u2-"));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const sources = join(directory, "source");
  const translations = join(directory, "translations");
  for (const { path } of frozen.theory_catalog.target_notes) writeFixture(join(sources, path), `# ${path}\n\nTarget fixture.\n`);
  const catalog = buildTheoryCatalog(sources, translations);
  const index = indexTheoryCatalog(catalog);
  assert.equal(catalog.length, 26);
  assert.equal(index.notes.length, 139);
  assert.equal(new Set(index.notes.map(note => note.theoryId)).size, 139);
  assert.deepEqual(catalog.slice(8).map(chapter => [chapter.position, chapter.title]), [
    ["09", "信号处理"], ["10", "音频与语音"], ["11", "认知科学"], ["12", "神经人工智能（NeuroAI）"],
    ["13", "多模态学习"], ["14", "自主系统"], ["15", "图神经网络"], ["16", "计算与操作系统"],
    ["17", "数据结构与算法"], ["18", "生产软件工程"], ["19", "CUDA 与 GPU 编程"], ["20", "AI 推理"],
    ["21", "机器学习系统设计"], ["22", "金融人工智能"], ["23", "分子设计"], ["24", "生物人工智能（BioAI）"],
    ["25", "量子机器学习"], ["26", "神经形态计算"]
  ]);
  for (const entry of theoryIdentities.filter(entry => entry.targetPath)) {
    const canonical = resolveTheoryReference(entry.theoryId, index)!;
    assert.equal(canonical.status, "available");
    assert.equal(canonical.theoryId, entry.theoryId);
    for (const alias of entry.aliases) assert.deepEqual(resolveTheoryReference(alias, index), canonical);
  }
  for (const entry of theoryIdentities.filter(entry => !entry.targetPath)) {
    const reference = resolveTheoryReference(entry.theoryId, index)!;
    assert.equal(reference.status, "unavailable");
    assert.equal(reference.reason, "archived");
    assert.equal(reference.related?.length, entry.relatedPaths.length);
    assert.equal(theoryContentFor(entry.theoryId, index, sources, translations), null);
  }
  const emptyIndex = indexTheoryCatalog([]);
  assert.equal(resolveTheoryReference(moved.aliases[0], emptyIndex)?.reason, "source-missing");
  assert.equal(resolveTheoryReference("unknown", index), null);
  assert.equal(index.bySource.has(moved.basePath!), false);
  assert.equal(index.bySource.get(moved.targetPath!)?.theoryId, moved.theoryId);
});

test("U2 reuses old translation directories only after matching path, fingerprint and review status", (context) => {
  const directory = mkdtempSync(join(tmpdir(), "atlas-u2-content-"));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const sources = join(directory, "source");
  const translations = join(directory, "translations");
  const body = "# DSP\n\nTarget source.\n";
  writeFixture(join(sources, moved.targetPath!), body);
  const translationFile = join(translations, moved.translationPath);
  const load = () => indexTheoryCatalog(buildTheoryCatalog(sources, translations));
  for (const [path, status] of [[moved.basePath!, "reviewed"], [moved.targetPath!, "draft"]]) {
    writeFixture(translationFile, translated(body, path, status));
    const index = load();
    assert.equal(index.byId.get(moved.theoryId)?.readKind, "external");
    assert.equal(theoryContentFor(moved.aliases[0], index, sources, translations), null);
  }
  writeFixture(translationFile, translated(body, moved.targetPath!));
  const index = load();
  assert.equal(index.byId.get(moved.theoryId)?.readKind, "internal");
  const content = theoryContentFor(moved.aliases[0], index, sources, translations)!;
  assert.equal(content.theoryId, moved.theoryId);
  assert.equal(content.source.path, moved.targetPath);
  assert.match(content.markdown, /中文测试/);
  assert.match(content.sourceUrl, /\/blob\/main\//);
  assert.ok(content.resourceBaseUrl.includes(encodeURIComponent("chapter 10 - audio and speech")));
  writeFileSync(join(sources, moved.targetPath!), `${body}Changed.\n`);
  assert.equal(theoryContentFor(moved.aliases[0], index, sources, translations), null);
  assert.equal(load().byId.get(moved.theoryId)?.readKind, "external");
});

test("U2 resolve API preserves current base content and canonicalizes aliases without publishing missing content", async (context) => {
  const directory = mkdtempSync(join(tmpdir(), "atlas-u2-api-"));
  const app = createApp(directory);
  const server = createServer((request, response) => void app.handler(request, response));
  context.after(async () => {
    await new Promise<void>(resolve => server.close(() => resolve()));
    app.close();
    rmSync(directory, { recursive: true, force: true });
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const resolve = (id: string) => fetch(`${baseUrl}/api/theory/resolve?theoryId=${encodeURIComponent(id)}`);
  for (const id of [moved.theoryId, moved.aliases[0]]) {
    const response = await resolve(id);
    assert.equal(response.status, 200);
    const reference = await response.json();
    assert.equal(reference.status, "available");
    assert.equal(reference.theoryId, moved.theoryId);
    assert.equal(reference.note.readKind, "internal");
    const content = await fetch(`${baseUrl}/api/theory/content?theoryId=${encodeURIComponent(id)}`).then(response => response.json());
    assert.equal(content.theoryId, moved.theoryId);
    assert.equal(content.source.path, moved.targetPath);
  }
  const newEntry = theoryIdentities.find(entry => !entry.basePath)!;
  const available = await resolve(newEntry.theoryId).then(response => response.json());
  assert.equal(available.status, "available");
  assert.equal(available.note.theoryId, newEntry.theoryId);
  assert.equal(available.note.readKind, "external");
  assert.equal((await fetch(`${baseUrl}/api/theory/content?theoryId=${encodeURIComponent(newEntry.theoryId)}`)).status, 404);
  assert.equal((await resolve("unknown")).status, 404);
});
