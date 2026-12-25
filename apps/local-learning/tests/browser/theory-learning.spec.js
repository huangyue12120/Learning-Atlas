import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { screenshotDirectory } from "./screenshot-directory.js";

const canonical = "theory/chapter-09-audio-and-speech/01-digital-signal-processing";
const sourceLessonId = "practice/06-speech-and-audio/02-spectrograms-mel-features";
const theoryPath = theoryId => `/theory?theoryId=${encodeURIComponent(theoryId)}&lessonId=${encodeURIComponent(sourceLessonId)}`;
const statePath = theoryId => `/api/theory/learning-state?theoryId=${encodeURIComponent(theoryId)}`;
const readingPath = theoryId => `/api/theory/reading-position?theoryId=${encodeURIComponent(theoryId)}`;

test.beforeEach(async ({ request }) => {
  const response = await request.post("/api/import", { data: {
    schemaVersion: 6, learningStates: [], notes: [], tutorMessages: [], reviewItems: [],
    quizAttempts: [], readerDrafts: [], theoryLearningStates: [], theoryNotes: [], theoryReviewItems: [],
    theoryDrafts: [], theoryTutorMessages: [], theoryQuizAttempts: []
  } });
  expect(response.ok()).toBe(true);
});

async function openTheory(page, theoryId = canonical) {
  await page.goto(theoryPath(theoryId));
  await expect(page.locator("#theory-save-status")).toContainText("阅读位置已保存");
}

async function readingState(request, theoryId = canonical) {
  return request.get(statePath(theoryId)).then(response => response.json());
}

for (const width of [1440, 375]) {
  test(`R1 filters theory, saves explicit flags and keeps practice separate at ${width}px`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const practiceTarget = (await request.get("/api/curriculum").then(response => response.json())).target;
    await openTheory(page);
    await expect(page.locator("#theory-completed")).not.toBeChecked();
    await page.locator("#theory-completed").check();
    await expect(page.locator("#theory-save-status")).toContainText("学习状态已保存");
    await page.locator("#theory-review").check();
    await expect.poll(async () => (await readingState(request)).review).toBe(true);
    if (width === 375) await page.locator(".theory-nav-toggle").click();
    await page.locator("[data-theory-state-filter]").selectOption("review");
    await expect(page.locator(".theory-note-link:visible")).toHaveCount(1);
    await expect(page.locator(".theory-note-link:visible")).toHaveAttribute("data-theory-id", canonical);
    await expect(page.locator("[data-theory-summary]:visible")).toContainText("1 已理解 · 1 需复习");
    await page.locator("[data-theory-filter]").fill("不存在的理论篇目");
    await expect(page.locator("[data-theory-filter-empty]")).toBeVisible();
    await page.locator("[data-theory-filter]").fill("digital signal");
    await expect(page.locator(".theory-note-link:visible")).toHaveCount(1);
    await page.keyboard.press("]");
    expect(new URL(page.url()).searchParams.get("theoryId")).toBe(canonical);
    if (width === 375) {
      await page.keyboard.press("Shift+Tab");
      expect(await page.evaluate(() => Boolean(document.activeElement.closest("#theory-navigation")))).toBe(true);
      await page.keyboard.press("Escape");
      await expect(page.locator(".theory-nav-toggle")).toBeFocused();
      await expect(page.locator(".theory-reading-area")).not.toHaveAttribute("inert", "");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto("/#theory-course");
    await expect(page.locator("[data-continue-theory]")).toHaveText("继续理论阅读");
    await expect(page.locator("[data-continue-theory]")).toHaveAttribute("href", theoryPath(canonical));
    await page.locator("[data-theory-state-filter]").selectOption("completed");
    await expect(page.locator(".theory-note-link:visible")).toHaveCount(1);
    const curriculum = await request.get("/api/curriculum").then(response => response.json());
    expect(curriculum.target).toEqual(practiceTarget);
    expect(curriculum.theoryLearning.states).toHaveLength(1);
    const backup = await request.get("/api/export?format=json").then(response => response.json());
    expect(backup.learningStates).toEqual([]);
    mkdirSync(screenshotDirectory, { recursive: true });
    await page.screenshot({ path: `${screenshotDirectory}/r1-theory-home-${width}.png` });
  });

  test(`R1 restores reading after refresh and a fresh browser context at ${width}px`, async ({ page, request, browser }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openTheory(page);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight * 0.55, behavior: "instant" }));
    await expect.poll(async () => (await readingState(request)).readingPercent).toBeGreaterThan(40);
    const saved = await readingState(request);
    expect(saved.anchor).not.toBe("");
    expect(saved.completed).toBe(false);
    await page.reload();
    await expect(page.locator("#theory-save-status")).toContainText("阅读位置已保存");
    expect(Math.abs(await page.evaluate(() => scrollY) - saved.readingPosition)).toBeLessThan(5);
    await expect(page.locator("#theory-completed")).not.toBeChecked();
    const context = await browser.newContext({ baseURL: "http://127.0.0.1:4175", viewport: { width, height: 900 }, reducedMotion: "reduce" });
    try {
      const fresh = await context.newPage();
      await fresh.goto(`/theory?theoryId=${encodeURIComponent(canonical)}`);
      await expect(fresh.locator("#theory-save-status")).toContainText("阅读位置已保存");
      expect(Math.abs(await fresh.evaluate(() => scrollY) - saved.readingPosition)).toBeLessThan(5);
      await expect(fresh.locator("#practice-return")).toHaveAttribute("href", `/learn?lessonId=${encodeURIComponent(sourceLessonId)}`);
      mkdirSync(screenshotDirectory, { recursive: true });
      await fresh.screenshot({ path: `${screenshotDirectory}/r1-theory-reader-${width}.png` });
    } finally {
      await context.close();
    }
  });
}

