(() => {
  "use strict";

  const previewRoot = new URL("../", document.currentScript.src);
  const themeKey = "atlas-preview-theme";
  const root = document.documentElement;
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const pages = [
    ["index.html", "审阅目录"],
    ["foundations.html", "01 · 色彩、字体与尺度"],
    ["components-actions.html", "02 · 按钮、链接与标签"],
    ["components-inputs.html", "03 · 输入、选择与日期时间"],
    ["components-content.html", "04 · 内容、卡片与反馈"],
    ["components-overlays.html", "05 · 导航、面板与覆盖层"],
    ["patterns/home.html", "06 · 学习首页"],
    ["patterns/course-reader.html", "07 · 实践课程阅读"],
    ["patterns/theory-reader.html", "08 · 理论课程阅读"],
    ["patterns/tutor.html", "09 · 学习助理与模型配置"],
    ["patterns/learner-data.html", "10 · 笔记、复习与备份"],
    ["patterns/assessment.html", "11 · 预测、自测与证据"],
    ["patterns/system-states.html", "12 · 系统状态与扩展规则"]
  ];
  const link = path => new URL(path, previewRoot).href;
  const currentPage = pages.find(([path]) => new URL(path, previewRoot).pathname === location.pathname)?.[0] ?? "index.html";

  function icon(name) {
    const paths = {
      arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
      back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      close: '<path d="m6 6 12 12M6 18 18 6"/>',
      copy: '<rect x="8" y="8" width="11" height="12" rx="1"/><path d="M16 8V4H5v12h3"/>',
      book: '<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
      note: '<path d="M5 3h11l3 3v15H5zM8 9h8M8 13h8M8 17h5"/>',
      chat: '<path d="M20 15a3 3 0 0 1-3 3H9l-5 3v-6a3 3 0 0 1-1-2V6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3z"/>',
      search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
      alert: '<path d="m12 3 10 18H2zM12 9v5m0 3v.01"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.01"/>',
      external: '<path d="M14 4h6v6m0-6-9 9M18 13v7H4V6h7"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',
      menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
      stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>',
      upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6"/>',
      download: '<path d="M12 3v13m-5-5 5 5 5-5M4 15v6h16v-6"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
      chevron: '<path d="m8 10 4 4 4-4"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M8 3v4m8-4v4M3 10h18"/>'
    };
    return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name] ?? paths.info}</svg>`;
  }

  function storedTheme() {
    try { return localStorage.getItem(themeKey) ?? "system"; }
    catch { return "system"; }
  }

  function applyTheme(preference = storedTheme()) {
    const resolved = preference === "system" ? (systemTheme.matches ? "dark" : "light") : preference;
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
    document.querySelectorAll("[data-theme-select]").forEach(select => { select.value = preference; });
  }

  function showStatus(message, error = false) {
    const element = document.querySelector("#preview-global-status");
    element.textContent = message;
    element.classList.toggle("status--error", error);
  }

  function setupHeader() {
    const header = document.querySelector("#preview-header");
    header.innerHTML = `<a class="skip-link" href="#main-content">跳至主要内容</a><header class="preview-header"><a class="preview-brand" href="${link("index.html")}"><span class="preview-brand__mark" aria-hidden="true">A</span><span><strong>Learning Atlas</strong><small>Design System · Review 01</small></span></a><nav class="preview-header__nav" aria-label="设计规范导航"><a href="${link("foundations.html")}">基础</a><a href="${link("components-actions.html")}">组件</a><a href="${link("patterns/home.html")}">组合</a><a href="${link("index.html#review-order")}">审阅顺序</a></nav><label class="theme-control"><span>主题</span><select class="select" data-theme-select aria-label="预览主题"><option value="light">浅色</option><option value="dark">深色</option><option value="system">跟随系统</option></select></label></header><div class="preview-context"><span>独立设计稿 · 演示数据 · 不连接应用或模型</span><label for="preview-page-select">切换预览<select class="select" id="preview-page-select" aria-label="切换审阅页面">${pages.map(([path, title]) => `<option value="${path}"${currentPage === path ? " selected" : ""}>${title}</option>`).join("")}</select></label></div>`;
    document.querySelector("#preview-page-select").addEventListener("change", event => { location.href = link(event.target.value); });
    const status = document.querySelector("#preview-global-status") ?? document.body.appendChild(document.createElement("p"));
    status.id = "preview-global-status";
    status.className = "preview-feedback";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    document.querySelectorAll("[data-icon]").forEach(element => { element.outerHTML = icon(element.dataset.icon); });
    const footer = document.querySelector("[data-preview-footer]");
    if (footer) {
      const index = pages.findIndex(([path]) => path === currentPage);
      footer.innerHTML = `<a href="${link(index > 0 ? pages[index - 1][0] : "index.html")}">← ${index > 0 ? pages[index - 1][1] : "审阅目录"}</a><a href="${link(index < pages.length - 1 ? pages[index + 1][0] : "index.html")}">${index < pages.length - 1 ? pages[index + 1][1] : "返回审阅目录"} →</a>`;
    }
  }

  function setupTabs() {
    document.querySelectorAll("[data-tabs]").forEach(tabList => {
      const tabs = [...tabList.querySelectorAll('[role="tab"]')];
      const activate = tab => {
        tabs.forEach(item => {
          const selected = item === tab;
          item.setAttribute("aria-selected", String(selected));
          item.tabIndex = selected ? 0 : -1;
          const panel = document.getElementById(item.getAttribute("aria-controls"));
          if (panel) panel.hidden = !selected;
        });
      };
      tabs.forEach((tab, index) => {
        tab.addEventListener("click", () => activate(tab));
        tab.addEventListener("keydown", event => {
          const nextIndex = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
          if (nextIndex === undefined) return;
          event.preventDefault();
          activate(tabs[nextIndex]);
          tabs[nextIndex].focus();
        });
      });
    });
  }

  function setupDialogs() {
    const triggers = new Map();
    document.querySelectorAll("[data-dialog-open]").forEach(trigger => {
      const dialog = document.getElementById(trigger.dataset.dialogOpen);
      if (!dialog) return;
      trigger.addEventListener("click", () => {
        triggers.set(dialog, trigger);
        dialog.returnValue = "";
        dialog.showModal();
      });
    });
    document.querySelectorAll("dialog").forEach(dialog => {
      dialog.addEventListener("click", event => {
        if (event.target === dialog) {
          const rect = dialog.getBoundingClientRect();
          if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close("cancel");
        }
        if (event.target.closest("[data-dialog-close]")) dialog.close("cancel");
        if (event.target.closest("[data-dialog-confirm]")) dialog.close("confirmed");
      });
      dialog.addEventListener("close", () => {
        triggers.get(dialog)?.focus({ preventScroll: true });
        showStatus(dialog.returnValue === "confirmed" ? "已确认演示操作；未修改任何学习数据。" : "已关闭，未修改任何内容。");
      });
    });
  }

  function setupAdaptivePanels() {
    const controllers = new Map();
    document.querySelectorAll("[data-adaptive-panel]").forEach(panel => {
      const container = panel.parentElement;
      const placeholder = document.createComment("panel");
      container.insertBefore(placeholder, panel);
      const desktop = matchMedia("(min-width: 1280px)");
      const dialog = document.createElement("dialog");
      dialog.className = "dialog drawer adaptive-panel-dialog";
      dialog.setAttribute("aria-labelledby", panel.getAttribute("aria-labelledby"));
      document.body.append(dialog);
      let opened = false;
      let lastTrigger;
      const triggers = [...document.querySelectorAll(`[data-panel-open="${panel.id}"]`)];
      const sync = () => {
        if (dialog.open) dialog.close();
        panel.hidden = !opened;
        if (desktop.matches) placeholder.after(panel);
        else {
          dialog.append(panel);
          if (opened) dialog.showModal();
        }
        triggers.forEach(trigger => { trigger.setAttribute("aria-expanded", String(opened)); });
        const siblingOpen = [...controllers.values()].some(item => item.container === container && item.isOpen());
        container.dataset.panelOpen = String(siblingOpen && desktop.matches);
      };
      const close = (restoreFocus = true) => {
        opened = false;
        sync();
        if (restoreFocus) lastTrigger?.focus({ preventScroll: true });
      };
      controllers.set(panel, { container, isOpen: () => opened, close });
      triggers.forEach(trigger => {
        trigger.setAttribute("aria-controls", panel.id);
        trigger.setAttribute("aria-expanded", "false");
        trigger.addEventListener("click", () => {
          lastTrigger = trigger;
          opened = !opened;
          if (opened) {
            controllers.forEach((controller, otherPanel) => {
              if (otherPanel !== panel && controller.container === container && controller.isOpen()) controller.close(false);
            });
          }
          sync();
          if (opened) panel.querySelector("[data-panel-close]")?.focus({ preventScroll: true });
        });
      });
      panel.querySelectorAll("[data-panel-close]").forEach(button => { button.addEventListener("click", close); });
      dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
      dialog.addEventListener("click", event => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
      });
      desktop.addEventListener("change", sync);
      const separator = panel.querySelector("[data-resize-panel]");
      if (separator) {
        let width = 320;
        const resize = next => {
          width = Math.max(280, Math.min(560, next));
          container.style.setProperty("--panel-width", `${width}px`);
          separator.setAttribute("aria-valuenow", String(width));
        };
        separator.addEventListener("keydown", event => {
          const next = { ArrowLeft: width + 16, ArrowRight: width - 16, Home: 280, End: 560 }[event.key];
          if (next === undefined) return;
          event.preventDefault();
          resize(next);
        });
        let originX = 0;
        let originWidth = width;
        separator.addEventListener("pointerdown", event => {
          if (event.button !== 0) return;
          event.preventDefault();
          originX = event.clientX;
          originWidth = width;
          separator.setPointerCapture(event.pointerId);
        });
        separator.addEventListener("pointermove", event => {
          if (separator.hasPointerCapture(event.pointerId)) resize(originWidth + originX - event.clientX);
        });
        separator.addEventListener("pointerup", event => {
          if (separator.hasPointerCapture(event.pointerId)) separator.releasePointerCapture(event.pointerId);
        });
        resize(width);
      }
      sync();
    });
  }

  function setupCopy() {
    document.querySelectorAll("[data-copy-target]").forEach(button => {
      button.addEventListener("click", async () => {
        const target = document.getElementById(button.dataset.copyTarget);
        if (!target) return;
        let field;
        try {
          if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(target.textContent);
          else {
            field = document.createElement("textarea");
            field.value = target.textContent;
            field.style.position = "fixed";
            field.style.opacity = "0";
            document.body.append(field);
            field.select();
            if (!document.execCommand("copy")) throw new Error("Clipboard unavailable");
          }
          const original = button.innerHTML;
          button.innerHTML = `${icon("check")} 已复制`;
          showStatus("示例代码已复制。");
          setTimeout(() => { button.innerHTML = original; }, 1600);
        } catch {
          showStatus("浏览器未允许剪贴板访问；请直接选择代码复制。", true);
        } finally { field?.remove(); }
      });
    });
  }

  function setupTemporalControls() {
    const controls = [...document.querySelectorAll("[data-temporal-control]")];
    if (!controls.length) return;

    const pad = value => String(value).padStart(2, "0");
    const localToday = () => {
      const now = new Date();
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    };
    const formatDate = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const formatTime = (hour, minute) => `${pad(hour)}:${pad(minute)}`;
    const parseDate = value => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
      if (!match) return null;
      const [, yearText, monthText, dayText] = match;
      const year = Number(yearText);
      const month = Number(monthText);
      const day = Number(dayText);
      if (year < 1000 || year > 9999) return null;
      const date = new Date(year, month - 1, day);
      return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
    };
    const parseTime = value => {
      const match = /^(\d{2}):(\d{2})$/.exec(value);
      if (!match) return null;
      const hour = Number(match[1]);
      const minute = Number(match[2]);
      return hour <= 23 && minute <= 59 ? { hour, minute } : null;
    };
    const dateFromKey = value => parseDate(value);
    const weekdayLabels = ["一", "二", "三", "四", "五", "六", "日"];

    controls.forEach(wrapper => {
      const kind = wrapper.dataset.temporalControl;
      const input = wrapper.querySelector("[data-temporal-input]");
      const toggle = wrapper.querySelector("[data-temporal-toggle]");
      const popover = wrapper.querySelector("[data-temporal-popover]");
      const field = wrapper.closest(".field");
      const error = field.querySelector("[data-temporal-error]");
      const hasDate = kind === "date" || kind === "datetime-local";
      const hasTime = kind === "time" || kind === "datetime-local";
      let viewMonth = localToday();
      let focusDate = localToday();

      const parseValue = () => {
        const value = input.value.trim();
        if (!value) return { empty: true };
        if (kind === "date") {
          const date = parseDate(value);
          return date ? { date } : null;
        }
        if (kind === "time") {
          const time = parseTime(value);
          return time ? time : null;
        }
        const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})$/.exec(value);
        if (!match) return null;
        const date = parseDate(match[1]);
        const time = parseTime(match[2]);
        return date && time ? { date, ...time } : null;
      };

      const normalizedValue = parsed => {
        if (kind === "date") return formatDate(parsed.date);
        if (kind === "time") return formatTime(parsed.hour, parsed.minute);
        return `${formatDate(parsed.date)}T${formatTime(parsed.hour, parsed.minute)}`;
      };

      const clearError = () => {
        error.hidden = true;
        error.textContent = "";
        field.classList.remove("field--error");
        input.removeAttribute("aria-invalid");
        input.setCustomValidity("");
      };

      const validate = () => {
        const parsed = parseValue();
        if (parsed?.empty) {
          clearError();
          return parsed;
        }
        if (parsed) {
          clearError();
          return parsed;
        }
        const message = kind === "date"
          ? "请输入有效日期，格式为 YYYY-MM-DD。"
          : kind === "time"
            ? "请输入有效时间，格式为 HH:mm。"
            : "请输入有效的本地日期时间，格式为 YYYY-MM-DD HH:mm。";
        error.textContent = message;
        error.hidden = false;
        field.classList.add("field--error");
        input.setAttribute("aria-invalid", "true");
        input.setCustomValidity(message);
        return null;
      };

      const syncTimeControls = parsed => {
        const hour = popover.querySelector("[data-temporal-hour]");
        const minute = popover.querySelector("[data-temporal-minute]");
        if (hour && parsed && "hour" in parsed) hour.value = String(parsed.hour);
        if (minute && parsed && "minute" in parsed) minute.value = String(parsed.minute);
      };

      const focusCalendarDay = () => {
        const selected = popover.querySelector('.calendar__day[aria-pressed="true"]');
        (selected ?? popover.querySelector(".calendar__day"))?.focus({ preventScroll: true });
      };

      const renderCalendar = () => {
        if (!hasDate) return;
        const heading = popover.querySelector("[data-calendar-heading]");
        const grid = popover.querySelector("[data-calendar-days]");
        const parsed = parseValue();
        const selectedKey = parsed && !parsed.empty && parsed.date ? formatDate(parsed.date) : "";
        heading.textContent = new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long" }).format(viewMonth);
        grid.replaceChildren();

        const firstDay = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
        const leadingDays = (firstDay.getDay() + 6) % 7;
        const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
        for (let index = 0; index < leadingDays; index += 1) {
          const empty = document.createElement("span");
          empty.className = "calendar__day calendar__day--empty";
          empty.setAttribute("aria-hidden", "true");
          grid.append(empty);
        }
        for (let day = 1; day <= daysInMonth; day += 1) {
          const date = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), day);
          const key = formatDate(date);
          const button = document.createElement("button");
          button.type = "button";
          button.className = "calendar__day";
          button.dataset.temporalDay = "";
          button.dataset.date = key;
          button.textContent = String(day);
          button.setAttribute("aria-label", `${date.getFullYear()}年${date.getMonth() + 1}月${day}日`);
          button.setAttribute("aria-pressed", String(key === selectedKey));
          if (key === formatDate(localToday())) button.setAttribute("aria-current", "date");
          grid.append(button);
        }
      };

      const close = (restoreFocus = false) => {
        popover.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
        if (restoreFocus) toggle.focus({ preventScroll: true });
      };

      const buildPopover = () => {
        const dateMarkup = hasDate ? `<section class="temporal-popover__section calendar" aria-label="日期选择"><div class="calendar__header"><button class="btn btn--compact" type="button" data-temporal-month="-1" aria-label="上个月">‹</button><h3 class="calendar__heading" data-calendar-heading></h3><button class="btn btn--compact" type="button" data-temporal-month="1" aria-label="下个月">›</button></div><div class="calendar__weekdays" aria-hidden="true">${weekdayLabels.map(label => `<span>${label}</span>`).join("")}</div><div class="calendar__grid" data-calendar-days></div></section>` : "";
        const timeOptions = values => values.map(value => `<option value="${pad(value)}">${pad(value)}</option>`).join("");
        const timeMarkup = hasTime ? `<section class="temporal-popover__section" aria-label="时间选择"><div class="time-picker"><label class="time-picker__field"><span class="time-picker__label">小时</span><select class="select" data-temporal-hour aria-label="小时">${timeOptions(Array.from({ length: 24 }, (_, index) => index))}</select></label><span class="time-picker__separator" aria-hidden="true">:</span><label class="time-picker__field"><span class="time-picker__label">分钟</span><select class="select" data-temporal-minute aria-label="分钟">${timeOptions(Array.from({ length: 60 }, (_, index) => index))}</select></label></div></section>` : "";
        popover.innerHTML = `<div class="temporal-popover__content">${dateMarkup}${timeMarkup}</div><div class="temporal-popover__footer"><button class="btn btn--quiet" type="button" data-temporal-clear>清空</button><button class="btn btn--primary" type="button" data-temporal-done>完成</button></div>`;
      };

      buildPopover();
      renderCalendar();
      syncTimeControls(parseValue());

      const open = () => {
        controls.forEach(other => {
          if (other === wrapper) return;
          const otherPopover = other.querySelector("[data-temporal-popover]");
          if (!otherPopover.hidden) {
            otherPopover.hidden = true;
            other.querySelector("[data-temporal-toggle]").setAttribute("aria-expanded", "false");
          }
        });
        const parsed = validate();
        if (parsed && !parsed.empty && parsed.date) {
          focusDate = parsed.date;
          viewMonth = new Date(parsed.date.getFullYear(), parsed.date.getMonth(), 1);
        } else {
          focusDate = localToday();
          viewMonth = new Date(focusDate.getFullYear(), focusDate.getMonth(), 1);
        }
        syncTimeControls(parsed);
        renderCalendar();
        popover.hidden = false;
        toggle.setAttribute("aria-expanded", "true");
        if (hasDate) focusCalendarDay();
        else popover.querySelector("[data-temporal-hour]")?.focus({ preventScroll: true });
      };

      const writeValue = value => {
        input.value = value;
        const parsed = validate();
        if (parsed && !parsed.empty) syncTimeControls(parsed);
        if (!popover.hidden) renderCalendar();
      };

      toggle.addEventListener("click", () => {
        if (popover.hidden) open();
        else close(false);
      });

      input.addEventListener("input", () => {
        const parsed = validate();
        if (parsed && !parsed.empty) {
          syncTimeControls(parsed);
          if (parsed.date) {
            focusDate = parsed.date;
            viewMonth = new Date(parsed.date.getFullYear(), parsed.date.getMonth(), 1);
          }
        }
        if (!popover.hidden) renderCalendar();
      });

      const normalizeInput = () => {
        const parsed = validate();
        if (parsed && !parsed.empty) {
          input.value = normalizedValue(parsed);
          syncTimeControls(parsed);
          if (parsed.date) {
            focusDate = parsed.date;
            viewMonth = new Date(parsed.date.getFullYear(), parsed.date.getMonth(), 1);
          }
        }
        if (!popover.hidden) renderCalendar();
      };

      input.addEventListener("change", normalizeInput);
      input.addEventListener("blur", normalizeInput);

      input.addEventListener("keydown", event => {
        if (event.key === "Escape" && !popover.hidden) {
          event.preventDefault();
          close(true);
        } else if (event.altKey && event.key === "ArrowDown") {
          event.preventDefault();
          if (popover.hidden) open();
        }
      });

      popover.addEventListener("keydown", event => {
        if (event.key === "Escape") {
          event.preventDefault();
          close(true);
          return;
        }
        const dayButton = event.target.closest("[data-temporal-day]");
        if (!dayButton) return;
        const current = dateFromKey(dayButton.dataset.date);
        const mondayIndex = (current.getDay() + 6) % 7;
        const dayOffset = {
          ArrowLeft: -1,
          ArrowRight: 1,
          ArrowUp: -7,
          ArrowDown: 7,
          Home: -mondayIndex,
          End: 6 - mondayIndex
        }[event.key];
        if (dayOffset === undefined) return;
        event.preventDefault();
        focusDate = new Date(current.getFullYear(), current.getMonth(), current.getDate() + dayOffset);
        viewMonth = new Date(focusDate.getFullYear(), focusDate.getMonth(), 1);
        renderCalendar();
        popover.querySelector(`[data-date="${formatDate(focusDate)}"]`)?.focus({ preventScroll: true });
      });

      popover.addEventListener("click", event => {
        const monthButton = event.target.closest("[data-temporal-month]");
        if (monthButton) {
          viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + Number(monthButton.dataset.temporalMonth), 1);
          focusDate = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), Math.min(focusDate.getDate(), new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate()));
          renderCalendar();
          popover.querySelector(`[data-date="${formatDate(focusDate)}"]`)?.focus({ preventScroll: true });
          return;
        }
        const dayButton = event.target.closest("[data-temporal-day]");
        if (dayButton) {
          const selectedDate = dateFromKey(dayButton.dataset.date);
          const parsed = parseValue();
          focusDate = selectedDate;
          if (kind === "date") {
            writeValue(formatDate(selectedDate));
            close(true);
          } else if (kind === "datetime-local") {
            const hour = parsed && !parsed.empty ? parsed.hour : 9;
            const minute = parsed && !parsed.empty ? parsed.minute : 0;
            writeValue(`${formatDate(selectedDate)}T${formatTime(hour, minute)}`);
            renderCalendar();
            popover.querySelector(`[data-date="${formatDate(selectedDate)}"]`)?.focus({ preventScroll: true });
          }
          return;
        }
        if (event.target.closest("[data-temporal-clear]")) {
          writeValue("");
          close(true);
          return;
        }
        if (event.target.closest("[data-temporal-done]")) close(true);
      });

      const updateFromTimeControls = () => {
        const hour = Number(popover.querySelector("[data-temporal-hour]").value);
        const minute = Number(popover.querySelector("[data-temporal-minute]").value);
        if (kind === "time") {
          writeValue(formatTime(hour, minute));
          return;
        }
        const parsed = parseValue();
        const date = parsed && !parsed.empty && parsed.date ? parsed.date : localToday();
        writeValue(`${formatDate(date)}T${formatTime(hour, minute)}`);
      };
      popover.querySelector("[data-temporal-hour]")?.addEventListener("change", updateFromTimeControls);
      popover.querySelector("[data-temporal-minute]")?.addEventListener("change", updateFromTimeControls);

      document.addEventListener("click", event => {
        if (!wrapper.contains(event.target) && !popover.hidden) close(false);
      });
    });
  }

  function setupDemoActions() {
    document.addEventListener("click", event => {
      const toggle = event.target.closest("[data-toggle-pressed]");
      if (toggle) {
        const pressed = toggle.getAttribute("aria-pressed") !== "true";
        toggle.setAttribute("aria-pressed", String(pressed));
        const label = toggle.querySelector("[data-toggle-label]");
        if (label) label.textContent = pressed ? toggle.dataset.labelOn : toggle.dataset.labelOff;
        showStatus(`${pressed ? "已确认" : "已取消"}：${toggle.dataset.labelOn ?? toggle.textContent.trim()}（仅当前预览）。`);
      }
      const demo = event.target.closest("[data-demo-action]");
      if (demo) showStatus(`${demo.dataset.demoAction}：仅演示反馈，不连接应用或模型。`);
      const confirmTrigger = event.target.closest("[data-inline-confirm]");
      if (confirmTrigger) {
        const region = document.getElementById(confirmTrigger.dataset.inlineConfirm);
        if (region) { region.hidden = false; region.querySelector("button")?.focus(); }
      }
      const cancel = event.target.closest("[data-inline-cancel]");
      if (cancel) {
        const region = cancel.closest(".inline-confirm");
        region.hidden = true;
        document.querySelector(`[data-inline-confirm="${region.id}"]`)?.focus();
      }
      const carousel = event.target.closest("[data-carousel]");
      if (carousel) {
        const target = document.getElementById(carousel.dataset.carousel);
        target?.scrollBy({ left: carousel.dataset.direction === "next" ? 280 : -280, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    });
    document.querySelectorAll("[data-demo-form]").forEach(form => {
      form.addEventListener("submit", event => {
        event.preventDefault();
        if (!form.checkValidity()) { form.reportValidity(); return; }
        showStatus(`${form.dataset.demoForm}成功（演示）；未保存或发送任何数据。`);
      });
    });
    document.querySelectorAll("[data-draft-status]").forEach(input => {
      let timer;
      input.addEventListener("input", () => {
        const status = document.getElementById(input.dataset.draftStatus);
        if (!status) return;
        clearTimeout(timer);
        status.textContent = "正在输入…";
        timer = setTimeout(() => { status.textContent = "演示草稿已就绪；仅保留在当前页面，不会写入数据库。"; }, 500);
      });
    });
  }

  function setupUndo() {
    document.querySelectorAll("[data-delete-demo]").forEach(button => {
      const record = document.getElementById(button.dataset.deleteDemo);
      const bar = document.querySelector(`[data-undo-for="${button.dataset.deleteDemo}"]`);
      if (!record || !bar) return;
      const restore = bar.querySelector("[data-restore-demo]");
      const counter = bar.querySelector("[data-undo-count]");
      let timer;
      button.addEventListener("click", () => {
        record.hidden = true;
        button.closest(".inline-confirm").hidden = true;
        bar.hidden = false;
        restore.disabled = false;
        let remaining = 60;
        counter.textContent = String(remaining);
        restore.focus({ preventScroll: true });
        showStatus("示例记录已删除，60 秒内可以撤销；实际学习数据不受影响。");
        clearInterval(timer);
        timer = setInterval(() => {
          remaining -= 1;
          counter.textContent = String(remaining);
          if (remaining === 0) {
            clearInterval(timer);
            restore.disabled = true;
            showStatus("演示撤销已过期；刷新页面可恢复所有示例。");
          }
        }, 1000);
      });
      restore.addEventListener("click", () => {
        clearInterval(timer);
        record.hidden = false;
        bar.hidden = true;
        record.querySelector("[data-inline-confirm]")?.focus({ preventScroll: true });
        showStatus("已撤销，示例记录已恢复。");
      });
    });
  }

  function setupStreams() {
    document.querySelectorAll("[data-demo-stream]").forEach(button => {
      const target = document.getElementById(button.dataset.demoStream);
      const stop = document.querySelector(`[data-demo-stop="${button.dataset.demoStream}"]`);
      if (!target || !stop) return;
      const output = target.querySelector("[data-stream-text]");
      let timer;
      const finish = cancelled => {
        clearInterval(timer);
        button.disabled = false;
        button.removeAttribute("aria-busy");
        stop.hidden = true;
        target.setAttribute("aria-busy", "false");
        if (cancelled) { target.hidden = true; showStatus("已停止生成；输入框草稿保留，未保存半条消息（演示）。"); }
        else showStatus("完整回复已生成（本地模拟）；实际对话和学习状态未修改。");
      };
      button.addEventListener("click", () => {
        const question = document.getElementById(button.dataset.questionInput);
        if (question && !question.value.trim()) { question.reportValidity(); question.focus(); return; }
        const reply = "先检查你观察到的变化：步长增大后，损失值是否每次都下降？\n\n最小提示：固定初始参数，只改变学习率，再对比前三次更新。";
        let cursor = 0;
        target.hidden = false;
        target.setAttribute("aria-busy", "true");
        output.textContent = "";
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
        stop.hidden = false;
        stop.focus({ preventScroll: true });
        showStatus("正在模拟逐字生成；可随时停止，没有调用真实模型。");
        timer = setInterval(() => {
          cursor += 4;
          output.textContent = reply.slice(0, cursor);
          if (cursor >= reply.length) finish(false);
        }, 90);
      });
      stop.addEventListener("click", () => { finish(true); button.focus({ preventScroll: true }); });
    });
  }

  function setupFilters() {
    document.querySelectorAll("[data-directory]").forEach(directory => {
      const input = directory.querySelector("[data-directory-filter]");
      const select = directory.querySelector("[data-directory-status]");
      const chapters = [...directory.querySelectorAll("details")];
      const original = new Map(chapters.map(chapter => [chapter, chapter.open]));
      let filtering = false;
      const filter = () => {
        const query = input.value.trim().toLocaleLowerCase();
        const state = select?.value ?? "all";
        const active = Boolean(query || state !== "all");
        if (active && !filtering) chapters.forEach(chapter => { original.set(chapter, chapter.open); });
        let count = 0;
        directory.querySelectorAll("[data-searchable]").forEach(item => {
          const matches = item.dataset.searchable.toLocaleLowerCase().includes(query) && (state === "all" || (item.dataset.noteState ?? "").split(" ").includes(state));
          item.hidden = !matches;
          if (matches) count += 1;
        });
        chapters.forEach(chapter => {
          const items = [...chapter.querySelectorAll("[data-searchable]")];
          chapter.hidden = items.length > 0 && items.every(item => item.hidden);
          if (active && !chapter.hidden) chapter.open = true;
          else if (!active) chapter.open = original.get(chapter);
        });
        filtering = active;
        const output = directory.querySelector("[data-filter-count]");
        if (output) output.textContent = `${count} 篇匹配 · 示例目录`;
        const empty = directory.querySelector("[data-filter-empty]");
        if (empty) empty.hidden = count !== 0;
      };
      input?.addEventListener("input", filter);
      select?.addEventListener("change", filter);
      filter();
    });
  }

  function setupPasswords() {
    document.querySelectorAll("[data-password-toggle]").forEach(button => {
      button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.passwordToggle);
        if (!input) return;
        const reveal = input.type === "password";
        input.type = reveal ? "text" : "password";
        button.setAttribute("aria-pressed", String(reveal));
        button.textContent = reveal ? "隐藏" : "显示";
      });
    });
  }

  function setupQuizzes() {
    document.querySelectorAll("[data-demo-quiz]").forEach(form => {
      const status = form.querySelector("[data-quiz-status]");
      const results = form.querySelector("[data-quiz-result]");
      form.addEventListener("submit", event => {
        event.preventDefault();
        const questions = [...form.querySelectorAll("[data-question]")];
        let incomplete;
        let score = 0;
        questions.forEach(question => {
          const selected = question.querySelector("input:checked");
          question.classList.toggle("is-incomplete", !selected);
          if (!selected) incomplete ??= question;
          else if (selected.value === question.dataset.answer) score += 1;
        });
        if (incomplete) {
          status.textContent = "还有未作答的题目，请完成后再提交。";
          status.classList.add("status--error");
          incomplete.focus();
          results.hidden = true;
          return;
        }
        status.classList.remove("status--error");
        status.textContent = `本次得分 ${score} / ${questions.length}（演示）。得分不自动标记已理解。`;
        results.hidden = false;
        questions.forEach(question => {
          const result = results.querySelector(`[data-result-for="${question.dataset.question}"]`);
          const selected = question.querySelector("input:checked");
          const correct = selected.value === question.dataset.answer;
          result.classList.toggle("quiz-result--incorrect", !correct);
          result.querySelector("[data-answer-heading]").textContent = `${correct ? "✓ 回答正确" : "△ 需要回顾"} · ${question.querySelector("legend").textContent}`;
          result.querySelector("[data-selected-answer]").textContent = `你的选择：${selected.closest("label").textContent.trim()}`;
        });
        showStatus("评分与正文证据已显示；没有修改掌握状态或自动加入复习。");
      });
      form.addEventListener("reset", () => {
        results.hidden = true;
        status.textContent = "已清空本页示例作答，历史示意记录不变。";
        form.querySelectorAll(".is-incomplete").forEach(item => item.classList.remove("is-incomplete"));
      });
    });
    document.querySelectorAll("[data-evidence-link]").forEach(anchor => {
      anchor.addEventListener("click", () => {
        document.querySelectorAll(".evidence-highlight").forEach(element => element.classList.remove("evidence-highlight"));
        const target = document.getElementById(anchor.hash.slice(1));
        if (target) {
          target.classList.add("evidence-highlight");
          target.focus({ preventScroll: true });
        }
      });
    });
  }

  function initialize() {
    setupHeader();
    applyTheme();
    systemTheme.addEventListener("change", () => { if (storedTheme() === "system") applyTheme("system"); });
    document.addEventListener("change", event => {
      if (!event.target.matches("[data-theme-select]")) return;
      try { localStorage.setItem(themeKey, event.target.value); } catch {}
      applyTheme(event.target.value);
      showStatus(`预览主题已切换为${event.target.selectedOptions[0].textContent}。`);
    });
    document.querySelectorAll("[data-indeterminate]").forEach(input => { input.indeterminate = true; });
    setupTabs();
    setupDialogs();
    setupAdaptivePanels();
    setupCopy();
    setupTemporalControls();
    setupDemoActions();
    setupUndo();
    setupStreams();
    setupFilters();
    setupPasswords();
    setupQuizzes();
  }

  initialize();
})();
