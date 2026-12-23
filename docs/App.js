const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const svg = (tag, a = {}, text) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in a) e.setAttribute(k, a[k]); if (text !== undefined) e.textContent = text; return e; };
const CHOC = "#3b2415", MATCHA = "#d0dfb9", WIN = "#b8326d", GLOW = "#ff9cc4", LEAF = "#6c7d52";

/* First screen: one switch from the old banner to the new one, then it's yours */
{
  const top = $("#top"), buttons = $$("#sides button"), theme = $("meta[name=theme-color]");
  const show = side => {
    top.dataset.side = side; top.classList.remove("cut");
    buttons.forEach(b => b.setAttribute("aria-pressed", b.dataset.side === side));
    theme.content = side === "old" ? MATCHA : CHOC;
    $("#was").setAttribute("aria-hidden", side === "new"); $("#now").setAttribute("aria-hidden", side === "old");
  };
  let timer = [];
  buttons.forEach(b => b.onclick = () => { timer.forEach(clearTimeout); show(b.dataset.side); });
  show("old");
  if (!calm) timer = [setTimeout(() => top.classList.add("cut"), 2200), setTimeout(() => show("new"), 3000)];
}

/* The wall */
{
  const stage = $("#stage"), told = $("#told"), says = $$(".say"), wall = $("#wall");
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const tiles = DATA.tests.map((t, i) => ({ t, i, el: stage.appendChild(document.createElement("i")), large: t[2] % 2 === 0, win: t[7], strong: t[7] && t[7][4] }));
  const weeks = 24, columns = Array.from({ length: weeks }, () => []);
  tiles.forEach(x => columns[x.t[1]].push(x));
  const tallest = Math.max(...columns.map(c => c.reduce((s, x) => s + (x.large ? 2 : 1), 0)));
  const winners = tiles.filter(x => x.win), ranked = winners.slice().sort((a, b) => b.strong - a.strong || a.i - b.i);
  const brace = stage.appendChild(Object.assign(document.createElement("div"), { id: "brace", innerHTML: "<b>about this many from luck alone</b>" }));
  const months = [[0, "Jul"], [2, "Aug"], [7, "Sep"], [11, "Oct"], [15, "Nov"], [20, "Dec"]].map(([w, name]) => Object.assign(stage.appendChild(document.createElement("span")), { textContent: name, week: w }));
  const odd = tiles.find(x => x.t[0] === "10-09" && x.t[2] === 0 && x.win), note = Object.assign(stage.appendChild(document.createElement("em")), { textContent: "This one spelled out an apostrophe" });
  let step = -1, at = null;
  const lay = () => {
    const W = stage.clientWidth, H = stage.clientHeight - 24, cw = W / weeks, gap = cw > 24 ? 3 : 2, row = step >= 2;
    const strip = row ? Math.min(H * .34, 104) : 0, unit = (H - strip) / tallest, slot = W / winners.length;
    columns.forEach((col, w) => {
      let y = H;
      col.forEach(x => {
        const h = unit * (x.large ? 2 : 1); y -= h;
        x.box = [w * cw, y, cw - gap, Math.max(2, h - Math.min(gap, h * .3))];
      });
    });
    if (row) (step === 3 ? ranked : winners).forEach((x, k) => x.box = [k * slot, 0, slot - gap, Math.min(46, strip * .5) * (x.large ? 1 : .62)]);
    tiles.forEach(x => {
      const [l, t, w, h] = x.box, s = x.el.style;
      s.transform = `translate(${l}px,${t}px)`; s.width = w + "px"; s.height = h + "px";
      x.el.className = (x.win && step >= 1 ? "win" : "") + (step >= 1 && !x.win ? " dim" : "") + (step === 3 && x.win && !x.strong ? " hollow" : "") + (at === x ? " at" : "");
    });
    brace.className = step === 2 ? "on" : ""; brace.style.width = slot * 7 - gap + "px"; brace.style.transform = `translateY(${Math.min(46, strip * .5) + 8}px)`;
    const top = Math.min(...columns[odd.t[1]].map(x => x.win ? x.box[1] : x.box[1]));
    note.className = step === 1 ? "on" : ""; note.style.left = odd.box[0] + odd.box[2] / 2 + "px"; if (!row) { const y = Math.max(0, top - note.offsetHeight - 26); note.style.top = y + "px"; note.style.setProperty("--drop", Math.max(8, odd.box[1] - y - note.offsetHeight - 6) + "px"); }
    months.forEach(m => m.style.left = m.week * cw + "px");
  };
  const say = x => {
    at = x; lay();
    const [day, , b, kind, what, was, now, win] = x.t, [m, d] = day.split("-").map(Number);
    told.textContent = `${d} ${MONTHS[m - 1]}, ${DATA.banners[b].toLowerCase()} banner. `;
    told.append(what ? what + ". " : was && now ? `\u0022${was}\u0022 became \u0022${now}\u0022 ` : now ? `Added \u0022${now}\u0022 ` : `Took out or rewrote \u0022${was}\u0022 `);
    if (win) { const s = document.createElement("strong"); s.textContent = `${win[1]} up ${win[0]}%.`; told.append(s); }
  };
  const nearest = e => {
    const r = stage.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; let best = null, d = 900;
    tiles.forEach(x => { const [l, t, w, h] = x.box, dx = Math.max(l - px, 0, px - l - w), dy = Math.max(t - py, 0, py - t - h), q = dx * dx + dy * dy; if (q < d) { d = q; best = x; } });
    return best;
  };
  stage.addEventListener("click", e => { const x = nearest(e); if (x) say(x); });
  stage.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { const x = nearest(e); if (x && x !== at) say(x); } });
  stage.addEventListener("keydown", e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!k) return; e.preventDefault(); const list = step >= 1 ? tiles.filter(x => x.win) : tiles, n = at ? list.indexOf(at) : -1; say(list[(n + k + list.length) % list.length]); });
  const go = n => { if (n === step) return; step = n; says.forEach((s, i) => s.classList.toggle("on", i === n)); lay(); };
  const scroll = () => { const r = wall.getBoundingClientRect(), p = -r.top / (r.height - innerHeight); go(Math.max(0, Math.min(3, Math.floor(p * 4)))); };
  addEventListener("scroll", scroll, { passive: true }); new ResizeObserver(lay).observe(stage); scroll();
}