test("R1 navigation handles cross-chapter boundaries, skips English, and restores history", async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const curriculum = await request.get("/api/curriculum").then(response => response.json());
  const notes = curriculum.theory.flatMap(chapter => chapter.notes);
  const published = notes.filter(note => note.readKind === "internal");
  await openTheory(page, published[0].theoryId);
  await expect(page.locator(".theory-navigation-boundary")).toHaveText("已是首篇中文");
  await page.keyboard.press("[");
  expect(new URL(page.url()).searchParams.get("theoryId")).toBe(published[0].theoryId);
  const boundaryChapter = curriculum.theory.find(chapter => chapter.notes.some(note => note.readKind === "internal") && chapter.slug !== curriculum.theory[0].slug);
  const next = boundaryChapter.notes.find(note => note.readKind === "internal");
  const previous = published[published.findIndex(note => note.theoryId === next.theoryId) - 1];
  await openTheory(page, previous.theoryId);
  await expect(page.locator('.theory-pagination a[rel="next"]')).toHaveAttribute("href", theoryPath(next.theoryId));
  await page.locator("[data-theory-filter]").focus();
  await page.keyboard.press("]");
  expect(new URL(page.url()).searchParams.get("theoryId")).toBe(previous.theoryId);
  await page.locator("[data-theory-filter]").blur();
  await page.keyboard.press("]");
  await expect(page).toHaveURL(`http://127.0.0.1:4175${theoryPath(next.theoryId)}`);
  await expect(page.locator("#theory-save-status")).toContainText("阅读位置已保存");
  await page.goBack();
  await expect(page.locator("#theory-save-status")).toContainText("阅读位置已保存");
  expect(new URL(page.url()).searchParams.get("theoryId")).toBe(previous.theoryId);
  await page.goForward();
  await expect(page.locator("#theory-save-status")).toContainText("阅读位置已保存");
  expect(new URL(page.url()).searchParams.get("theoryId")).toBe(next.theoryId);
  const skippedIndex = published.findIndex((note, index) => index > 0 && notes.indexOf(note) - notes.indexOf(published[index - 1]) > 1);
  expect(skippedIndex).toBeGreaterThan(0);
  await openTheory(page, published[skippedIndex - 1].theoryId);
  await page.locator('.theory-pagination a[rel="next"]').click();
  await expect(page).toHaveURL(`http://127.0.0.1:4175${theoryPath(published[skippedIndex].theoryId)}`);
  await expect(page.locator("#theory-save-status")).toContainText("阅读位置已保存");
  expect(new URL(page.url()).searchParams.get("theoryId")).toBe(published[skippedIndex].theoryId);
  await openTheory(page, published.at(-1).theoryId);
  await expect(page.locator(".theory-navigation-boundary")).toHaveText("已是末篇中文");
  await page.keyboard.press("]");
  expect(new URL(page.url()).searchParams.get("theoryId")).toBe(published.at(-1).theoryId);
});

