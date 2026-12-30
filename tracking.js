const Tracking = (() => {
  const done = t => t.status === "已完成";
  const late = (t,d) => !done(t) && !!t.due && t.due < d;
  const days = (t,d) => !done(t) && t.origin ? Math.max(0,(Date.parse(d)-Date.parse(t.origin))/86400000) : 0;
  const shift = (d,n) => new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
  const code = n => "MT-"+String(n).padStart(3,"0");
  const valid = d => typeof d==="string" && /^\d{4}-\d\d-\d\d$/.test(d) && isFinite(Date.parse(d)) && shift(d,0)===d;
  const key = s => s.normalize("NFKC").toLowerCase().replace(/[\s\p{P}]/gu,"");
  function parse(B,text,date){
    if(!text.trim()) throw Error("请填写会议内容");
    return text.split(/[\n;；]/).map(s=>s.trim()).filter(Boolean).flatMap(source=>{
      const id=source.match(/\bMT-\d{3,12}\b/i)?.[0].toUpperCase();
      const closed=/已完成|已结案|已办结/.test(source);
      const line=source.replace(/\bMT-\d+\b/i,"").replace(/已完成|已结案|已办结/g,"").replace(/^[\s：:，,]+|[\s，,。]+$/g,"").trim();
      const r=B.tasks(line||"待办",date)[0] || {task:line,owner:"",due:B.dateIn(line,date)};
      const task=line?B.cleanTask(r).task:"";
      if(!task&&!id) return [];
      return [{...r,task,id,source,status:closed?"已完成":source.includes("进行中")?"进行中":"待处理"}];
    });
  }
  function similar(a,b){
    if(!a||!b)return false;
    if(a===b)return true;
    const pairs=s=>new Set(Array.from(s.slice(1),(_,i)=>s.slice(i,i+2)));
    const x=pairs(a),y=pairs(b);
    return [...x].filter(v=>y.has(v)).length*2/(x.size+y.size)>=.62;
  }
  function compare(old,input,date,high=0){
    const pool=[...old], tasks=[];
    for(const t of [...old,...input]) if(t.id)high=Math.max(high,Number(t.id.slice(3)));
    for(const r of input){
      const matches=pool.filter(t=>r.id?t.id===r.id:key(t.task)===key(r.task)&&(!r.owner||r.owner===t.owner));
      const prev=matches.length===1?matches[0]:null;
      if(prev)pool.splice(pool.indexOf(prev),1);
      const repeat=tasks.find(t=>r.id&&t.id===r.id);
      const near=prev?null:repeat||[...old,...tasks].find(t=>similar(key(r.task),key(t.task)));
      if(!r.task&&!prev&&!near)throw Error("未找到任务 "+r.id);
      const t={...prev,...r,id:prev?.id||(!repeat&&r.id)||code(++high),
        task:r.task||prev?.task||near?.task,owner:r.owner||prev?.owner||"",due:r.due||prev?.due||"",
        created:prev?.created||date,origin:prev?.origin||prev?.due||r.due||"",
        prior:!!prev,previousDue:prev?.due||"",dup:near?.id||"",
        finished:done(r)?prev?.finished||date:""};
      tasks.push(t);
    }
    for(const t of pool)if(!done(t)||tasks.some(r=>r.dup===t.id))
      tasks.push({...t,prior:true,previousDue:t.due,origin:t.origin||t.due,dup:""});
    return {tasks,high};
  }
  function change(t,d){
    if(t.dup)return "疑似重复";
    if(done(t))return "已完成结案";
    if(t.prior&&(days(t,d)>0||(t.previousDue&&t.due>t.previousDue)))return "连续延期";
    return t.prior?"继续跟进":"本次新增";
  }
  function merge(tasks,t){
    const p=tasks.find(x=>x.id===t.dup);
    if(!p)throw Error("原任务已移除");
    Object.assign(p,{task:t.task,source:[p.source,t.source].filter(Boolean).join("\n"),owner:t.owner||p.owner,due:t.due||p.due,status:t.status,finished:t.finished||""});
    tasks.splice(tasks.indexOf(t),1);
    for(const r of tasks)if(r.dup===t.id)r.dup=p.id;
  }
  function groups(tasks,d){
    const map=new Map();
    for(const t of tasks){
      const name=t.owner.trim()||"待认领";
      if(!map.has(name))map.set(name,{name,rows:[],late:0,days:0});
      const g=map.get(name);
      g.rows.push(t);g.late+=Number(late(t,d));
      if(t.prior)g.days=Math.max(g.days,days(t,d));
    }
    return [...map.values()];
  }
  function stats({tasks,date},d=date){
    const monday=shift(d,-((new Date(d).getUTCDay()+6)%7));
    const count=f=>tasks.filter(f).length;
    const due=count(t=>t.due&&t.due<=d);
    const on=count(t=>t.due&&t.due<=d&&done(t)&&t.finished&&t.finished<=t.due);
    return {date,total:tasks.length,done:count(done),rate:Math.round(100*count(done)/(tasks.length||1)),
      on,due,onTimeRate:due?Math.round(100*on/due):null,late:count(t=>late(t,d)),delayed:count(t=>change(t,d)==="连续延期"),
      added:count(t=>!t.prior),week:count(t=>!done(t)&&t.created>=monday&&t.created<=d)};
  }
  function trendPoints(frames,today){
    return frames.map((frame,i)=>{
      const m=stats(frame,i===frames.length-1?today:frame.date);
      return {...m,rate:m.onTimeRate};
    });
  }
  function restore(s){
    const a=JSON.parse(s);
    function check(f){
      const ids=new Set();
      if(!valid(f.date)||!Array.isArray(f.tasks))return false;
      for(const t of f.tasks){
        if(!/^MT-\d{3,12}$/.test(t.id)||ids.has(t.id)||typeof t.task!=="string"||typeof t.owner!=="string"||
          !["待处理","进行中","已完成"].includes(t.status)||[t.due,t.origin,t.finished,t.created,t.previousDue].some(v=>v&&!valid(v)))return false;
        ids.add(t.id);
      }
      return f.tasks.every(t=>!t.dup||(ids.has(t.dup)&&t.dup!==t.id));
    }
    if(a.version!==2||!check(a)||!Array.isArray(a.history)||!a.history.every(check)||(a.previous&&!check(a.previous))||(a.period!=null&&(!Number.isInteger(a.period)||a.period< -1||a.period>=a.history.length))||!Number.isSafeInteger(a.high)||a.tasks.some(t=>Number(t.id.slice(3))>a.high))throw Error("清单格式、日期或任务编号有误");
    return a;
  }
  return {done,late,days,shift,code,parse,compare,merge,change,groups,stats,trendPoints,restore};
})();
if(typeof module!=="undefined")module.exports=Tracking;
