"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
require("../tone-wave.js");
const { phrases } = JSON.parse(fs.readFileSync(path.join(__dirname, "../my/data/phrases.json"), "utf8"));
for (const p of phrases) for (const s of p.jyutping.split(" ")) assert.match(QuickTones.path(s), /^M[\d.]+ \d+(L[\d.]+ [\d.]+){1,2}$/, s);
assert.notEqual(QuickTones.path("sik1"), QuickTones.path("si1"), "checked syllables are drawn shorter");