test("R1 updated content restores to a surviving section or safely to the top", async ({ page, request }) => {
  const restoreTheory = "theory/chapter-01-vectors/05-basis-and-duality";
  await openTheory(page, restoreTheory);
  const heading = await page.locator(".theory-prose h2").first().getAttribute("id");
  expect(heading).toBeTruthy();
  const content = await request.get(`/api/theory/content?theoryId=${encodeURIComponent(restoreTheory)}`).then(response => response.json());
  for (const anchor of [heading, "removed-section"]) {
    const response = await request.put(readingPath(restoreTheory), { data: {
      readingPosition: 5000, readingPercent: 60, anchor, anchorOffset: 800,
      fingerprint: content.fingerprint, sourceLessonId
    } });
    expect(response.ok()).toBe(true);
    const reader = await page.context().newPage();
    try {
      await reader.route("**/api/theory/content?*", route => route.fulfill({ json: { ...content, fingerprint: "f".repeat(64) } }));
      await reader.goto(theoryPath(restoreTheory));
      await expect(reader.locator("#theory-restore-status")).toContainText(anchor === heading ? "已安全回到小节起点" : "已安全回到篇首");
      await expect(reader.locator("#theory-save-status")).toContainText("正文已更新");
      if (anchor === heading) {
        const top = await reader.locator(`[id="${heading}"]`).evaluate(element => element.getBoundingClientRect().top);
        expect(top).toBeGreaterThan(60);
        expect(top).toBeLessThan(150);
      } else {
        expect(await reader.evaluate(() => scrollY)).toBe(0);
      }
    } finally {
      await reader.close();
    }
  }
});

test("R1 reading and flag save failures are visible and retryable", async ({ page, request }) => {
  await page.route("**/api/theory/reading-position?*", route => route.fulfill({ status: 503, json: { error: "模拟保存失败" } }));
  await page.route("**/api/theory/learning-state?*", route => route.request().method() === "PUT"
    ? route.fulfill({ status: 503, json: { error: "模拟状态失败" } }) : route.continue());
  await page.goto(theoryPath(canonical));
  await expect(page.locator("#theory-save-status")).toContainText("阅读位置未保存");
  await expect(page.locator("[data-save-theory-reading]")).toBeVisible();
  await page.locator("#theory-completed").click();
  await expect(page.locator("#theory-save-status")).toContainText("学习状态未保存");
  await expect(page.locator("#theory-completed")).not.toBeChecked();
  expect((await readingState(request)).completed).toBe(false);
  await page.unroute("**/api/theory/reading-position?*");
  await page.unroute("**/api/theory/learning-state?*");
  await page.locator("[data-save-theory-reading]").click();
  await expect(page.locator("#theory-save-status")).toContainText("阅读位置已保存");
  await expect(page.locator("[data-save-theory-reading]")).toBeHidden();
  await page.locator("#theory-completed").check();
  await expect.poll(async () => (await readingState(request)).completed).toBe(true);
});

test("R1 unavailable saved theory stays visible without a Chinese reader or status writes", async ({ page, request }) => {
  const missingId = "theory/retired-chapter/01-missing-note";
  const backup = await request.get("/api/export?format=json").then(response => response.json());
  const response = await request.post("/api/import", { data: { ...backup, theoryLearningStates: [{
    theoryId: missingId, completed: true, review: true, readingPosition: 50, readingPercent: 25,
    anchor: "", anchorOffset: 0, fingerprint: "a".repeat(64), sourceLessonId,
    lastReadAt: "2026-12-25T00:00:00.000Z", updatedAt: "2026-12-25T00:00:00.000Z"
  }] } });
  expect(response.ok()).toBe(true);
  await page.goto("/#theory-course");
  await expect(page.locator("[data-continue-theory]")).toHaveText("查看上次理论来源状态");
  await expect(page.locator(".theory-retained-records summary")).toContainText("1 条来源暂不可读的理论记录");
  await page.locator("[data-continue-theory]").click();
  await expect(page.locator("h1")).toHaveText("理论来源状态已变化");
  await expect(page.locator(".theory-learning-controls, .theory-prose")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "返回来源实践课" })).toHaveAttribute("href", `/learn?lessonId=${encodeURIComponent(sourceLessonId)}`);
  expect((await readingState(request, missingId)).readingPercent).toBe(25);
});

