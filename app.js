(() => {
  "use strict";
  const U = Pandao,
    B = Business,
    S = PandaoShare,
    { h, action, field } = U;
  const app = U.mount({ id: "meeting", title: "会议执行看板", current: 0 });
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
          "重置模板",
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

  const T=Tracking, div=(cls,...kids)=>h("div",{class:cls},kids), label=(text,tag="span")=>h(tag,{text,raw:true});
  const panda=h("img",{class:"panda",alt:"",src:pandaSrc});
  const kpis=div("kpis"),plot=div("plot"),summary=div("card brief"),filters=div("filters");
  const chart=div("card chart",div("line",label("会议执行趋势","h2"),div("legend",label("按期闭环率 %"),label("逾期未完 · 项"))),plot);
  const sheet=h("dialog",{class:"editor"}), paper=h("section",{class:"paper"});
  const close=()=>sheet.close();
  const priorInfo=div("prior-info");
  app.left.prepend(priorInfo);
  sheet.addEventListener("beforetoggle",e=>{
    if(e.newState==="open")priorInfo.textContent=previous?"上次会议 "+previous.date+" · "+previous.tasks.length+" 项":"";
  });
  sheet.append(div("line",app.capsules,action("关闭",close)),app.left);
  document.body.append(sheet,paper);
  app.right.append(kpis,div("overview",chart,summary));
  let sample=true,history=[],high=0,previous=null,filter="全部",period=-1,grouped=false;
  const open=()=>sheet.showModal();
  const jump=()=>list.scrollIntoView({block:"start"});
  const group=()=>{grouped=!grouped;draw()};
  const groupBtn=action("按负责人",group);
  const nav=document.querySelectorAll(".nav-item");
  [()=>window.scrollTo(0,0),jump,()=>{grouped=true;draw();jump()},open].forEach((fn,i)=>nav[i].onclick=fn);
  const output=div("exports");
  const restoreFile=U.fileInput("恢复 JSON",async f=>restore(T.restore(await f.text())),".json","upload");
  const compareFile=U.fileInput("导入上次清单",importList,".xlsx,.csv,.json","upload");
  const edit=action("录入纪要",open,"primary","plus");
  document.querySelector(".topbar").append(compareFile,edit);
  const saved=()=>({version:2,date:base,tasks,history,high,previous,sample,text:text.input.value,inputDate:date.input.value,pending,filter,period,grouped});
  function restore(a){
    sample=!!a.sample;demo=sample;tasks=a.tasks;history=a.history;high=a.high;base=a.date;previous=a.previous;
    text.input.value=a.text;date.input.value=a.inputDate;iso.textContent=a.inputDate;
    pending=a.pending;filter=a.filter;period=a.period;grouped=a.grouped;
    reset.clear();draw();
  }
  async function importList(f){
    if(f.size>16*1024*1024)throw Error("清单文件过大");
    let a;
    if(/\.json$/i.test(f.name))a=T.restore(await f.text());
    else{
      const book=XLSX.read(await f.arrayBuffer(),{type:"array",raw:true,codepage:65001});
      const data=XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{defval:"",raw:false});
      if(!data.length)throw Error("清单为空");
      const rows=data.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[PandaoLang.canonicalHeader(k),String(v).replace(/^'(?=\s*[=+@-])/,"")])));
      const items=rows.map((r,i)=>({id:r.任务编号||T.code(i+1),owner:r.负责人||"",task:r.任务,due:r.截止日期||"",created:r.创建日期||r.会议日期,origin:r.首次截止||r.截止日期,source:r.来源原文,status:({"Done":"已完成","To do":"待处理","In progress":"进行中"})[r.状态]||r.状态,finished:r.完成日期,prior:r.上期任务==="是",previousDue:r.上期截止,dup:r.待合并}));
      a=T.restore(JSON.stringify({version:2,date:rows[0].会议日期,tasks:items,history:[],high:Math.max(+rows[0].序号上限||0,...items.map(t=>Number(t.id.slice(3))))}));
    }
    if(!sample&&text.input.value.trim())T.compare(a.tasks,T.parse(B,text.input.value,date.input.value),date.input.value,a.high);
    previous={date:a.date,tasks:a.tasks};history=[...a.history,{date:a.date,tasks:a.tasks}].slice(-5);high=a.high;
    if(sample||!text.input.value.trim()){text.input.value="";date.input.value=today;iso.textContent=today;dirty();open()}
    else {extract(false,true);jump()}
  }
  output.append(action("导出 CSV",()=>{
    validate();const safe=rows().map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==="string"&&/^\s*[=+@-]/.test(v)?"'"+v:v])));
    U.download("会议任务.csv","\ufeff"+XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(safe)),"text/csv;charset=utf-8");
  }),action("保存 JSON",()=>U.download("会议存档.json",JSON.stringify(saved()),"application/json")),restoreFile,action("打印 A4",()=>{validate();window.print()}));
  const rowsBox = h("div", { class: "rows" });
  const hint = h("p", { class: "hint", text: "修改后请重新整理", hidden: true });
  const exportText = action("导出文字清单", downloadText, "quiet", "file");
  const addButton = action("添加任务", addTask, "quiet", "plus");
  const list = h("section", { class: "card card-list" }, [
    h("header", { class: "card-head" }, [
      h("h2", { text: "任务清单" }),
      h("div", { class: "head-actions" }, [groupBtn, addButton]),
    ]),
    hint,
    filters,rowsBox,output,
  ]);
  app.right.append(list);

  output.append(exportText,
    action(
      "导出表格",
      () => {
        validate();
        U.exportRows("会议任务.xlsx", rows());
      },
      "",
      "download",
    ),

    action("保存图片", saveImage, "primary", "image"),
  );

  app.tools.append(action("复制群接龙",copy,"","copy"));
  const reset = U.presets(
    app.capsules,
    B.meetings.map((x) => x[0]),
    saved, load, restore,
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
  function extract(isDemo,importing=false) {
    const day = date.input.value;
    if (!day) throw Error("请选择会议日期");
    if(isDemo)previous=null;
    if((sample||isDemo)&&!previous){history=[];high=0}
    const input=T.parse(B,text.input.value,day);
    if(!sample&&!isDemo&&!importing) for(const r of input){
      const same=tasks.filter(t=>t.source===r.source);
      if(!r.id&&same.length===1)r.id=same[0].id;
    }
    const result=T.compare(previous?.tasks||[],input,day,high);sample=isDemo;
    tasks=result.tasks; high=result.high; filter="全部";period=-1;
    close();
    base = day;
    pending = false;
    iso.textContent = day;
    setDemo(isDemo);
    draw();
    return tasks.length;
  }
  function seed(){
    const names=["确认展厅平面图","整理志愿者排班表","提交导览手册初稿","检查入口指示牌","核对活动报名名单","更新场地使用说明","确认讲解时间","完成海报校对","整理展品标签","确认物料清单","检查音响设备","提交现场照片","整理参观反馈","更新预约表","确认开放时间","安排场地清洁"];
    const frames=[7,10,8,11,9,11].map((n,k)=>{
      const date=T.shift(today,7*(k-5)),over=[5,3,6,2,4,2][k];
      const tasks=names.map((task,i)=>{
        const closed=i>=16-n, prior=i<over||closed, due=T.shift(date,i<over?-i-2:closed?-1:2);
        return {task,id:T.code(i+1),owner:["林溪","周远","许晴","陈越"][i%4],status:closed?"已完成":i<over?"进行中":"待处理",due,origin:due,prior,created:prior?T.shift(date,-7):date,finished:closed?due:"",source:task};
      });
      return {date,tasks};
    });
    tasks=frames.pop().tasks;history=frames;high=tasks.length;
    date.input.value=today;text.input.value="";
    draw();
  }
  function chain(){
    return "会议行动清单 · "+base+"\n\n"+T.groups(tasks,today).map(g=>
      g.name+"（逾期 "+g.late+" 项，最长延期 "+g.days+" 天）\n"+g.rows.map(t=>
        (T.done(t)?"☑ ":"□ ")+t.id+" "+t.task+" · "+(t.due||"待定")+" · "+t.status+(T.late(t,today)?" · 已逾期":"")).join("\n")).join("\n\n");
  }
  const frames=()=>[...history,{date:base,tasks}];
  function renderTrend(){
    trend(plot,T.trendPoints(frames(),today),i=>{
      period=i===history.length?-1:i;filter="全部";draw();jump();
    },period<0?history.length:period);
  }
  function update(){
    const m=T.stats({tasks,date:base},today);
    U.clear(kpis);
    const cards=[
      ["按期闭环率",m.onTimeRate==null?"—":m.onTimeRate+"%","按期完成 "+m.on+" / 到期 "+m.due,"已完成结案"],
      ["当前逾期未完",m.late,"共 "+(tasks.length-m.done)+" 项未完成","逾期未完"],
      ["连续延期旧欠",m.delayed,"最长延期 "+Math.max(0,...T.groups(tasks,today).map(g=>g.days))+" 天","连续延期"],
      ["本周新增待办",m.week,"本次新增 "+m.added+" 项","本周待办"]
    ];
    cards.forEach(([title,value,note,f],i)=>{
      const b=h("button",{class:"card metric",onclick:()=>{period=-1;filter=f;draw();jump()}},[label(title),label(value,"strong"),label(note,"small")]);
      const icon=U.icon(["meeting","shield","undo","plus"][i]);b.append(icon);kpis.append(b);
    });
    renderTrend();
    U.clear(summary).append(label("本次会议","h2"),label(base),panda,label("总体完成进度"),label(m.rate+"%","strong"),label("已完成 "+m.done+" / "+tasks.length+" 项"),h("progress",{max:100,value:m.rate}),action("查看未完成",()=>{period=-1;filter="未完成";draw();jump()},"quiet"));
    const past=period>=0, data=past?history[period]:{date:today,tasks};
    groupBtn.lastChild.textContent=grouped?"按任务":"按负责人";
    U.clear(filters);
    if(past)filters.append(action(data.date+"  ×",()=>{period=-1;filter="全部";draw()},"primary"));
    const match=(t,f)=>f==="全部"||T.change(t,data.date)===f||(f==="逾期未完"&&T.late(t,data.date))||(f==="未完成"&&!T.done(t))||(f==="本周待办"&&T.stats({tasks:[t],date:data.date}).week);
    const types=["全部","本次新增","连续延期","已完成结案","疑似重复","逾期未完"];
    if(!types.includes(filter))types.push(filter);
    for(const f of types)filters.append(action(f+"  "+data.tasks.filter(t=>match(t,f)).length,()=>{filter=f;draw()},f===filter?"chosen":""));
    const visible=data.tasks.filter(t=>match(t,filter));
    if(!visible.length&&tasks.length)rowsBox.append(label("没有符合条件的任务"));
    const row=t=>past?div("past",label(t.id),label(t.task),label(t.owner),label(t.due),label(t.status)):taskRow(t,tasks.indexOf(t));
    if(grouped)for(const g of T.groups(visible,data.date)){
      rowsBox.append(label(g.name+"　逾期 "+g.late+" 项 · 最长连续延期 "+g.days+" 天","h3"),...g.rows.map(row));
    }else rowsBox.append(...visible.map(row));
    U.clear(paper).append(label("PANDAO   /   会议纪要","h1"),label(base+"　共 "+tasks.length+" 项　已完成 "+m.done+" 项　逾期 "+m.late+" 项","p"));
    for(const g of T.groups(tasks,today)){
      paper.append(label(g.name+"　·　逾期 "+g.late+" 项　最长延期 "+g.days+" 天","h3"));
      for(const t of g.rows)paper.append(div("printrow",label(t.id),label(t.task),label(t.due||"待定"),label(T.late(t,today)?"已逾期":t.status)));
    }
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
        tasks.splice(i, 1);tasks.forEach(r=>{if(r.dup===t.id)r.dup=""});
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
      t.finished=T.done(t)?t.finished||today:"";
      draw();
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
      t.due = due.value;if(!t.prior)t.origin=t.due;
      t.finished=T.done(t)?t.finished||today:"";
      draw();
      markEdited();
    });
    status.addEventListener("change", () => {
      t.status = status.value;
      t.finished=T.done(t)?t.finished||today:"";
      draw();
      markEdited();
    });
    wording.addEventListener("input", () => {
      t.deadlineText = wording.value;
      markEdited();
    });
    task.onchange=()=>draw();owner.onchange=()=>draw();U.autoGrow(task);
    refresh();
    box.append(
      h("div", { class: "row-lead" }, [
        check,
        h("span", { class: "idx", text: t.id }),
      ]),
      h("div", { class: "row-main" }, [
        task,
        h("div", { class: "row-meta" }, [
          h("label", { class: "mini" }, [h("span", { text: "负责人" }), owner]),
          h("label", { class: "mini" }, [h("span", { text: "截止日期" }), due]),
          h("label", { class: "mini" }, [h("span", { text: "状态" }), status]),
        ]),
        h("details", { class: "src" }, [
          h("summary", { text: "查看原文" }),
          source,
          h("label", { class: "mini" }, [h("span", { text: "日期原文" }), wording]),
        ]),
      ]),
      div("badge",overdueChip,label(T.change(t,today)),t.dup?action("合并至 "+t.dup,()=>{T.merge(tasks,t);draw()},"quiet"):null,t.dup?action("保留两条",()=>{t.dup="";draw()},"quiet"):null),
      remove,
    );
    return box;
  }
  function draw(focus) {
    U.clear(rowsBox);
    setTools(pending);
    hint.hidden = !pending;
    if (!tasks.length)
      rowsBox.append(
        h("p", { class: "empty", text: "没有识别到行动项。可以手动添加任务。" }),
      );
    update();
    if (focus) {
      const el = rowsBox.querySelector(".row:last-child .task");
      if (el) el.focus();
    }
  }
  function addTask() {
    if(sample){tasks=[];history=[];high=0;sample=false}
    period=-1;filter="全部";grouped=false;tasks.push({id:T.code(++high),created:base,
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
      会议日期:base,任务编号:t.id,创建日期:t.created,首次截止:t.origin,完成日期:t.finished,上期任务:t.prior?"是":"否",上期截止:t.previousDue,待合并:t.dup,序号上限:high,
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
    const value = PandaoLang.language==="en"?B.group(tasks, base,true):chain();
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

  document.querySelector(".title").append(panda.cloneNode());
  seed();
  window.addEventListener("beforeprint",()=>draw());
  window.addEventListener("resize",()=>renderTrend());
})();