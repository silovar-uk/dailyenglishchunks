// Dependency-free regression tests. Browser layout/IME require real-device testing.
"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const dataset=fs.readFileSync(path.join(__dirname,"../shape-lab-data.js"),"utf8");
const src=dataset+"\n"+fs.readFileSync(path.join(__dirname,"../shape-lab.js"),"utf8");
const smoke=function smoke(source,assert){
 class Node {
 constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.style={};this.handlers={};this.open=false;this.classList={add:()=>{}};this._text="";}
 set textContent(t){this._text=String(t);this.children=[]}
 get textContent(){return this._text+this.children.map(c=>c.textContent??"").join("")}
 append(...nodes){this.children.push(...nodes.map(x=>typeof x==="string"?Object.assign(new Node("#text"),{textContent:x}):x))}
 replaceChildren(...nodes){this._text="";this.children=[];this.append(...nodes)}
 after(n){document.body.append(n)} before(n){document.body.append(n)}
 setAttribute(k,v){this.attributes[k]=String(v)} addEventListener(k,fn){(this.handlers[k]??=[]).push(fn)}
 click(){if(!this.disabled)for(const f of this.handlers.click||[])f({})}
 focus(){document.activeElement=this}
 showModal(){this.open=true}
 close(){this.open=false;for(const f of this.handlers.close||[])f({})}
 }
 const nodes=n=>[n,...n.children.flatMap(nodes)];
 const document={head:new Node("head"),body:new Node("body"),createElement:t=>new Node(t),createElementNS:(ns,t)=>new Node(t),createTextNode:t=>Object.assign(new Node("#text"),{textContent:t}),addEventListener:()=>{},getElementById(id){return nodes(this.body).find(n=>n.id===id)},activeElement:null};
 for(const id of ["quickLearningNav","next"]){const n=new Node("div");n.id=id;document.body.append(n)}
 const stored={"quick-lab-v1":"legacy","quick-lab-shapes-v1":JSON.stringify({version:1,items:{"u-hook":{attempts:6,wins:0,level:1,seen:[],confusion:{V:6},due:"2000-01-01",direct:false,applied:false}}})};
 const localStorage={getItem:k=>stored[k]||null,setItem:(k,v)=>stored[k]=v};const window={};
 new Function("document","window","localStorage","confirm",source)(document,window,localStorage,()=>true);
 const dialog=document.getElementById("shapeLabDialog");
 const entry=document.getElementById("shapeLabEntry");
 const bridge=document.getElementById("shapeLabMistake");
 const find=(f)=>{const n=nodes(dialog).find(f);assert(n,"expected UI node");return n};
 const clickText=(t)=>find(n=>n.tagName==="button"&&n.textContent===t).click();
 entry.click();assert(dialog.open,"open");assert(dialog.textContent.includes("今日のおすすめ"),"home");clickText("図鑑");assert(dialog.textContent.includes("24 / 24 字根収録"),"all roots");assert(nodes(dialog).filter(n=>n.className==="sl-atlas-root").length===24,"visual roots");find(n=>n.className==="sl-atlas-root"&&n.attributes["aria-label"].startsWith("女 V")).click();assert(nodes(dialog).filter(n=>n.className==="sl-atlas-tile").length>=2,"visual index");clickText("未学習");assert(nodes(dialog).filter(n=>n.className==="sl-atlas-tile").every(n=>n.attributes["aria-label"].includes("未学習")),"filter");clickText("すべて");find(n=>n.className==="sl-atlas-tile"&&n.attributes["aria-label"].includes("辰・艮")).click();assert(dialog.textContent.includes("この字形の記録"),"detail");const more=nodes(dialog).find(n=>n.tagName==="button"&&n.textContent.startsWith("残りの例字を見る"));assert(more&&more.attributes["aria-expanded"]==="false","collapsed examples");more.click();assert(more.attributes["aria-expanded"]==="true","expanded examples");clickText("この形だけ3問練習");assert(dialog.textContent.includes("字形の集中練習"),"focused session");clickText("中断");assert(dialog.open&&dialog.textContent.includes("この字形の記録"),"return detail");clickText("← 字形一覧へ");clickText("← 図鑑へ");find(n=>n.className==="sl-atlas-root"&&n.attributes["aria-label"].startsWith("水 E")).click();find(n=>n.className==="sl-atlas-tile"&&n.attributes["aria-label"].includes("第5代で追加")).click();assert(dialog.textContent.includes("字形レントゲン"),"xray card");const xray=find(n=>n.className==="sl-card sl-xray");assert(xray.textContent.includes("倉頡 SEHQ → 速成 SQ"),"internal code");const modeBtn=t=>nodes(xray).find(n=>n.tagName==="button"&&n.textContent===t);assert(modeBtn("筆画強調").attributes["aria-pressed"]==="true","initial highlight");assert(nodes(xray).some(n=>n.tagName==="use"&&n.attributes.href.endsWith("s7280-internal")),"internal overlay");clickText("漢字全体");assert(modeBtn("漢字全体").attributes["aria-pressed"]==="true","whole mode");clickText("単独字形");assert(nodes(xray).some(n=>n.tagName==="use"&&n.attributes.href.endsWith("#e-v5")),"isolated view");clickText("次の例字 →");assert(modeBtn("筆画強調").disabled,"unavailable highlight disabled");assert(xray.textContent.includes("遲"),"next example");assert(!nodes(dialog).some(n=>n.tagName==="button"&&n.textContent.includes("問練習")),"internal not quiz");clickText("← 字形一覧へ");clickText("← 図鑑へ");find(n=>n.className==="sl-atlas-root"&&n.attributes["aria-label"].startsWith("月 B")).click();find(n=>n.className==="sl-atlas-tile"&&n.attributes["aria-label"].includes("横長の覆い形")).click();assert(dialog.textContent.includes("典拠照合済み抽出図"),"reviewed label");assert(dialog.textContent.includes("専門家による独立校閲は未実施"),"review scope");clickText("この形だけ3問練習");assert(dialog.textContent.includes("この部品はどの字根"),"new standalone direct question");assert(nodes(dialog).some(n=>n.tagName==="use"&&n.attributes.href.endsWith("#b-flat")),"promoted SVG");clickText("中断");clickText("← 字形一覧へ");clickText("← 図鑑へ");clickText("練習");assert(window.QuickShapeLab.coverage().direct===77,"77 direct");assert(window.QuickShapeLab.coverage().preview===29,"29 references");assert(window.QuickShapeLab.coverage().patterns>=60,"expanded runtime dataset");clickText("今日の10問を始める");
 assert(dialog.textContent.includes("1 / 10"),"daily session");
 const first=nodes(dialog).find(n=>n.tagName==="button"&&n.className==="sl-option");assert(first,"daily options");const stablePanel=find(n=>n.className==="sl-card sl-question");const hint=find(n=>n.tagName==="button"&&n.textContent==="ヒント");assert(hint.className==="sl-quiet","hint not primary");assert(find(n=>n.className==="sl-feedback").hidden,"no reserved feedback before answering");first.click();assert(find(n=>n.className==="sl-card sl-question")===stablePanel,"glyph DOM preserved");assert(find(n=>n.className==="sl-footer").textContent.includes("次の問題"),"next in fixed footer");const before=stored["quick-lab-shapes-v1"];first.click();assert(stored["quick-lab-shapes-v1"]===before,"no double answer");dialog.close();entry.click();assert(dialog.textContent.includes("1 / 10"),"resume daily");dialog.close();
 window.QuickShapeLab.showMistake({han:"晨",code:"AV"},"AK");assert(!bridge.hidden,"mistake link");assert(bridge.textContent.includes("女"),"specific V");bridge.children[0].click();
 assert(dialog.open&&dialog.textContent.includes("3問ミニレッスン"),"micro session");
 find(n=>n.tagName==="button"&&n.attributes["aria-label"]==="女 V").click();
 clickText("次の問題 →");
 find(n=>n.tagName==="button"&&n.attributes["aria-label"]?.includes("辰・艮などに現れる末尾形")).click();
 clickText("次の問題 →");
 assert(!dialog.textContent.includes("晨")||dialog.textContent.includes("強調なしで考えよう"),"transfer question");
 find(n=>n.tagName==="button"&&n.attributes["aria-label"]==="女 V").click();
 clickText("結果を見る");assert(dialog.textContent.includes("3 / 3 正解"),"micro results");
 clickText("元の速成問題へ戻る");assert(!dialog.open,"returns to speed quiz");
 const p=JSON.parse(stored["quick-lab-shapes-v1"]).items["v-tail"];assert(p.wins>=3&&p.level===3,"mastery evidence");
 assert(stored["quick-lab-v1"]==="legacy","legacy data unchanged");
 entry.click();assert(dialog.textContent.includes("1 / 10"),"daily session restored");dialog.close();
 window.QuickShapeLab.clearMistake();assert(bridge.hidden,"clear bridge");
 entry.click();clickText("中断");const cv=window.QuickShapeLab.coverage();assert(cv.materials>=1200,"material target");assert(cv.quizPatterns>=100,"quiz pattern target");assert(cv.comparison>=20,"contrast count");clickText("似た形を見分ける（"+cv.comparison+"問）");assert(dialog.textContent.includes("似た字形を見分けよう"),"contrast prompt");const contrast=nodes(dialog).filter(n=>n.tagName==="button"&&n.className==="sl-option");assert(contrast.length===2,"two choices");assert(contrast.some(n=>n.attributes["aria-label"]==="山 U")&&contrast.some(n=>n.attributes["aria-label"]==="女 V"),"legacy weak pair prioritized");contrast[0].click();assert(dialog.textContent.includes("次の問題"),"comparison feedback");dialog.close();
 entry.click();clickText("中断");clickText("記録");assert(dialog.textContent.includes("出題形式別の自力正答率"),"analysis screen");clickText("このペアを2問練習");assert(dialog.textContent.includes("1 / 2"),"pair session");assert(nodes(dialog).filter(n=>n.className==="sl-option").every(n=>["山 U","女 V"].includes(n.attributes["aria-label"])),"target pair");clickText("中断");assert(dialog.textContent.includes("出題形式別の自力正答率"),"return analysis");clickText("← 字形ラボへ");
 const previously=new Set(JSON.parse(stored["quick-lab-shapes-v1"]).exposed);
 clickText("未表示漢字チャレンジ（最大10問）");assert(dialog.textContent.includes("未表示漢字チャレンジ"),"transfer screen");
 const shown=new Set();for(let i=0;i<10;i++){
 const panel=find(n=>n.className==="sl-card sl-question");const glyph=find(n=>n.className==="sl-glyph"&&panel.children.includes(n)).textContent;
 assert(glyph&&!previously.has(glyph)&&!shown.has(glyph),"transfer question not previously shown");shown.add(glyph);
 if(i===0){assert(!nodes(dialog).some(n=>n.tagName==="button"&&n.textContent.includes("レントゲン")),"no answer aid before response");clickText("ヒント");}const opt=nodes(dialog).filter(n=>n.tagName==="button"&&n.className==="sl-option");opt[0].click();
 if(i===0){const record=stored["quick-lab-shapes-v1"],toggle=find(n=>n.tagName==="button"&&n.textContent==="この漢字の字形レントゲンを見る");assert(toggle.attributes["aria-expanded"]==="false","xray collapsed");toggle.click();const xr=find(n=>n.className==="sl-card sl-xray");assert(xr.textContent.includes(glyph),"xray uses current question");assert(!nodes(xr).some(n=>n.tagName==="button"&&n.textContent==="次の例字 →"),"no other examples in challenge");clickText("漢字全体");clickText("単独字形");assert(stored["quick-lab-shapes-v1"]===record,"xray does not change scoring or exposure");toggle.click();assert(toggle.attributes["aria-expanded"]==="false","xray closes");toggle.click();assert(find(n=>n.className==="sl-card sl-xray")===xr,"xray view retained");}
 const nextButton=nodes(dialog).find(n=>n.tagName==="button"&&n.textContent==="次の問題 →");if(!nextButton){clickText("結果を見る");break;}nextButton.click();
 }
 assert(dialog.textContent.includes("ヒントなし正解"),"transfer result");const saved=JSON.parse(stored["quick-lab-shapes-v1"]);assert([...shown].every(h=>saved.exposed.includes(h)),"exposure persisted");assert(Object.values(saved.items).reduce((n,p)=>n+(p.formats?.transfer?.attempts||0),0)===shown.size,"transfer format stats");clickText("字形ラボへ戻る");dialog.close();
 window.QuickShapeLab.showMistake({han:"龘",code:"YP"},"MP");assert(bridge.textContent.includes("字形ラボ"),"unknown mapping fallback");
 return true;
};
test("shape lab modal, daily resume, targeted micro lesson and isolated storage",()=>smoke(src,assert.ok));