for (const width of [1440, 375]) {
  test(`R1 Mermaid, math, code, table and images remain contained in both themes at ${width}px`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const samplingId = "theory/chapter-04-statistics/03-sampling";
    const content = await request.get(`/api/theory/content?theoryId=${encodeURIComponent(samplingId)}`).then(response => response.json());
    const diagram = '```mermaid\nflowchart LR\n  source["采样来源"] --> estimate["估计总体"]\n```\n';
    await page.route("**/api/theory/content?*", route => route.fulfill({ json: {
      ...content, markdown: `${content.markdown}\n\n## R1 渲染验收\n\n${diagram}\n\n| 样本 | 总体 |\n| --- | --- |\n| 10 | 100 |\n\n\`\`\`python\nprint("${"long-line-".repeat(25)}")\n\`\`\`\n`
    } }));
    await openTheory(page, samplingId);
    await expect(page.locator(".mermaid-diagram svg")).toBeAttached();
    await expect(page.locator(".katex").first()).toBeAttached();
    expect(await page.locator(".markdown-figure img").first().evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true);
    const lightDiagram = await page.locator(".mermaid-diagram").innerHTML();
    for (const theme of ["dark", "light"]) {
      await page.selectOption("#theory-theme-select", theme);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.locator(".mermaid-diagram[aria-busy]")).toHaveCount(0);
      await expect(page.locator(".diagram-error")).toHaveCount(0);
      if (theme === "dark") expect(await page.locator(".mermaid-diagram").innerHTML()).not.toBe(lightDiagram);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.locator(".mermaid-diagram").scrollIntoViewIfNeeded();
      mkdirSync(screenshotDirectory, { recursive: true });
      await page.screenshot({ path: `${screenshotDirectory}/r1-mermaid-${width}-${theme}.png` });
    }
  });
}

const pilot = "theory/chapter-01-vectors/01-vector-spaces";
const personalPath = (kind, theoryId = canonical) => `/api/theory/${kind}?theoryId=${encodeURIComponent(theoryId)}`;
const personalData = (request, kind, theoryId = canonical) => request.get(personalPath(kind, theoryId)).then(response => response.json());

async function openTools(page, tool = "notes") {
  await page.locator(".theory-tools-toggle").click();
  await expect(page.locator("#theory-tools")).toBeVisible();
  await page.locator(`[data-theory-tool="${tool}"]`).click();
}

