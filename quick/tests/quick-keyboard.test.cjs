"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
const extract=html.slice(html.indexOf("function quickKeyAction("),html.indexOf('document.addEventListener("keydown",e=>{const target=e.target'));
const action=new Function(extract+"\nreturn quickKeyAction")();
test("preserve native keyboard activation and scope Quick shortcuts",()=>{
 const cases=[
 ["Enter",{interactive:true,keyboard:true,inQuiz:true},null],
 [" ",{interactive:true,keyboard:true,inQuiz:true},null],
 ["a",{interactive:true,keyboard:true,inQuiz:true},"append"],
 ["Enter",{inQuiz:true,answered:true},"next"],
 ["Enter",{bodyTarget:true,complete:true},"next"],
 ["Backspace",{bodyTarget:true,complete:true},null],
 ["a",{inQuiz:true,modal:true},null],
 ["Enter",{typeInput:true},"check"],
 ["Enter",{typeInput:true,modified:true},null],
 ["a",{bodyTarget:true,modified:true},null],
 ["z",{inQuiz:true},null],
 ["x",{inQuiz:true},null],
 ["y",{inQuiz:true},"append"],
 ["Enter",{interactive:true,inQuiz:true},null],
 ["a",{inQuiz:false},null],
 ["Enter",{editable:true,inQuiz:true},null],
 ["a",{inQuiz:true,composing:true},null],
 ["a",{inQuiz:true,answered:true},null],
 ["Backspace",{inQuiz:true},"erase"]
 ];
 for(const [k,opts,want] of cases)assert.equal(action(k,opts),want,k+" "+JSON.stringify(opts));
});
test("victory overlay honors reduced motion and can be dismissed",()=>{
 assert.match(html,/function scheduleVictory\(han,combo\)\{\s*clearVictory\(\);if\(reducedMotion\(\)\)return;/);
 assert.match(html,/document.addEventListener\("pointerdown",\(\)=>clearVictory\(\),true\)/);
 assert.match(html,/window.QuickBeforeShapeLab=\(\)=>\{clearVictory\(\)/);
 assert.match(html,/quickFxTimer=setTimeout\(clearVictory,900\)/);
});