test("curriculum coverage and data integrity",()=>{
 const win={}; new Function("window",dataset+"\n"+fs.readFileSync(path.join(__dirname,"../data.js"),"utf8"))(win);
 const shapes=win.QUICK_SHAPE_DATA, roots=win.QUICK_SHAPE_ROOTS, corpus=win.QUICK_DATA, byHan=new Map(corpus.map(x=>[x.han,x]));
 assert.equal(new Set(shapes.map(s=>s.key)).size,24);assert.equal(shapes.filter(s=>s.kind==="basic").length,24);assert.equal(new Set(shapes.map(s=>s.id)).size,shapes.length);assert.ok(shapes.length>=100);assert.ok(shapes.filter(s=>!s.referenceOnly).length>=100);assert.ok(shapes.filter(s=>s.referenceOnly).every(s=>s.contextOnly&&!s.examples.length));assert.ok(shapes.filter(s=>s.contextOnly&&!s.referenceOnly).every(s=>s.examples.length>0));
 const slots=new Set();for(const s of shapes){assert.ok(roots[s.key]);assert.ok(s.kind==="basic"||s.kind==="auxiliary");assert.ok(s.source.startsWith("https://"));for(const e of s.examples){const id=e.han+":"+e.side;assert.ok(!slots.has(id),"duplicate "+id);slots.add(id);assert.equal(e.side==="first"?e.code[0]:e.code.at(-1),s.key);if(byHan.has(e.han))assert.equal(e.code,byHan.get(e.han).cangjie);}}
 assert.ok(slots.size>=830);const sprite=fs.readFileSync(path.join(__dirname,"../shape-lab-parts.svg"),"utf8");for(const s of shapes.filter(x=>x.asset)){assert.ok(sprite.includes('id="'+s.asset.id+'"'));assert.equal(s.contextOnly,false);}console.log("Shape Lab coverage:",shapes.length,"patterns,",slots.size,"example slots, 24 roots");
});


