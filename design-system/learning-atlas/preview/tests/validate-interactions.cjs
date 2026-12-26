const assert = require("node:assert/strict");
const { writeFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { createRequire } = require("node:module");
const { chromium } = createRequire(resolve(__dirname, "../../../../apps/local-learning/package.json"))("playwright");
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

const origin = process.env.PREVIEW_URL || "http://127.0.0.1:4173";
const pages = [
  "index.html", "foundations.html", "components-actions.html", "components-inputs.html",
  "components-content.html", "components-overlays.html", "patterns/home.html",
  "patterns/course-reader.html", "patterns/theory-reader.html", "patterns/tutor.html",
  "patterns/learner-data.html", "patterns/assessment.html", "patterns/system-states.html"
];
const results = [];

async function test(name, run) {
  try {
    await run();
    results.push({ name, status: "passed" });
    console.log(`PASS ${name}`);
  } catch (error) {
    results.push({ name, status: "failed", error: error.stack });
    console.error(`FAIL ${name}\n${error.stack}`);
  }
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const errors = [];
  const failedResponses = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("response", response => {
    if (response.status() >= 400 && response.url().startsWith(origin)) failedResponses.push(`${response.status()} ${response.url()}`);
  });
  const go = async path => {
    await page.goto(`${origin}/${path}`, { waitUntil: "networkidle" });
    assert.equal(await page.locator(".preview-header").count(), 1);
    assert.equal(await page.locator("[data-theme-select]").count(), 1);
  };

  await test("13 pages load without script, console or local HTTP errors", async () => {
    for (const path of pages) await go(path);
    assert.deepEqual(errors, []);
    assert.deepEqual(failedResponses, []);
  });

  await test("all 13 pages pass 375/768/1024/1440px overflow and semantic checks", async () => {
    for (const width of [375, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const path of pages) {
        await go(path);
        const audit = await page.evaluate(() => {
          const overflow = document.documentElement.scrollWidth - window.innerWidth;
          const unnamedButtons = [...document.querySelectorAll("button")].filter(button => !(button.textContent.trim() || button.getAttribute("aria-label") || button.getAttribute("aria-labelledby"))).length;
          const unnamedInputs = [...document.querySelectorAll("input, select, textarea")].filter(field => {
            if (field.type === "hidden") return false;
            const id = field.id && document.querySelector(`label[for="${CSS.escape(field.id)}"]`);
            return !(id || field.closest("label") || field.getAttribute("aria-label") || field.getAttribute("aria-labelledby"));
          }).length;
          const brokenImages = [...document.images].filter(image => !image.complete || image.naturalWidth === 0).length;
          return { overflow, h1: document.querySelectorAll("h1").length, unnamedButtons, unnamedInputs, brokenImages };
        });
        assert.ok(audit.overflow <= 1, `${path} @ ${width}px overflowed by ${audit.overflow}px`);
        assert.equal(audit.h1, 1, `${path}: expected one h1`);
        assert.equal(audit.unnamedButtons, 0, `${path}: unnamed buttons`);
        assert.equal(audit.unnamedInputs, 0, `${path}: unnamed inputs`);
        assert.equal(audit.brokenImages, 0, `${path}: broken images`);
      }
    }
    await page.setViewportSize({ width: 1440, height: 1000 });
  });

  await test("light and dark semantic tokens meet WCAG contrast thresholds", async () => {
    await go("foundations.html");
    for (const mode of ["light", "dark"]) {
      await page.getByLabel("预览主题").selectOption({ value: mode });
      await page.waitForFunction(expected => document.documentElement.dataset.theme === expected, mode);
      const ratios = await page.evaluate(() => {
        const style = getComputedStyle(document.documentElement);
        const parse = name => {
          const probe = document.createElement("span");
          probe.style.color = style.getPropertyValue(name);
          document.body.append(probe);
          const values = getComputedStyle(probe).color.match(/\d+/g).slice(0, 3).map(Number);
          probe.remove();
          return values;
        };
        const luminance = rgb => rgb.map(channel => {
          const normalized = channel / 255;
          return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
        }).reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
        const contrast = (foreground, background) => {
          const first = luminance(parse(foreground));
          const second = luminance(parse(background));
          return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
        };
        return {
          bodyOnCanvas: contrast("--color-ink", "--color-canvas"),
          bodyOnSurface: contrast("--color-ink", "--color-surface"),
          softOnSurface: contrast("--color-ink-soft", "--color-surface"),
          mutedOnSurface: contrast("--color-ink-muted", "--color-surface"),
          onPrimary: contrast("--color-on-primary", "--color-primary"),
          primaryTextOnSurface: contrast("--color-primary", "--color-surface"),
          learningBadge: contrast("--color-learning-ink", "--color-learning-soft"),
          reviewBadge: contrast("--color-review-ink", "--color-review-soft"),
          onDanger: contrast("--color-on-danger", "--color-danger"),
          codeText: contrast("--color-code-ink", "--color-code")
        };
      });
      for (const [pair, ratio] of Object.entries(ratios)) assert.ok(ratio >= 4.5, `${mode} ${pair} contrast ${ratio.toFixed(2)} < 4.5`);
    }
  });

  await test("custom @font-face families load without errors", async () => {
    await go("foundations.html");
    const fontReport = await page.evaluate(async () => {
      await document.fonts.ready;
      const loaded = await Promise.all([
        document.fonts.load('400 16px "Atlas Sans SC"'),
        document.fonts.load('400 16px "Source Serif 4"'),
        document.fonts.load('600 16px "Source Serif 4"'),
        document.fonts.load('700 16px "Source Serif 4"'),
        document.fonts.load('400 16px "DM Mono"')
      ]);
      const faces = [...document.fonts].map(face => ({ family: face.family.replace(/^"|"$/g, ""), weight: face.weight, status: face.status }));
      return { loadedCounts: loaded.map(list => list.length), faces };
    });
    assert.ok(fontReport.loadedCounts.every(count => count >= 1), `Missing loaded fonts: ${JSON.stringify(fontReport)}`);
    assert.equal(fontReport.faces.filter(face => face.status === "error").length, 0, `Errored fonts: ${JSON.stringify(fontReport.faces)}`);
  });

  await test("light, dark and system themes resolve and persist", async () => {
    await go("index.html");
    const theme = page.getByLabel("预览主题");
    await theme.selectOption({ value: "dark" });
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    await page.reload();
    assert.equal(await theme.inputValue(), "dark");
    await theme.selectOption({ value: "light" });
    assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
    await page.emulateMedia({ colorScheme: "dark" });
    await theme.selectOption({ value: "system" });
    await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  });

  await test("tabs support Tab, arrow keys, Home, End and click", async () => {
    await go("components-overlays.html");
    const notes = page.locator("#overlay-tab-notes");
    await notes.focus();
    assert.equal(await notes.evaluate(element => element === document.activeElement), true);
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("#overlay-tab-review").getAttribute("aria-selected"), "true");
    assert.equal(await page.locator("#overlay-panel-review").isVisible(), true);
    await page.keyboard.press("End");
    assert.equal(await page.locator("#overlay-tab-tutor").getAttribute("aria-selected"), "true");
    await page.keyboard.press("Home");
    assert.equal(await notes.getAttribute("aria-selected"), "true");
    await page.keyboard.press("ArrowLeft");
    assert.equal(await page.locator("#overlay-tab-tutor").getAttribute("aria-selected"), "true");
    await notes.click();
    assert.equal(await page.locator("#overlay-panel-notes").isVisible(), true);
    assert.equal(await page.locator("#overlay-panel-tutor").isHidden(), true);
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    assert.equal(await notes.evaluate(element => element === document.activeElement), true);
  });

  await test("dialogs close with Escape and restore trigger focus", async () => {
    await go("components-overlays.html");
    const trigger = page.locator('[data-dialog-open="notes-drawer-demo"]');
    await trigger.click();
    assert.equal(await page.locator("#notes-drawer-demo").evaluate(dialog => dialog.open), true);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#notes-drawer-demo").evaluate(dialog => dialog.open), false);
    assert.equal(await trigger.evaluate(element => element === document.activeElement), true);
    const deletion = page.locator('[data-dialog-open="delete-dialog-demo"]');
    await deletion.click();
    await page.locator("#delete-dialog-demo [data-dialog-confirm]").click();
    assert.equal(await page.locator("#delete-dialog-demo").evaluate(dialog => dialog.open), false);
    assert.equal(await deletion.evaluate(element => element === document.activeElement), true);
    await page.waitForFunction(() => document.querySelector("#preview-global-status").textContent.includes("已确认"));
    assert.match(await page.locator("#preview-global-status").textContent(), /已确认/);
    await deletion.click();
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.querySelector("#preview-global-status").textContent.includes("已关闭"));
    assert.doesNotMatch(await page.locator("#preview-global-status").textContent(), /已确认/);
    assert.equal(await deletion.evaluate(element => element === document.activeElement), true);
  });

  await test("desktop panels resize within 280–560px and close correctly", async () => {
    await go("components-overlays.html");
    const trigger = page.locator('[data-panel-open="overlay-resizable-panel"]');
    const separator = page.locator("#overlay-resizable-panel [data-resize-panel]");
    await trigger.click();
    await page.waitForFunction(() => document.querySelector("#overlay-resizable-panel").closest("dialog") === null);
    assert.equal(await page.locator("#overlay-resizable-panel").isVisible(), true);
    await separator.focus();
    await page.keyboard.press("ArrowLeft");
    assert.equal(await separator.getAttribute("aria-valuenow"), "336");
    await page.keyboard.press("End");
    assert.equal(await separator.getAttribute("aria-valuenow"), "560");
    await page.keyboard.press("Home");
    assert.equal(await separator.getAttribute("aria-valuenow"), "280");
    await page.keyboard.press("ArrowRight");
    assert.equal(await separator.getAttribute("aria-valuenow"), "280");
    await page.locator("#overlay-resizable-panel [data-panel-close]").click();
    assert.equal(await page.locator("#overlay-resizable-panel").isHidden(), true);
    assert.equal(await trigger.evaluate(element => element === document.activeElement), true);
  });

  await test("mobile panels become modal drawers and restore focus", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    await go("components-overlays.html");
    const trigger = page.locator('[data-panel-open="overlay-resizable-panel"]');
    await trigger.click();
    const dialog = page.locator("dialog.adaptive-panel-dialog");
    assert.equal(await dialog.evaluate(element => element.open), true);
    assert.equal(await page.locator("#overlay-resizable-panel").isVisible(), true);
    await page.keyboard.press("Escape");
    assert.equal(await dialog.evaluate(element => element.open), false);
    assert.equal(await trigger.evaluate(element => element === document.activeElement), true);
  });

  await test("reader panels are mutually exclusive in both layouts", async () => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await go("patterns/course-reader.html");
    const notes = page.locator('[data-panel-open="course-notes-panel"]').first();
    const tutor = page.locator('[data-panel-open="course-tutor-panel"]');
    await notes.click();
    assert.equal(await page.locator("#course-notes-panel").isVisible(), true);
    await tutor.click();
    assert.equal(await page.locator("#course-notes-panel").isHidden(), true);
    assert.equal(await page.locator("#course-tutor-panel").isVisible(), true);
    await page.setViewportSize({ width: 375, height: 812 });
    assert.equal(await page.locator("dialog.adaptive-panel-dialog[open]").count(), 1);
    assert.equal(await page.locator("dialog.adaptive-panel-dialog[open]").getAttribute("aria-labelledby"), "course-tutor-title");
    await page.keyboard.press("Escape");
    await notes.click();
    assert.equal(await page.locator("#course-notes-panel").isVisible(), true);
    await page.keyboard.press("Escape");
  });

  await test("theory directory search, state filter and empty results work", async () => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await go("patterns/theory-reader.html");
    const directory = page.locator(".reader-sidebar [data-directory]");
    const search = directory.locator("[data-directory-filter]");
    await search.fill("梯度");
    assert.equal(await directory.locator("[data-searchable]:visible").count(), 1);
    await directory.locator("[data-directory-status]").selectOption("review");
    assert.equal(await directory.locator("[data-searchable]:visible").count(), 0);
    assert.equal(await directory.locator("[data-filter-empty]").isVisible(), true);
    await directory.locator("[data-directory-status]").selectOption("all");
    await search.fill("不存在的章节");
    assert.equal(await directory.locator("[data-filter-empty]").isVisible(), true);
    await search.fill("");
    assert.equal(await directory.locator("[data-searchable]:not([hidden])").count(), 4);
    assert.match(await directory.locator("[data-filter-count]").textContent(), /4 篇匹配/);
    await directory.locator("[data-directory-status]").selectOption("understood");
    assert.equal(await directory.locator("[data-searchable]:visible").count(), 1);
  });

  await test("mobile theory directory opens, filters and closes from a result", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    await go("patterns/theory-reader.html");
    const trigger = page.locator('[data-dialog-open="theory-directory-dialog"]');
    await trigger.click();
    const dialog = page.locator("#theory-directory-dialog");
    assert.equal(await dialog.evaluate(element => element.open), true);
    await page.locator("#theory-dialog-search").fill("不存在的章节");
    assert.equal(await dialog.locator("[data-filter-empty]").isVisible(), true);
    await page.locator("#theory-dialog-search").fill("向量空间");
    await dialog.locator('[data-searchable]:visible [data-dialog-close]').click();
    assert.equal(await dialog.evaluate(element => element.open), false);
    assert.equal(await trigger.evaluate(element => element === document.activeElement), true);
  });

  await test("password visibility and clipboard feedback work", async () => {
    await go("components-inputs.html");
    const input = page.locator("#input-key");
    const toggle = page.locator('[data-password-toggle="input-key"]');
    await toggle.click();
    assert.equal(await input.getAttribute("type"), "text");
    await toggle.click();
    assert.equal(await input.getAttribute("type"), "password");
    await go("components-content.html");
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
    await page.locator('[data-copy-target="content-code"]').click();
    await page.waitForFunction(() => document.querySelector("#preview-global-status").textContent.length > 0);
    assert.match(await page.locator("#preview-global-status").textContent(), /已复制/);
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /gradient_step/);
  });

  await test("themed date/time pickers validate input and support keyboard selection", async () => {
    await go("components-inputs.html");
    const date = page.locator("#input-date");
    const dateToggle = page.locator('#input-date + [data-temporal-toggle]');
    const datePicker = page.locator("#input-date-picker");
    await dateToggle.click();
    assert.equal(await datePicker.isVisible(), true);
    assert.equal(await dateToggle.getAttribute("aria-expanded"), "true");
    await datePicker.locator('[data-date="2026-12-31"]').click();
    assert.equal(await date.inputValue(), "2026-12-31");
    assert.equal(await datePicker.isHidden(), true);
    assert.equal(await dateToggle.evaluate(element => element === document.activeElement), true);

    await date.fill("2026-02-30");
    assert.equal(await date.getAttribute("aria-invalid"), "true");
    assert.equal(await page.locator("#input-date-error").isVisible(), true);
    await date.fill("2027-01-04");
    assert.equal(await date.getAttribute("aria-invalid"), null);
    await dateToggle.click();
    await page.keyboard.press("ArrowRight");
    assert.equal(await datePicker.locator(".calendar__day:focus").getAttribute("data-date"), "2027-01-05");
    await page.keyboard.press("Enter");
    assert.equal(await date.inputValue(), "2027-01-05");
    assert.equal(await datePicker.isHidden(), true);

    const time = page.locator("#input-time");
    const timeToggle = page.locator('#input-time + [data-temporal-toggle]');
    const timePicker = page.locator("#input-time-picker");
    await timeToggle.click();
    await timePicker.locator("[data-temporal-hour]").selectOption("22");
    await timePicker.locator("[data-temporal-minute]").selectOption("15");
    assert.equal(await time.inputValue(), "22:15");

    const dateTime = page.locator("#input-datetime");
    const dateTimeToggle = page.locator('#input-datetime + [data-temporal-toggle]');
    const dateTimePicker = page.locator("#input-datetime-picker");
    await dateTimeToggle.click();
    await dateTimePicker.locator('[data-date="2026-12-30"]').click();
    await dateTimePicker.locator("[data-temporal-hour]").selectOption("08");
    await dateTimePicker.locator("[data-temporal-minute]").selectOption("05");
    assert.equal(await dateTime.inputValue(), "2026-12-30T08:05");
    await page.keyboard.press("Escape");
    assert.equal(await dateTimePicker.isHidden(), true);
    assert.equal(await dateTimeToggle.evaluate(element => element === document.activeElement), true);
    await dateTime.fill("2026-12-30 08:05");
    await dateTime.blur();
    assert.equal(await dateTime.inputValue(), "2026-12-30T08:05");
  });

  await test("tutor validates input, streams, stops and retains the draft", async () => {
    await go("patterns/tutor.html");
    const question = page.locator("#tutor-question");
    const generate = page.locator('[data-demo-stream="tutor-stream"]');
    await generate.click();
    assert.equal(await question.evaluate(element => element === document.activeElement), true);
    await question.fill("第 2 次更新后损失升高");
    await generate.click();
    assert.equal(await generate.isDisabled(), true);
    assert.equal(await page.locator('[data-demo-stop="tutor-stream"]').isVisible(), true);
    await page.locator('[data-demo-stop="tutor-stream"]').click();
    assert.equal(await generate.isEnabled(), true);
    assert.equal(await page.locator("#tutor-stream").isHidden(), true);
    assert.equal(await question.inputValue(), "第 2 次更新后损失升高");
    await generate.click();
    await page.waitForFunction(() => document.querySelector('[data-demo-stream="tutor-stream"]').disabled === false);
    assert.match(await page.locator("[data-stream-text]").textContent(), /最小提示/);
  });

  await test("notes save feedback, deletion confirmation and undo work", async () => {
    await go("patterns/learner-data.html");
    await page.locator("#learner-note-text").fill("负梯度给出局部方向，步长决定更新距离。");
    await page.waitForFunction(() => document.querySelector("#learner-note-status").textContent.includes("演示草稿已就绪"));
    await page.locator('[data-inline-confirm="delete-review-confirm"]').click();
    assert.equal(await page.locator("#delete-review-confirm").isVisible(), true);
    await page.locator('[data-delete-demo="learner-review-gradient"]').click();
    assert.equal(await page.locator("#learner-review-gradient").isHidden(), true);
    assert.equal(await page.locator('[data-undo-for="learner-review-gradient"]').isVisible(), true);
    await page.waitForTimeout(1100);
    const remaining = Number(await page.locator("[data-undo-count]").textContent());
    assert.ok(remaining <= 59 && remaining >= 57);
    await page.locator("[data-restore-demo]").click();
    assert.equal(await page.locator("#learner-review-gradient").isVisible(), true);
    assert.equal(await page.locator('[data-undo-for="learner-review-gradient"]').isHidden(), true);
  });

  await test("undo expires after 60 seconds and reports the final state", async () => {
    const clockPage = await context.newPage();
    clockPage.on("pageerror", error => errors.push(error.message));
    clockPage.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    try {
      await clockPage.clock.install();
      await clockPage.goto(`${origin}/patterns/learner-data.html`, { waitUntil: "networkidle" });
      await clockPage.locator('[data-inline-confirm="delete-review-confirm"]').click();
      await clockPage.locator('[data-delete-demo="learner-review-gradient"]').click();
      await clockPage.clock.runFor(60000);
      assert.equal(await clockPage.locator("[data-undo-count]").textContent(), "0");
      assert.equal(await clockPage.locator("[data-restore-demo]").isDisabled(), true);
      assert.match(await clockPage.locator("#preview-global-status").textContent(), /撤销已过期/);
    } finally {
      await clockPage.close();
    }
  });

  await test("preview screenshots capture light, dark, desktop panel and mobile drawer states", async () => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await go("index.html");
    await page.getByLabel("预览主题").selectOption({ value: "light" });
    await page.screenshot({ path: resolve(__dirname, "../validation/index-light-1440.png") });
    await go("patterns/course-reader.html");
    await page.getByLabel("预览主题").selectOption({ value: "dark" });
    await page.locator('[data-panel-open="course-tutor-panel"]').click();
    await page.screenshot({ path: resolve(__dirname, "../validation/course-reader-dark-panel-1440.png") });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.screenshot({ path: resolve(__dirname, "../validation/course-reader-dark-drawer-375.png") });
    await page.keyboard.press("Escape");
    await page.getByLabel("预览主题").selectOption({ value: "light" });
  });

  await test("required import form blocks empty submission and accepts JSON", async () => {
    await go("patterns/learner-data.html");
    await page.locator('[data-demo-form="JSON 导入校验完成"] button[type="submit"]').click();
    assert.equal(await page.locator("#learner-import").evaluate(input => input.validity.valid), false);
    assert.doesNotMatch(await page.locator("#preview-global-status").textContent(), /JSON 导入校验完成成功/);
    await page.locator("#learner-import").setInputFiles({ name: "atlas-demo.json", mimeType: "application/json", buffer: Buffer.from('{"version":1}') });
    await page.locator('[data-demo-form="JSON 导入校验完成"] button[type="submit"]').click();
    assert.match(await page.locator("#preview-global-status").textContent(), /JSON 导入校验完成成功/);
  });

  await test("quiz validates, scores, highlights evidence and resets", async () => {
    await go("patterns/assessment.html");
    await page.locator('[data-demo-quiz] button[type="submit"]').click();
    assert.equal(await page.locator(".is-incomplete").count(), 3);
    assert.equal(await page.locator('[data-question="q1"]').evaluate(element => element === document.activeElement), true);
    for (const [question, answer] of [["q1", "b"], ["q2", "b"], ["q3", "a"]]) await page.locator(`input[name="${question}"][value="${answer}"]`).check();
    await page.locator('[data-demo-quiz] button[type="submit"]').click();
    assert.match(await page.locator("[data-quiz-status]").textContent(), /2 \/ 3/);
    assert.equal(await page.locator(".quiz-result--incorrect").count(), 1);
    assert.match(await page.locator('[data-result-for="q1"] [data-answer-heading]').textContent(), /回答正确/);
    assert.match(await page.locator('[data-result-for="q2"] [data-answer-heading]').textContent(), /需要回顾/);
    await page.locator('[data-result-for="q2"] [data-evidence-link]').click();
    assert.equal(await page.locator("#assessment-evidence").evaluate(element => element.classList.contains("evidence-highlight")), true);
    await page.locator('[data-demo-quiz] button[type="reset"]').click();
    assert.equal(await page.locator("[data-quiz-result]").isHidden(), true);
    assert.equal(await page.locator("input[type=radio]:checked").count(), 0);
  });

  assert.deepEqual(errors, [], `Browser errors: ${errors.join("\n")}`);
  assert.deepEqual(failedResponses, [], `HTTP failures: ${failedResponses.join("\n")}`);
  await browser.close();
  const failed = results.filter(result => result.status === "failed");
  writeFileSync(resolve(__dirname, "../validation/interaction-report.json"), `${JSON.stringify({ checkedAt: new Date().toISOString(), origin, passed: results.length - failed.length, total: results.length, results }, null, 2)}\n`);
  console.log(`\n${results.length - failed.length}/${results.length} interaction checks passed.`);
  if (failed.length) process.exitCode = 1;
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
