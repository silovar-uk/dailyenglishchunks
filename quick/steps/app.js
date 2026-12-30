/* 疊聲樓: one word a room, one stage a floor. Teaching content lives in words.json. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const KEY = "quick-steps-v1", calm = matchMedia("(prefers-reduced-motion: reduce)");
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const mem = Object.assign({ floors: {}, lit: {}, slow: false, se: true, voice: "", last: "" }, read(KEY));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const isHan = c => /\p{Script=Han}/u.test(c), hanOf = s => [...s].filter(isHan);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const FLOORS = [["G", "一語"], ["1", "組み合わせ"], ["2", "文"], ["3", "会話"], ["R", "屋上"]];
  const CAT = '<svg class="cat" viewBox="0 0 38 24" aria-hidden="true"><path class="tail" fill="none" stroke="#e8923a" stroke-width="3" stroke-linecap="round" d="M7 20Q0 18 3 11"/><path fill="#e8923a" d="M5 22q-1-12 13-12 4 0 7 1l2-6 4 4 4-2q2 9-1 12-2 3-6 3z"/><path stroke="#4a2a1c" stroke-width="1.400" fill="none" d="M26.500 14q1.500 1.500 3 0m2 0q1 1.500 2.500 0"/></svg>';
  if (read("quick-town-v1").rest) document.documentElement.setAttribute("data-town-rest", "");
  let words = [], cur = null, floor = 0, filter = "all", heard = new Set();

  /* ---- pitch: Chao levels of the six tones, 5 is highest ---- */
  const TONE = { 1: [5, 5], 2: [2, 5], 3: [3, 3], 4: [2, 1], 5: [2, 3], 6: [2, 2] };
  const syls = j => j.split(" ").map(s => ({ s, n: s.slice(-1), t: TONE[s.slice(-1)], short: /[ptk][1-6]$/.test(s) }));
  const span = s => s.short ? .5 : 1;

  /* ---- sound ---- */
  let ctx = null, run = 0, release = null;
  const audio = () => { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch {} return ctx; };
  function beep(f, at, len, vol, type = "sine") { const c = audio(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(c.destination); o.start(t); o.stop(t + len); }
  const se = { ding: () => mem.se && (beep(1318, 0, .9, .13), beep(1046, .16, 1.1, .1)), tick: () => mem.se && beep(1900, 0, .03, .05, "square"),
    gate: () => { if (mem.se) for (let i = 0; i < 9; i++) beep(150 + (i % 3) * 45, i * .055, .04, .06, "sawtooth"); }, clack: () => mem.se && beep(320, 0, .05, .16, "square") };
  let humming = [];
  function stop() { run++; window.ConversationAudio.stop(); humming.forEach(o => { try { o.stop(); } catch {} }); humming = []; release?.(false); release = null; $$(".s.on,[data-k].on").forEach(e => e.classList.remove("on")); $$(".turn.now").forEach(e => e.classList.remove("now")); }
  // Lights each syllable while it sounds. Speech engines give no reliable timing, so speech uses an estimate.
  function trace(cells, list, unit) {
    const my = run; let at = 0; const ball = cells[0]?.closest("svg")?.querySelector(".ball");
    list.forEach((s, i) => { const d = unit * (.45 + .55 * span(s)), c = cells[i]; setTimeout(() => { if (run !== my) return; cells.forEach(x => x.classList.remove("on")); if (!c) return; c.classList.add("on"); c.style.setProperty("--hop", (3 - (s.t[0] + s.t[1]) / 2) * 3 + "px");
      if (ball && !calm.matches) { const p = c.querySelector(".pt"), L = p.getTotalLength(), t0 = performance.now(); ball.style.opacity = 1; const f = n => { const k = Math.min(1, (n - t0) / d), q = p.getPointAtLength(L * k); ball.setAttribute("cx", q.x); ball.setAttribute("cy", q.y); if (k < 1 && run === my && c.classList.contains("on")) requestAnimationFrame(f); }; requestAnimationFrame(f); } }, at); at += d; });
    return at;
  }
  const settle = (cells) => { cells.forEach(x => x.classList.remove("on")); $$(".ball").forEach(b => b.style.opacity = 0); };
  async function hum(jyut, cells = []) {
    const c = audio(), my = run, list = syls(jyut), unit = mem.slow ? 620 : 400, hz = l => 230 * 2 ** ((l - 1) * 2.7 / 12); let at = .04;
    if (c) for (const s of list) { const d = unit / 1000 * (.45 + .55 * span(s)), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at, e = t + d * .86; o.type = "triangle"; o.frequency.setValueAtTime(hz(s.t[0]), t); if (s.t[0] !== s.t[1]) { o.frequency.setValueAtTime(hz(s.t[0]), t + d * .2); o.frequency.exponentialRampToValueAtTime(hz(s.t[1]), e); } g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .03); g.gain.setValueAtTime(.3, e - .05); g.gain.exponentialRampToValueAtTime(.0001, e); o.connect(g).connect(c.destination); o.start(t); o.stop(e + .02); humming.push(o); at += d; }
    const ms = trace(cells, list, unit); const ok = await pause(ms + 80); if (ok) { settle(cells); humming = []; } return ok && my === run;
  }
  const pause = ms => new Promise(r => { const t = setTimeout(() => { release = null; r(true); }, ms); release = v => { clearTimeout(t); r(v); }; });
  let warned = false;
  function speak(item, cells = []) {
    audio(); const list = syls(item.jyut), rate = mem.slow ? .55 : .85, my = run;
    if (!window.ConversationAudio.voices().length) { if (!warned) { warned = true; toast("広東語の声がこの端末に見つかりません。声調のメロディで鳴らします。"); } return hum(item.jyut, cells); }
    return new Promise(done => {
      let started = false; const end = v => { if (release === end) release = null; if (my === run) settle(cells); done(v); }; release = end;
      const start = () => { if (started || my !== run) return; started = true; trace(cells, list, 235 / rate); };
      window.ConversationAudio.play(item.han, { rate, voiceId: mem.voice }, ({ phase, message }) => { if (my !== run) return; if (phase === "speaking") start(); if (phase === "ended") end(true); if (phase === "error") { toast(message); end(false); } });
    });
  }
  const breath = item => pause((mem.slow ? 520 : 340) * item.jyut.split(" ").length + 500);
  // Runs a listening sequence; any newer sound cancels it.
  async function sequence(items, each) { stop(); const my = run; for (let i = 0; i < items.length; i++) { if (!await each(items[i], i) || my !== run) return false; } return true; }

  let toastTimer; function toast(t) { $("toast").textContent = t; $("toast").hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $("toast").hidden = true; }, 4200); }

  /* ---- drawing ---- */
  const contour = (s, w, y) => { const a = (1 - span(s) * .86) / 2 * w; return `M${a.toFixed(1)} ${y(s.t[0])}${s.t[0] === s.t[1] ? "" : `L${(a + (w - 2 * a) * .25).toFixed(1)} ${y(s.t[0] + (s.t[1] - s.t[0]) * .1)}`}L${(w - a).toFixed(1)} ${y(s.t[1])}`; };
  function line(item, core = "") {
    const cs = [...item.han], list = syls(item.jyut), hs = hanOf(item.han).join(""), at = core ? hs.indexOf(core) : -1; let k = 0, out = "", lead = "";
    for (const c of cs) { if (!isHan(c)) { if (/[「『（]/.test(c)) lead = c; else out = out.replace(/<\/b>(?!.*<\/b>)/s, esc(c) + "</b>"); continue; } const s = list[k]; out += `<span class="s${at >= 0 && k >= at && k < at + core.length ? " core" : ""}"><svg viewBox="0 0 34 20" aria-hidden="true"><path d="${contour(s, 26, l => 18 - (l - 1) * 4)}"/><text x="27" y="${Math.max(9, 22 - (s.t[1] - 1) * 4)}">${s.n}</text></svg><b lang="zh-HK">${lead}${esc(c)}</b><small>${s.s}</small></span>`; lead = ""; k++; }
    return `<span class="syl">${out}</span>`;
  }
  const cells = e => $$(".s", e);
  function stave(item) {
    const list = syls(item.jyut), cs = hanOf(item.han), W = 360, X = 22, n = list.length, w = (W - X - 8) / n, size = Math.min(76, w * .74), y = l => 196 - (l - 1) * 22;
    const lines = [1, 2, 3, 4, 5].map(l => `<path class="ln" d="M${X - 4} ${y(l)}H${W - 6}"/>${l === 5 || l === 1 ? `<text class="lv" x="2" y="${y(l) + 4}">${l === 5 ? "高" : "低"}</text>` : ""}`).join("");
    return `<div class="stave"><svg viewBox="0 0 ${W} 252" role="img" aria-label="${esc(item.han)} の声調の高さ。${esc(item.jyut)}">${lines}${list.map((s, i) => `<g data-k="${i}" transform="translate(${X + i * w} 0)"><rect width="${w}" height="252" fill="transparent"/><text class="ch" lang="zh-HK" text-anchor="middle" x="${w / 2}" y="${Math.min(y(s.t[0]), y(s.t[1])) - size * .2}" font-size="${size}">${esc(cs[i])}</text><path class="pt" d="${contour(s, w, y)}"/><text class="tn" text-anchor="middle" x="${w / 2}" y="${(y(s.t[0]) + y(s.t[1])) / 2 + 27}">${s.n}</text><text class="jy" text-anchor="middle" x="${w / 2}" y="243" font-size="18">${s.s}</text></g>`).join("")}</svg></div>`;
  }
  const shop = (item, i, core, closed, cta = "") => `<div class="shop${closed ? "" : " open"}" data-i="${i}"><div class="in"${closed ? " inert" : ""}>${line(item, core)}<p class="ja">${esc(item.ja)}</p>${item.note ? `<p class="nt">${esc(item.note)}</p>` : ""}<button type="button" class="again" aria-label="もう一度聞く：${esc(item.han)}">▶ 聞く</button></div><button type="button" class="gate"${closed ? "" : " tabindex=-1"}><span>${esc(item.ja)}</span>${cta}</button></div>`;
  function openGate(e) { if (e.classList.contains("open")) return; e.classList.add("open"); const inner = e.querySelector(".in"); inner.inert = false; const g = e.querySelector(".gate"); if (document.activeElement === g) inner.querySelector(".again").focus({ preventScroll: true }); g.tabIndex = -1; se.gate(); }
  function closeGate(e) { e.classList.remove("open"); e.querySelector(".in").inert = true; e.querySelector(".gate").tabIndex = 0; }
  // Meaning first, then the learner's own voice, then the answer: opening a shutter plays the line.
  function wireShops(root, items, prefix) {
    $$(".shop", root).forEach(e => { const it = items[+e.dataset.i], go = async () => { stop(); openGate(e); if (await speak(it, cells(e))) mark(prefix + e.dataset.i); }; e.querySelector(".gate").onclick = go; e.querySelector(".again").onclick = go; });
  }

  /* ---- progress ---- */
  const need = f => f === 0 ? ["g"] : f === 1 ? cur.pairs.map((_, i) => "p" + i) : f === 2 ? ["full"] : cur.talk.turns.map((_, i) => "t" + i);
  function mark(k) { heard.add(k); const got = mem.floors[cur.id] || (mem.floors[cur.id] = []); for (let f = 0; f < 4; f++) if (!got.includes(f) && need(f).every(x => heard.has(x))) { got.push(f); save(); panel(); if (f === floor) $("up")?.classList.add("land"); } }
  const litCount = () => words.filter(w => mem.lit[w.id]).length;

  /* ---- floors ---- */
  const head = (no, title, lead) => `<div class="no"><b>${no}</b><h2>${title}</h2></div><p class="lead">${lead}</p>`;
  const up = f => `<div class="row"><button type="button" class="go" id="up">${f === 3 ? "屋上へ" : `${f + 1}/F ${FLOORS[f + 1][1]}へ`}上がる</button></div>`;
  const views = [
    () => {
      const w = cur.word, box = $("floor");
      box.innerHTML = head("G/F", "一語", "字が立っている高さが、声の高さ。線のそばの数字は声調の番号（1〜6）。字にさわると一音ずつ鳴る。") + stave(w) + `<p class="mean">${cur.emoji} ${esc(w.ja)}</p><div class="row"><button type="button" class="go" id="say">▶ 声で聞く</button><button type="button" id="mel">♪ メロディだけ</button></div><div class="row"><button type="button" id="echo">3回まねる（聞く→言う）</button></div><p class="note">${esc(cur.tip)}</p><section class="ear"><h3>耳だめし</h3><p id="earMsg">メロディを聞いて、合う形をえらぶ。</p><div class="row"><button type="button" id="earPlay">♪ 問題を鳴らす</button></div><div class="two" id="two"></div></section>` + up(0);
      const ks = $$("[data-k]", box), js = w.jyut.split(" "), hs = hanOf(w.han);
      ks.forEach((g, i) => g.onclick = () => { stop(); speak({ han: hs[i], jyut: js[i] }, [g]); });
      $("say").onclick = async () => { stop(); if (await speak(w, ks)) mark("g"); };
      $("mel").onclick = () => { stop(); hum(w.jyut, ks); };
      $("echo").onclick = () => sequence([1, 2, 3], async n => { $("echo").textContent = `聞く ${n}/3`; const ok = await speak(w, ks); if (!ok) { reset(); return false; } mark("g"); $("echo").textContent = `言う ${n}/3`; const b = await breath(w); if (!b || n === 3) reset(); return b; });
      const reset = () => { if ($("echo")) $("echo").textContent = "3回まねる（聞く→言う）"; };
      ear(js);
    },
    () => {
      const box = $("floor"), core = cur.word.han;
      box.innerHTML = head("1/F", "組み合わせ", "意味を見て、広東語を口に出してからシャッターを開ける。") + `<div class="shops">${cur.pairs.map((p, i) => shop(p, i, core, true)).join("")}</div><div class="row"><button type="button" class="go" id="all">▶ 続けて聞いてまねる</button><button type="button" id="close">全部おろす</button></div>` + up(1);
      wireShops(box, cur.pairs, "p"); const ss = $$(".shop", box);
      $("all").onclick = () => sequence(cur.pairs, async (p, i) => { openGate(ss[i]); ss[i].scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" }); if (!await speak(p, cells(ss[i]))) return false; mark("p" + i); return breath(p); });
      $("close").onclick = () => { stop(); ss.forEach(closeGate); se.gate(); };
    },
    () => {
      const box = $("floor"), b = cur.build, all = hanOf(b.han).join(""), js = b.jyut.split(" ");
      const steps = b.steps.map(h => { const x = hanOf(h).join(""), at = all.indexOf(x); return { han: h, jyut: js.slice(at, at + x.length).join(" ") }; }).concat({ han: b.han, jyut: b.jyut });
      box.innerHTML = head("2/F", "文", "短いかたまりに、一段ずつ言葉を足して文にする。") + `<ol class="stairs">${steps.map((s, i) => `<li style="--i:${i}"><button type="button">${line(s, cur.word.han)}</button></li>`).join("")}</ol><p class="full">${esc(b.ja)}</p><div class="row"><button type="button" class="go" id="climb">▶ 一段ずつ上がる</button></div><h3 class="sub">同じ言葉で、ほかの文</h3><div class="shops">${cur.more.map((p, i) => shop(p, i, cur.word.han, true)).join("")}</div>` + up(2);
      const li = $$(".stairs li", box), step = async i => { li.forEach((x, k) => x.classList.toggle("on", k === i)); li[i].classList.add("seen"); const ok = await speak(steps[i], cells(li[i])); if (ok && i === steps.length - 1) mark("full"); return ok; };
      li.forEach((x, i) => x.firstChild.onclick = () => { stop(); step(i); });
      $("climb").onclick = () => sequence(steps, async (s, i) => await step(i) && (i === steps.length - 1 || await breath(s)));
      wireShops(box, cur.more, "m");
    },
    () => {
      const box = $("floor"), ts = cur.talk.turns;
      box.innerHTML = head("3/F", "会話", "2/Fの文が、会話の中に出てくる。") + `<p class="scene">${esc(cur.talk.scene)}</p><ol class="turns">${ts.map((t, i) => `<li class="turn ${t.who === "B" ? "b" : ""}"><span class="who">${t.who}</span>${shop(t, i, cur.word.han, false, "<small>言ってから開ける</small>")}</li>`).join("")}</ol><div class="row"><button type="button" class="go" id="through">▶ 通しで聞く</button></div><div class="row"><button type="button" data-role="A">Aになって話す</button><button type="button" data-role="B">Bになって話す</button></div>` + up(3);
      wireShops(box, ts, "t"); const li = $$(".turn", box), ss = $$(".shop", box);
      const show = i => { li.forEach((x, k) => x.classList.toggle("now", k === i)); li[i].scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" }); };
      const line1 = async i => { show(i); openGate(ss[i]); const ok = await speak(ts[i], cells(ss[i])); if (ok) mark("t" + i); return ok && await pause(320); };
      const end = ok => { if (ok) li.forEach(x => x.classList.remove("now")); return ok; };
      $("through").onclick = async () => end(await sequence(ts, (_, i) => line1(i)));
      $$("[data-role]", box).forEach(b => b.onclick = async () => {
        stop(); const me = b.dataset.role; ts.forEach((t, i) => t.who === me ? closeGate(ss[i]) : openGate(ss[i]));
        if (end(await sequence(ts, async (t, i) => { if (t.who !== me) return line1(i); show(i); const g = ss[i].querySelector(".gate"), old = g.onclick; const ok = await new Promise(r => { release = r; g.onclick = () => { release = null; r(true); }; }); g.onclick = old; return ok && line1(i); }))) toast("最後まで話せた。屋上で灯りをつけよう。");
      });
    },
    () => {
      const box = $("floor"), pair = cur.pairs[0], ls = [cur.word, pair, cur.build];
      box.innerHTML = head("R/F", "屋上", "一語が会話まで育った。最後にもう一度、下から通しで聞く。") + `<div class="neon">${ls.map(l => `<p lang="zh-HK">${esc(l.han)}</p>`).join("")}</div><div class="row"><button type="button" id="run">▶ 下から一気に聞く</button></div><button type="button" class="switch" id="switch"></button><div class="sky" id="sky"></div><div class="row"><button type="button" id="again">次の1語へ</button><button type="button" id="list">一覧へ</button></div>`;
      const ps = $$(".neon p", box), sw = $("switch"), paint = () => { const on = !!mem.lit[cur.id]; sw.setAttribute("aria-pressed", on); sw.textContent = on ? "灯りがついた" : "覚えた。この部屋の灯りをつける"; if (on) ps.forEach(p => p.classList.add("on")); sky(); };
      const sky = () => { let g = ""; words.forEach((w, i) => { const x = 6 + (i % 10) * 35, y = 8 + (i / 10 | 0) * 24; g += `<rect x="${x}" y="${y}" width="24" height="15" fill="${mem.lit[w.id] ? "#ffd23f" : "#2a3568"}"${w === cur ? ' stroke="#fff" stroke-width="2"' : ""}/>`; }); $("sky").innerHTML = `<svg viewBox="0 0 360 56" role="img" aria-label="${words.length}部屋のうち${litCount()}部屋に灯りがついた">${g}</svg>`; };
      $("run").onclick = async () => { ps.forEach(p => p.classList.remove("on")); if (await sequence(ls, async (l, i) => { ps[i].classList.add("on"); return await speak(l) && await pause(260); })) sequence(cur.talk.turns, async t => await speak(t) && await pause(260)); };
      sw.onclick = () => { if (mem.lit[cur.id]) delete mem.lit[cur.id]; else mem.lit[cur.id] = Date.now(); save(); se.clack(); if (!mem.lit[cur.id]) ps.forEach(p => p.classList.remove("on")); paint(); };
      $("again").onclick = random; $("list").onclick = () => { location.hash = ""; }; paint();
    }
  ];
  function ear(js) {
    const SWAP = { 1: [4, 6], 2: [4, 1], 3: [1, 4], 4: [1, 2], 5: [1, 4], 6: [1, 2] }; let answer = null;
    const deal = () => { const k = Math.random() * js.length | 0, to = SWAP[js[k].slice(-1)][Math.random() * 2 | 0], other = js.map((s, i) => i === k ? s.slice(0, -1) + to : s), pair = [js.join(" "), other.join(" ")]; if (Math.random() < .5) pair.reverse(); answer = Math.random() * 2 | 0; const w = 320 / js.length;
      $("two").innerHTML = pair.map((p, i) => `<button type="button" aria-label="形${i + 1}：声調 ${p.replace(/[a-z]/g, "")}"><svg viewBox="0 0 320 130" preserveAspectRatio="none" aria-hidden="true">${syls(p).map((s, n) => `<g transform="translate(${n * w} 0)"><path vector-effect="non-scaling-stroke" d="${contour(s, w, l => 115 - (l - 1) * 25)}"/></g>`).join("")}</svg>${syls(p).map((s, n) => `<em style="left:${(n + .5) / js.length * 100}%;top:calc(4px + (100% - 26px) * ${(115 - ((s.t[0] + s.t[1]) / 2 - 1) * 25) / 130})">${s.n}</em>`).join("")}</button>`).join(""); $("two").pair = pair; };
    const bs = () => $$("button", $("two")); let open = false;
    const ask = async fresh => { stop(); if (fresh) deal(); open = true; bindTwo(); $("earMsg").textContent = "どっちの形？"; $("earPlay").textContent = "♪ もう一度鳴らす"; await hum($("two").pair[answer]); };
    const bindTwo = () => bs().forEach((b, i) => b.onclick = () => {
      if (!open) { stop(); hum($("two").pair[i]); return; }
      open = false; stop(); const ok = i === answer, real = $("two").pair[answer] === js.join(" "); bs()[answer].classList.add("yes"); if (!ok) b.classList.add("no2"); ok ? se.ding() : se.clack();
      $("earMsg").textContent = (ok ? "正解。" : "こっちだった。") + (real ? `「${cur.word.han}」のメロディ。` : `「${cur.word.han}」ではない、にせものの音。`) + "形にさわると聞き比べられる。"; $("earPlay").textContent = "♪ 次の問題"; });
    deal(); bs().forEach(b => b.onclick = () => ask(false)); $("earPlay").onclick = () => ask(!open && $("two").querySelector(".yes"));
  }

  /* ---- lift ---- */
  function panel() { const got = mem.floors[cur.id] || []; $("panel").innerHTML = FLOORS.map(([n, t], f) => { const d = f === 4 ? mem.lit[cur.id] : got.includes(f); return `<button type="button" data-to="${f}" class="${d ? "done" : ""}"${f === floor ? ' aria-current="step"' : ""}${d ? ` aria-label="${n} ${t}、済み"` : ""}><b>${n}</b>${t}</button>`; }).join(""); $$("#panel button").forEach(b => b.onclick = () => ride(+b.dataset.to)); }
  let trip = 0;
  async function ride(to, first) {
    if (to === floor && !first) { $("ride").scrollIntoView({ block: "start" }); return; }
    stop(); const my = ++trip, from = first ? 0 : floor, shaft = document.querySelector(".shaft"); shaft.classList.add("shut"); $("floor").inert = true; floor = to; panel(); audio();
    try { history.replaceState(null, "", `#${cur.id}-${to}`); } catch {}
    if (!calm.matches) { await sleep(first ? 60 : 350); if (my !== trip) return; $("arrow").className = to > from ? "up" : to < from ? "down" : ""; for (let f = from; f !== to; f += Math.sign(to - from)) { $("ledText").textContent = FLOORS[f][0]; se.tick(); await sleep(130); if (my !== trip) return; } }
    $("arrow").className = ""; $("ledText").textContent = FLOORS[to][0] + (to < 4 ? " " + cur.word.han.slice(0, 4) : "");
    shaft.dataset.floor = $("panel").dataset.floor = $("floor").dataset.floor = to; views[to](); $("up") && ($("up").onclick = () => ride(floor + 1));
    if ($("ride").getBoundingClientRect().top < 0) $("ride").scrollIntoView({ block: "start" }); $("floor").inert = false; $("floor").focus({ preventScroll: true });
    se.ding(); await sleep(calm.matches ? 0 : 120); if (my === trip) shaft.classList.remove("shut");
  }
  let spinning = false;
  async function random() {
    if (spinning || !words.length) return; spinning = true; stop(); audio(); const pool = words.filter(w => w !== cur && w.id !== mem.last), dark = pool.filter(w => !mem.lit[w.id]), from = dark.length ? dark : pool, w = from[Math.random() * from.length | 0];
    const led = $("ride").hidden ? $("homeLed").firstElementChild : $("ledText"); if (!calm.matches) for (let i = 0; i < 11; i++) { led.textContent = words[(i * 7 + 3) % words.length].emoji; se.tick(); await sleep(45 + i * 9); } led.textContent = w.emoji; await sleep(calm.matches ? 0 : 260); spinning = false; location.hash = `${w.id}-0`;
  }

  /* ---- outside ---- */
  function home() {
    stop(); trip++; const n = litCount(); $("lit").textContent = `${words.length}部屋のうち ${n}部屋に灯り`; $("homeLed").firstElementChild.textContent = "G"; $$("#filter button").forEach(b => b.setAttribute("aria-pressed", b.dataset.f === filter));
    const show = words.filter(w => filter === "all" || !!mem.lit[w.id] === (filter === "lit"));
    $("rooms").innerHTML = show.map(w => { const got = mem.floors[w.id] || []; return `<li class="${mem.lit[w.id] ? "lit" : ""}">${w.id === mem.last ? CAT : ""}<button type="button" class="room" data-id="${w.id}" aria-label="${esc(w.word.han)}、${esc(w.word.ja)}。${got.length}階ぶん済み${mem.lit[w.id] ? "、灯りあり" : ""}"><span class="e" aria-hidden="true">${w.emoji}</span><b lang="zh-HK">${esc(w.word.han)}</b><small>${esc(w.word.ja)}</small><span class="dots" aria-hidden="true">${[0, 1, 2, 3].map(f => `<i class="${got.includes(f) ? "on" : ""}"></i>`).join("")}</span></button></li>`; }).join("");
    $("roofCat").innerHTML = $("rooms").querySelector(".cat") ? "" : CAT; $("empty").hidden = !!show.length; $("empty").textContent = filter === "lit" ? "灯りのついた部屋はまだない。屋上のスイッチでつけられる。" : "全部の部屋に灯りがついた。";
    $$(".room").forEach(b => b.onclick = () => { location.hash = `${b.dataset.id}-0`; });
  }
  function route() {
    const [, id, f] = location.hash.match(/^#(.+?)(?:-(\d))?$/) || [], w = words.find(x => x.id === id); $("home").hidden = !!w; $("ride").hidden = !w; document.title = (w ? w.word.han + "｜" : "") + "疊聲樓 | Quick Lab";
    if (!w) { cur = null; home(); return; }
    cur = w; heard = new Set(); mem.last = w.id; save(); scrollTo(0, 0); ride(Math.max(0, Math.min(4, +f || 0)), true);
  }

  const paintSe = () => { $("se").textContent = "効果音 " + (mem.se ? "ON" : "OFF"); $("se").setAttribute("aria-pressed", mem.se); }, paintSpeed = () => $("speed").setAttribute("aria-pressed", mem.slow);
  $("se").onclick = () => { mem.se = !mem.se; save(); paintSe(); se.ding(); }; $("speed").onclick = () => { mem.slow = !mem.slow; save(); paintSpeed(); };
  $("random").onclick = random; $("toHome").onclick = () => { location.hash = ""; }; $$("#filter button").forEach(b => b.onclick = () => { filter = b.dataset.f; home(); });
  function voices() { const v = window.ConversationAudio.voices(); $("voiceState").textContent = v.length ? `広東語の声が${v.length}件見つかりました。` : "広東語の声が見つかりません。端末の設定で広東語（香港）の読み上げ音声を追加すると、声で聞けます。それまではメロディで鳴らします。"; $("voice").innerHTML = '<option value="">自動</option>' + v.map(x => `<option value="${esc(x.voiceURI)}">${esc(x.name)}</option>`).join(""); $("voice").value = v.some(x => x.voiceURI === mem.voice) ? mem.voice : ""; }
  $("voice").onchange = e => { mem.voice = e.target.value; save(); }; voices(); window.speechSynthesis?.addEventListener?.("voiceschanged", voices);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); }); addEventListener("hashchange", route);
  paintSe(); paintSpeed();
  const load = window.STEPS_DATA ? Promise.resolve(window.STEPS_DATA) : fetch("./words.json?v=1").then(r => { if (!r.ok) throw r.status; return r.json(); });
  load.then(d => { words = d.words; route(); }).catch(() => { $("empty").hidden = false; $("empty").textContent = "教材を読み込めませんでした。通信を確認して、ページを開き直してください。"; });
})();
