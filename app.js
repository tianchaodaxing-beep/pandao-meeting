(() => {
  "use strict";
  const U = Pandao,
    B = Business,
    S = PandaoShare,
    { h, action, field } = U;
  const app = U.mount({ id: "meeting", title: "会议与任务整理", current: 2 });
  const today = B.dateString(new Date());
  const pandaSrc = document.getElementById("panda").content.firstElementChild.src;
  let tasks = [],
    base = today,
    pending = false,
    demo = true;

  const iso = h("output", { class: "iso", text: today });
  const date = field("会议日期", "meeting-date", today, "date");
  const text = field("会议文字", "transcript", "", "textarea");
  text.input.placeholder = "粘贴会议记录，每行一项";
  text.input.rows = 9;
  const file = U.fileInput(
    "导入 .txt / .md 文件",
    async (f) => {
      if (f.size > 2 * 1024 * 1024) throw Error("请选择小于2 MB的文字文件");
      text.input.value = await f.text();
      dirty();
    },
    ".txt,.md",
    "upload",
  );
  app.left.append(
    h("section", { class: "card card-input" }, [
      h("header", { class: "card-head" }, [h("h2", { text: "会议内容" }), iso]),
      date.wrap,
      text.wrap,
      file,
      h("div", { class: "actions" }, [
        action(
          "整理行动项",
          () => {
            const n = extract(false);
            U.notice("已整理 " + n + " 项");
            if (window.innerWidth < 900) list.scrollIntoView({ block: "start" });
          },
          "primary",
          "arrow",
        ),
        action(
          "读取演示",
          () => {
            date.input.value = today;
            iso.textContent = today;
            load(0);
          },
          "ghost",
          "undo",
        ),
      ]),
    ]),
  );

  const statMain = h("div", { class: "stat-main" });
  const statGrid = h("div", { class: "stat-grid" });
  const pill = h("div", { class: "pill", id: "pill" });
  const panda = h("img", { class: "panda", alt: "", src: pandaSrc });
  app.right.append(
    h("section", { class: "card card-stats" }, [
      h("div", { class: "stats" }, [statMain, statGrid]),
      h("div", { class: "panda-wrap" }, panda),
      pill,
    ]),
  );

  const ringBox = h("div", { class: "ring-box" });
  const segBox = h("div", { class: "seg-box" });
  app.right.append(
    h("section", { class: "card card-progress" }, [
      h("header", { class: "card-head" }, [h("h2", { text: "任务进度" })]),
      h("div", { class: "progress" }, [ringBox, segBox]),
    ]),
  );

  const rowsBox = h("div", { class: "rows" });
  const hint = h("p", { class: "hint", text: "修改后请重新整理", hidden: true });
  const exportText = action("导出文字清单", downloadText, "quiet", "file");
  const addButton = action("添加任务", addTask, "quiet", "plus");
  const list = h("section", { class: "card card-list" }, [
    h("header", { class: "card-head" }, [
      h("h2", { text: "任务清单" }),
      h("div", { class: "head-actions" }, [exportText, addButton]),
    ]),
    hint,
    rowsBox,
  ]);
  app.right.append(list);

  app.tools.append(
    action(
      "导出表格",
      () => {
        validate();
        U.exportRows("会议任务.xlsx", rows());
      },
      "",
      "download",
    ),
    action("复制群接龙", copy, "", "copy"),
    action("保存图片", saveImage, "primary", "image"),
  );

  const reset = U.presets(
    app.capsules,
    B.meetings.map((x) => x[0]),
    () => ({
      text: text.input.value,
      date: date.input.value,
      base,
      tasks,
      pending,
    }),
    load,
    (s) => {
      date.input.value = s.date;
      text.input.value = s.text;
      tasks = s.tasks;
      base = s.base;
      pending = s.pending;
      iso.textContent = date.input.value || today;
      draw();
      if (pending) dirty();
      else {
        setDemo(false);
        U.notice("已撤销");
      }
    },
  );

  function setDemo(isDemo) {
    demo = isDemo;
  }
  function markEdited() {
    if (demo) setDemo(false);
  }
  function setTools(disabled) {
    app.tools.querySelectorAll("button").forEach((b) => (b.disabled = disabled));
    exportText.disabled = disabled;
  }
  function dirty() {
    pending = true;
    markEdited();
    reset.clear();
    setTools(true);
    hint.hidden = false;
  }
  function load(i) {
    text.input.value = B.meetings[i][1].join("\n");
    if (!date.input.value) date.input.value = today;
    extract(true);
  }
  function extract(isDemo) {
    const day = date.input.value;
    if (!day) throw Error("请选择会议日期");
    tasks = B.tasks(text.input.value, day).map(B.cleanTask);
    base = day;
    pending = false;
    iso.textContent = day;
    setDemo(isDemo);
    draw();
    return tasks.length;
  }
  function stat(label, value) {
    return h("div", { class: "stat" }, [
      h("span", { text: label }),
      h("b", { text: value }),
    ]);
  }
  function update() {
    const c = S.counts(tasks);
    const pct = S.rate(c);
    U.clear(statMain).append(
      h("span", { class: "label", text: "总任务" }),
      h("strong", { text: String(c.total).padStart(2, "0") }),
      h("span", { class: "unit", text: "项" }),
    );
    U.clear(statGrid).append(
      stat("完成率", pct === null ? "—" : pct + "%"),
      stat("待跟进", String(c.open)),
      stat("已识别截止日", String(c.dated)),
    );
    const p = S.statusPill(c);
    pill.className = "pill " + p.key;
    U.clear(pill).append(
      h("i", {}),
      h("span", { text: PandaoLang.language === "en" ? p.en : p.zh }),
    );
    U.clear(ringBox).append(U.ring(pct, PandaoLang.t("完成率")));
    U.clear(segBox).append(
      U.segments([
        { key: "todo", label: "待处理", count: c.waiting, tone: "amber" },
        { key: "doing", label: "进行中", count: c.working, tone: "blue" },
        { key: "done", label: "已完成", count: c.done, tone: "emerald" },
      ]),
    );
  }
  function taskRow(t, i) {
    const box = h("article", { class: "row" });
    const check = h("input", {
      type: "checkbox",
      class: "check",
      "aria-label": "标记完成",
    });
    const task = h("textarea", {
      class: "task",
      rows: "1",
      "aria-label": "任务内容",
    });
    task.value = t.task;
    const owner = h("input", {
      type: "text",
      class: "mini-input",
      "aria-label": "负责人",
      placeholder: "待认领",
    });
    owner.value = t.owner;
    const due = h("input", {
      type: "date",
      class: "mini-input",
      "aria-label": "截止日期",
    });
    due.value = t.due;
    const status = h(
      "select",
      { class: "chip-select", "aria-label": "状态" },
      S.STATES.map((s) => h("option", { value: s, text: s })),
    );
    status.value = t.status;
    const overdueChip = h("span", { class: "overdue", text: "已逾期" });
    const source = h("p", { raw: true, text: t.source || "手动添加" });
    const wording = h("input", {
      type: "text",
      class: "mini-input",
      "aria-label": "日期原文",
    });
    wording.value = t.deadlineText || "";
    const remove = h("button", {
      type: "button",
      class: "icon-btn",
      "aria-label": "移除任务",
      title: "移除任务",
      onclick: U.run(() => {
        tasks.splice(i, 1);
        markEdited();
        draw();
      }),
    });
    remove.append(U.icon("close"));
    function refresh() {
      box.dataset.state =
        t.status === "已完成" ? "done" : t.status === "进行中" ? "working" : "todo";
      const over = S.overdue(t, today);
      box.dataset.overdue = String(over);
      overdueChip.hidden = !over;
      check.checked = t.status === "已完成";
      if (status.value !== t.status) status.value = t.status;
    }
    check.addEventListener("change", () => {
      S.toggleDone(tasks, i);
      refresh();
      update();
      markEdited();
    });
    task.addEventListener("input", () => {
      t.task = task.value;
      markEdited();
    });
    owner.addEventListener("input", () => {
      t.owner = owner.value;
      markEdited();
    });
    due.addEventListener("input", () => {
      t.due = due.value;
      refresh();
      update();
      markEdited();
    });
    status.addEventListener("change", () => {
      t.status = status.value;
      refresh();
      update();
      markEdited();
    });
    wording.addEventListener("input", () => {
      t.deadlineText = wording.value;
      markEdited();
    });
    U.autoGrow(task);
    refresh();
    box.append(
      h("div", { class: "row-lead" }, [
        check,
        h("span", { class: "idx", text: String(i + 1).padStart(2, "0") }),
      ]),
      h("div", { class: "row-main" }, [
        task,
        h("div", { class: "row-meta" }, [
          h("label", { class: "mini" }, [h("span", { text: "负责人" }), owner]),
          h("label", { class: "mini" }, [h("span", { text: "截止日期" }), due]),
          h("label", { class: "mini" }, [h("span", { text: "状态" }), status]),
          overdueChip,
        ]),
        h("details", { class: "src" }, [
          h("summary", { text: "查看原文" }),
          source,
          h("label", { class: "mini" }, [h("span", { text: "日期原文" }), wording]),
        ]),
      ]),
      remove,
    );
    return box;
  }
  function draw(focus) {
    U.clear(rowsBox);
    if (!pending) setTools(false);
    hint.hidden = !pending;
    if (!tasks.length)
      rowsBox.append(
        h("p", { class: "empty", text: "没有识别到行动项。可以手动添加任务。" }),
      );
    tasks.forEach((t, i) => rowsBox.append(taskRow(t, i)));
    update();
    if (focus) {
      const el = rowsBox.querySelector(".row:last-child .task");
      if (el) el.focus();
    }
  }
  function addTask() {
    tasks.push({
      task: "",
      owner: "",
      due: "",
      deadlineText: "",
      status: "待处理",
      source: "",
      line: 0,
    });
    markEdited();
    draw(true);
  }
  function validate() {
    if (pending) throw Error("修改后请重新整理");
    if (!tasks.length) throw Error("请先整理或添加任务");
    if (tasks.some((t) => !t.task.trim())) throw Error("请填写所有任务内容");
  }
  function rows() {
    return tasks.map((t) => ({
      会议日期: base,
      任务: t.task,
      负责人: t.owner,
      截止日期: t.due,
      日期原文: t.deadlineText,
      状态: PandaoLang.t(t.status),
      来源原文: t.source,
    }));
  }
  async function copy() {
    validate();
    const value = B.group(tasks, base, PandaoLang.language === "en");
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = h("textarea", { "aria-label": "群接龙文本" });
      ta.value = value;
      app.tools.after(ta);
      ta.select();
      if (!document.execCommand("copy")) {
        U.notice("请复制下方已选中的文字", true);
        return;
      }
      ta.remove();
    }
    U.notice("已复制，可直接粘贴到群里");
  }
  function downloadText() {
    validate();
    if (PandaoLang.language === "en") {
      U.download(
        "Meeting-tasks.md",
        "# Meeting tasks · " +
          base +
          "\n\n" +
          tasks
            .map(
              (t) =>
                "- [" +
                (t.status === "已完成" ? "x" : " ") +
                "] " +
                t.task +
                "\n  Owner: " +
                (t.owner || "Unassigned") +
                " · Due: " +
                (t.due || t.deadlineText || "Pending") +
                " · " +
                PandaoLang.t(t.status) +
                "\n  Source: " +
                t.source,
            )
            .join("\n\n"),
      );
      return;
    }
    U.download(
      "会议任务.md",
      "# 会议任务\n\n会议日期：" +
        base +
        "\n\n" +
        tasks
          .map(
            (t) =>
              "- [" +
              (t.status === "已完成" ? "x" : " ") +
              "] " +
              t.task +
              "\n  负责人：" +
              (t.owner || "未填写") +
              "；截止日期：" +
              (t.due || t.deadlineText || "未填写") +
              "；状态：" +
              t.status +
              "\n  原文：" +
              t.source,
          )
          .join("\n\n"),
    );
  }
  function saveImage() {
    validate();
    const lang = PandaoLang.language;
    const model = S.shareModel(tasks, base, { lang, today });
    const name =
      (lang === "en" ? "Meeting-action-items-" : "会议行动项总结-") + base + ".png";
    return U.shareImage(model, pandaSrc, name).then(() => U.notice("图片已保存"));
  }

  date.input.addEventListener("input", () => {
    iso.textContent = date.input.value || today;
    dirty();
  });
  text.input.addEventListener("input", dirty);
  document.addEventListener("pandao-language", () => draw());

  load(0);
})();
