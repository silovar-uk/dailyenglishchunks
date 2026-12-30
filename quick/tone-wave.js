/* Pitch line and tone number above each jyutping syllable. Shapes match 疊聲樓 (steps/).
   QuickTones.wave("naai5 caa4", "reading") -> element whose textContent stays "naai5 caa4":
   the number is drawn by CSS, because town.js reads the text of these cards. */
(g => {
  "use strict";
  const TONE = { 1: [5, 5], 2: [2, 5], 3: [3, 3], 4: [2, 1], 5: [2, 3], 6: [2, 2] }, y = l => 18 - (l - 1) * 4;
  function path(s) {
    const [a, b] = TONE[s.slice(-1)], x = /[ptk][1-6]$/.test(s) ? 7.4 : 1.8, w = 26 - x * 2;
    return `M${x} ${y(a)}` + (a === b ? "" : `L${(x + w * .25).toFixed(1)} ${(y(a + (b - a) * .1)).toFixed(1)}`) + `L${(26 - x).toFixed(1)} ${y(b)}`;
  }
  function wave(jyut, cls = "", tag = "div") {
    const box = document.createElement(tag); box.className = (cls + " tone-wave").trim();
    jyut.trim().split(/\s+/).forEach((s, i) => {
      if (i) box.append(" ");
      const c = document.createElement("span");
      if (TONE[s.slice(-1)]) { c.dataset.n = s.slice(-1); c.style.setProperty("--y", Math.max(0, Math.min(10, y(TONE[s.slice(-1)][1]) - 6)) + "px"); c.innerHTML = `<svg viewBox="0 0 26 20" width="26" height="20" aria-hidden="true"><path d="${path(s)}"/></svg>`; }
      c.append(s); box.append(c);
    });
    return box;
  }
  g.QuickTones = Object.freeze({ wave, path });
})(typeof window === "undefined" ? globalThis : window);