for (const width of [1440, 375]) {
  test(`R2 section notes, draft recovery, review and undo stay private and keyboard accessible at ${width}px`, async ({ page, request, browser }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const practiceTarget = (await request.get("/api/curriculum").then(response => response.json())).target;
    await openTheory(page);
    const anchor = await page.locator(".theory-prose h2").first().getAttribute("id");
    await openTools(page);
    await page.locator("#theory-tool-section").selectOption(anchor);
    await page.locator("#theory-note-text").fill("只有本篇能看到的理论笔记。");
    await expect.poll(async () => (await personalData(request, "draft")).noteText).toBe("只有本篇能看到的理论笔记。");
    await page.reload();
    await expect(page.locator(".theory-tools-toggle")).toBeVisible();
    await openTools(page);
    await expect(page.locator("#theory-note-text")).toHaveValue("只有本篇能看到的理论笔记。");
    await expect(page.locator("#theory-tool-section")).toHaveValue(anchor);
    await page.getByRole("button", { name: "保存理论笔记", exact: true }).click();
    await expect(page.locator("#theory-note-list")).toContainText("只有本篇能看到的理论笔记。");
    await expect(page.locator("#theory-note-text")).toHaveValue("");
    await page.locator("[data-delete-theory-note]").click();
    await expect(page.locator("#theory-note-list")).toContainText("尚无理论笔记");
    await page.locator("[data-theory-undo]").click();
    await expect(page.locator("#theory-note-list")).toContainText("只有本篇能看到的理论笔记。");
    await page.locator('[data-theory-tool="review"]').click();
    await page.locator("#theory-review-text").fill("确认需要重看傅里叶变换。");
    await page.getByRole("button", { name: "确认加入理论待复习", exact: true }).click();
    await expect(page.locator("#theory-review-list")).toContainText("确认需要重看傅里叶变换。");
    await page.locator("[data-delete-theory-review]").click();
    await page.locator("[data-theory-undo]").click();
    await expect(page.locator("#theory-review-list")).toContainText("确认需要重看傅里叶变换。");
    await page.locator("[data-resolve-theory-review]").click();
    await expect(page.locator("#theory-review-list")).toContainText("尚无已确认");
    if (width === 375) {
      await expect(page.locator("#theory-tools")).toHaveAttribute("aria-modal", "true");
      await expect(page.locator(".theory-reading-area")).toHaveAttribute("inert", "");
      await page.locator("#theory-tools-title").focus();
      await page.keyboard.press("Shift+Tab");
      expect(await page.evaluate(() => Boolean(document.activeElement.closest("#theory-tools")))).toBe(true);
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => Boolean(document.activeElement.closest("#theory-tools")))).toBe(true);
    } else {
      const resizer = page.getByRole("separator", { name: "调整理论学习工具宽度" });
      await resizer.focus();
      await page.keyboard.press("End");
      await expect(resizer).toHaveAttribute("aria-valuenow", "560");
      await page.keyboard.press("Home");
      await expect(resizer).toHaveAttribute("aria-valuenow", "280");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.locator(".theory-tools-toggle")).toBeFocused();
    await expect(page.locator(".theory-reading-area")).not.toHaveAttribute("inert", "");
    for (const theme of ["dark", "light"]) {
      await page.selectOption("#theory-theme-select", theme);
      await openTools(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      mkdirSync(screenshotDirectory, { recursive: true });
      await page.screenshot({ path: `${screenshotDirectory}/r2-tools-${width}-${theme}.png` });
      await page.keyboard.press("Escape");
    }
    const otherContext = await browser.newContext({ viewport: { width, height: 900 } });
    try {
      const restoredPage = await otherContext.newPage();
      await openTheory(restoredPage);
      await openTools(restoredPage);
      await expect(restoredPage.locator("#theory-note-list")).toContainText("只有本篇能看到的理论笔记。");
      await expect(restoredPage.locator("#theory-note-list a")).toHaveAttribute("href", `#${anchor}`);
    } finally { await otherContext.close(); }
    expect((await personalData(request, "notes", pilot)).length).toBe(0);
    expect((await request.get("/api/curriculum").then(response => response.json())).target).toEqual(practiceTarget);
    expect((await readingState(request)).completed).toBe(false);
  });

  test(`R3 streams theory hints and explanations, preserves cancelled drafts and requires review confirmation at ${width}px`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 900 });
    await request.put("/api/model-config", { data: { baseUrl: "http://127.0.0.1:4176/v1", model: "atlas-fixture" } });
    await openTheory(page, pilot);
    await openTools(page, "tutor");
    await page.locator("#theory-tool-section").selectOption("向量空间");
    await page.locator("#theory-tutor-text").fill("理论成功验收：我该先检查哪一个定义？");
    await page.getByRole("button", { name: "发送问题与提示", exact: true }).click();
    await expect(page.locator("#theory-tutor-stream")).toContainText("你能指出");
    await expect(page.locator("#theory-tutor-messages .assistant")).toContainText("证据支持");
    await expect(page.locator("#theory-tutor-text")).toHaveValue("");
    expect((await personalData(request, "tutor/messages", pilot)).length).toBe(2);
    expect((await personalData(request, "review-items", pilot)).length).toBe(0);
    await page.locator("#theory-tutor-text").fill("理论完整解释验收");
    await page.getByRole("button", { name: "需要完整解释", exact: true }).click();
    await expect(page.locator("#theory-tutor-messages .assistant")).toHaveCount(2);
    const packets = await request.get("http://127.0.0.1:4176/requests").then(response => response.json());
    expect(packets.at(-1).messages[0].content).toContain("学习者明确要求完整解释");
    expect(packets.at(-1).messages[0].content).toContain("来源标识：theory/chapter-01-vectors/01-vector-spaces");
    for (const prompt of ["理论取消验收", "断流验收", "HTML验收"]) {
      await page.locator("#theory-tutor-text").fill(prompt);
      await page.getByRole("button", { name: "发送问题与提示", exact: true }).click();
      if (prompt === "理论取消验收") {
        await expect(page.locator("#theory-tutor-stream")).toContainText("你能指出");
        await page.locator("[data-stop-theory-tutor]").click();
        await expect(page.locator("#theory-tools-status")).toContainText("已停止生成");
      } else await expect(page.locator("#theory-tools-status")).toContainText("助理失败");
      await expect(page.locator("#theory-tutor-text")).toHaveValue(prompt);
      expect((await personalData(request, "tutor/messages", pilot)).length).toBe(4);
    }
    await page.getByRole("button", { name: "确认卡点并加入待复习…", exact: true }).click();
    await expect(page.locator("#theory-review-text")).toBeFocused();
    expect((await personalData(request, "review-items", pilot)).length).toBe(0);
    await page.locator("#theory-review-text").fill("我确认还不理解封闭性。");
    await page.getByRole("button", { name: "确认加入理论待复习", exact: true }).click();
    await expect(page.locator("#theory-review-list")).toContainText("我确认还不理解封闭性。");
    await page.locator('[data-theory-tool="tutor"]').click();
    await page.locator("[data-clear-theory-tutor]").click();
    await page.locator("[data-confirm-yes]").click();
    await expect(page.locator("#theory-tutor-messages .theory-personal-record")).toHaveCount(0);
    await page.locator("[data-theory-undo]").click();
    await expect(page.locator("#theory-tutor-messages .theory-personal-record")).toHaveCount(4);
    await expect(page.locator("#theory-tutor-text")).toHaveValue("HTML验收");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await request.get(`/api/tutor/messages?lessonId=${encodeURIComponent(sourceLessonId)}`).then(response => response.json())).length).toBe(0);
  });

  test(`R4 predictions and answer drafts survive refresh; results link to actual evidence and wrong-answer review at ${width}px`, async ({ page, request }) => {
    await page.setViewportSize({ width, height: 900 });
    await openTheory(page, pilot);
    await expect(page.locator("#theory-quiz-result")).toBeEmpty();
    await page.locator("#theory-prediction input").first().check();
    const fieldsets = page.locator("#theory-quiz-form fieldset");
    const questionCount = await fieldsets.count();
    await fieldsets.first().locator("input").first().check();
    await expect.poll(async () => Object.keys((await personalData(request, "draft", pilot)).answers).length).toBe(1);
    await page.reload();
    await expect(page.locator("#theory-prediction input").first()).toBeChecked();
    await expect(fieldsets.first().locator("input").first()).toBeChecked();
    await page.getByRole("button", { name: "提交理论自测", exact: true }).click();
    await expect(fieldsets.nth(1)).toBeFocused();
    await expect(page.locator("#theory-quiz-status")).toContainText("请完成每一道");
    for (let index = 1; index < questionCount; index += 1) await fieldsets.nth(index).locator("input").first().check();
    expect((await personalData(request, "quiz/attempts", pilot)).length).toBe(0);
    await page.getByRole("button", { name: "提交理论自测", exact: true }).click();
    await expect(page.locator("#theory-quiz-result")).toContainText("本次得分");
    await expect(page.locator("#theory-quiz-result blockquote")).toHaveCount(questionCount);
    const history = await personalData(request, "quiz/attempts", pilot);
    expect(history.length).toBe(1);
    expect(history[0].score).toBe(1);
    const evidence = history[0].results[0].evidence;
    await page.locator('[data-theory-evidence="0"]').click();
    await expect(page.locator(".theory-evidence-highlight")).toBeFocused();
    expect(await page.locator(".theory-evidence-highlight").evaluate(element => Boolean(element.closest(".theory-prose")))).toBe(true);
    expect(decodeURIComponent(new URL(page.url()).hash.slice(1))).toBe(evidence.anchor);
    await page.locator("[data-theory-wrong]").first().click();
    await expect(page.locator("[data-theory-wrong]").first()).toHaveText("已加入待复习");
    expect((await personalData(request, "review-items", pilot)).length).toBe(1);
    expect((await readingState(request, pilot)).completed).toBe(false);
    await page.reload();
    await expect(page.locator("#theory-quiz-result")).toContainText("本次得分");
    await page.locator("[data-reset-theory-quiz]").click();
    await expect(page.locator("#theory-quiz-result")).toBeEmpty();
    await expect(page.locator("#theory-quiz-form input:checked")).toHaveCount(0);
    await page.locator("#theory-quiz details summary").click();
    await page.locator("[data-theory-attempt]").click();
    await expect(page.locator("#theory-quiz-result")).toContainText("本次得分");
    for (const theme of ["dark", "light"]) {
      await page.selectOption("#theory-theme-select", theme);
      await page.locator("#theory-quiz").scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      mkdirSync(screenshotDirectory, { recursive: true });
      await page.screenshot({ path: `${screenshotDirectory}/r4-quiz-${width}-${theme}.png` });
    }
  });
}

