import hljs from "/vendor/highlight/es/core.js";
import bash from "/vendor/highlight/es/languages/bash.min.js";
import json from "/vendor/highlight/es/languages/json.min.js";
import python from "/vendor/highlight/es/languages/python.min.js";
import yaml from "/vendor/highlight/es/languages/yaml.min.js";
import mermaid from "/vendor/mermaid/mermaid.esm.min.mjs";
import { createMarkdownRenderer, escapeHtml } from "/markdown.js";
import { adjacentTheoryNotes, filterTheoryDirectory, syncTheoryDirectory, theoryDirectory, theoryReadUrl, theoryUrl } from "/theory-directory.js";
import { applyTheme, mermaidTheme, observeSystemTheme, saveTheme, themePreference, themeSelect } from "/theme.js";
import { createTheoryTools } from "/theory-tools.js";

hljs.registerLanguage("bash", bash);
hljs.registerLanguage("json", json);
hljs.registerLanguage("python", python);
hljs.registerLanguage("yaml", yaml);

const app = document.querySelector("#app");
let theoryId = new URLSearchParams(window.location.search).get("theoryId") ?? "";
let sourceLessonId = new URLSearchParams(window.location.search).get("lessonId");
if (!/^practice\/[a-z0-9-]+\/[a-z0-9-]+$/.test(sourceLessonId ?? "")) sourceLessonId = null;
let curriculum;
let content;
let state;
let adjacent = {};
let drawerOpen = false;
let sectionObserver;
let readingReady = false;
let readingTimer;
let readingQueue = Promise.resolve();
let diagramQueue = Promise.resolve();
let diagramIndex = 0;
let learningTools;

applyTheme();
observeSystemTheme(() => void renderMermaidDiagrams());
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

async function request(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "请求失败");
  return data;
}

const renderMarkdown = createMarkdownRenderer({
  hljs,
  renderMermaid(source) {
    return `<figure class="concept-diagram"><div class="mermaid-diagram" data-mermaid-source="${encodeURIComponent(source)}" aria-busy="true"><p>正在生成图示…</p></div><figcaption>理论图示</figcaption></figure>`;
  }
});

function renderMermaidDiagrams() {
  diagramQueue = diagramQueue.catch(() => {}).then(async () => {
    mermaid.initialize(mermaidTheme());
    for (const element of document.querySelectorAll("[data-mermaid-source]")) {
      const source = decodeURIComponent(element.dataset.mermaidSource);
      element.setAttribute("aria-busy", "true");
      try {
        const { svg, bindFunctions } = await mermaid.render(`theory-diagram-${diagramIndex += 1}`, source);
        element.innerHTML = svg;
        bindFunctions?.(element);
      } catch {
        element.innerHTML = `<p class="diagram-error">图示无法生成；以下为理论正文中的 Mermaid 源码。</p><pre>${escapeHtml(source)}</pre>`;
      } finally {
        element.removeAttribute("aria-busy");
      }
    }
  });
  return diagramQueue;
}

function pagination() {
  const link = (note, label, relation) => note
    ? `<a href="${escapeHtml(theoryUrl(note.theoryId, sourceLessonId))}" rel="${relation}"><span>${label}</span><strong>${escapeHtml(note.title)}</strong></a>`
    : `<span class="theory-navigation-boundary">${label === "上一篇" ? "已是首篇中文" : "已是末篇中文"}</span>`;
  return `<nav class="theory-pagination" aria-label="理论篇目切换">${link(adjacent.previous, "上一篇", "prev")}${link(adjacent.next, "下一篇", "next")}</nav><p class="theory-navigation-hint">按目录顺序切换可读中文篇目，跳过英文回退；快捷键 [ / ]，输入时不生效。</p>`;
}

function learningControls() {
  return `<section class="theory-learning-controls" aria-label="本篇学习状态">
    <div class="theory-reading-progress"><label for="theory-reading-progress">浏览位置 <span id="theory-reading-percent">0%</span></label><progress id="theory-reading-progress" max="100" value="0"></progress></div>
    <p>百分比只表示浏览位置，不代表理解或掌握。请自行确认学习状态。</p>
    <div class="theory-learning-flags"><label><input type="checkbox" id="theory-completed"${state.completed ? " checked" : ""}>标记为已理解</label><label><input type="checkbox" id="theory-review"${state.review ? " checked" : ""}>标记为需复习</label></div>
    <p id="theory-save-status" role="status" aria-live="polite"></p><button type="button" data-save-theory-reading hidden>重试保存阅读位置</button>
    <p id="theory-restore-status" role="status"></p>
  </section>`;
}

