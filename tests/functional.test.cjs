const test=require('node:test'); const assert=require('node:assert/strict'); const B=require('../core.js');
test("January deadline in December notes",()=>{const row=B.tasks('\u8bf7\u57281\u67085\u65e5\u524d\u63d0\u4ea4\u62a5\u4ef7','2026-12-29')[0];assert.equal(row.due,'2027-01-05');assert.equal(row.deadlineText,'1\u67085\u65e5');});
test("January 1 after December 31",()=>{assert.equal(B.dateIn('1\u67081\u65e5','2026-12-31'),'2027-01-01');});
test("Explicit year takes precedence",()=>{assert.equal(B.dateIn('2026\u5e741\u67085\u65e5','2026-12-29'),'2026-01-05');});
test("Recent and future dates keep the year",()=>{for(const day of [1,12,25])assert.equal(B.dateIn('3\u6708'+day+'\u65e5','2027-03-12'),'2027-03-'+String(day).padStart(2,'0'));});
test("Exactly 180 calendar days stays in the same year",()=>{assert.equal(B.dateIn('1\u67081\u65e5','2026-06-30'),'2026-01-01');});
test("More than 180 calendar days advances one year",()=>{assert.equal(B.dateIn('1\u67081\u65e5','2026-07-01'),'2027-01-01');});
test("Leap day must exist in the inferred year",()=>{const s='2\u670829\u65e5';assert.equal(B.dateIn(s,'2027-12-31'),'2028-02-29');assert.equal(B.dateIn(s,'2028-12-31'),'');assert.equal(B.dateIn('2\u670830\u65e5','2026-12-29'),'');});
test("Local calendar offsets preserve the meeting date",()=>{const d=new Date(2027,0,1,0,5);assert.equal(B.dateString(d,-1),'2026-12-31');assert.equal(B.dateString(d,5),'2027-01-06');assert.equal(B.dateString(d),'2027-01-01');});
test("明确负责人和日期核对",()=>{const r=B.tasks('负责人：张三，请在2026-10-05提交报价。','2026-09-30');assert.equal(r.length,1);assert.equal(r[0].owner,'张三');assert.equal(r[0].due,'2026-10-05');assert.equal(r[0].source,'负责人：张三，请在2026-10-05提交报价。');});
test("未知负责人留空",()=>{assert.equal(B.tasks('请整理资料。','2026-09-30')[0].owner,'');});
test("泛指催办不被识别为人名",()=>{assert.equal(B.tasks('请尽快完成资料。','2026-09-30')[0].owner,'');});
test("未知日期留空",()=>{assert.equal(B.tasks('张三负责整理资料。','2026-09-30')[0].due,'');});
test("明天跨月处理",()=>{assert.equal(B.dateIn('明天','2026-09-30'),'2026-10-01');});
test("下周五以会议日期为基准",()=>{assert.equal(B.dateIn('下周五','2026-09-30'),'2026-10-09');});
test("今天跨年处理",()=>{assert.equal(B.dateIn('明天','2026-12-31'),'2027-01-01');});
test("不存在的日期留空",()=>{assert.equal(B.dateIn('2026-02-30','2026-09-30'),'');});
test("普通陈述不产生任务",()=>{assert.equal(B.tasks('本次讨论的是库存与价格。','2026-09-30').length,0);});
test("讨论采购周期不是行动项",()=>{assert.equal(B.tasks('本次讨论涉及采购周期和报价有效期。','2026-09-30').length,0);});
test("空文字被拒绝",()=>{assert.throws(()=>B.tasks('  ','2026-09-30'));});

const fs=require("node:fs"),path=require("node:path");
const read=file=>fs.readFileSync(path.join(__dirname,"..",file),"utf8");
test("个人与非商用授权、双语页脚及版本",()=>{
 assert.match(read("LICENSE"),/Personal & Non-Commercial License/);
 assert.ok(read("LICENSE").includes("tianchaodaxing@gmail.com"));
 assert.ok(read("ui.js").includes("个人与非商用免费 · 商用授权联系 "));
 assert.ok(read("ui.js").includes("mailto:tianchaodaxing@gmail.com"));
 assert.ok(read("i18n.js").includes("Free noncommercial use · Licensing"));
 assert.equal(JSON.parse(read("package.json")).version,"1.1.0");
});
test("离线头像与本地脚本",()=>{
 const html=read("index.html"),avatar=html.match(/data:image\/png;base64,([^"]+)/)[1];
 assert.equal(require("node:crypto").createHash("sha256").update(Buffer.from(avatar,"base64")).digest("hex"),"fd8d593e7527d7b0e12e492ad7e389a3257b41caca16b1ee7453a062fd3971b2");
 assert.doesNotMatch(html+read("app.js")+read("ui.js"),/(?:src\s*[:=]\s*["']https?:|<link[^>]+href\s*=\s*["']https?:|url\(\s*["']?https?:|@import|fonts\.googleapis|cdn\.)/i);
 assert.match(read("style.css"),/@media print/);
});
test("跨年日期回归",()=>assert.equal(B.dateIn("1月5日前","2026-12-29"),"2027-01-05"));
test("三种模板都有三条带负责人的行动项",()=>{
 assert.equal(B.meetings.length,3);
 for(const [,lines] of B.meetings){
   const items=B.tasks(lines.join("\n"),"2026-12-29").map(B.cleanTask);
   assert.equal(items.length,3);assert.ok(items.every(r=>r.owner&&r.task&&r.source));
 }
});
test("进度与日期按编辑结果统计",()=>{
 const items=B.tasks(B.meetings[1][1].join("\n"),"2026-12-29");
 items[0].status="已完成";items[1].status="进行中";
 assert.deepEqual(B.summary(items),{total:3,open:2,done:1,working:1,waiting:1,dated:2});
});
test("群接龙按新负责人和截止日生成，原文留存",()=>{
 const row=B.cleanTask(B.tasks("张三负责1月5日前提交报价。","2026-12-29")[0]);row.owner="小周";
 assert.equal(B.group([row],"2026-12-29"),"#接龙 会议任务 · 2026-12-29\n1. 小周 · 提交报价 · 2027-01-05 · 待处理");
 assert.ok(row.source.includes("张三"));
});
test("待认领与缺少日期",()=>{
 const row=B.tasks("请整理资料。","2026-12-29")[0];
 assert.match(B.group([row],"2026-12-29"),/待认领.*时间待定/);assert.match(B.group([row],"2026-12-29",true),/Unassigned.*Date pending/);
});
test("接龙不输出空任务",()=>assert.throws(()=>B.group([{task:"  "}],"2026-12-29")));