/* Fewer gifts, bigger gifts */
{
  const g = $("#area"), x0 = 10, y0 = 440, w = 440, h = 272;
  const rect = (gifts, size, a) => svg("rect", { x: x0, y: y0 - h * size, width: w * gifts, height: h * size, ...a });
  g.append(rect(.86, 1.382, { fill: "#f29bbd" }), rect(1, 1, { fill: MATCHA }), rect(.86, 1, { fill: "#d9a9ad" }));
  const label = (x, y, t, a = {}) => g.append(svg("text", { x, y, fill: CHOC, "font-size": 21, ...a }, t));
  label(x0 + 16, y0 - h * 1.382 + 38, "New: 38% more in each gift", { "font-weight": 800 });
  label(x0 + 16, y0 - 22, "Money from both banners");
  const mid = x0 + w * .93;
  g.append(svg("text", { x: 0, y: 0, fill: CHOC, "font-size": 19, "font-weight": 800, transform: `translate(${mid + 7} ${y0 - 16}) rotate(-90)` }, "Old: 14 more gifts"));
}

/* Five Decembers */
{
  const g = $("#slope"), xa = 92, xb = 368, H = 520;
  const draw = d => {
    const rows = DATA.gifts[d], lo = d === "Mobile" ? 9.5 : 13, hi = d === "Mobile" ? 18.5 : 23.5, y = v => H - 60 - (v - lo) / (hi - lo) * (H - 110);
    g.replaceChildren(); g.setAttribute("aria-label", rows.map(r => `${r[0]}: $${r[1].toFixed(2)} in autumn, $${r[2].toFixed(2)} in December`).join(". "));
    g.append(svg("text", { x: xa, y: H - 14, fill: MATCHA, "font-size": 21, "text-anchor": "middle" }, "July to Nov"), svg("text", { x: xb, y: H - 14, fill: MATCHA, "font-size": 21, "text-anchor": "middle" }, "December"));
    const spread = (list, k) => { const s = list.map(r => ({ r, y: y(r[k]) })).sort((a, b) => a.y - b.y); for (let n = 0; n < 40; n++) s.forEach((p, i) => { if (i && p.y - s[i - 1].y < 26) { const m = (26 - p.y + s[i - 1].y) / 2; p.y += m; s[i - 1].y -= m; } }); return new Map(s.map(p => [p.r, p.y])); };
    const right = spread(rows, 2), left = spread(rows, 1);
    rows.forEach(r => {
      const now = r[0] === 2026, c = now ? GLOW : MATCHA;
      g.append(svg("line", { x1: xa, x2: xb, y1: y(r[1]), y2: y(r[2]), stroke: c, "stroke-width": now ? 6 : 2.5, opacity: now ? 1 : .75 }));
      g.append(svg("circle", { cx: xa, cy: y(r[1]), r: now ? 8 : 5, fill: c }), svg("circle", { cx: xb, cy: y(r[2]), r: now ? 8 : 5, fill: c }));
      g.append(svg("text", { x: xa - 15, y: left.get(r) + 6, fill: c, "font-size": 22, "text-anchor": "end", "font-weight": now ? 800 : 400 }, "$" + r[1].toFixed(2)));
      const t = svg("text", { x: xb + 15, y: right.get(r) + 6, fill: c, "font-size": 22, "font-weight": now ? 800 : 400 }, "$" + r[2].toFixed(2)); t.append(svg("tspan", { dx: 7 }, r[0])); g.append(t);
    });
    $("#moneyText").textContent = d === "Mobile"
      ? "On mobile it fell in 2022, 2023 and 2025. In 2024 it rose by 12%. This year it rose by 19%, from $14.54 to $17.29, the biggest jump of the five."
      : "On desktop it barely moved in 2022, 2023 and 2025. In 2024 it rose by 13%. This year it rose by 15%, from $19.18 to $22.13, the biggest jump of the five.";
    $$("#device button").forEach(b => b.setAttribute("aria-pressed", b.dataset.d === d));
  };
  $$("#device button").forEach(b => b.onclick = () => draw(b.dataset.d)); draw("Mobile");
}