function saveStatus(message, failed) {
  const status = document.querySelector("#theory-save-status");
  if (status) status.textContent = message;
  const retry = document.querySelector("[data-save-theory-reading]");
  if (retry && failed !== undefined) retry.hidden = !failed;
}

function updateDirectory() {
  const states = curriculum.theoryLearning.states;
  const index = states.findIndex(item => item.theoryId === theoryId);
  if (index >= 0) states[index] = state; else states.push(state);
  syncTheoryDirectory(document.querySelector("[data-theory-directory]"), curriculum.theory, states);
}

function readingSnapshot() {
  const position = Math.max(0, Math.round(scrollY));
  const maximum = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const readingPercent = maximum ? Math.round(Math.min(1000, position / maximum * 1000)) / 10 : 0;
  const header = document.querySelector(".reader-header").getBoundingClientRect().height;
  const headings = [...document.querySelectorAll(".theory-prose h2, .theory-prose h3")];
  const heading = headings.filter(element => element.getBoundingClientRect().top <= header + 24).at(-1);
  return {
    readingPosition: position,
    readingPercent,
    anchor: heading?.id ?? "",
    anchorOffset: heading ? Math.round(position - (heading.getBoundingClientRect().top + scrollY)) : 0,
    fingerprint: content.fingerprint,
    sourceLessonId
  };
}

function updateReadingProgress() {
  if (!readingReady) return;
  const snapshot = readingSnapshot();
  document.querySelector("#theory-reading-progress").value = snapshot.readingPercent;
  document.querySelector("#theory-reading-percent").textContent = `${snapshot.readingPercent}%`;
}

function saveReadingPosition(keepalive = false) {
  clearTimeout(readingTimer);
  if (!readingReady) return Promise.resolve();
  const reading = readingSnapshot();
  const write = () => request(`/api/theory/reading-position?theoryId=${encodeURIComponent(theoryId)}`, {
    method: "PUT", keepalive, headers: { "content-type": "application/json" }, body: JSON.stringify(reading)
  }).then(saved => {
    state = { ...state, ...reading, lastReadAt: saved.lastReadAt, updatedAt: saved.updatedAt };
    updateDirectory();
    saveStatus("阅读位置已保存到本机。", false);
  }).catch(error => saveStatus(`阅读位置未保存：${error.message}`, true));
  if (keepalive) return write();
  readingQueue = readingQueue.then(write, write);
  return readingQueue;
}

async function restoreReadingPosition() {
  await Promise.all([
    document.fonts.ready,
    ...[...document.querySelectorAll(".theory-prose img")].map(image => {
      image.loading = "eager";
      if (image.complete) return Promise.resolve();
      return new Promise(resolve => {
        const finish = () => { clearTimeout(timeout); resolve(); };
        const timeout = setTimeout(finish, 3000);
        image.addEventListener("load", finish, { once: true });
        image.addEventListener("error", finish, { once: true });
      });
    })
  ]);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  let hash = "";
  try { hash = decodeURIComponent(location.hash.slice(1)); } catch {}
  const explicitHeading = hash ? document.getElementById(hash) : null;
  const anchor = state.anchor ? document.getElementById(state.anchor) : null;
  const changed = Boolean(state.fingerprint && state.fingerprint !== content.fingerprint);
  const header = document.querySelector(".reader-header").getBoundingClientRect().height;
  const target = explicitHeading ?? anchor;
  const position = target
    ? target.getBoundingClientRect().top + scrollY + (!explicitHeading && !changed ? state.anchorOffset : -header - 24)
    : changed ? 0 : state.readingPosition;
  window.scrollTo({ top: Math.max(0, position), behavior: "instant" });
  if (changed) document.querySelector("#theory-restore-status").textContent = target
    ? "正文已更新，已安全回到小节起点；旧的像素偏移未沿用。"
    : "正文已更新且原小节已不存在，已安全回到篇首。";
  readingReady = true;
  updateReadingProgress();
  await saveReadingPosition();
}

async function navigateTheory(url) {
  learningTools?.stop();
  if (learningTools && !await learningTools.flush()) return;
  await saveReadingPosition();
  location.assign(url);
}

function tableOfContents(headings) {
  if (!headings.length) return "";
  return `<nav class="theory-toc" aria-label="本篇目录"><strong>本篇目录</strong><ol>${headings.map((heading) => `<li class="level-${heading.level}"><a href="#${escapeHtml(heading.id)}">${escapeHtml(heading.title)}</a></li>`).join("")}</ol></nav>`;
}