test("candidate standalone diagrams are reproducible and only source-crosschecked ones enter quizzes",()=>{
 const build=require("../build-shape-assets.cjs"),read=p=>fs.readFileSync(path.join(__dirname,"../",p),"utf8");
 const manifest=JSON.parse(read("shape-extraction.json")),result=build(manifest,read),win={};new Function("window",dataset)(win);
 assert.equal(result.svg,read("shape-lab-preview-parts.svg"));assert.equal(manifest.length,33);
 for(const s of win.QUICK_SHAPE_DATA.filter(x=>x.previewAsset)){assert.equal(s.contextOnly,!s.standaloneReview);assert.equal(s.referenceOnly,s.id==='e-v5');assert.deepEqual(s.previewAsset,result.assets[s.id]);assert.ok([...s.examples,...(s.internalExamples||[])].some(e=>e.han===s.previewAsset.sourceCharacter&&e.side===s.previewAsset.side));}
 assert.equal(win.QUICK_SHAPE_DATA.filter(x=>x.previewAsset).length,33);assert.equal(win.QUICK_SHAPE_DATA.filter(x=>!x.contextOnly&&!x.referenceOnly).length,77);
});


test("new outline source reproduces candidate context without promoting unreviewed quiz highlights",()=>{
 const read=p=>fs.readFileSync(path.join(__dirname,"../",p),"utf8"),build=require("../build-shape-assets.cjs"),records=JSON.parse(read("shape-candidate-strokes.json"));
 assert.equal(records.length,27);assert.equal(build.buildContext(records),read("shape-lab-candidate-context.svg"));
 const win={};new Function("window",dataset)(win);for(const r of records){const s=win.QUICK_SHAPE_DATA.find(x=>x.id===r.id);assert.equal(s.previewAsset.sourceCharacter,r.han);assert.equal(s.previewAsset.sourceFile,"quick/shape-lab-candidate-context.svg");assert.equal(s.contextOnly,!s.standaloneReview);assert.ok(r.source.startsWith("https://github.com/chanind/hanzi-writer-data/"));}
});


