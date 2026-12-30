// 方案 B（明净白瓷旗舰软件风）新增断言。原有 27 项保留在 functional.test.cjs，原样未改。
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const B = require("../core.js");
const S = require("../share.js");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

test("方案B 离线 3D 熊猫：官方原图内联、带透明通道、无圆形贴纸边框", () => {
  const html = read("index.html");
  const avatar = html.match(/data:image\/png;base64,([^"]+)/)[1];
  const bytes = Buffer.from(avatar, "base64");
  assert.equal(
    crypto.createHash("sha256").update(bytes).digest("hex"),
    "fd8d593e7527d7b0e12e492ad7e389a3257b41caca16b1ee7453a062fd3971b2",
  );
  assert.ok(bytes.length > 100000, "官方熊猫原图大小");
  assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG");
  assert.equal(bytes[25], 6, "RGBA 透明通道");
  assert.match(read("app.js"), /getElementById\("panda"\)/);
  assert.doesNotMatch(read("style.css"), /\.panda\s*\{[^}]*border-radius:\s*50%/);
  assert.doesNotMatch(read("style.css"), /\.panda\s*\{[^}]*border:/);
});

test("一键勾选完成：勾选与取消都改状态并同步统计", () => {
  const items = B.tasks(B.meetings[0][1].join("\n"), "2026-12-29").map(B.cleanTask);
  const before = S.counts(items);
  assert.deepEqual(before, B.summary(items));
  S.toggleDone(items, 0);
  assert.equal(items[0].status, "已完成");
  assert.deepEqual(S.counts(items), {
    total: before.total,
    done: 1,
    working: 0,
    waiting: before.waiting - 1,
    open: before.open - 1,
    dated: before.dated,
  });
  S.toggleDone(items, 0);
  assert.equal(items[0].status, "待处理");
  assert.deepEqual(S.counts(items), before);
  assert.throws(() => S.toggleDone(items, 99));
});

test("动态状态牌：全部跟进中、已完成过半、全部清空", () => {
  assert.equal(S.statusPill({ total: 3, done: 0 }).zh, "全部跟进中");
  assert.equal(S.statusPill({ total: 3, done: 2 }).zh, "已完成过半");
  assert.equal(S.statusPill({ total: 3, done: 3 }).zh, "全部清空");
  assert.equal(S.statusPill({ total: 3, done: 0 }).en, "All in follow-up");
  assert.equal(S.statusPill({ total: 0, done: 0 }).key, "idle");
});

test("PNG 总结图模型：2x 高清、中英双语、逾期标记与授权页脚", () => {
  const items = B.tasks(B.meetings[1][1].join("\n"), "2026-12-29").map(B.cleanTask);
  items[0].due = "2026-01-01";
  const zh = S.shareModel(items, "2026-12-29", { lang: "zh", today: "2026-12-30" });
  assert.equal(zh.scale, 2);
  assert.equal(zh.title, "会议行动项总结");
  assert.equal(zh.rows.length, 3);
  assert.equal(zh.rows[0].overdue, true);
  assert.equal(zh.rows[0].overdueLabel, "已逾期");
  assert.equal(zh.ring.percent, 0);
  assert.match(zh.footer.license, /tianchaodaxing@gmail\.com/);
  assert.equal(zh.footer.local, "数据在本机处理");
  const en = S.shareModel(items, "2026-12-29", { lang: "en", today: "2026-12-30" });
  assert.equal(en.title, "Meeting action items");
  assert.equal(en.rows[0].statusLabel, "To do");
  assert.equal(en.stats[0].label, "All tasks");
  assert.equal(en.footer.local, "Data stays on this device");
  assert.deepEqual(
    S.wrapText("提交测试报告", (t) => t.length * 10, 40),
    ["提交测试", "报告"],
  );
});

test("保存图片走本机 Canvas 2x 导出，不发外部请求", () => {
  const ui = read("ui.js");
  assert.match(ui, /canvas\.getContext\("2d"\)/);
  assert.match(ui, /canvas\.toBlob/);
  assert.match(ui, /"image\/png"/);
  assert.match(ui, /scale = model\.scale \|\| 2/);
  assert.doesNotMatch(ui + read("app.js"), /(?:src\s*[:=]\s*["']https?:|<link[^>]+href\s*=\s*["']https?:|url\(\s*["']?https?:|@import|fonts\.googleapis|cdn\.)/i);
  assert.match(read("app.js"), /会议行动项总结-/);
  assert.match(read("app.js"), /Meeting-action-items-/);
});

test("中英切换与授权页脚", () => {
  const i18n = read("i18n.js");
  const ui = read("ui.js");
  assert.match(i18n, /setLanguage/);
  assert.ok(i18n.includes('"会议与任务整理": "Meeting & task organizer"'));
  assert.ok(i18n.includes("Free noncommercial use · Licensing"));
  assert.ok(ui.includes("个人与非商用免费 · 商用授权联系 "));
  assert.ok(ui.includes("mailto:tianchaodaxing@gmail.com"));
  assert.ok(ui.includes("数据在本机处理"));
  assert.ok(ui.includes("中文") && ui.includes("English"));
  assert.match(read("app.js"), /pandao-language/);
});

test("方案B 骨架：导航四入口、三段胶囊、撤销与三颗导出按钮", () => {
  const ui = read("ui.js");
  const app = read("app.js");
  for (const label of ["利润测算", "报价核对", "会议任务", "全部工具 (12)"])
    assert.ok(ui.includes(label), label);
  for (const label of ["项目例会", "采购催货", "复盘会"])
    assert.ok(read("core.js").includes(label), label);
  assert.match(app, /U\.presets\(\s*app\.capsules,\s*B\.meetings\.map/);
  assert.match(ui, /"撤销"/);
  assert.match(app, /undo\.hidden|reset\.clear/);
  for (const label of ["导出表格", "复制群接龙", "保存图片", "整理行动项", "导出文字清单"])
    assert.ok(ui.includes(label) || app.includes(label), label);
  assert.doesNotMatch(ui + app, /avatar/i, "不放假头像占位");
  assert.match(read("style.css"), /grid-template-columns:\s*210px/);
});

test("明净白瓷配色、A4 打印与界面无演示角标", () => {
  const css = read("style.css");
  const app = read("app.js");
  const ui = read("ui.js");
  for (const token of ["#F6F7F9", "#FFFFFF", "#2563EB", "#10B981", "#F59E0B", "#E11D48"])
    assert.ok(css.includes(token), token);
  assert.match(css, /@media print/);
  assert.match(css, /@page\s*\{\s*size:\s*A4/);
  assert.equal(ui.includes("演示数据"), false, "界面不留演示数据角标");
  assert.doesNotMatch(app, /app\.demo/, "不再挂载演示角标节点");
  assert.match(app, /function markEdited/);
  assert.match(read("index.html"), /color-scheme" content="light"/);
});

test("导出表格与文字清单仍然可用", () => {
  const app = read("app.js");
  assert.match(app, /exportRows\("会议任务\.xlsx"/);
  assert.match(app, /会议任务\.md/);
  assert.match(app, /Meeting-tasks\.md/);
  assert.match(app, /B\.group\(tasks, base/);
});
