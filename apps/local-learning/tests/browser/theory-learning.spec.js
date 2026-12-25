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
    schemaVersion: 5, learningStates: [], notes: [], tutorMessages: [], reviewItems: [],
    quizAttempts: [], readerDrafts: [], theoryLearningStates: []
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
  await page.locator("#theory-completed").check();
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