/* The average gift, day by day */
{
  const g = $("#days"), d = DATA.days, cut = d.findIndex(r => r[0] === "11-18"), lo = 14, hi = 27;
  const draw = () => {
    const W = g.clientWidth, H = g.clientHeight, small = W < 600, L = 38, R = 6, x = i => L + i / (d.length - 1) * (W - L - R), y = v => H - 34 - (v - lo) / (hi - lo) * (H - 70), text = (a, t) => g.append(svg("text", { fill: MATCHA, "font-size": 15, ...a }, t));
    g.setAttribute("viewBox", `0 0 ${W} ${H}`); g.replaceChildren();
    [15, 20, 25].forEach(v => text({ x: 0, y: y(v) + 5 }, "$" + v));
    [["10-25", "25 Oct"], ["11-01", "1 Nov"], ["11-10", "10 Nov"], ["11-18", "18 Nov"], ["11-29", "29 Nov"]].forEach(([k, t], n) => { if (small && n === 0) return; const i = d.findIndex(r => r[0] === k); text({ x: x(i), y: H - 8, "text-anchor": n === 4 ? "end" : "middle" }, t); });
    g.append(svg("line", { x1: x(cut), x2: x(cut), y1: 26, y2: H - 30, stroke: GLOW, "stroke-width": 1.5 }));
    text({ x: x(cut) - 8, y: 20, fill: GLOW, "text-anchor": "end", "font-size": 16 }, small ? "$2.75 comes out" : "$2.75 comes out of the message");
    const path = (a, b, c) => g.append(svg("polyline", { points: d.slice(a, b).map((r, i) => `${x(i + a)},${y(r[1])}`).join(" "), fill: "none", stroke: c, "stroke-width": 3, "stroke-linejoin": "round" }));
    path(0, cut + 1, MATCHA); path(cut, d.length, GLOW);
    d.forEach((r, i) => g.append(svg("circle", { cx: x(i), cy: y(r[1]), r: small ? 3 : 4.5, fill: i > cut ? GLOW : MATCHA })));
  };
  new ResizeObserver(draw).observe(g);
}

