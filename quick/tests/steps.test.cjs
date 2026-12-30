"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const { words } = JSON.parse(fs.readFileSync(path.join(__dirname, "../steps/words.json"), "utf8"));
const han = s => [...s].filter(c => /\p{Script=Han}/u.test(c)), ids = new Set();
for (const w of words) {
  assert.match(w.id, /^[a-z][a-z-]*$/); assert.ok(!ids.has(w.id), "duplicate " + w.id); ids.add(w.id);
  assert.ok(w.emoji && w.category && w.tip && w.talk.scene, w.id);
  assert.ok(w.pairs.length >= 3 && w.more.length >= 1 && w.talk.turns.length >= 2, w.id);
  for (const x of [w.word, w.build, ...w.pairs, ...w.more, ...w.talk.turns]) {
    const j = x.jyut.split(" "); assert.ok(x.ja, x.han); assert.equal(han(x.han).length, j.length, x.han);
    j.forEach(s => assert.match(s, /^[a-z]{1,6}[1-6]$/, x.han));
  }
  const steps = [...w.build.steps, w.build.han].map(s => han(s).join("")); assert.equal(steps[0], w.word.han);
  steps.forEach((s, i) => i && assert.ok(s.includes(steps[i - 1]), w.id + " step " + i));
  assert.ok(w.talk.turns.every(t => /^[AB]$/.test(t.who)) && w.talk.turns.some(t => han(t.han).join("").includes(steps.at(-2))), w.id + " talk");
}
console.log(`steps: ${words.length} words OK`);
