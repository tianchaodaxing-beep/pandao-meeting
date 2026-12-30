(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PandaoShare = api;
})(globalThis, function () {
  "use strict";
  const STATES = ["待处理", "进行中", "已完成"];
  const STATE_EN = { 待处理: "To do", 进行中: "In progress", 已完成: "Done" };
  const PILL = {
    idle: { zh: "等待整理", en: "Waiting" },
    follow: { zh: "全部跟进中", en: "All in follow-up" },
    half: { zh: "已完成过半", en: "Over half done" },
    done: { zh: "全部清空", en: "All clear" },
  };
  const LABELS = {
    zh: {
      title: "会议行动项总结",
      brand: "PANDAO",
      meeting: "会议日期",
      total: "总任务",
      rate: "完成率",
      open: "待跟进",
      dated: "已识别截止日",
      progress: "任务进度",
      todo: "待处理",
      doing: "进行中",
      done: "已完成",
      owner: "负责人",
      due: "截止日期",
      unassigned: "待认领",
      pending: "时间待定",
      overdue: "已逾期",
      items: "项",
      local: "数据在本机处理",
      license: "个人与非商用免费 · 商用授权联系 tianchaodaxing@gmail.com",
    },
    en: {
      title: "Meeting action items",
      brand: "PANDAO",
      meeting: "Meeting date",
      total: "All tasks",
      rate: "Done rate",
      open: "To follow up",
      dated: "With due dates",
      progress: "Task progress",
      todo: "To do",
      doing: "In progress",
      done: "Done",
      owner: "Owner",
      due: "Due date",
      unassigned: "Unassigned",
      pending: "Date pending",
      overdue: "Overdue",
      items: "items",
      local: "Data stays on this device",
      license: "Free noncommercial use · Licensing tianchaodaxing@gmail.com",
    },
  };
  const SHARE_SCALE = 2;

  function counts(rows) {
    const total = rows.length;
    const done = rows.filter((r) => r.status === "已完成").length;
    const working = rows.filter((r) => r.status === "进行中").length;
    return {
      total,
      done,
      working,
      waiting: total - done - working,
      open: total - done,
      dated: rows.filter((r) => r.due).length,
    };
  }
  function rate(c) {
    return c.total ? Math.round((c.done / c.total) * 100) : null;
  }
  function toggleDone(rows, index) {
    const row = rows[index];
    if (!row) throw Error("找不到这条任务");
    row.status = row.status === "已完成" ? "待处理" : "已完成";
    return row;
  }
  function statusPill(c) {
    const key = !c.total
      ? "idle"
      : c.done === c.total
        ? "done"
        : c.done * 2 >= c.total
          ? "half"
          : "follow";
    return { key, zh: PILL[key].zh, en: PILL[key].en };
  }
  function overdue(row, today) {
    return Boolean(row.due && row.status !== "已完成" && row.due < today);
  }
  function stateLabel(state, lang) {
    return lang === "en" ? STATE_EN[state] || state : state;
  }
  function wrapText(text, measure, maxWidth) {
    const source = String(text ?? "")
      .replace(/\s+/g, " ")
      .trim();
    if (!source) return [""];
    const lines = [];
    let line = "";
    for (const ch of source) {
      if (line && measure(line + ch) > maxWidth) {
        lines.push(line);
        line = ch;
      } else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  }
  function shareModel(rows, date, options = {}) {
    const lang = options.lang === "en" ? "en" : "zh";
    const today = options.today || date;
    const L = LABELS[lang];
    const c = counts(rows);
    const pct = rate(c);
    const pill = statusPill(c);
    const share = (n) => (c.total ? n / c.total : 0);
    return {
      lang,
      date,
      today,
      scale: SHARE_SCALE,
      title: L.title,
      brand: L.brand,
      subtitle: L.meeting + " " + date + " · " + c.total + " " + L.items,
      pill: { key: pill.key, label: pill[lang] },
      stats: [
        { label: L.total, value: String(c.total).padStart(2, "0"), unit: L.items },
        { label: L.rate, value: pct === null ? "—" : pct + "%", unit: "" },
        { label: L.open, value: String(c.open), unit: L.items },
        { label: L.dated, value: String(c.dated), unit: L.items },
      ],
      ring: { percent: pct, label: L.rate },
      progressLabel: L.progress,
      segments: [
        { key: "todo", label: L.todo, count: c.waiting, share: share(c.waiting), tone: "amber" },
        { key: "doing", label: L.doing, count: c.working, share: share(c.working), tone: "blue" },
        { key: "done", label: L.done, count: c.done, share: share(c.done), tone: "emerald" },
      ],
      rows: rows.map((r, i) => ({
        index: i + 1,
        task: String(r.task || "").trim(),
        owner: (r.owner || "").trim() || L.unassigned,
        due: r.due || r.deadlineText || L.pending,
        ownerLabel: L.owner,
        dueLabel: L.due,
        status: r.status,
        statusLabel: stateLabel(r.status, lang),
        overdue: overdue(r, today),
        overdueLabel: L.overdue,
      })),
      footer: { license: L.license, local: L.local },
    };
  }
  return {
    STATES,
    STATE_EN,
    SHARE_SCALE,
    counts,
    rate,
    toggleDone,
    statusPill,
    overdue,
    stateLabel,
    wrapText,
    shareModel,
  };
});