function activateTableOfContents() {
  sectionObserver?.disconnect();
  const links = [...document.querySelectorAll(".theory-toc a")];
  const headings = [...document.querySelectorAll(".theory-prose h2, .theory-prose h3")];
  if (!links.length || !headings.length || !("IntersectionObserver" in window)) return;
  const setCurrent = (heading) => links.forEach((link) =>
    link.toggleAttribute("aria-current", link.getAttribute("href") === `#${heading.id}`));
  setCurrent(headings[0]);
  sectionObserver = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting)
      .sort((left, right) => left.boundingClientRect.top - right.boundingClientRect.top)[0];
    if (visible) setCurrent(visible.target);
  }, { rootMargin: "-18% 0px -70% 0px" });
  headings.forEach((heading) => sectionObserver.observe(heading));
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(value);
  const fallback = document.createElement("textarea");
  fallback.value = value;
  fallback.setAttribute("readonly", "");
  fallback.style.position = "fixed";
  fallback.style.opacity = "0";
  document.body.append(fallback);
  fallback.select();
  document.execCommand("copy");
  fallback.remove();
}

function setDrawer(open) {
  const wasOpen = drawerOpen;
  drawerOpen = open;
  document.body.classList.toggle("theory-drawer-open", open);
  const button = document.querySelector(".theory-nav-toggle");
  const navigation = document.querySelector(".theory-nav");
  const mobile = window.matchMedia("(max-width: 1023px)").matches;
  button?.setAttribute("aria-expanded", String(open));
  navigation?.setAttribute("aria-hidden", String(mobile && !open));
  navigation?.toggleAttribute("inert", mobile && !open);
  const modal = mobile && open;
  if (modal) navigation?.setAttribute("aria-modal", "true"); else navigation?.removeAttribute("aria-modal");
  if (modal) navigation?.setAttribute("role", "dialog"); else navigation?.removeAttribute("role");
  document.querySelectorAll(".reader-header, .theory-reading-area").forEach(element => { element.inert = modal; });
  if (modal && !wasOpen) navigation?.querySelector(".theory-nav-close")?.focus({ preventScroll: true });
  if (!open && wasOpen && mobile) button?.focus({ preventScroll: true });
}

function renderError(message) {
  readingReady = false;
  document.title = "理论课程 | Learning Atlas";
  app.innerHTML = `<main class="page-state" id="main-content"><p>理论课程暂时无法打开。</p><h1>${escapeHtml(message)}</h1><div class="page-state-actions"><button type="button" data-retry>重试</button><a href="/#theory-course">返回理论目录</a></div></main>`;
}

