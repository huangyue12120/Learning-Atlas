import { escapeHtml } from "/markdown.js";

export function theoryUrl(theoryId, sourceLessonId = null) {
  return `/theory?theoryId=${encodeURIComponent(theoryId)}${sourceLessonId ? `&lessonId=${encodeURIComponent(sourceLessonId)}` : ""}`;
}

export function theoryReadUrl(note, sourceLessonId = null) {
  return note.readKind === "internal" ? theoryUrl(note.theoryId, sourceLessonId) : note.readUrl;
}

export function adjacentTheoryNotes(chapters, theoryId) {
  const notes = chapters.flatMap(chapter => chapter.notes).filter(note => note.readKind === "internal");
  const index = notes.findIndex(note => note.theoryId === theoryId);
  return { previous: index > 0 ? notes[index - 1] : null, next: index >= 0 ? notes[index + 1] ?? null : null };
}

function stateLabel(state) {
  return [
    state?.completed ? "已理解" : "",
    state?.review ? "需复习" : "",
    state?.lastReadAt ? `浏览 ${state.readingPercent}%` : ""
  ].filter(Boolean).join(" · ");
}

function chapterSummary(chapter, states) {
  const published = chapter.notes.filter(note => note.readKind === "internal");
  const understood = published.filter(note => states.get(note.theoryId)?.completed).length;
  const review = published.filter(note => states.get(note.theoryId)?.review).length;
  return `${chapter.notes.length} 篇 · ${published.length} 篇中文 · ${understood} 已理解 · ${review} 需复习`;
}

export function theoryDirectory(chapters, { theoryId = "", sourceLessonId = null, states = [], home = false } = {}) {
  const byId = new Map(states.map(state => [state.theoryId, state]));
  const prefix = home ? "home-theory" : "theory";
  return `<div data-theory-directory>
    <div class="theory-directory-tools">
      <label for="${prefix}-filter">查找理论篇目<input id="${prefix}-filter" type="search" data-theory-filter placeholder="标题、章节或关键词" maxlength="200"></label>
      <label for="${prefix}-state-filter">筛选状态<select id="${prefix}-state-filter" data-theory-state-filter><option value="all">全部篇目</option><option value="available">可读中文</option><option value="unread">尚未阅读</option><option value="reading">已开始阅读</option><option value="completed">已理解</option><option value="review">需复习</option></select></label>
    </div>
    <p class="theory-filter-count" data-theory-filter-count role="status">${chapters.flatMap(chapter => chapter.notes).length} 篇</p>
    <div class="${home ? "home-theory-directory" : "theory-chapters"}">${chapters.map(chapter => {
      const currentChapter = chapter.notes.some(note => note.theoryId === theoryId);
      return `<details class="${home ? "home-theory-chapter" : "theory-chapter"}" data-theory-chapter="${escapeHtml(chapter.slug)}"${currentChapter ? " open" : ""}>
        <summary><span>${escapeHtml(chapter.position)}</span><strong>${escapeHtml(chapter.title)}</strong><small data-theory-summary>${chapterSummary(chapter, byId)}</small></summary>
        <div class="${home ? "home-theory-notes" : "theory-chapter-notes"}">${chapter.notes.map(note => {
          const state = byId.get(note.theoryId);
          const current = note.theoryId === theoryId;
          const external = note.readKind === "external";
          const search = [chapter.position, chapter.title, chapter.originalTitle, note.title, note.sourcePath, note.theoryId].join(" ").toLocaleLowerCase();
          return `<a class="theory-note-link${current ? " current" : ""}" data-theory-id="${escapeHtml(note.theoryId)}" data-theory-search="${escapeHtml(search)}" data-completed="${Boolean(state?.completed)}" data-review="${Boolean(state?.review)}" data-reading="${Boolean(state?.lastReadAt)}" data-internal="${!external}" href="${escapeHtml(theoryReadUrl(note, sourceLessonId))}"${external ? ' target="_blank" rel="noreferrer"' : ""}${current ? ' aria-current="page"' : ""}>
            <span>${escapeHtml(note.position)} ${escapeHtml(note.title)}</span><small>${external ? "英文原文" : "已审核中文"}</small><span class="theory-note-flags">${stateLabel(state)}</span>
          </a>`;
        }).join("")}</div>
      </details>`;
    }).join("")}</div>
    <p class="theory-filter-empty" data-theory-filter-empty hidden>没有匹配的理论篇目。请调整关键词或状态筛选。</p>
  </div>`;
}

export function filterTheoryDirectory(root) {
  const query = root.querySelector("[data-theory-filter]").value.trim().toLocaleLowerCase();
  const status = root.querySelector("[data-theory-state-filter]").value;
  const filtering = Boolean(query || status !== "all");
  let visibleCount = 0;
  root.querySelectorAll("details[data-theory-chapter]").forEach(chapter => {
    let count = 0;
    chapter.querySelectorAll("[data-theory-id]").forEach(link => {
      const matches = status === "all" ||
        (status === "available" && link.dataset.internal === "true") ||
        (status === "unread" && link.dataset.reading !== "true" && link.dataset.completed !== "true") ||
        (status === "reading" && link.dataset.reading === "true") ||
        link.dataset[status] === "true";
      link.hidden = !(link.dataset.theorySearch.includes(query) && matches);
      if (!link.hidden) count += 1;
    });
    chapter.hidden = count === 0;
    visibleCount += count;
    if (filtering) {
      if (!("beforeFilter" in chapter.dataset)) chapter.dataset.beforeFilter = String(chapter.open);
      if (count) chapter.open = true;
    } else if ("beforeFilter" in chapter.dataset) {
      chapter.open = chapter.dataset.beforeFilter === "true";
      delete chapter.dataset.beforeFilter;
    }
  });
  root.querySelector("[data-theory-filter-count]").textContent = `${visibleCount} 篇${filtering ? "匹配" : ""}`;
  root.querySelector("[data-theory-filter-empty]").hidden = visibleCount !== 0;
}

export function syncTheoryDirectory(root, chapters, states) {
  const byId = new Map(states.map(state => [state.theoryId, state]));
  root.querySelectorAll("[data-theory-id]").forEach(link => {
    const state = byId.get(link.dataset.theoryId);
    link.dataset.completed = String(Boolean(state?.completed));
    link.dataset.review = String(Boolean(state?.review));
    link.dataset.reading = String(Boolean(state?.lastReadAt));
    link.querySelector(".theory-note-flags").textContent = stateLabel(state);
  });
  root.querySelectorAll("[data-theory-summary]").forEach((summary, index) => {
    summary.textContent = chapterSummary(chapters[index], byId);
  });
  filterTheoryDirectory(root);
}

export function unavailableTheoryRecords(chapters, states) {
  const readable = new Set(chapters.flatMap(chapter => chapter.notes).filter(note => note.readKind === "internal").map(note => note.theoryId));
  const unavailable = states.filter(state => !readable.has(state.theoryId));
  if (!unavailable.length) return "";
  return `<details class="theory-retained-records"><summary>${unavailable.length} 条来源暂不可读的理论记录（已保留）</summary><ul>${unavailable.map(state =>
    `<li><a href="${escapeHtml(theoryUrl(state.theoryId, state.sourceLessonId))}">${escapeHtml(state.theoryId)} · 查看来源状态</a></li>`
  ).join("")}</ul></details>`;
}
