import { test, expect } from "@playwright/test";

const lesson = "practice/01-math-foundations/01-linear-algebra-intuition";
const openLesson = page => page.goto(`/learn?lessonId=${encodeURIComponent(lesson)}`);

test("reader preserves personal state while switching Learning Atlas regions", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openLesson(page);
  await expect(page.locator("#lesson h1")).toHaveText("线性代数直觉");
  await page.evaluate(() => { window.readerShellReference = document.querySelector(".reader-shell"); });
  await page.locator(".theory-card").first().locator("summary").click();
  await page.locator("#quiz-form input").first().check();
  await page.locator(".notes-toggle").click();
  await page.locator("#note-text").fill("保留我的笔记草稿");
  await page.locator(".tutor-toggle").click();
  await page.locator("#tutor-text").fill("保留我的助理草稿");
  await page.locator(".review-toggle").click();
  await page.locator("#review-item-text").fill("保留我的复习草稿");
  await page.locator(".notes-toggle").click();
  await expect(page.locator("#note-text")).toHaveValue("保留我的笔记草稿");
  await page.selectOption("#theme-select", "dark");
  await expect(page.locator("#quiz-form input").first()).toBeChecked();
  await expect(page.locator(".theory-card").first()).toHaveAttribute("open", "");
  expect(await page.evaluate(() => window.readerShellReference === document.querySelector(".reader-shell"))).toBe(true);
  await page.locator(".notes-close").click();
  await page.locator(".lesson-navigation a").last().click();
  await expect(page.locator("#lesson h1")).not.toHaveText("线性代数直觉");
  await page.goBack();
  await expect(page.locator("#lesson h1")).toHaveText("线性代数直觉");
  await page.locator(".notes-toggle").click();
  await expect(page.locator("#note-text")).toHaveValue("保留我的笔记草稿");
  await page.reload();
  await page.locator(".notes-toggle").click();
  await expect(page.locator("#note-text")).toHaveValue("保留我的笔记草稿");
  await expect(page.locator("#quiz-form input").first()).toBeChecked();
  await expect(page.locator(".theory-card").first()).toHaveAttribute("open", "");
});

test("desktop reader uses three regions and only one learning tool at a time", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openLesson(page);
  await expect(page.locator(".reader-shell")).toHaveClass(/reader-shell/);
  await expect(page.locator(".reader-sidebar")).toBeVisible();
  await expect(page.locator(".reader-content")).toBeVisible();
  await page.locator(".tutor-toggle").click();
  await expect(page.locator("#tutor-panel")).toBeVisible();
  await expect(page.locator("#tutor-panel")).toHaveCSS("position", "sticky");
  await page.locator(".notes-toggle").click();
  await expect(page.locator("#notes-panel")).toBeVisible();
  await expect(page.locator("#tutor-panel")).toBeHidden();
  await page.locator(".review-toggle").click();
  await expect(page.locator("#review-panel")).toBeVisible();
  await expect(page.locator("#notes-panel")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("1024px keeps the directory and turns learning tools into a bottom drawer", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await openLesson(page);
  await expect(page.locator("#course-navigator")).toBeVisible();
  await expect(page.locator(".navigator-toggle")).toBeHidden();
  await page.locator(".notes-toggle").click();
  await expect(page.locator("#notes-panel")).toBeVisible();
  await expect(page.locator("#notes-panel")).toHaveCSS("position", "fixed");
  await expect(page.locator("#panel-scrim")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator(".notes-toggle")).toBeFocused();
});

test("mobile directory and learning tools trap focus, close with Escape and restore focus", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openLesson(page);
  await expect(page.locator("#theme-select")).toBeVisible();
  await page.locator(".navigator-toggle").click();
  await expect(page.locator("#course-navigator")).toHaveAttribute("aria-modal", "true");
  await expect(page.locator("#course-navigator")).toHaveAttribute("role", "dialog");
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest("#course-navigator")))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator(".navigator-toggle")).toBeFocused();
  await page.locator(".notes-toggle").click();
  await expect(page.locator("#notes-panel")).toHaveAttribute("role", "dialog");
  await expect(page.locator("#notes-panel")).toHaveAttribute("aria-modal", "true");
  await expect(page.locator("#notes-title")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest("#notes-panel")))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator(".notes-toggle")).toBeFocused();
  await expect(page.locator("#lesson")).not.toHaveAttribute("inert", "");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test("late lesson responses cannot replace a more recent navigation", async ({ page }) => {
  const firstLesson = "practice/00-setup-and-tooling/01-dev-environment";
  await page.goto(`/learn?lessonId=${encodeURIComponent(firstLesson)}`);
  await expect(page.locator("#lesson h1")).toBeVisible();
  const links = page.locator(".phase-group[open] a[data-lesson-id]");
  const target = await links.nth(1).getAttribute("data-lesson-id");
  await page.route("**/api/lesson/content?*02-*", async route => {
    await new Promise(resolve => setTimeout(resolve, 1700));
    await route.continue();
  });
  await links.nth(0).click();
  await links.nth(1).click();
  await expect(page).toHaveURL(new RegExp(encodeURIComponent(target)));
  const title = await page.locator("#lesson h1").textContent();
  await page.waitForTimeout(1900);
  await expect(page.locator("#lesson h1")).toHaveText(title);
  await page.goBack();
  await expect(page.locator("#lesson h1")).toContainText("开发环境");
});
