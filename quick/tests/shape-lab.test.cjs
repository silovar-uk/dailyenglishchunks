// Dependency-free regression tests. Browser layout/IME require real-device testing.
"use strict";
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../shape-lab.js"),"utf8");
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
 const stored={"quick-lab-v1":"legacy"};
 const localStorage={getItem:k=>stored[k]||null,setItem:(k,v)=>stored[k]=v};const window={};
 new Function("document","window","localStorage","confirm",source)(document,window,localStorage,()=>true);
 const dialog=document.getElementById("shapeLabDialog");
 const entry=document.getElementById("shapeLabEntry");
 const bridge=document.getElementById("shapeLabMistake");
 const find=(f)=>{const n=nodes(dialog).find(f);assert(n,"expected UI node");return n};
 const clickText=(t)=>find(n=>n.tagName==="button"&&n.textContent===t).click();
 entry.click();assert(dialog.open,"open");assert(dialog.textContent.includes("補助字形図鑑"),"catalog");clickText("今日の10問を始める");
 assert(dialog.textContent.includes("1 / 10"),"daily session");
 const first=nodes(dialog).find(n=>n.tagName==="button"&&n.className==="sl-option");assert(first,"daily options");first.click();const before=stored["quick-lab-shapes-v1"];first.click();assert(stored["quick-lab-shapes-v1"]===before,"no double answer");dialog.close();entry.click();assert(dialog.textContent.includes("1 / 10"),"resume daily");dialog.close();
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
 window.QuickShapeLab.showMistake({han:"未",code:"JD"},"MD");assert(bridge.textContent.includes("字形ラボ"),"unknown mapping fallback");
 return true;
};
test("shape lab modal, daily resume, targeted micro lesson and isolated storage",()=>smoke(src,assert.ok));