async function loadTheory() {
  if (!theoryId) throw new Error("缺少 theoryId");
  const reference = await request(`/api/theory/resolve?theoryId=${encodeURIComponent(theoryId)}`);
  theoryId = reference.theoryId;
  const canonicalUrl = new URL(window.location.href);
  canonicalUrl.searchParams.set("theoryId", theoryId);
  window.history.replaceState(null, "", canonicalUrl);
  if (reference.status !== "available" || reference.note?.readKind !== "internal") {
    const archived = reference.reason === "archived";
    const retained = await request(`/api/theory/learning-state?theoryId=${encodeURIComponent(theoryId)}`);
    sourceLessonId ??= retained.sourceLessonId;
    document.title = "理论课程 | Learning Atlas";
    app.innerHTML = `<main class="page-state" id="main-content"><p>${archived ? "此旧理论条目已归档，未自动合并到其他主题。" : "此理论条目暂无可发布的中文正文。"}</p><h1>理论来源状态已变化</h1><p>此页面不表示已完成内容迁移；原标识继续保留，已有个人记录不应因来源变化而删除。</p>${retained.updatedAt ? `<p class="theory-retained-state">已保留：${retained.completed ? "已标记理解" : "未标记理解"}；${retained.review ? "需复习" : "未标记复习"}；浏览位置 ${retained.readingPercent}%（不代表掌握）。</p>` : ""}<div class="page-state-actions">${reference.note ? `<a href="${escapeHtml(reference.note.sourceUrl)}" target="_blank" rel="noreferrer">阅读英文原文</a>` : ""}<a href="/#theory-course">返回理论目录</a>${sourceLessonId ? `<a href="/learn?lessonId=${encodeURIComponent(sourceLessonId)}">返回来源实践课</a>` : ""}</div>${reference.related?.length ? `<h2>相关主题（不是等价替代）</h2><ul>${reference.related.map(note => `<li><a href="${escapeHtml(theoryReadUrl(note, sourceLessonId))}"${note.readKind === "external" ? ' target="_blank" rel="noreferrer"' : ""}>${escapeHtml(note.title)}</a></li>`).join("")}</ul>` : ""}</main>`;
    return;
  }
  [curriculum, content, state] = await Promise.all([
    request("/api/curriculum"),
    request(`/api/theory/content?theoryId=${encodeURIComponent(theoryId)}`),
    request(`/api/theory/learning-state?theoryId=${encodeURIComponent(theoryId)}`)
  ]);
  sourceLessonId ??= state.sourceLessonId;
  if (sourceLessonId) {
    canonicalUrl.searchParams.set("lessonId", sourceLessonId);
    history.replaceState(null, "", canonicalUrl);
  }
  const chapter = curriculum.theory.find((item) => item.notes.some((note) => note.theoryId === theoryId));
  if (!chapter) throw new Error("理论条目不存在");
  adjacent = adjacentTheoryNotes(curriculum.theory, theoryId);
  const rendered = renderMarkdown(content.markdown, { resourceBaseUrl: new URL(content.resourceBaseUrl, window.location.origin).href });
  const prose = document.createElement("template");
  prose.innerHTML = rendered.html;
  const sourceTitle = prose.content.firstElementChild?.tagName === "H1" ? prose.content.firstElementChild : null;
  const titleAnchor = sourceTitle?.id ?? "";
  sourceTitle?.remove();
  const reviewedRevision = content.source.reviewedRevision ?? content.source.revision;
  document.title = `${content.title} | Learning Atlas`;
  app.innerHTML = `
    <div class="theory-reader-shell reader-shell">
      <header class="reader-header app-header">
        <a class="brand app-header__brand" href="/">Learning Atlas</a>
        <nav class="app-header__nav" aria-label="主要导航"><a id="practice-return" href="/learn">实践主线</a><a href="/#theory-course" aria-current="page">理论课程</a></nav>
        <div class="reader-header-actions app-header__actions"><a class="theory-practice-return btn btn--ghost" href="/learn">返回实践课</a><button type="button" class="theory-nav-toggle btn btn--ghost" aria-expanded="false" aria-controls="theory-navigation">章节</button><button type="button" class="theory-tools-toggle btn btn--ghost" aria-expanded="false" aria-controls="theory-tools" hidden>学习工具</button>${themeSelect(themePreference(), "theory-theme-select")}</div>
      </header>
      <button type="button" class="theory-nav-scrim" aria-label="关闭章节导航"></button>
      <nav id="theory-navigation" class="theory-nav reader-sidebar" aria-label="理论章节导航">
        <div class="theory-nav-heading"><a href="/#theory-course">完整理论课程</a><button type="button" class="theory-nav-close btn btn--ghost">关闭</button></div>
        ${theoryDirectory(curriculum.theory, { theoryId, sourceLessonId, states: curriculum.theoryLearning.states })}
      </nav>
      <main id="main-content" class="theory-reading-area reader-content">
        <article class="theory-article">
          <header class="theory-article-header">
            <p>${escapeHtml(chapter.title)} / ${escapeHtml(content.source.path)}</p>
            <h1${titleAnchor ? ` id="${escapeHtml(titleAnchor)}"` : ""}>${escapeHtml(content.title)}</h1>
            <div class="theory-source-meta"><span>中文全文已审核</span><span>保留原文来源</span><span>审核版本 <span title="${escapeHtml(reviewedRevision)}">${escapeHtml(reviewedRevision.slice(0, 7))}</span></span></div>
            <div class="theory-source-links"><a href="${escapeHtml(content.sourceUrl)}" target="_blank" rel="noreferrer">查看英文原文</a></div>
          </header>
          ${learningControls()}
          ${tableOfContents(rendered.headings)}
          <div class="markdown-content theory-prose">${prose.innerHTML}</div>
          ${pagination()}
        </article>
      </main>
    </div>`;
  const returnUrl = sourceLessonId ? `/learn?lessonId=${encodeURIComponent(sourceLessonId)}` : curriculum.target.url ?? "/learn";
  document.querySelector("#practice-return").href = returnUrl;
  document.querySelector(".theory-practice-return").href = returnUrl;
  setDrawer(false);
  try {
    learningTools = await createTheoryTools({ app, theoryId, content, request, renderMarkdown, onRestore: async () => {
      state = await request(`/api/theory/learning-state?theoryId=${encodeURIComponent(theoryId)}`);
      document.querySelector("#theory-completed").checked = state.completed;
      document.querySelector("#theory-review").checked = state.review;
      updateDirectory();
    } });
  } catch (error) {
    document.querySelector(".theory-learning-controls").insertAdjacentHTML("beforeend", `<p role="status">学习工具未加载：${escapeHtml(error.message)}。<button type="button" data-retry>刷新重试</button></p>`);
  }
  activateTableOfContents();
  await renderMermaidDiagrams();
  await restoreReadingPosition();
}