test("R2–R4 backup restore is confirmed, restores theory data and supports whole-import undo", async ({ page, request }) => {
  await openTheory(page, pilot);
  await openTools(page);
  await page.locator("#theory-note-text").fill("导入前的笔记");
  await page.getByRole("button", { name: "保存理论笔记", exact: true }).click();
  await expect(page.locator("#theory-note-list")).toContainText("导入前的笔记");
  const backup = await request.get("/api/export?format=json").then(response => response.json());
  backup.theoryNotes[0].text = "备份恢复的笔记";
  await page.locator("#theory-import-file").setInputFiles({ name: "theory-backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
  await page.getByRole("button", { name: "导入并替换学习数据", exact: true }).click();
  await expect(page.locator(".inline-confirm")).toContainText("替换实践与理论");
  expect((await personalData(request, "notes", pilot))[0].text).toBe("导入前的笔记");
  await page.locator("[data-confirm-yes]").click();
  await expect(page.locator("#theory-note-list")).toContainText("备份恢复的笔记");
  await page.locator("[data-theory-undo]").click();
  await expect(page.locator("#theory-note-list")).toContainText("导入前的笔记");
});

test("R3 a delayed autosave cannot overwrite a tutor failure", async ({ page, request }) => {
  await request.put("/api/model-config", { data: { baseUrl: "http://127.0.0.1:4176/v1", model: "atlas-fixture" } });
  await openTheory(page, pilot);
  await openTools(page, "tutor");
  let releaseDraft;
  const draftResponse = new Promise(resolve => { releaseDraft = resolve; });
  await page.route("**/api/theory/draft?**", async route => {
    const response = await route.fetch();
    await draftResponse;
    await route.fulfill({ response });
  });
  try {
    await page.locator("#theory-tutor-text").fill("HTML验收");
    await page.getByRole("button", { name: "发送问题与提示", exact: true }).click();
    await expect(page.locator("#theory-tools-status")).toContainText("助理失败");
    releaseDraft();
    await expect(page.locator("#theory-draft-status")).toContainText("草稿已保存");
    await expect(page.locator("#theory-tools-status")).toContainText("助理失败");
    await expect(page.locator("#theory-tutor-text")).toHaveValue("HTML验收");
    expect((await personalData(request, "tutor/messages", pilot)).length).toBe(0);
  } finally { releaseDraft(); }
});

test("R2–R4 stale drafts, retained records and unavailable pilot quizzes are visible without restoring old choices", async ({ page, request }) => {
  await openTheory(page, pilot);
  await openTools(page);
  await page.locator("#theory-note-text").fill("旧正文草稿不可静默恢复");
  await expect.poll(async () => (await personalData(request, "draft", pilot)).noteText).toBe("旧正文草稿不可静默恢复");
  await page.getByRole("button", { name: "保存理论笔记", exact: true }).click();
  await expect(page.locator("#theory-note-list")).toContainText("旧正文草稿不可静默恢复");
  const backup = await request.get("/api/export?format=json").then(response => response.json());
  backup.theoryDrafts[0].fingerprint = "b".repeat(64);
  backup.theoryDrafts[0].data.noteText = "旧草稿";
  backup.theoryNotes[0].contentFingerprint = "b".repeat(64);
  expect((await request.post("/api/import", { data: backup })).ok()).toBe(true);
  await page.reload();
  await openTools(page);
  await expect(page.locator("#theory-note-text")).toHaveValue("");
  await expect(page.locator("#theory-tools-status")).toContainText("旧文本与作答草稿未恢复");
  await expect(page.locator("#theory-note-list")).toContainText("正文已变化");
  await page.keyboard.press("Escape");
  await openTheory(page);
  await expect(page.locator("#theory-quiz")).toContainText("尚无独立审核的测验");
  await expect(page.locator("#theory-prediction")).toHaveCount(0);
});