test("all 106 families have diagrams and internal E stays outside quizzes",()=>{
 const win={};new Function("window",dataset)(win);const shapes=win.QUICK_SHAPE_DATA;
 assert.equal(shapes.filter(s=>!s.contextOnly||s.previewAsset).length,106);
 assert.deepEqual(shapes.filter(s=>s.contextOnly&&!s.previewAsset).map(s=>s.id),[]);
 assert.equal(shapes.find(s=>s.id==="e-v5").referenceOnly,true);
 assert.match(shapes.find(s=>s.id==="u-bowl").previewAsset.caution,/余分な線/);
 assert.equal(shapes.filter(s=>s.previewAsset&&s.contextOnly).length,29);
});


test("internal E is illustrated but not an endpoint or standalone quiz",()=>{
 const win={};new Function("window",dataset)(win);const s=win.QUICK_SHAPE_DATA.find(s=>s.id==="e-v5");assert.equal(s.referenceOnly,true);assert.equal(s.contextOnly,true);assert.equal(s.examples.length,0);assert.equal(s.previewAsset.side,"internal");assert.equal(s.internalExamples.length,4);for(const e of s.internalExamples){assert.equal(e.side,"internal");assert.ok(e.code.slice(1,-1).includes("E"));}assert.equal(s.internalExamples[0].code,"SEHQ");
});


test("four source-crosschecked diagrams are eligible without changing original overlay registry",()=>{
 const win={};new Function("window",dataset)(win);const shapes=win.QUICK_SHAPE_DATA,records=JSON.parse(fs.readFileSync(path.join(__dirname,"../shape-candidate-strokes.json"),"utf8"));const reviewed=shapes.filter(s=>s.standaloneReview);
 assert.deepEqual(reviewed.map(s=>s.id).sort(),["b-diagonal","b-flat","n-down","p-bottom"]);
 for(const s of reviewed){const r=records.find(x=>x.id===s.id),v=s.standaloneReview,e=s.examples.find(x=>x.han===r.han&&x.side===r.side);assert.equal(s.contextOnly,false);assert.equal(s.referenceOnly,false);assert.equal(v.sourceCharacter,r.han);assert.deepEqual(v.indices,r.indices);assert.equal(v.codeSource,e.source);assert.equal(v.rootSource,s.source);assert.equal(v.humanReview,false);assert.ok(v.basis);assert.equal(s.reviewStatus,"source-crosschecked-extraction");}
});