/* One hundred pretend tests */
{
  const g = $("#sim"), SIZES = [500, 1000, 2000, 4000, 8000, 16000, 32000], lo = -20, hi = 35;
  const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  let noise = Array.from({ length: 100 }, normal);
  const ln = p => Math.log(1 + p / 100);
  const draw = () => {
    const truth = +$("#truth").value, size = SIZES[$("#size").value], se = Math.sqrt(2 / size);
    $("#truthOut").textContent = truth + "%"; $("#sizeOut").textContent = size.toLocaleString("en");
    const W = g.clientWidth, H = g.clientHeight, base = H - 34, x = p => (ln(p) - ln(lo)) / (ln(hi) - ln(lo)) * W, r = W < 600 ? 4.5 : 7;
    const runs = noise.map(z => { const e = ln(truth) + z * se; return { got: (Math.exp(e) - 1) * 100, win: e / se > 1.96 }; });
    const wins = runs.filter(q => q.win), mean = wins.length ? wins.reduce((s, q) => s + q.got, 0) / wins.length : null;
    g.setAttribute("viewBox", `0 0 ${W} ${H}`); g.replaceChildren();
    g.append(svg("line", { x1: 0, x2: W, y1: base + 2, y2: base + 2, stroke: CHOC, "stroke-width": 2 }));
    for (const p of [-20, -10, 0, 10, 20, 30]) g.append(svg("text", { x: x(p), y: H - 8, fill: CHOC, "font-size": 15, "text-anchor": p === -20 ? "start" : "middle" }, (p > 0 ? "+" : p < 0 ? "\u2212" : "") + Math.abs(p) + "%"));
    const bins = {}, step = r * 2 + 1;
    runs.sort((a, b) => a.got - b.got).forEach(q => { const px = Math.max(r, Math.min(W - r, x(Math.max(-19.9, q.got)))), k = Math.round(px / step), n = bins[k] = (bins[k] || 0) + 1; q.n = n; q.px = k * step; });
    const most = Math.max(...Object.values(bins)), up = Math.min(step, (base - 62) / most);
    runs.forEach(q => g.append(svg("circle", { cx: q.px, cy: base - r - (q.n - 1) * up - 1, r, fill: q.win ? WIN : LEAF })));
    const mark = (p, text, y, c) => { const px = x(p), end = px > W * .62; g.append(svg("line", { x1: px, x2: px, y1: y + 6, y2: base, stroke: c, "stroke-width": 2, "stroke-dasharray": c === CHOC ? "none" : "5 4" }), svg("text", { x: px + (end ? -8 : 8), y: y + 16, fill: c, "font-size": 16, "font-weight": 700, "text-anchor": end ? "end" : "start", stroke: "#eff5e5", "stroke-width": 5, "paint-order": "stroke" }, text)); };
    mark(truth, "The truth", 0, CHOC); if (mean !== null) mark(Math.min(mean, 34), "Average winner", 24, WIN);
    const t = $("#simText"); t.textContent = "";
    if (!wins.length) t.textContent = "None of the 100 tests called it a win.";
    else { const b = document.createElement("b"); b.textContent = `${wins.length} of the 100 tests called it a win, and those said +${mean.toFixed(1)}% on average.`; t.append(b, truth === 0 ? " The banner does nothing, so every one of those wins is luck." : mean > truth * 1.15 ? " A test this small only spots the change when luck helps, so the wins come out too big." : " With this many gifts, the wins land close to the truth."); }
  };
  $("#truth").oninput = $("#size").oninput = draw; $("#knobs").onsubmit = e => { e.preventDefault(); noise = Array.from({ length: 100 }, normal); draw(); };
  new ResizeObserver(draw).observe(g);
}

/* Every number */
{
  const box = $("#rows"), lo = Math.log(.74), hi = Math.log(1.9), x = p => (Math.log(1 + p / 100) - lo) / (hi - lo) * 100;
  const order = { "Average gift": 0, "Donation rate": 1, "Monthly sign-ups": 2 };
  DATA.measured.slice().sort((a, b) => order[a[2]] - order[b[2]] || b[3] - a[3]).forEach(([change, banner, measure, lift, p, below, low, high]) => {
    const row = box.appendChild(document.createElement("div")); row.className = "row";
    const words = row.appendChild(document.createElement("p")); words.textContent = change; words.append(document.createElement("br"), Object.assign(document.createElement("small"), { textContent: `${measure}, ${banner.toLowerCase()} banner` }));
    const s = row.appendChild(svg("svg", { role: "img", "aria-label": `${lift > 0 ? "Up" : "Down"} ${Math.abs(lift)}%, probably between ${low}% and ${high}%` })), strong = p <= .05 / DATA.tests.length, c = lift > 0 ? WIN : CHOC;
    s.append(svg("line", { x1: x(0) + "%", x2: x(0) + "%", y1: -9, y2: 35, stroke: "#b9a99c", "stroke-width": 1 }), svg("line", { x1: x(low) + "%", x2: x(high) + "%", y1: 13, y2: 13, stroke: c, "stroke-width": 2.5 }), svg("circle", { cx: x(lift) + "%", cy: 13, r: 6.5, fill: strong ? c : "#fff", stroke: c, "stroke-width": 2.5 }));
    s.append(svg("text", { x: x(high) + "%", dx: 9, y: 19, fill: CHOC, "font-size": 16, "font-weight": 700 }, (lift > 0 ? "+" : "\u2212") + Math.abs(lift) + "%"));
  });
}
