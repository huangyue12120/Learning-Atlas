import { test, expect } from "@playwright/test";

const canonical = "theory/chapter-09-audio-and-speech/01-digital-signal-processing";
const alias = "theory/chapter-10-audio-and-speech/01-digital-signal-processing";
const lessonId = "practice/06-speech-and-audio/02-spectrograms-mel-features";

for (const width of [1440, 375]) {
  test(`theory aliases retain canonical identity and source context at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/theory?theoryId=${encodeURIComponent(alias)}&lessonId=${encodeURIComponent(lessonId)}#u2-anchor`);
    await expect(page.locator(".theory-article h1")).toBeVisible();
    const url = new URL(page.url());
    expect(url.searchParams.get("theoryId")).toBe(canonical);
    expect(url.searchParams.get("lessonId")).toBe(lessonId);
    expect(url.hash).toBe("#u2-anchor");
    await expect(page.locator("#practice-return")).toHaveAttribute("href", `/learn?lessonId=${encodeURIComponent(lessonId)}`);
    await expect(page.locator(".theory-note-link.current")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`archived theory explains related topics without serving invented content at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const archived = "theory/chapter-19-applied-ai/01-ai-for-finance";
    await page.route("**/api/theory/resolve?*", route => route.fulfill({ json: {
      status: "unavailable", theoryId: archived, reason: "archived",
      related: [{ title: "金融市场与数据", readUrl: "https://github.com/HenryNdubuaku/intelligent-systems-compendium", readKind: "external" }]
    } }));
    const contentRequests = [];
    page.on("request", request => { if (request.url().includes("/api/theory/content")) contentRequests.push(request.url()); });
    await page.goto(`/theory?theoryId=${encodeURIComponent(archived)}`);
    await expect(page.locator("h1")).toHaveText("理论来源状态已变化");
    await expect(page.getByText("相关主题（不是等价替代）")).toBeVisible();
    await expect(page.getByRole("link", { name: "金融市场与数据" })).toHaveAttribute("rel", /\bnoreferrer\b/);
    await expect(page.locator(".theory-prose")).toHaveCount(0);
    expect(contentRequests).toHaveLength(0);
    await page.screenshot({ path: `/tmp/atlas-u2-archived-${width}.png`, fullPage: true });
  });
}

test("missing and untranslated theory remain explicit unavailable Chinese content", async ({ page }) => {
  for (const reference of [
    { status: "unavailable", theoryId: canonical, reason: "source-missing" },
    { status: "available", theoryId: canonical, note: { readKind: "external", sourceUrl: "https://github.com/HenryNdubuaku/intelligent-systems-compendium" } }
  ]) {
    await page.route("**/api/theory/resolve?*", route => route.fulfill({ json: reference }));
    await page.goto(`/theory?theoryId=${encodeURIComponent(canonical)}`);
    await expect(page.getByText("此理论条目暂无可发布的中文正文。")).toBeVisible();
    await expect(page.locator(".theory-prose")).toHaveCount(0);
    await page.unroute("**/api/theory/resolve?*");
  }
});
