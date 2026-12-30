/* 漢字の街. One town shared by every Quick Lab page; each page is one place in it.
   <script src="town.js" data-place="street|tram|lantern|table|shelf|article">
   Decorative only: it watches the DOM and never writes to the learning records.
   Its own memory is localStorage["quick-town-v1"]; conversation dishes are counted from the existing records. */
(() => {
  "use strict";
  const place = document.currentScript.dataset.place, root = document.documentElement;
  const $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), KEY = "quick-town-v1";
  const COLORS = ["#ff9ad2", "#7df0e6", "#ffd36b", "#b9a7ff", "#ff9f80", "#a8f08c"];
  const rnd = (a, b) => a + Math.random() * (b - a), wait = ms => new Promise(r => setTimeout(r, ms));
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const mem = Object.assign({ street: [], trams: [], lanterns: [], books: [], rest: false }, read(KEY));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  const still = () => calm.matches || mem.rest;
  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; parent?.append(n); return n; };
  const anim = (e, f, ms, o = {}) => calm.matches || !e?.isConnected ? Promise.resolve() : e.animate(f, { duration: ms, easing: "ease-in-out", ...o }).finished.catch(() => {});
  const han = s => [...s].filter(c => /\p{Script=Han}/u.test(c));
  const watch = (n, f, attrs) => n && new MutationObserver(f).observe(n, { subtree: true, childList: true, characterData: true, attributes: !!attrs, attributeFilter: attrs });
  function loop(fn) { let last = 0; const f = t => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (!still()) fn(dt, t / 1000); requestAnimationFrame(f); }; fn(0, 0); requestAnimationFrame(f); }
  const hop = (e, h = 14) => anim(e, [{ transform: "none" }, { transform: `translateY(-${h}px) scale(.96,1.06)` }, { transform: "scale(1.08,.9)", offset: .8 }, { transform: "none" }], 420);

  const CAT = { sleep: '<path fill="#e8a35c" d="M3 22q-1-13 14-13 4 0 8 1l2-5 4 4 4-2q2 9-1 12-3 3-7 3z"/><path stroke="#4a2a1c" stroke-width="1.4" fill="none" d="M26.500 14q1.500 1.500 3 0m2 0q1 1.500 2.500 0"/>',
    walk: '<path fill="none" stroke="#e8a35c" stroke-width="3" stroke-linecap="round" d="M6 13Q0 9 3 3"/><path fill="#e8a35c" d="M5 10h20l2-6 4 3 4-3 1 8q0 4-5 4H9q-4 0-4-6z"/><g class="legs" stroke="#e8a35c" stroke-width="3" stroke-linecap="round"><path d="M9 15v7"/><path d="M14 15v7"/><path d="M21 15v7"/><path d="M26 15v7"/></g><circle cx="30" cy="9" r="1" fill="#4a2a1c"/><circle cx="34" cy="9" r="1" fill="#4a2a1c"/>' };
  function cat(parent, pose, css = "") { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 38 24"); s.setAttribute("class", "tw-cat"); s.style.cssText = css; s.innerHTML = CAT[pose]; parent.append(s); return s; }
  function night(n = 10) {
    let g = ""; const H = [46, 66, 38, 72, 52, 62, 42, 70, 50, 60];
    for (let i = 0; i < n; i++) { const h = H[i], x = i * 38; g += `<path fill="#121a3c" d="M${x} 104V${104 - h}h37v${h}z"/>`; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) if (h > 22 + r * 16) g += `<path class="win" data-b="${i}" d="M${x + 7 + c * 14} ${110 - h + r * 16}h9v9h-9z"/>`; }
    return `<svg class="bg" viewBox="0 0 380 112" preserveAspectRatio="none">${g}<path fill="#2a2f5c" d="M0 103h380v9H0z"/></svg>`;
  }

  let box, scene, noteEl, peekTimer;
  function mount(at, how, note, bg = "") {
    const w = make("div", "tw"); w.dataset.place = place; at[how](w); box = w;
    const b = make("div", "tw-box", w); noteEl = make("p", "tw-note", b); noteEl.textContent = note;
    scene = make("div", "tw-scene", b); scene.setAttribute("aria-hidden", "true"); scene.innerHTML = bg;
    const rest = make("button", "tw-rest", b); rest.type = "button";
    const paint = () => { rest.textContent = mem.rest ? "起こす" : "休ませる"; rest.setAttribute("aria-label", "街の動きを" + (mem.rest ? "再開" : "止める")); root.toggleAttribute("data-town-rest", mem.rest); };
    rest.onclick = () => { mem.rest = !mem.rest; save(); paint(); }; paint();
    rest.hidden = calm.matches;
  }
  const say = t => { noteEl.textContent = t; };
  // If the scene is off screen when something grows, it drops in at the top for a moment.
  async function peek(ms = 2600) {
    const r = box.getBoundingClientRect(); if (r.bottom > 70 && r.top < innerHeight - 40 && !box.classList.contains("peek")) return;
    clearTimeout(peekTimer); const was = box.classList.contains("peek"); box.classList.add("peek");
    peekTimer = setTimeout(async () => { await anim(box.firstChild, [{ transform: "none" }, { transform: "translateY(-135px)" }], 260); box.classList.remove("peek"); }, ms);
    if (!was) await anim(box.firstChild, [{ transform: "translateY(-135px)" }, { transform: "translateY(6px)", offset: .75 }, { transform: "none" }], 360);
  }
  // A character leaves where it is on the page and travels to its place in the town.
  async function fly(from, to, text, size = 48) {
    if (calm.matches) return; const x = from.left + from.width / 2, y = from.top + from.height / 2, q = to.getBoundingClientRect(), tx = q.left + q.width / 2 - x, ty = q.top + q.height / 2 - y;
    const f = make("div", "tw-fly", document.body, text); f.setAttribute("aria-hidden", "true"); f.style.cssText = `left:${x - 80}px;top:${y - size * .6}px;width:160px;font-size:${size}px;line-height:1.2`;
    await anim(f, [{ transform: "none" }, { transform: `translate(${tx * .5 + 24}px,${ty * .5 - 50}px) rotate(12deg)`, offset: .5 }, { transform: `translate(${tx}px,${ty}px) scale(${22 / size})` }], 620); f.remove();
  }

  /* ---- shared by every page: a spoken word moves along its own tones ---- */
  const TONE = { 1: [-9, -9], 2: [3, -8], 3: [-1, -1], 4: [4, 11], 5: [6, -1], 6: [5, 5] }, dancing = new WeakSet();
  function tones(e, jyut, at = 0) {
    const t = (jyut || "").match(/[a-z]+[1-6]/g) || []; if (!e || calm.matches || dancing.has(e) || !t.length || han(e.textContent).length !== t.length) return;
    dancing.add(e); const nodes = [], w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) nodes.push(w.currentNode);
    let i = 0; const undo = [];
    for (const n of nodes) { const f = document.createElement("span"); for (const c of n.data) { if (!/\p{Script=Han}/u.test(c)) { f.append(c); continue; } const s = make("span", "tw-ch", f, c), [a, b] = TONE[t[i].slice(-1)], d = at + i++ * 300; anim(s, [{ transform: "none" }, { transform: `translateY(${a}px) scale(1.12)`, offset: .2 }, { transform: `translateY(${b}px) scale(1.12)`, offset: .78 }, { transform: "none" }], 460, { delay: d }); } n.replaceWith(f); undo.push([f, n]); }
    setTimeout(() => { undo.forEach(([f, n]) => f.isConnected && f.replaceWith(n)); dancing.delete(e); }, at + i * 300 + 260);
  }
  const listen = "[data-s],[data-say],[data-i],.play,.turn-play,.emotion-play,#playChar,#playAnsweredChar,#listenPhrase,[aria-label$='の発音']";
  document.addEventListener("click", ev => {
    const b = ev.target.closest?.(listen); if (!b) return;
    const want = han(b.dataset.s || b.dataset.say || "").join(""); let c = b.parentElement;
    for (let k = 0; c && k < 6; k++, c = c.parentElement) {
      // Grammar columns split a sentence into word tiles: move the tiles one after another.
      const tiles = want && $$(".blocks", c).map(x => $$(".word", x)).find(ws => han(ws.map(w => w.querySelector(".han")?.textContent || "").join("")).join("") === want);
      if (tiles) { let at = 0; for (const w of tiles) { const h = w.querySelector(".han"); tones(h, w.querySelector(".jyut")?.textContent, at); at += han(h.textContent).length * 300; } return; }
      const runs = c.textContent.match(/[a-z]+[1-6](?:\s+[a-z]+[1-6])*/g); if (!runs) continue;
      for (const r of runs) { const n = r.split(/\s+/).length; if (want && want.length !== n) continue; const e = $$("[lang^=zh],[lang^=yue],.han,.word,#glyph,#phrase,strong", c).find(x => han(x.textContent).length === n && (!want || han(x.textContent).join("") === want) && x.getClientRects().length && !/[a-z][1-6]/.test(x.textContent)); if (e) return tones(e, r); }
    }
  });

  /* ---- 基礎編: the street ---- */
  function street() {
    mount($("quickQuiz"), "before", "", night()); cat(scene, "sleep", "right:14px;bottom:7px");
    const people = []; let today = 0;
    const count = () => { say(mem.street.length ? `住人 ${mem.street.length}人。字にさわると意味を言う` : "正解した字が、この通りに住みつく"); $$(".win", scene).forEach(w => w.classList.toggle("on", (w.dataset.b * 7) % 10 < mem.street.length)); };
    function walker(h, m) {
      const b = make("div", "tw-walker", scene); b.style.color = COLORS[(h.codePointAt(0)) % 6]; const c = make("b", "", b, h); c.lang = "zh-HK"; make("u", "", b); make("u", "", b);
      const p = { b, c, l: b.querySelectorAll("u"), x: rnd(0, Math.max(40, scene.clientWidth - 60)), d: Math.random() < .5 ? 1 : -1, v: rnd(12, 28), ph: rnd(0, 6), rest: 0 };
      b.onclick = () => { p.rest = 1.8; hop(c); $$(".tw-say", scene).forEach(s => s.remove()); const s = make("span", "tw-say", scene, m); s.style.bottom = "54px"; s.style.left = Math.max(4, Math.min(scene.clientWidth - s.offsetWidth - 4, p.x + 15 - s.offsetWidth / 2)) + "px"; setTimeout(() => s.remove(), 1800); };
      people.push(p); if (people.length > 10) people.shift().b.remove(); return p;
    }
    mem.street.slice(-10).forEach(r => walker(r.h, r.m)); count();
    loop((dt, now) => { const w = scene.clientWidth - 30; for (const p of people) {
      if (p.rest > 0) p.rest -= dt; else { p.x += p.d * p.v * dt; if (p.x < 0) { p.x = 0; p.d = 1; } if (p.x > w) { p.x = w; p.d = -1; } if (Math.random() < dt * .1) p.rest = rnd(.6, 2.4); }
      const go = p.rest > 0 ? 0 : 1, q = Math.sin(now * p.v * .38 + p.ph); p.b.style.transform = `translateX(${p.x}px)`; p.c.style.transform = `translateY(${-Math.abs(q) * 3 * go}px) rotate(${(q * 5 + p.d * 4) * go}deg)`; p.l[0].style.transform = `rotate(${q * 32 * go}deg)`; p.l[1].style.transform = `rotate(${-q * 32 * go}deg)`;
    } });
    const wake = [".trivia-lantern", ".shuffle-die", ".stats", "#routeDrawer", "#shapeLabEntry", ".learning-mode"]; let was = false;
    watch($("lcd"), async () => {
      const ok = $("lcd").classList.contains("is-correct"); if (ok === was) return; was = ok; if (!ok) return;
      const h = $("glyph").textContent, m = $("meaning").textContent; mem.street = mem.street.filter(r => r.h !== h).concat({ h, m }).slice(-400); save();
      await wait(950); await peek(); await fly($("glyph").getBoundingClientRect(), scene, h, 60); const old = people.findIndex(p => p.c.textContent === h); if (old >= 0) people.splice(old, 1)[0].b.remove();
      const p = walker(h, m); p.x = scene.clientWidth / 2 - 15; hop(p.c); count(); $$(wake[today++] || "none").forEach(e => e.classList.add("tw-lit"));
    }, ["class"]);
    $("reset")?.addEventListener("click", () => { const s = read("quick-lab-v1").stats; if (s && !Object.keys(s).length) { mem.street = []; save(); people.splice(0).forEach(p => p.b.remove()); count(); } });
    // Each mode tile shows what has grown there.
    const grown = [["phrases", mem.trams.length, "電車", "本"], ["my/", mem.lanterns.length, "提灯", "個"], ["steps/", Object.keys(read("quick-steps-v1").lit || {}).length, "灯り", "室"], ["conversations", dishes(), "料理", "皿"], ["column/", mem.books.length, "読了", "冊"]];
    for (const [k, n, a, u] of grown) if (n) { const t = $$(".learning-mode").find(e => (e.getAttribute("href") || "").includes(k)); if (t) make("small", "tw-badge", t, `${a} ${n}${u}`); }
  }

  /* ---- 練習編: characters share a train ---- */
  function tram() {
    mount(document.querySelector("section.panel"), "before", "", night()); $$(".win", scene).forEach((w, i) => w.classList.toggle("on", i % 5 === 0));
    make("div", "tw-bridge", scene); make("div", "tw-rail", scene); const c = cat(scene, "sleep", "right:10px;bottom:12px");
    let train, text = "", leaving = false, turn = 0; const chars = () => $$("#phrase .char");
    const cars = (t, on, cls = "") => { const n = make("div", "tw-train " + cls, scene); for (const h of t) { const k = make("div", "tw-car" + (on ? " on" : ""), n); make("i", "", k, on ? h : ""); } return n; };
    const count = () => say(mem.trams.length ? `完成した電車 ${mem.trams.length}本。高架を走っている` : "正解した字から、この電車に乗り込む");
    function platform() { train?.remove(); text = chars().map(e => e.textContent).join(""); train = cars(text, false); anim(train, [{ transform: `translateX(${scene.clientWidth}px)` }, { transform: "translateX(-6px)", offset: .85 }, { transform: "none" }], 800, { easing: "cubic-bezier(.2,.7,.3,1)" }); }
    async function depart(t) {
      leaving = true; if (!mem.trams.includes(t)) mem.trams.push(t); save(); count(); await peek(3000); hop(c, 10);
      for (const k of train.children) { hop(k, 7); await wait(90); } await wait(260);
      await anim(train, [{ transform: "none" }, { transform: `translateX(-${scene.clientWidth + 60}px)` }], 1100, { easing: "cubic-bezier(.6,0,.9,.6)", fill: "forwards" }); leaving = false; turn = mem.trams.length - 1; pass(); if (chars().every(e => e.classList.contains("done"))) { train.remove(); train = null; } else platform();
    }
    let passing = false;
    async function pass() { if (passing || still() || !mem.trams.length || document.hidden) return; passing = true; const f = cars(mem.trams[turn++ % mem.trams.length], true, "far"); await anim(f, [{ transform: "none" }, { transform: `translateX(-${(scene.clientWidth + 160) / .52}px)` }], 8500, { easing: "linear" }); f.remove(); passing = false; }
    setInterval(pass, 9500); setTimeout(pass, 600); count(); platform();
    let was = "", moved = null;
    watch(document.querySelector("section.panel"), async () => {
      const s = $("status").textContent, t = chars().map(e => e.textContent).join(""), a = chars().findIndex(e => e.classList.contains("active")), key = s + t + a; if (key === was) return; was = key;
      if (t !== text && !leaving) platform();
      if (s === "正解" && a >= 0) { const k = train?.children[a]; if (!k) return; moved = (async () => { await peek(); await fly(chars()[a].getBoundingClientRect(), k, t[a]); k.classList.add("on"); k.firstChild.textContent = [...t][a]; hop(k, 8); })(); }
      else if (s === "完了" && train && !leaving) { await moved; depart(t); }
      else if (a === 0 && !train && !leaving) platform();
    }, ["class"]);
  }

  /* ---- 実用編: every line said aloud hangs a lantern ---- */
  const MOOD = { neutral: ["#ffe0a6", "2.6s"], joy: ["#ffc83d"], warmth: ["#ffab8f", "3s"], surprise: ["#7df0e6"], playful: ["#ff9ad2"], support: ["#ff7a5c", ".9s"], longing: ["#b9a7ff", "4.2s"], tired: ["#9fb4d8", "5.5s"], apology: ["#c9d6c0", "3.8s"], curiosity: ["#a8f08c", "1.6s"] };
  const ACT = { neutral: "translateY(-5px)", joy: "translateY(-16px) rotate(8deg)", warmth: "scale(1.12)", surprise: "translateY(-20px) scale(1.2)", playful: "rotate(20deg) translateY(-7px)", support: "scale(1.28)", longing: "translateX(7px)", tired: "translateY(9px) rotate(-10deg)", apology: "translateY(7px) skewX(-13deg)", curiosity: "rotate(-15deg) translateY(-5px)" };
  function lantern() {
    mount(document.querySelector(".stats"), "before", ""); cat(scene, "sleep", "right:8px;bottom:4px");
    const N = 8; let list = [];
    function draw() {
      list.forEach(l => l.remove()); list = []; scene.querySelector(".tw-wire")?.remove();
      scene.insertAdjacentHTML("afterbegin", '<svg class="tw-wire" viewBox="0 0 100 112" preserveAspectRatio="none"><path d="M0 28Q50 42 100 28" fill="none" stroke="#bfa77c" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>');
      const have = mem.lanterns.slice(-N);
      for (let i = 0; i < N; i++) { const r = have[i], x = (i + .5) / N * .87, l = make("div", "tw-lan " + (r ? "on" : "off"), scene); l.style.left = x * 100 + "%"; l.style.top = 30 + 28 * x * (1 - x) + 4 + "px"; const b = make("b", "", l, r ? han(r.t).slice(0, 4).join("") : ""); b.lang = "zh-HK"; if (r) { const [c, t] = MOOD[r.m] || MOOD.neutral; l.dataset.m = r.m; l.style.setProperty("--c", c); if (t) l.style.setProperty("--t", t); l.style.setProperty("--o", -i * .37 + "s"); } list.push(l); }
      say(mem.lanterns.length ? `提灯 ${mem.lanterns.length}個。声に込めた気持ちで揺れ方が変わる` : "声に出した言葉が、提灯になって灯る");
    }
    draw();
    async function hang(t, m, word) {
      const from = word.getBoundingClientRect();
      if (!word.querySelector("*")) { const cs = [...t]; word.replaceChildren(); cs.forEach((c, i) => anim(make("span", "tw-ch", word, c), [{ transform: "none" }, { transform: ACT[m] || ACT.neutral, offset: .4 }, { transform: "none" }], m === "tired" || m === "longing" ? 1100 : 520, { delay: i * 70, iterations: 2 })); setTimeout(() => { word.textContent = t; }, 2900); }
      mem.lanterns = mem.lanterns.filter(r => r.t !== t).concat({ t, m }).slice(-400); save(); await wait(1000); await peek(3000);
      const i = Math.min(mem.lanterns.length, N) - 1; await fly(from, list[i], han(t).slice(0, 4).join(""), 30); draw(); anim(list[i], [{ rotate: "0deg" }, { rotate: "24deg" }, { rotate: "-16deg" }, { rotate: "8deg" }, { rotate: "0deg" }], 900);
    }
    document.addEventListener("click", e => {
      const b = e.target.closest?.(".emotion-done,.act-done"); if (!b || b.disabled) return; const card = b.closest("article"), word = card?.querySelector(".word,.act-line"); if (!word) return;
      const t = word.textContent, off = b.getAttribute("aria-pressed") === "true", m = card.querySelector(".emotion-card select")?.value || "neutral", snap = han(t).length;
      if (!off && snap) setTimeout(() => { const live = word.isConnected ? word : document.querySelector(".act-line"); if (live) hang(t, m, live); });
    }, true);
  }

  /* ---- 会話編: a table for two ---- */
  function dishes() { const n = o => o && typeof o === "object" ? Object.keys(o).length : 0; return n(read("quick-conversations-v1").done) + Object.values(read("quick-conversations-branch-v1")).reduce((s, a) => s + (Array.isArray(a) ? a.length : 0), 0); }
  const DISH = ['<path fill="#fff" stroke="#8d6b46" d="M6 10h15v8q0 4-4 4h-7q-4 0-4-4z"/><path fill="#c98a4b" d="M7 11h13v3H7z"/><path fill="none" stroke="#8d6b46" stroke-width="2" d="M21 12q5 0 3 4-1 2-3 2"/>',
    '<ellipse cx="14" cy="21" rx="13" ry="2.500" fill="#fff"/><path fill="#e2a03d" d="M4 20q0-10 10-10t10 10z"/><path stroke="#a8681c" d="M8 13l9 6m-3-9l8 7M12 19l7-8M7 18l7-8" fill="none"/>',
    '<path fill="#c59660" stroke="#7d5730" d="M4 12h20v9H4z"/><path stroke="#7d5730" d="M4 16h20"/><circle cx="10" cy="11" r="4" fill="#fff8ea" stroke="#d8c9a5"/><circle cx="18" cy="11" r="4" fill="#fff8ea" stroke="#d8c9a5"/>',
    '<path fill="#fff" stroke="#3d6fa5" d="M3 13h22q-1 9-8 9h-6q-7 0-8-9z"/><path fill="none" stroke="#e8b93a" stroke-width="2" d="M6 12q3-4 5 0t5 0 5 0"/>',
    '<ellipse cx="14" cy="21" rx="13" ry="2.500" fill="#fff"/><path fill="#f7c948" stroke="#c98a2b" d="M5 20l2-6h14l2 6z"/><ellipse cx="14" cy="14.500" rx="6.500" ry="2" fill="#ffe27a"/>'];
  function table() {
    mount(document.querySelector(".street-sign") || document.querySelector(".lead"), "after", ""); const you = make("div", "tw-seat", scene), me = make("div", "tw-seat", scene);
    make("b", "", you, "你").style.color = "#1c6a52"; make("b", "", me, "我").style.color = "#a22b38"; you.firstChild.lang = me.firstChild.lang = "zh-HK"; make("div", "tw-top", scene); cat(scene, "sleep", "right:8px;bottom:2px");
    let plates = [];
    function draw() {
      const n = dishes(), gap = Math.max(23, 33 - n * 1.6), k = Math.min(n, 7); you.style.left = 50 - gap + "%"; me.style.left = 50 + gap + "%"; plates.forEach(p => p.remove()); plates = [];
      for (let i = 0; i < k; i++) { const p = make("div", "tw-dish", scene); p.style.left = 50 + (i - (k - 1) / 2) * 5.6 + "%"; p.innerHTML = `<svg viewBox="0 0 28 24" width="28" height="24">${DISH[(n - k + i) % 5]}<path class="st" d="M11 7q-2-2 0-4m5 4q-2-2 0-4" stroke="#b9a98a" fill="none"/></svg>`; plates.push(p); }
      say(n ? `${n}皿目。話すほど、ふたりの席が近づく` : "会話をひとつ終えると、料理が一皿とどく");
    }
    draw();
    let bubble; function talk(right, text) { const s = right ? me : you; hop(s.firstChild, 12); bubble?.remove(); bubble = make("span", "tw-say", scene, text.length > 13 ? text.slice(0, 12) + "…" : text); bubble.lang = "zh-HK"; bubble.style.top = "8px"; bubble.style[right ? "right" : "left"] = "12px"; noteEl.style.visibility = "hidden"; const b = bubble; setTimeout(() => { b.remove(); if (bubble === b) noteEl.style.visibility = ""; }, 2400); }
    let served = dishes(); async function serve() { await wait(60); const n = dishes(); if (n > served) { served = n; await peek(); draw(); const p = plates.at(-1); anim(p, [{ transform: "translateY(-90px)" }, { transform: "scale(1.2,.8)", offset: .6 }, { transform: "none" }], 620); await wait(380); hop(you.firstChild); await wait(120); hop(me.firstChild); } else { hop(you.firstChild); hop(me.firstChild); } }
    const turnOf = t => talk(t.classList.contains("right"), t.querySelector(".han")?.textContent || "…");
    let last = null; watch($("turns"), () => { const t = document.querySelector("#turns .turn.active"); if (t !== last) { last = t; if (t) { turnOf(t); tones(t.querySelector(".han"), t.querySelector(".jy")?.textContent.trim()); } } }, ["class"]);
    document.addEventListener("click", e => { const b = e.target.closest?.(".turn-play"), t = b?.closest(".turn"); if (t) turnOf(t); if (e.target.closest?.("#complete")) serve(); if (e.target.closest?.(".grade-good")) serve(); if (e.target.closest?.(".branch-next") && !$("summary")?.hidden) serve(); });
    let seen = 0; watch($("transcript"), () => { const l = $$("#transcript .turn"); if (l.length > seen) turnOf(l.at(-1)); seen = l.length; });
    const talkScreen = $("detail") || $("game"), stick = () => box.classList.toggle("stick", !!talkScreen && !talkScreen.hidden); stick(); if (talkScreen) new MutationObserver(stick).observe(talkScreen, { attributes: true, attributeFilter: ["hidden"] });
    // The simulator records its route after this handler runs, so count again when the summary appears.
    if ($("summary")) new MutationObserver(() => { if (!$("summary").hidden) serve(); }).observe($("summary"), { attributes: true, attributeFilter: ["hidden"] });
  }

  /* ---- コラム編: a shelf, and a cat that reads along ---- */
  function shelf() {
    const links = $$("article a").map(a => [a, (a.getAttribute("href").match(/(\d\d)-/) || [])[1]]).filter(x => x[1]);
    mount(document.querySelector("h1"), "after", mem.books.length ? `${mem.books.length}冊読んだ。猫は最後の一冊の上で寝ている` : "読み終えたコラムが、本になって棚に並ぶ");
    const s = make("div", "tw-shelf", scene), n = links.length, ids = links.map(x => x[1]).sort();
    ids.forEach((id, i) => { const b = make("div", "tw-book" + (mem.books.includes(id) ? " on" : ""), s, String(+id)); b.style.setProperty("--h", 34 + (i * 7) % 15 + "px"); b.style.setProperty("--c", COLORS[i % 6]); });
    links.forEach(([a, id]) => mem.books.includes(id) && a.querySelector("small")?.classList.add("tw-read"));
    const last = s.children[ids.indexOf(mem.books.at(-1))], c = cat(scene, "sleep");
    const put = () => { const r = scene.getBoundingClientRect(), q = last?.getBoundingClientRect(); c.style.left = (q ? Math.max(0, Math.min(r.width - 40, q.left - r.left + q.width / 2 - 19)) : r.width - 52) + "px"; c.style.bottom = (q ? r.bottom - q.top - 2 : 19) + "px"; }; put(); addEventListener("resize", put); hop(c, 8);
  }
  function article() {
    const id = (location.pathname.match(/column\/(\d\d)-/) || [])[1]; root.toggleAttribute("data-town-rest", mem.rest);
    const p = make("div", "tw-path", document.body); p.setAttribute("aria-hidden", "true"); const bar = make("i", "", p), c = cat(p, "walk"); let done = mem.books.includes(id), x = 0, idle = 0, pose = "walk";
    const at = () => Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)), set = w => { if (pose !== w) { pose = w; c.innerHTML = CAT[w]; } };
    const place = () => { bar.style.transform = `scaleX(${x})`; c.style.transform = `translateX(${x * (innerWidth - 40)}px)`; };
    // The cat moves only while the reader scrolls, then curls up. Nothing moves beside the text while reading.
    let run = 0; const step = t => { const to = at(), d = to - x; if (still()) x = to; else x += d * .14; if (Math.abs(d) > .0008) { idle = 0; set("walk"); $$(".legs path", c).forEach((l, i) => l.setAttribute("d", `M${[9, 14, 21, 26][i]} 15l${(Math.sin(t / 60 + i * 2) * 3).toFixed(1)} 7`)); run = requestAnimationFrame(step); } else { x = to; run = 0; clearTimeout(idle); idle = setTimeout(() => set("sleep"), 1800); } place();
      if (!done && to > .96) { done = true; mem.books.push(id); save(); const s = make("span", "tw-say", p, "読了。本棚に入れたよ"); s.style.left = "auto"; s.style.right = "12px"; hop(s, 6); setTimeout(() => s.remove(), 3200); } };
    addEventListener("scroll", () => { clearTimeout(idle); if (!run) run = requestAnimationFrame(step); }, { passive: true }); x = at(); place();
  }

  ({ street, tram, lantern, table, shelf, article })[place]?.();
  // Coming back through history: pick up what grew on the other pages.
  addEventListener("pageshow", e => { if (!e.persisted) return; if (place === "shelf") location.reload(); else Object.assign(mem, read(KEY)); });
  window.QuickTown = Object.freeze({ place, tones });
})();
