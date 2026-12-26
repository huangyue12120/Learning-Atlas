import { escapeHtml } from "/markdown.js";
import { streamTutor } from "/tutor-stream.js";

export async function createTheoryTools({ app, theoryId, content, request, renderMarkdown, onRestore }) {
  const query = `?theoryId=${encodeURIComponent(theoryId)}`;
  const endpoint = path => `/api/theory/${path}${query}`;
  const write = (path, body, method = "POST") => request(endpoint(path), {
    method, headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify({ fingerprint: content.fingerprint, ...body }) })
  });
  let notes, reviews, draft, messages, quiz, attempts, model;
  let draftTimer, undoTimer, controller;
  let version = 0, savedVersion = 0, draftQueue = Promise.resolve(true);
  let opened = false, selectedTool = "notes", panelWidth = 360;
  let result = null;
  const loaded = await Promise.all(["notes", "review-items", "draft", "tutor/messages", "quiz", "quiz/attempts"].map(path => request(endpoint(path))));
  [notes, reviews, draft, messages, quiz, attempts] = loaded;
  model = await request("/api/model-config");
  const headings = [...document.querySelectorAll(".theory-article-header h1[id], .theory-prose :is(h1, h2, h3, h4, h5, h6)")];
  const status = message => { document.querySelector("#theory-tools-status").textContent = message; };
  const draftStatus = message => { document.querySelector("#theory-draft-status").textContent = message; };
  const tools = document.createElement("aside");
  tools.id = "theory-tools";
  tools.className = "theory-tools reader-tools";
  tools.hidden = true;
  tools.setAttribute("aria-labelledby", "theory-tools-title");
  tools.innerHTML = `
    <div class="theory-tools-resizer" role="separator" aria-label="调整理论学习工具宽度" aria-orientation="vertical" aria-valuemin="280" aria-valuemax="560" aria-valuenow="360" tabindex="0"></div>
    <div class="theory-tools-heading panel__header"><h2 id="theory-tools-title" tabindex="-1">本篇学习工具</h2><button class="btn btn--ghost" type="button" data-close-theory-tools>关闭</button></div>
    <div class="reader-tools__body"><p>个人记录仅保存在本机；不会修改实践课数据。</p>
    <nav class="theory-tool-tabs" aria-label="学习工具"><button class="btn" type="button" data-theory-tool="notes">笔记</button><button class="btn" type="button" data-theory-tool="review">待复习</button><button class="btn" type="button" data-theory-tool="tutor">学习助理</button></nav>
    <label for="theory-tool-section">记录或提问的小节</label><select id="theory-tool-section"><option value="">本篇概览</option>${headings.map(heading => `<option value="${escapeHtml(heading.id)}">${escapeHtml(heading.textContent)}</option>`).join("")}</select>
    <p id="theory-tools-status" role="status" aria-live="polite"></p>
    <p id="theory-draft-status" role="status" aria-live="polite"></p>
    <section data-theory-pane="notes"><h3>我的理论笔记</h3><form id="theory-note-form"><label for="theory-note-text">用自己的话记录理解或疑问</label><textarea id="theory-note-text" required maxlength="2000"></textarea><button class="btn btn--primary">保存理论笔记</button></form><div id="theory-note-list"></div>
      <section class="export-actions"><h3>备份与恢复</h3><p>JSON 包含实践与理论的全部学习数据，导入将替换两者。Markdown 仅供阅读。模型连接、密钥和私人工作区不在备份中。</p><div><a href="/api/export?format=json" download>导出 JSON</a><a href="/api/export?format=markdown" download>导出 Markdown</a></div><form id="theory-import-form"><label for="theory-import-file">选择 JSON 备份</label><input id="theory-import-file" type="file" accept=".json,application/json" required><button>导入并替换学习数据</button></form></section>
    </section>
    <section data-theory-pane="review" hidden><h3>待复习的理论问题</h3><p>只有你确认的卡点才加入列表；不会自动标记已理解。</p><form id="theory-review-form"><label for="theory-review-text">确认需要回顾的问题</label><textarea id="theory-review-text" required maxlength="1000"></textarea><button class="btn btn--primary">确认加入理论待复习</button></form><div id="theory-review-list"></div></section>
    <section data-theory-pane="tutor" hidden><h3>一起推理</h3><p id="theory-tutor-evidence">证据仅为当前已审核中文正文和所选小节；未发送的内容不视为证据。</p>
      <details><summary>模型连接（与实践共用）</summary><form id="theory-model-form"><label for="theory-model-url">兼容接口地址</label><input id="theory-model-url" name="baseUrl" type="url" required value="${escapeHtml(model.baseUrl)}" placeholder="http://127.0.0.1:11434/v1"><label for="theory-model-name">模型名</label><input id="theory-model-name" name="model" required maxlength="200" value="${escapeHtml(model.model)}"><label for="theory-model-key">API key（可选）</label><input id="theory-model-key" name="apiKey" type="password" autocomplete="new-password" placeholder="${model.apiKeyConfigured ? "已保存；留空保持不变" : "仅保存于本机"}"><label><input name="clearApiKey" type="checkbox">清除已保存的 key</label><button class="btn btn--primary">保存模型连接</button></form></details>
      <button class="btn btn--ghost" type="button" data-clear-theory-tutor>清空本篇对话</button><div id="theory-tutor-messages"></div><p id="theory-tutor-stream" role="status" aria-live="polite" hidden></p>
      <form id="theory-tutor-form"><label for="theory-tutor-text">描述你的卡点与尝试</label><textarea id="theory-tutor-text" required maxlength="4000"></textarea><button class="btn btn--primary" name="mode" value="socratic">发送问题与提示</button><button class="btn" name="mode" value="explanation">需要完整解释</button><button class="btn btn--ghost" type="button" data-stop-theory-tutor hidden>停止生成</button></form>
      <button class="btn" type="button" data-theory-confirm-review>确认卡点并加入待复习…</button>
    </section></div>`;
  const scrim = document.createElement("button");
  scrim.type = "button";
  scrim.className = "theory-tools-scrim";
  scrim.hidden = true;
  scrim.tabIndex = -1;
  scrim.setAttribute("aria-label", "关闭理论学习工具");
  const undoStatus = document.createElement("div");
  undoStatus.id = "theory-undo-status";
  undoStatus.setAttribute("role", "status");
  app.querySelector(".theory-reader-shell").append(scrim, tools, undoStatus);
  const trigger = document.querySelector(".theory-tools-toggle");
  trigger.hidden = false;
  const sectionSelect = tools.querySelector("#theory-tool-section");
  const section = () => ({ anchor: sectionSelect.value, sectionTitle: sectionSelect.value ? headings.find(heading => heading.id === sectionSelect.value)?.textContent ?? content.title : content.title });
  const anchorLink = record => {
    const exists = record.anchor && document.getElementById(record.anchor);
    return `${record.stale ? '<p class="theory-stale">正文已变化：保留旧记录，请重新核对。</p>' : ""}${exists ? `<a href="#${escapeHtml(record.anchor)}" data-theory-section-link>回到记录小节${record.stale ? "（需核对）" : ""}</a>` : '<small>本篇概览或原小节已不存在</small>'}`;
  };
  function renderLists() {
    tools.querySelector("#theory-note-list").innerHTML = notes.length ? notes.map(note => `<article class="theory-personal-record"><p>${escapeHtml(note.text)}</p>${anchorLink(note)}<time>${escapeHtml(new Date(note.createdAt).toLocaleString("zh-CN"))}</time><button type="button" data-delete-theory-note="${note.id}">删除笔记</button></article>`).join("") : "<p>尚无理论笔记。</p>";
    tools.querySelector("#theory-review-list").innerHTML = reviews.length ? reviews.map(item => `<article class="theory-personal-record"><p>${escapeHtml(item.text)}</p>${anchorLink(item)}<button type="button" data-resolve-theory-review="${item.id}">已复习</button><button type="button" data-delete-theory-review="${item.id}">删除复习项</button></article>`).join("") : "<p>尚无已确认的待复习项。</p>";
    tools.querySelector("#theory-tutor-messages").innerHTML = messages.length ? messages.map(message => `<article class="theory-personal-record ${message.role}"><strong>${message.role === "user" ? "你" : "学习助理"}</strong><p>${escapeHtml(message.text)}</p>${anchorLink(message)}<button type="button" data-delete-theory-message="${message.id}">删除消息</button></article>`).join("") : "<p>从一个具体疑问开始。助理先给诊断问题和最小提示。</p>";
  }
  function restoreDraft() {
    for (const [field, id] of [["noteText", "note"], ["reviewText", "review"], ["tutorText", "tutor"]]) tools.querySelector(`#theory-${id}-text`).value = draft[field];
    sectionSelect.value = headings.some(heading => heading.id === draft.anchor) ? draft.anchor : "";
    status(draft.stale ? "正文已变化，旧文本与作答草稿未恢复；已保存的记录仍保留。" : draft.quizStale ? "题库已变化，旧选项未恢复；文字草稿保留。" : draft.updatedAt ? "本篇草稿已恢复。" : "");
  }
  function setOpen(open, tool = selectedTool) {
    const wasOpen = opened;
    opened = open;
    selectedTool = tool;
    tools.hidden = !open;
    (open ? tools : app.querySelector(".theory-reader-shell")).append(undoStatus);
    trigger.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("theory-tools-open", open);
    const modal = open && innerWidth < 1280;
    scrim.hidden = !modal;
    if (modal) { tools.setAttribute("role", "dialog"); tools.setAttribute("aria-modal", "true"); }
    else { tools.removeAttribute("role"); tools.removeAttribute("aria-modal"); }
    document.querySelectorAll(".reader-header, .theory-nav, .theory-reading-area").forEach(element => { element.inert = modal; });
    tools.querySelectorAll("[data-theory-pane]").forEach(pane => { pane.hidden = pane.dataset.theoryPane !== tool; });
    tools.querySelectorAll("[data-theory-tool]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.theoryTool === tool)));
    if (open && !wasOpen) {
      const current = headings.filter(heading => heading.getBoundingClientRect().top < 150).at(-1);
      if (!draft.anchor && !draft.noteText && !draft.reviewText && !draft.tutorText) sectionSelect.value = current?.id ?? "";
      tools.querySelector("#theory-tools-title").focus({ preventScroll: true });
    }
    if (!open && wasOpen) trigger.focus({ preventScroll: true });
  }
  async function flush(keepalive = false) {
    clearTimeout(draftTimer);
    if (version === savedVersion) return draftQueue;
    const snapshot = { ...draft, fingerprint: content.fingerprint, quizFingerprint: quiz.fingerprint };
    const snapshotVersion = version;
    const save = async () => {
      try {
        await request(endpoint("draft"), { method: "PUT", keepalive, headers: { "content-type": "application/json" }, body: JSON.stringify(snapshot) });
        savedVersion = Math.max(savedVersion, snapshotVersion);
        draftStatus("草稿已保存到本机。");
        return true;
      } catch (error) { draftStatus(`草稿未保存：${error.message}。输入仍保留，可重试。`); return false; }
    };
    draftQueue = draftQueue.then(save, save);
    return draftQueue;
  }
  function changed() {
    version += 1;
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => void flush(), 350);
  }
  function showUndo(undo, message) {
    clearTimeout(undoTimer);
    undoStatus.innerHTML = `${escapeHtml(message)} <button type="button" data-theory-undo="${escapeHtml(undo.token)}" data-scope="${escapeHtml(undo.scope)}">撤销（60 秒）</button>`;
    undoTimer = setTimeout(() => { undoStatus.textContent = `${message} 撤销时限已过。`; }, Math.max(0, undo.expiresAt - Date.now()));
  }
  async function confirmAction(button, message) {
    if (tools.querySelector(".inline-confirm")) return false;
    const confirmation = document.createElement("div");
    confirmation.className = "inline-confirm";
    confirmation.innerHTML = `<p>${escapeHtml(message)}</p><button type="button" data-confirm-yes>确认</button><button type="button" data-confirm-no>取消</button>`;
    button.after(confirmation);
    confirmation.querySelector("[data-confirm-no]").focus();
    return new Promise(resolve => {
      confirmation.addEventListener("click", event => {
        if (!event.target.matches("button")) return;
        const confirmed = event.target.hasAttribute("data-confirm-yes");
        confirmation.remove(); button.focus(); resolve(confirmed);
      });
    });
  }
  function questionOptions(question, kind) {
    return question.options.map((option, index) => `<label><input type="radio" name="${kind}-${escapeHtml(question.id)}" value="${index}" data-theory-choice="${escapeHtml(question.id)}" data-kind="${kind}"${draft[kind === "prediction" ? "predictions" : "answers"][question.id] === index ? " checked" : ""}>${escapeHtml(option)}</label>`).join("");
  }
  function renderQuiz() {
    document.querySelector("#theory-prediction")?.remove();
    document.querySelector("#theory-quiz")?.remove();
    if (quiz.status !== "reviewed") {
      document.querySelector(".theory-prose").insertAdjacentHTML("afterend", '<section id="theory-quiz" class="theory-assessment"><h2>理论自测</h2><p>本篇尚无独立审核的测验。正文练习不作为正式计分题。</p></section>');
      return;
    }
    const predictions = quiz.questions.filter(question => question.stage === "pre");
    document.querySelector(".theory-prose").insertAdjacentHTML("beforebegin", `<section id="theory-prediction" class="prediction theory-assessment"><h2>读前预测 · 不计分</h2><p>先记录直觉，读完再对照；预测不会改变学习状态。</p>${predictions.map(question => `<fieldset><legend>${escapeHtml(question.question)}</legend>${questionOptions(question, "prediction")}</fieldset>`).join("")}</section>`);
    document.querySelector(".theory-prose").insertAdjacentHTML("afterend", `<section id="theory-quiz" class="quiz theory-assessment"><h2>检验理论理解</h2><p>独立审核试点 · ${quiz.questions.length} 题；得分不自动标记已理解。</p><form id="theory-quiz-form" novalidate>${quiz.questions.map((question, index) => `<fieldset tabindex="-1" data-question="${escapeHtml(question.id)}"><legend>${index + 1}. ${escapeHtml(question.question)}</legend>${questionOptions(question, "answer")}</fieldset>`).join("")}<button>提交理论自测</button><p id="theory-quiz-status" role="status"></p></form><div id="theory-quiz-result"></div><details><summary>本篇历史记录（${attempts.length}）</summary><div id="theory-quiz-history">${attempts.map((attempt, index) => `<p>${escapeHtml(new Date(attempt.createdAt).toLocaleString("zh-CN"))} · ${attempt.score} / ${attempt.total} ${attempt.stale ? "正文或题库已变化，仅保留旧记录" : `<button type="button" data-theory-attempt="${index}">回看结果与证据</button>`}</p>`).join("")}</div></details></section>`);
    renderResult();
  }
  function renderResult() {
    const container = document.querySelector("#theory-quiz-result");
    if (!container) return;
    if (!result) { container.replaceChildren(); return; }
    container.innerHTML = `<section class="quiz-result"><h3>本次得分：${result.score} / ${result.total}</h3>${result.results.map((answer, index) => {
      const question = quiz.questions[index];
      const prediction = draft.predictions[question.id];
      const added = reviews.some(item => !item.stale && item.text === question.question && item.anchor === answer.evidence.anchor);
      return `<article class="${answer.correct ? "correct" : "incorrect"}"><strong>第 ${index + 1} 题：${answer.correct ? "回答正确" : "需要回顾"}</strong><p>你的选择：${escapeHtml(question.options[answer.selected])}</p><p>正确选项：${escapeHtml(question.options[answer.correctOption])}</p><p>${escapeHtml(answer.explanation)}</p>${prediction === undefined ? "" : `<p>读前预测：${escapeHtml(question.options[prediction])}</p>`}<blockquote>${escapeHtml(answer.evidence.quote)}</blockquote><a href="#${escapeHtml(answer.evidence.anchor)}" data-theory-evidence="${index}">回看正文证据 · ${escapeHtml(answer.evidence.heading)}</a>${answer.correct ? "" : `<button type="button" data-theory-wrong="${escapeHtml(question.id)}"${added ? " disabled" : ""}>${added ? "已加入待复习" : "将本题加入理论待复习"}</button>`}</article>`;
    }).join("")}<button type="button" data-reset-theory-quiz>重新作答</button></section>`;
  }
  async function refresh() {
    [notes, reviews, draft, messages, quiz, attempts] = await Promise.all(["notes", "review-items", "draft", "tutor/messages", "quiz", "quiz/attempts"].map(path => request(endpoint(path))));
    savedVersion = version;
    result = attempts.find(attempt => !attempt.stale && attempt.results) ?? null;
    renderLists(); restoreDraft(); renderQuiz();
    await onRestore();
  }
  app.addEventListener("input", event => {
    const field = { "theory-note-text": "noteText", "theory-review-text": "reviewText", "theory-tutor-text": "tutorText" }[event.target.id];
    if (field) { draft[field] = event.target.value; changed(); }
  });
  app.addEventListener("change", event => {
    if (event.target === sectionSelect) { draft.anchor = sectionSelect.value; changed(); return; }
    if (!event.target.matches("[data-theory-choice]")) return;
    const field = event.target.dataset.kind === "prediction" ? "predictions" : "answers";
    draft[field][event.target.dataset.theoryChoice] = Number(event.target.value);
    changed();
  });
  app.addEventListener("submit", async event => {
    if (!event.target.id.startsWith("theory-")) return;
    event.preventDefault();
    const form = event.target;
    const button = event.submitter;
    try {
      if (form.id === "theory-note-form" || form.id === "theory-review-form") {
        button.disabled = true;
        const isNote = form.id === "theory-note-form";
        const field = isNote ? "noteText" : "reviewText";
        const text = draft[field].trim();
        const saved = await write(isNote ? "notes" : "review-items", { text, anchor: section().anchor });
        if (isNote) notes.unshift(saved); else if (!reviews.some(item => item.id === saved.id)) reviews.unshift(saved);
        if (draft[field].trim() === text) { draft[field] = ""; form.querySelector("textarea").value = ""; changed(); }
        renderLists(); await flush();
        status(isNote ? "理论笔记已保存。" : "已确认加入理论待复习。");
      } else if (form.id === "theory-tutor-form") {
        if (controller) return;
        const text = draft.tutorText.trim();
        const active = new AbortController();
        controller = active;
        form.querySelectorAll("button[type='submit'], button[name='mode']").forEach(element => { element.disabled = true; });
        form.querySelector("[data-stop-theory-tutor]").hidden = false;
        const streaming = tools.querySelector("#theory-tutor-stream");
        streaming.textContent = ""; streaming.hidden = false;
        const context = section();
        tools.querySelector("#theory-tutor-evidence").textContent = `当前证据：${content.title} / ${context.sectionTitle}；来源 ${theoryId}。只发送当前及相邻小节节选。`;
        status("正在生成；未完成回复不会保存。");
        try {
          const turn = await streamTutor(endpoint("tutor/messages/stream"), { text, context, mode: button?.value ?? "socratic", fingerprint: content.fingerprint }, active.signal, delta => {
            if (controller === active && !active.signal.aborted) streaming.textContent += delta;
          });
          if (active.signal.aborted) return;
          messages.push(turn.userMessage, turn.assistantMessage);
          if (draft.tutorText.trim() === text) { draft.tutorText = ""; form.querySelector("textarea").value = ""; changed(); }
          renderLists(); await flush(); status("完整对话已保存；误解须由你确认后加入复习。");
        } catch (error) { status(active.signal.aborted ? "已停止生成，未保存半条回复；问题草稿保留。" : `助理失败：${error.message}`); }
        finally {
          controller = null; streaming.hidden = true; streaming.textContent = "";
          form.querySelectorAll("button").forEach(element => { element.disabled = false; });
          form.querySelector("[data-stop-theory-tutor]").hidden = true;
        }
      } else if (form.id === "theory-model-form") {
        button.disabled = true;
        model = await request("/api/model-config", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
        form.querySelector("[name='apiKey']").value = "";
        form.querySelector("[name='apiKey']").placeholder = model.apiKeyConfigured ? "已保存；留空保持不变" : "仅保存于本机";
        form.querySelector("[name='clearApiKey']").checked = false;
        status("模型连接已保存；不会写入草稿或备份。");
      } else if (form.id === "theory-quiz-form") {
        const missing = quiz.questions.find(question => draft.answers[question.id] === undefined);
        if (missing) {
          form.querySelector(`[data-question="${missing.id}"]`).focus();
          document.querySelector("#theory-quiz-status").textContent = "请完成每一道理论题后再提交。";
          return;
        }
        button.disabled = true;
        result = await write("quiz/attempts", { answers: draft.answers, quizFingerprint: quiz.fingerprint });
        attempts = await request(endpoint("quiz/attempts"));
        renderQuiz();
      } else if (form.id === "theory-import-form") {
        if (controller) { status("请先停止助理生成后再恢复备份。"); return; }
        const data = JSON.parse(await form.querySelector("input").files[0].text());
        if (!await confirmAction(button, "导入将替换实践与理论学习数据，是否继续？")) return;
        if (!await flush()) throw new Error("请先重试保存当前草稿，再导入。");
        const imported = await request("/api/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
        await refresh(); showUndo(imported.undo, "学习数据已恢复。后续任何学习数据写入都会阻止导入撤销。");
      }
    } catch (error) {
      if (form.id === "theory-quiz-form") document.querySelector("#theory-quiz-status").textContent = error.message;
      else status(`操作未完成：${error.message}`);
    } finally { if (button?.isConnected) button.disabled = false; }
  });
  app.addEventListener("click", async event => {
    const button = event.target.closest("button, a");
    if (!button) return;
    try {
      if (button === trigger) { setOpen(!opened); return; }
      if (button === scrim || button.hasAttribute("data-close-theory-tools")) { setOpen(false); return; }
      if (button.dataset.theoryTool) { setOpen(true, button.dataset.theoryTool); return; }
      if (button.hasAttribute("data-stop-theory-tutor")) { controller?.abort(); return; }
      if (button.hasAttribute("data-theory-section-link")) { setOpen(false); return; }
      if (button.hasAttribute("data-theory-confirm-review")) {
        setOpen(true, "review");
        tools.querySelector("#theory-review-text").focus();
        status("请用自己的话确认卡点，再保存；不会自动记录助理的推测。"); return;
      }
      let deleted;
      if (button.dataset.deleteTheoryNote) {
        deleted = await write(`notes/${button.dataset.deleteTheoryNote}`, undefined, "DELETE");
        notes = notes.filter(note => note.id !== Number(button.dataset.deleteTheoryNote));
      } else if (button.dataset.deleteTheoryReview) {
        deleted = await write(`review-items/${button.dataset.deleteTheoryReview}`, undefined, "DELETE");
        reviews = reviews.filter(item => item.id !== Number(button.dataset.deleteTheoryReview));
      } else if (button.dataset.resolveTheoryReview) {
        await write(`review-items/${button.dataset.resolveTheoryReview}`, {}, "PUT");
        reviews = reviews.filter(item => item.id !== Number(button.dataset.resolveTheoryReview));
        status("已标记为已复习；不会自动标记理解。"); renderLists(); return;
      } else if (button.dataset.deleteTheoryMessage || button.hasAttribute("data-clear-theory-tutor")) {
        if (controller) { status("请先停止生成，再删除对话。"); return; }
        if (button.hasAttribute("data-clear-theory-tutor") && !await confirmAction(button, "只清空本篇理论对话？可在 60 秒内撤销。")) return;
        deleted = await write(`tutor/messages${button.dataset.deleteTheoryMessage ? `/${button.dataset.deleteTheoryMessage}` : ""}`, undefined, "DELETE");
        messages = messages.filter(message => button.dataset.deleteTheoryMessage && message.id !== Number(button.dataset.deleteTheoryMessage));
      } else if (button.dataset.theoryUndo) {
        if (controller) { status("请先停止生成再撤销。"); return; }
        if (!await flush()) return;
        await request("/api/undo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: button.dataset.theoryUndo, scope: button.dataset.scope }) });
        await refresh(); clearTimeout(undoTimer); undoStatus.textContent = "已撤销。"; return;
      } else if (button.dataset.theoryAttempt !== undefined) {
        result = attempts[Number(button.dataset.theoryAttempt)]; renderResult(); return;
      } else if (button.dataset.theoryEvidence !== undefined) {
        const evidence = result.results[Number(button.dataset.theoryEvidence)].evidence;
        const heading = document.getElementById(evidence.anchor);
        if (!heading) return;
        event.preventDefault();
        const boundary = [...document.querySelectorAll(".theory-prose :is(h1, h2, h3, h4, h5, h6)")].find(element => Boolean(heading.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING));
        const rendered = document.createElement("div");
        rendered.innerHTML = renderMarkdown(evidence.quote).html;
        const normalize = value => value.replace(/\s/g, "");
        const quote = normalize(rendered.textContent);
        const target = [...document.querySelectorAll(".theory-prose p, .theory-prose li, .theory-prose pre, .theory-prose td")].filter(element =>
          Boolean(heading.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) &&
          (!boundary || Boolean(element.compareDocumentPosition(boundary) & Node.DOCUMENT_POSITION_FOLLOWING)) &&
          normalize(element.textContent).includes(quote)).sort((left, right) => left.textContent.length - right.textContent.length)[0] ?? heading;
        document.querySelectorAll(".theory-evidence-highlight").forEach(element => element.classList.remove("theory-evidence-highlight"));
        target.classList.add("theory-evidence-highlight");
        target.scrollIntoView({ block: "center" });
        target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true });
        history.pushState(null, "", `#${encodeURIComponent(evidence.anchor)}`);
        return;
      } else if (button.hasAttribute("data-reset-theory-quiz")) {
        result = null; draft.answers = {}; changed(); renderQuiz(); return;
      } else if (button.dataset.theoryWrong) {
        const question = quiz.questions.find(item => item.id === button.dataset.theoryWrong);
        const answer = result.results.find(item => item.id === question.id);
        const item = await write("review-items", { text: question.question, anchor: answer.evidence.anchor });
        if (!reviews.some(review => review.id === item.id)) reviews.unshift(item);
        renderLists(); renderResult(); return;
      }
      if (deleted) { renderLists(); showUndo(deleted.undo, "已删除本篇记录。"); }
    } catch (error) {
      if (button.dataset.theoryUndo) undoStatus.textContent = `无法撤销：${error.message}`;
      else if (button.dataset.theoryWrong) document.querySelector("#theory-quiz-status").textContent = error.message;
      else status(`操作未完成：${error.message}`);
    }
  });
  document.addEventListener("keydown", event => {
    if (!opened) return;
    if (event.key === "Escape") { event.preventDefault(); setOpen(false); return; }
    if (event.key !== "Tab" || innerWidth >= 1280) return;
    const focusable = [...tools.querySelectorAll("button, textarea, select, input, a[href], summary, [tabindex='0']")].filter(element => !element.disabled && element.getClientRects().length);
    const index = focusable.indexOf(document.activeElement);
    if (event.shiftKey && index <= 0) { event.preventDefault(); focusable.at(-1)?.focus(); }
    else if (!event.shiftKey && (index < 0 || index === focusable.length - 1)) { event.preventDefault(); focusable[0]?.focus(); }
  });
  const resizer = tools.querySelector(".theory-tools-resizer");
  function resize(width) {
    panelWidth = Math.max(280, Math.min(560, width));
    document.documentElement.style.setProperty("--theory-tools-width", `${panelWidth}px`);
    resizer.setAttribute("aria-valuenow", String(panelWidth));
  }
  resizer.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    resize(event.key === "Home" ? 280 : event.key === "End" ? 560 : panelWidth + (event.key === "ArrowLeft" ? 16 : -16));
  });
  resizer.addEventListener("pointerdown", event => { resizer.setPointerCapture(event.pointerId); event.preventDefault(); });
  resizer.addEventListener("pointermove", event => { if (resizer.hasPointerCapture(event.pointerId)) resize(innerWidth - event.clientX); });
  window.addEventListener("resize", () => { if (opened) setOpen(true); });
  window.addEventListener("pagehide", () => { controller?.abort(); void flush(true); });
  result = attempts.find(attempt => !attempt.stale && attempt.results) ?? null;
  renderLists(); restoreDraft(); renderQuiz();
  return {
    flush,
    stop() { controller?.abort(); },
    get opened() { return opened; }
  };
}
