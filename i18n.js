(function (root) {
  "use strict";
  const dictionary = {
    "个人与非商用免费 · 商用授权联系": "Free noncommercial use · Licensing",
    "会议与任务整理": "Meeting & task organizer",
    "会议与任务整理工具": "Meeting & task organizer",
    "会议行动项总结": "Meeting action items",
    "会议内容": "Meeting notes",
    "会议日期": "Meeting date",
    "会议文字": "Meeting text",
    "会议模板": "Meeting templates",
    "会议任务": "Meeting tasks",
    "粘贴会议记录，每行一项": "Paste notes, one item per line",
    "导入 .txt / .md 文件": "Import .txt / .md file",
    "读取文字文件": "Import text file",
    "整理行动项": "Extract action items",
    "读取演示": "Load demo",
    "撤销": "Undo",
    "项目例会": "Project meeting",
    "采购催货": "Purchasing follow-up",
    "复盘会": "Review meeting",
    "导出表格": "Export sheet",
    "导出文字清单": "Export text list",
    "复制群接龙": "Copy for chat",
    "保存图片": "Save image",
    "演示数据": "Demo data",
    "利润测算": "Profit calculator",
    "报价核对": "Quote check",
    "全部工具 (12)": "All tools (12)",
    "数据在本机处理": "Data stays on this device",
    "本工具只做会议与任务整理，其他工具请在全部工具目录打开。": "This build is the meeting tool. Open the other tools from the tool directory.",
    "总任务": "All tasks",
    "项": "items",
    "完成率": "Done rate",
    "待跟进": "To follow up",
    "已识别截止日": "With due dates",
    "任务进度": "Task progress",
    "任务清单": "Task list",
    "添加任务": "Add task",
    "移除任务": "Remove task",
    "标记完成": "Mark done",
    "任务内容": "Task",
    "负责人": "Owner",
    "截止日期": "Due date",
    "日期原文": "Date wording",
    "状态": "Status",
    "来源原文": "Source",
    "查看原文": "Source",
    "待认领": "Unassigned",
    "时间待定": "Date pending",
    "已逾期": "Overdue",
    "待处理": "To do",
    "进行中": "In progress",
    "已完成": "Done",
    "手动添加": "Added by hand",
    "没有识别到行动项。可以手动添加任务。": "No action items found. You can add one by hand.",
    "修改后请重新整理": "Extract again after edits",
    "已撤销": "Restored",
    "已复制，可直接粘贴到群里": "Copied. Paste into your chat.",
    "请复制下方已选中的文字": "Copy the selected text below",
    "群接龙文本": "Text for chat",
    "图片已保存": "Image saved",
    "请粘贴会议内容": "Paste the meeting text",
    "请选择会议日期": "Choose the meeting date",
    "请选择有效会议日期": "Choose a valid meeting date",
    "请填写所有任务内容": "Enter the text for every task",
    "请先整理或添加任务": "Extract or add a task first",
    "请选择小于2 MB的文字文件": "Choose a text file under 2 MB",
    "找不到这条任务": "Task not found",
    "没有可导出的结果": "There are no results to export",
    "会议任务.xlsx": "Meeting-tasks.xlsx",
    "会议任务.md": "Meeting-tasks.md",
    "导航": "Navigation",
    "语言": "Language",
    "切换语言": "Switch language",
    "常用模板": "Templates",
    "本机": "Local",
  };
  const reverse = Object.fromEntries(
    Object.entries(dictionary).map(([zh, en]) => [en, zh]),
  );
  const sources = new WeakMap();
  let lang = "zh";
  try {
    lang =
      new URLSearchParams(location.search).get("lang") ||
      localStorage.getItem("pandao.language") ||
      "zh";
  } catch {}
  if (lang !== "en") lang = "zh";
  const rules = [
    [/^会议：(.*)$/, (_, d) => "Meeting · " + d],
    [/^文件：(.*)$/, (_, name) => "File: " + name],
    [/^会议日期 (\d{4}-\d{2}-\d{2}) · 共 (\d+) 项$/, (_, d, n) => `Meeting ${d} · ${n} items`],
    [/^已整理 (\d+) 项$/, (_, n) => `Extracted ${n} items`],
    [/^请填写(.+)$/, (_, label) => "Enter " + translate(label)],
    [/^(.+)不是有效数字$/, (_, n) => "Invalid value for " + translate(n)],
  ];
  function translate(value) {
    const text = String(value ?? "");
    if (lang !== "en") return text;
    if (dictionary[text] !== undefined) return dictionary[text];
    const stripped = text.trim();
    if (dictionary[stripped] !== undefined)
      return text.replace(stripped, dictionary[stripped]);
    for (const [pattern, replace] of rules)
      if (pattern.test(text)) return text.replace(pattern, replace);
    if (text.endsWith(" · PANDAO"))
      return translate(text.slice(0, -9)) + " · PANDAO";
    return text;
  }
  function skip(node) {
    return node.parentElement?.closest(
      "script,style,textarea,[data-user-content],[data-no-i18n]",
    );
  }
  function textNode(node) {
    if (skip(node)) return;
    const cached = sources.get(node);
    const source =
      cached && node.nodeValue === cached.rendered ? cached.source : node.nodeValue;
    const rendered = translate(source);
    sources.set(node, { source, rendered });
    if (node.nodeValue !== rendered) node.nodeValue = rendered;
  }
  function apply(element = document.body) {
    if (!element) return;
    if (element.nodeType === 3) {
      textNode(element);
      return;
    }
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) textNode(walker.currentNode);
    for (const node of element.querySelectorAll?.(
      "[placeholder],[aria-label],[title],[alt]",
    ) || []) {
      if (node.closest("[data-user-content],[data-no-i18n]")) continue;
      for (const key of ["placeholder", "aria-label", "title", "alt"]) {
        if (!node.hasAttribute(key)) continue;
        const marker = "data-i18n-" + key;
        const original = node.getAttribute(marker) || node.getAttribute(key);
        node.setAttribute(marker, original);
        node.setAttribute(key, translate(original));
      }
    }
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  }
  function set(node, value) {
    node.textContent = String(value ?? "");
    if (node.firstChild) textNode(node.firstChild);
  }
  function canonicalHeader(value, expected = []) {
    const preferred = expected.find(
      (label) => label === value || dictionary[label] === value,
    );
    if (preferred) return preferred;
    return reverse[value] || value;
  }
  function headers(rows) {
    if (lang !== "en") return rows;
    return rows.map((row) =>
      Object.fromEntries(
        Object.entries(row).map(([key, value]) => [translate(key), value]),
      ),
    );
  }
  function setLanguage(next) {
    lang = next === "en" ? "en" : "zh";
    try {
      localStorage.setItem("pandao.language", lang);
    } catch {}
    apply();
    apply(document.head);
    document.dispatchEvent(new CustomEvent("pandao-language", { detail: lang }));
    return lang;
  }
  root.PandaoLang = {
    t: translate,
    set,
    apply,
    headers,
    canonicalHeader,
    setLanguage,
    get language() {
      return lang;
    },
    dictionary,
  };
  function start() {
    apply();
    apply(document.head);
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      queueMicrotask(() => {
        pending = false;
        apply();
      });
    }).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})(globalThis);
