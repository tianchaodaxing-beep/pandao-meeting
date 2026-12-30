const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const T=require("../tracking.js"),B=require("../core.js");
const date="2026-12-30";
const old=[{task:"整理活动名单",owner:"林溪",id:"MT-009",due:"2026-12-24",status:"待处理",created:"2026-12-19"}];
const run=s=>T.compare(old,T.parse(B,s,date),date);
test("编号按历史最大值递增，旧任务不依赖行号",()=>{
 const {tasks}=run("许晴负责提交海报\n林溪负责整理活动名单");
 assert.deepEqual(tasks.map(t=>t.id),["MT-010","MT-009"]);
 assert.equal(T.change(tasks[0],date),"本次新增");
});
test("上次未完成且本次未提及继续追踪",()=>{
 const t=run("许晴负责提交海报").tasks[1];
 assert.equal(T.change(t,date),"连续延期");assert.equal(T.days(t,date),6);
});
test("按任务号结案，沿用原负责人、任务和截止日",()=>{
 const {tasks:[t]}=run("MT-009 已完成");
 assert.equal(T.change(t,date),"已完成结案");assert.equal(t.task,old[0].task);
 assert.equal(t.owner,"林溪");assert.equal(t.finished,date);assert.equal(T.late(t,date),false);
});
test("相似任务只标记，点选合并沿用旧号",()=>{
 const {tasks}=run("林溪负责整理活动名单初稿");
 assert.equal(tasks.length,2);assert.equal(T.change(tasks[0],date),"疑似重复");
 T.merge(tasks,tasks[0]);assert.equal(tasks.length,1);assert.equal(tasks[0].id,"MT-009");
 assert.equal(tasks[0].task,"整理活动名单初稿");
});
test("分组按人统计逾期项数与最长延期",()=>{
 const groups=T.groups(run("林溪负责确认展板").tasks,date);
 assert.equal(groups.length,1);assert.equal(groups[0].late,1);assert.equal(groups[0].days,6);
});
test("JSON 恢复保留历史与筛选，拒绝重号",()=>{
 const a={date,version:2,history:[{date,tasks:old}],tasks:old,high:9,filter:"全部",grouped:true};
 assert.deepEqual(T.restore(JSON.stringify(a)),a);
 assert.throws(()=>T.restore(JSON.stringify({...a,tasks:old.concat(old)})));
});
test("已逾期后完成不能计入按期闭环",()=>{
 const m=T.stats({...run("MT-009 已完成"),date});
 assert.equal(m.on,0);assert.equal(m.rate,100);assert.equal(m.due,1);
});
test("界面无远程外链、演示标和无关备注",()=>{
 for(const f of ["index.html","style.css","app.js","ui.js","trend.js","tracking.js"]){
 const s=fs.readFileSync(path.join(__dirname,"..",f),"utf8").replaceAll("http://www.w3.org/2000/svg","");
 assert.doesNotMatch(s,/https?:\/\/|演示数据|内容由\s*AI\s*生成|请仔细甄别|@import\b/);
 }
});

test("趋势最新一期按期闭环率与首屏 KPI 相等，历史按当期截止日计算",()=>{
 const tasks=Array.from({length:16},(_,i)=>({
   status:i<11?"已完成":"待处理",finished:i<11?date:"",due:i<13?date:"2027-01-01"
 }));
 const current={date:"2026-12-29",tasks};
 const [empty,past,latest]=T.trendPoints([current,{date,tasks:[...tasks,{due:date,status:"待处理"}]},current],date);
 const kpi=T.stats(current,date);
 assert.equal(latest.rate,kpi.onTimeRate);
 assert.equal(latest.rate,85);
 assert.equal(kpi.rate,69);
 assert.equal(past.rate,79);
 assert.equal(empty.rate,null);
});