app.addEventListener("input", event => {
  if (event.target.matches("[data-theory-filter]")) filterTheoryDirectory(event.target.closest("[data-theory-directory]"));
});

app.addEventListener("change", async (event) => {
  if (event.target.id === "theory-theme-select") {
    saveTheme(event.target.value);
    await renderMermaidDiagrams();
    updateReadingProgress();
  }
  if (event.target.matches("[data-theory-state-filter]")) filterTheoryDirectory(event.target.closest("[data-theory-directory]"));
  if (!event.target.matches("#theory-completed, #theory-review")) return;
  const controls = [...document.querySelectorAll(".theory-learning-flags input")];
  controls.forEach(control => { control.disabled = true; });
  try {
    const saved = await request(`/api/theory/learning-state?theoryId=${encodeURIComponent(theoryId)}`, {
      method: "PUT", headers: { "content-type": "application/json" },
      body: JSON.stringify({ completed: controls[0].checked, review: controls[1].checked })
    });
    state = { ...state, completed: saved.completed, review: saved.review };
    updateDirectory();
    saveStatus("学习状态已保存；浏览不会自动标记理解。");
  } catch (error) {
    controls[0].checked = state.completed;
    controls[1].checked = state.review;
    saveStatus(`学习状态未保存：${error.message}`);
  } finally {
    controls.forEach(control => { control.disabled = false; });
  }
});

app.addEventListener("click", async (event) => {
  const retry = event.target.closest("[data-retry]");
  if (retry) {
    window.location.reload();
    return;
  }
  if (event.target.closest(".theory-nav-toggle")) {
    setDrawer(!drawerOpen);
    return;
  }
  if (event.target.closest(".theory-nav-close, .theory-nav-scrim")) {
    setDrawer(false);
    return;
  }
  if (event.target.closest("[data-save-theory-reading]")) { await saveReadingPosition(); return; }
  const theoryLink = event.target.closest(".theory-note-link:not([target]), .theory-pagination a");
  if (theoryLink && !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    await navigateTheory(theoryLink.href);
    return;
  }
  const copyButton = event.target.closest("[data-copy-code]");
  if (!copyButton) return;
  const code = document.getElementById(copyButton.dataset.copyCode);
  const status = copyButton.parentElement.querySelector(".copy-status");
  try {
    await copyText(code?.textContent ?? "");
    status.textContent = "已复制";
  } catch {
    status.textContent = "复制失败";
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && drawerOpen) setDrawer(false);
  if (readingReady && !drawerOpen && !learningTools?.opened && !event.defaultPrevented && !event.altKey && !event.ctrlKey && !event.metaKey &&
      ["[", "]"].includes(event.key) && !event.target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])")) {
    const note = event.key === "[" ? adjacent.previous : adjacent.next;
    if (note) { event.preventDefault(); void navigateTheory(theoryUrl(note.theoryId, sourceLessonId)); }
  }
  if (event.key !== "Tab" || !drawerOpen || !matchMedia("(max-width: 1023px)").matches) return;
  const navigation = document.querySelector(".theory-nav");
  const focusable = [...navigation.querySelectorAll("a[href], button, input, select, summary")].filter(element => element.getClientRects().length);
  const index = focusable.indexOf(document.activeElement);
  if (event.shiftKey && index <= 0) { event.preventDefault(); focusable.at(-1)?.focus(); }
  else if (!event.shiftKey && (index < 0 || index === focusable.length - 1)) { event.preventDefault(); focusable[0]?.focus(); }
});

window.addEventListener("resize", () => { if (!learningTools?.opened) setDrawer(drawerOpen && window.matchMedia("(max-width: 1023px)").matches); });

window.addEventListener("scroll", () => {
  if (!readingReady) return;
  updateReadingProgress();
  clearTimeout(readingTimer);
  readingTimer = setTimeout(() => void saveReadingPosition(), 600);
}, { passive: true });
window.addEventListener("pagehide", () => void saveReadingPosition(true));
window.addEventListener("pageshow", event => {
  if (event.persisted) { updateReadingProgress(); void saveReadingPosition(); }
});

loadTheory().catch((error) => renderError(error.message));
