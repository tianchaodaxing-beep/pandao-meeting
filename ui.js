(function (root) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const h = (tag, attrs = {}, children = []) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "text") node.textContent = v;
      else if (k === "raw") {
        if (v) node.setAttribute("data-user-content", "");
      } else if (k === "class") node.className = v;
      else if (k.startsWith("on") && typeof v === "function")
        node.addEventListener(k.slice(2), v);
      else if (v !== false && v !== null && v !== undefined)
        node.setAttribute(k, String(v));
    }
    for (const child of [].concat(children)) {
      if (child !== null && child !== undefined)
        node.append(
          child instanceof Node ? child : document.createTextNode(String(child)),
        );
    }
    if (!attrs.raw && root.PandaoLang) root.PandaoLang.apply(node);
    return node;
  };
  function clear(node) {
    node.replaceChildren();
    return node;
  }
  const symbols = {
    calc: "M5 3h14v18H5zM8 7h8M8 12h2m4 0h2M8 16h2m4 0h2",
    quote: "M5 4h14v12H10l-5 4z",
    meeting: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
    grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    download: "M12 3v12m-5-5 5 5 5-5M4 19h16",
    image: "M4 5h16v14H4zM4 15l5-5 5 5 3-3 3 3M9 9h.01",
    copy: "M8 8h12v13H8zM16 5V3H4v13h1",
    undo: "M9 5l-5 5 5 5M5 10h9a6 6 0 0 1 6 6v2",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    plus: "M5 12h14M12 5v14",
    close: "M6 6l12 12M6 18 18 6",
    check: "M4 12l5 5L20 6",
    file: "M5 3h10l4 4v14H5zM9 11h6M9 15h6",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6",
    upload: "M12 21V9m-5 5 5-5 5 5M4 5h16",
  };
  function icon(type) {
    const svg = document.createElementNS(NS, "svg");
    const line = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "ico");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.7");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    line.setAttribute("d", symbols[type] || symbols.grid);
    svg.append(line);
    return svg;
  }
  function brandMark(size) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 32 32");
    svg.setAttribute("width", String(size || 26));
    svg.setAttribute("height", String(size || 26));
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "mark");
    const dot = (cx, cy, r, fill) => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", String(cx));
      c.setAttribute("cy", String(cy));
      c.setAttribute("r", String(r));
      c.setAttribute("fill", fill);
      return c;
    };
    svg.append(
      dot(12.5, 14, 9.5, "#EF4444"),
      dot(20.5, 17.5, 11, "#FFFFFF"),
      dot(20.5, 17.5, 9.5, "#2563EB"),
    );
    return svg;
  }
  function button(label, fn, cls) {
    return h("button", {
      type: "button",
      class: "btn" + (cls ? " " + cls : ""),
      text: label,
      onclick: run(fn),
    });
  }
  function action(label, fn, style = "", glyph = "") {
    const el = button(label, fn, style);
    if (glyph) el.prepend(icon(glyph));
    return el;
  }
  function field(label, name, value = "", type = "text", options = null) {
    const input = options
      ? h(
          "select",
          { name, id: name },
          options.map((o) =>
            h("option", {
              value: typeof o === "string" ? o : o[0],
              text: typeof o === "string" ? o : o[1],
            }),
          ),
        )
      : h(type === "textarea" ? "textarea" : "input", {
          name,
          id: name,
          type: type === "textarea" ? null : type,
          value: type === "textarea" ? null : value,
          step: type === "number" ? "any" : null,
        });
    input.value = value;
    const wrap = h("label", { class: "field" }, [h("span", { text: label }), input]);
    return { wrap, input };
  }
  function fileInput(label, onRead, accept, glyph) {
    const input = h("input", { type: "file", accept });
    input.addEventListener(
      "change",
      run(async () => {
        const files = Array.from(input.files || []);
        if (!files.length) return;
        await onRead(files[0]);
        input.value = "";
      }),
    );
    return h("label", { class: "field filedrop" }, [
      glyph ? icon(glyph) : null,
      h("span", { text: label }),
      input,
    ]);
  }
  function notice(message, error = false) {
    const n = document.querySelector("#notice");
    if (!n) return;
    n.textContent = message;
    n.className = "notice show" + (error ? " error" : "");
    clearTimeout(n.timer);
    n.timer = setTimeout(() => (n.className = "notice"), 4500);
  }
  function run(fn) {
    return (...args) => {
      try {
        const n = document.querySelector("#notice");
        if (n) n.className = "notice";
        const r = fn(...args);
        if (r && typeof r.then === "function")
          r.catch((e) => notice(e.message, true));
      } catch (e) {
        notice(e.message, true);
      }
    };
  }
  function download(name, data, type = "text/plain;charset=utf-8") {
    const url = URL.createObjectURL(
      data instanceof Blob ? data : new Blob([data], { type }),
    );
    const a = h("a", { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function safeCell(value) {
    return typeof value === "string" && /^[\s]*[=+@-]/.test(value)
      ? "'" + value
      : value;
  }
  function exportRows(name, rows) {
    if (root.PandaoLang) {
      name = root.PandaoLang.t(name);
      rows = root.PandaoLang.headers(rows);
    }
    if (!rows.length) throw Error("没有可导出的结果");
    const safe = rows.map((r) =>
      Object.fromEntries(Object.entries(r).map(([k, v]) => [k, safeCell(v)])),
    );
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(safe), "结果");
    XLSX.writeFile(book, name.endsWith(".xlsx") ? name : name + ".xlsx");
  }
  function autoGrow(textarea) {
    const fit = () => {
      textarea.style.height = "auto";
      textarea.style.height = textarea.scrollHeight + "px";
    };
    textarea.addEventListener("input", fit);
    requestAnimationFrame(fit);
    return fit;
  }
  const TOOLS = [
    ["会议概览", "grid"], ["会议任务", "meeting"], ["按负责人", "calc"], ["会议纪要", "quote"]
  ];
  function languageSwitch() {
    const wrap = h("div", {
      class: "lang",
      role: "group",
      "aria-label": "语言",
      "data-no-i18n": "",
    });
    const zh = h("button", { type: "button", class: "lang-btn", text: "中文" });
    const en = h("button", { type: "button", class: "lang-btn", text: "English" });
    const paint = () => {
      const lang = root.PandaoLang ? root.PandaoLang.language : "zh";
      zh.setAttribute("aria-pressed", String(lang !== "en"));
      en.setAttribute("aria-pressed", String(lang === "en"));
    };
    zh.addEventListener("click", () => {
      root.PandaoLang.setLanguage("zh");
      paint();
    });
    en.addEventListener("click", () => {
      root.PandaoLang.setLanguage("en");
      paint();
    });
    paint();
    wrap.append(zh, en);
    return wrap;
  }
  function buildNav(meta) {
    const list = h("nav", { class: "nav-list", "aria-label": "导航" });
    TOOLS.forEach(([label, glyph], index) => {
      const current = index === meta.current;
      const children = [
        icon(glyph),
        h("span", { text: label }),
        current ? h("i", { class: "dot" }) : null,
      ];
      const item=h("button",{class:"nav-item"+(current?" current":""),type:"button"},children);
      list.append(item);
    });
    const suite=h("div",{class:"suite"});
    for(const [name,path] of [["利润测算","../pandao-profit/index.html"],["报价核对","../pandao-quote/index.html"],["全部工具 (12)","../index.html"]]){
      suite.append(h("a",{class:"nav-item",href:path,text:name}));
    }
    return h("aside", { class: "nav" }, [
      h("div", { class: "brand" }, [brandMark(26), h("b", { text: "PANDAO" })]),
      list,suite,
      h("div", { class: "nav-foot" }, [
        languageSwitch(),
        h("p", { class: "local" }, [icon("shield"), h("span", { text: "数据在本机处理" })]),
      ]),
    ]);
  }
  function mount(meta) {
    document.title = meta.title + " · PANDAO";
    document.body.className = meta.id;
    const capsules = h("div", {
      class: "capsules",
      role: "group",
      "aria-label": "会议模板",
    });
    const tools = h("div", { class: "tools" });
    const top = h("header", { class: "topbar" }, [
      h("div", { class: "title" }, [h("h1", { text: meta.title })]),
      capsules,
      tools,
    ]);
    const left = h("section", { class: "col col-left" });
    const right = h("section", { class: "col col-right" });
    const noticeBox = h("div", {
      id: "notice",
      role: "status",
      "aria-live": "polite",
      class: "notice",
    });
    const footer = h("footer", { class: "foot" }, [
      h("span", { class: "license" }, [
        "个人与非商用免费 · 商用授权联系 ",
        h("a", { href: "mailto:tianchaodaxing@gmail.com", text: "tianchaodaxing@gmail.com" }),
      ]),
      h("span", { class: "foot-local" }, [icon("shield"), h("span", { text: "数据在本机处理" })]),
    ]);
    document.body.append(
      h("div", { class: "app" }, [
        buildNav(meta),
        h("main", { class: "main" }, [
          top,
          h("div", { class: "content" }, [left, right]),
          footer,
          noticeBox,
        ]),
      ]),
    );
    return { capsules, tools, left, right };
  }
  function presets(host, names, read, write, restore) {
    let snapshot = null;
    const buttons = names.map((name, i) =>
      action(
        name,
        () => {
          snapshot = read();
          write(i);
          mark(i);
          undo.hidden = false;
        },
        "capsule",
      ),
    );
    function mark(i) {
      buttons.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    }
    const undo = action(
      "撤销",
      () => {
        restore(snapshot);
        mark(-1);
        undo.hidden = true;
      },
      "capsule undo",
      "undo",
    );
    undo.hidden = true;
    host.append(...buttons, undo);
    mark(0);
    return {
      clear() {
        mark(-1);
        undo.hidden = true;
      },
      mark,
    };
  }
  function ring(percent, label) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 120 120");
    svg.setAttribute("class", "ring");
    svg.setAttribute("role", "img");
    const value = percent === null ? 0 : Math.max(0, Math.min(100, percent));
    svg.setAttribute("aria-label", label + " " + (percent === null ? "—" : percent + "%"));
    const circle = (cls, dash) => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", "60");
      c.setAttribute("cy", "60");
      c.setAttribute("r", "48");
      c.setAttribute("class", cls);
      if (dash) c.setAttribute("stroke-dasharray", dash);
      return c;
    };
    const circumference = 2 * Math.PI * 48;
    svg.append(circle("ring-track"));
    if (value > 0)
      svg.append(
        circle("ring-value", (circumference * value) / 100 + " " + circumference),
      );
    const text = document.createElementNS(NS, "text");
    text.setAttribute("x", "60");
    text.setAttribute("y", "60");
    text.setAttribute("class", "ring-text");
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "central");
    text.textContent = percent === null ? "—" : percent + "%";
    svg.append(text);
    return svg;
  }
  function segments(parts) {
    const total = parts.reduce((s, p) => s + p.count, 0);
    const bar = h(
      "div",
      { class: "segbar" },
      parts
        .filter((p) => p.count > 0)
        .map((p) =>
          h("i", { class: p.tone, style: "flex-grow:" + p.count / (total || 1) }),
        ),
    );
    const legend = h(
      "div",
      { class: "legend" },
      parts.map((p) =>
        h("span", {}, [
          h("i", { class: p.tone }),
          h("span", { text: p.label }),
          h("b", {
            text: total ? Math.round((p.count / total) * 100) + "%" : "—",
          }),
        ]),
      ),
    );
    return h("div", { class: "segments" }, [bar, legend]);
  }

  const INK = "#0F172A",
    INK2 = "#475569",
    MUTED = "#94A3B8",
    LINE = "#E5E7EB",
    BG = "#F6F7F9",
    CARD = "#FFFFFF",
    BLUE = "#2563EB",
    RED = "#EF4444",
    EMERALD = "#2563eb",
    AMBER = "#F59E0B",
    CRIMSON = "#E11D48";
  const TONE = {
    amber: { ink: "#B45309", soft: "#FEF3C7", solid: AMBER },
    blue: { ink: "#1D4ED8", soft: "#DBEAFE", solid: BLUE },
    emerald: { ink: "#244fc3", soft: "#e8efff", solid: EMERALD },
    crimson: { ink: "#BE123C", soft: "#FFE4E6", solid: CRIMSON },
  };
  const FONT =
    '"Segoe UI","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const font = (weight, size) => `${weight} ${size}px ${FONT}`;
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function box(ctx, x, y, w, h, r) {
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = CARD;
    ctx.fill();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(Error("熊猫图片读取失败"));
      img.src = src;
    });
  }
  async function shareImage(model, pandaSrc, fileName) {
    const scale = model.scale || 2;
    const W = 720,
      pad = 36,
      inner = W - pad * 2;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const wrap = root.PandaoShare
      ? root.PandaoShare.wrapText
      : (t) => [String(t)];
    const rowTextWidth = inner - 24 - 24 - 46;
    ctx.font = font(500, 15);
    const lines = model.rows.map((r) =>
      wrap(r.task, (t) => ctx.measureText(t).width, rowTextWidth),
    );
    const rowHeights = lines.map((l) => 62 + l.length * 22);
    let y = pad;
    const brandY = y + 14;
    y += 44;
    const titleY = y + 14;
    y += 36;
    const subY = y + 12;
    y += 24 + 18;
    const statsY = y;
    y += 84 + 14;
    const progY = y;
    y += 140 + 14;
    const rowsY = y;
    rowHeights.forEach((hgt) => (y += hgt + 10));
    y += 8;
    const footY = y + 12;
    const H = Math.round(y + 40 + pad);
    canvas.width = W * scale;
    canvas.height = H * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "middle";

    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(pad + 9, brandY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = BG;
    ctx.beginPath();
    ctx.arc(pad + 20, brandY + 3, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = BLUE;
    ctx.beginPath();
    ctx.arc(pad + 20, brandY + 3, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = font(700, 15);
    ctx.fillText(model.brand, pad + 36, brandY);

    const panda = pandaSrc ? await loadImage(pandaSrc).catch(() => null) : null;
    if (panda) {
      const pw = 118,
        ph = Math.round((pw * panda.height) / panda.width);
      ctx.save();
      ctx.shadowColor = "rgba(15,23,42,.20)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(panda, W - pad - pw, pad - 6, pw, ph);
      ctx.restore();
    }

    ctx.fillStyle = INK;
    ctx.font = font(700, 26);
    ctx.fillText(model.title, pad, titleY);
    ctx.fillStyle = INK2;
    ctx.font = font(400, 14);
    ctx.fillText(model.subtitle, pad, subY);

    const statW = (inner - 36) / 4;
    model.stats.forEach((s, i) => {
      const x = pad + i * (statW + 12);
      box(ctx, x, statsY, statW, 84, 14);
      ctx.fillStyle = MUTED;
      ctx.font = font(500, 12);
      ctx.fillText(s.label, x + 16, statsY + 26);
      ctx.fillStyle = INK;
      ctx.font = font(700, 26);
      const valueWidth = ctx.measureText(s.value).width;
      ctx.fillText(s.value, x + 16, statsY + 56);
      if (s.unit) {
        ctx.fillStyle = MUTED;
        ctx.font = font(500, 12);
        ctx.fillText(s.unit, x + 16 + valueWidth + 6, statsY + 60);
      }
    });

    box(ctx, pad, progY, inner, 140, 14);
    const cx = pad + 70,
      cy = progY + 70,
      radius = 42;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#EEF1F5";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    if (model.ring.percent) {
      ctx.strokeStyle = BLUE;
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        radius,
        -Math.PI / 2,
        -Math.PI / 2 + (Math.PI * 2 * model.ring.percent) / 100,
      );
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.font = font(700, 20);
    const pctText =
      model.ring.percent === null ? "—" : model.ring.percent + "%";
    ctx.fillText(
      pctText,
      cx - ctx.measureText(pctText).width / 2,
      cy,
    );
    const sx = pad + 140,
      sw = inner - 140 - 24;
    ctx.fillStyle = INK;
    ctx.font = font(600, 14);
    ctx.fillText(model.progressLabel, sx, progY + 34);
    const barY = progY + 62;
    rr(ctx, sx, barY, sw, 12, 6);
    ctx.fillStyle = "#EEF1F5";
    ctx.fill();
    let cursor = sx;
    model.segments.forEach((seg) => {
      if (!seg.count) return;
      const w = sw * seg.share;
      ctx.save();
      rr(ctx, cursor, barY, Math.max(w, 2), 12, 6);
      ctx.fillStyle = TONE[seg.tone].solid;
      ctx.fill();
      ctx.restore();
      cursor += w;
    });
    let lx = sx;
    model.segments.forEach((seg) => {
      ctx.fillStyle = TONE[seg.tone].solid;
      ctx.beginPath();
      ctx.arc(lx + 5, progY + 100, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK2;
      ctx.font = font(500, 12);
      const label = seg.label + " " + seg.count;
      ctx.fillText(label, lx + 16, progY + 100);
      lx += 16 + ctx.measureText(label).width + 22;
    });

    let ry = rowsY;
    model.rows.forEach((row, i) => {
      const hgt = rowHeights[i];
      box(ctx, pad, ry, inner, hgt, 14);
      const tone = row.overdue
        ? TONE.crimson
        : row.status === "已完成"
          ? TONE.emerald
          : row.status === "进行中"
            ? TONE.blue
            : TONE.amber;
      ctx.fillStyle = tone.soft;
      ctx.beginPath();
      ctx.arc(pad + 30, ry + 30, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tone.ink;
      ctx.font = font(700, 12);
      const idx = String(row.index).padStart(2, "0");
      ctx.fillText(idx, pad + 30 - ctx.measureText(idx).width / 2, ry + 30);
      ctx.fillStyle = INK;
      ctx.font = font(500, 15);
      lines[i].forEach((line, n) =>
        ctx.fillText(line, pad + 56, ry + 30 + n * 22),
      );
      const metaY = ry + hgt - 24;
      ctx.font = font(500, 12);
      let mx = pad + 56;
      const meta = (label, value, color) => {
        ctx.fillStyle = MUTED;
        ctx.fillText(label, mx, metaY);
        mx += ctx.measureText(label).width + 6;
        ctx.fillStyle = color || INK2;
        ctx.fillText(value, mx, metaY);
        mx += ctx.measureText(value).width + 18;
      };
      meta(row.ownerLabel, row.owner);
      meta(row.dueLabel, row.due, row.overdue ? CRIMSON : INK2);
      const chipText = row.overdue ? row.overdueLabel : row.statusLabel;
      const chipW = ctx.measureText(chipText).width + 18;
      rr(ctx, mx, metaY - 11, chipW, 22, 11);
      ctx.fillStyle = tone.soft;
      ctx.fill();
      ctx.fillStyle = tone.ink;
      ctx.fillText(chipText, mx + 9, metaY);
      ry += hgt + 10;
    });

    ctx.fillStyle = MUTED;
    ctx.font = font(400, 11);
    ctx.fillText(model.footer.license, pad, footY);
    const localWidth = ctx.measureText(model.footer.local).width;
    ctx.fillText(model.footer.local, W - pad - localWidth, footY);

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!blob) throw Error("图片生成失败");
    download(fileName, blob, "image/png");
    return { width: canvas.width, height: canvas.height, bytes: blob.size };
  }

  root.Pandao = {
    h,
    clear,
    icon,
    brandMark,
    button,
    action,
    field,
    fileInput,
    notice,
    run,
    download,
    safeCell,
    exportRows,
    autoGrow,
    mount,
    presets,
    ring,
    segments,
    shareImage,
    TOOLS,
  };
})(globalThis);
