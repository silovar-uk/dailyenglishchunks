/* Optional real-browser checks; run from repo root:
   npm install --no-save --no-package-lock playwright
   npx playwright install chromium
   node quick/browser-check.cjs
   Run with QUICK_BROWSER=webkit after installing webkit for additional coverage. */
"use strict";
const {chromium,webkit}=require("playwright"),assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs/promises"),path=require("node:path");
const root=__dirname;
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css",".svg":"image/svg+xml",".json":"application/json",".txt":"text/plain"};
const server=http.createServer(async(req,res)=>{
 try{let pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);if(pathname==="/")pathname="/index.html";
 const file=path.resolve(root,"."+pathname);if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
 const body=await fs.readFile(file);res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream"}).end(body);
 }catch{res.writeHead(404).end()}
});
async function check(browser,viewport,reducedMotion){
 const context=await browser.newContext({viewport,reducedMotion,hasTouch:viewport.width<500});
 const page=await context.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 // The test does not depend on external dictionaries or network audio.
 await page.route("**/*",route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
 try{
 await page.goto("http://127.0.0.1:"+server.address().port+"/",{waitUntil:"domcontentloaded"});
 await page.waitForFunction(()=>window.QuickShapeLab?.version>=8);
 await page.locator("#quickQuiz").scrollIntoViewIfNeeded();
 const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1);
 assert.equal(await overflow(),false,"document overflow");
 const sizes=await page.locator("#keyboard button").evaluateAll(ns=>ns.map(n=>({w:n.getBoundingClientRect().width,h:n.getBoundingClientRect().height})));
 assert.equal(sizes.length,24);
 assert.ok(sizes.every(s=>s.w>=43&&s.h>=43),"keyboard tap target size");
 const code=await page.evaluate(()=>current().code);
 const first=page.locator('#keyboard button[data-key="'+code[0]+'"]');
 await first.focus();await page.keyboard.press("Enter");
 assert.equal(await page.locator("#slot0 .slot-value").textContent(),await page.evaluate(()=>ROOTS[current().code[0]]+" "+current().code[0]),"native Enter activates key");
 if(code.length===2){assert.equal(await page.locator("#quickQuiz").getAttribute("data-stage"),"last");await page.keyboard.press(code[1])}
 assert.equal(await page.locator("#quickQuiz").getAttribute("data-stage"),"check");
 await page.locator("#check").click();
 await page.waitForFunction(()=>document.querySelector("#quickQuiz").dataset.stage==="result");
 assert.equal(await page.locator("#next").evaluate(n=>n===document.activeElement),true,"focus next");
 assert.ok(await page.locator("#glyph").isVisible(),"original glyph remains");
 assert.ok((await page.locator("#answerBrief").textContent()).includes("正解"));
 if(reducedMotion==="reduce"){await page.waitForTimeout(120);assert.equal(await page.locator("#quickFxOverlay").count(),0,"no reduced-motion overlay")}
 await page.locator("#next").click();
 assert.equal(await page.locator("#quickFxOverlay").count(),0,"next dismisses overlay");
 await page.locator("#shapeLabEntry").click();
 const dialog=page.locator("#shapeLabDialog");await dialog.waitFor({state:"visible"});
 const box=await dialog.boundingBox();assert.ok(box.width<=viewport.width+1&&box.height<=viewport.height+1,"dialog fits viewport");
 await dialog.getByRole("button",{name:"今日の10問を始める",exact:true}).click();
 const panel=dialog.locator(".sl-question");
 const panelY=await panel.evaluate(n=>n.offsetTop);
 const opts=dialog.locator(".sl-option");const heights=await opts.evaluateAll(ns=>ns.map(n=>n.offsetHeight));
 await page.keyboard.press("1");await dialog.getByRole("button",{name:"次の問題 →",exact:true}).waitFor();
 assert.equal(await panel.evaluate(n=>n.offsetTop),panelY,"question stays in place");
 assert.deepEqual(await opts.evaluateAll(ns=>ns.map(n=>n.offsetHeight)),heights,"options stay same height");
 assert.ok(await dialog.getByRole("button",{name:"次の問題 →",exact:true}).evaluate(n=>n===document.activeElement),"focus advances");
 await page.keyboard.press("Enter");
 assert.ok((await dialog.textContent()).includes("2 / 10"),"native next button advances once");
 await page.keyboard.press("Escape");await dialog.waitFor({state:"hidden"});
 assert.equal(await page.locator("#shapeLabEntry").evaluate(n=>n===document.activeElement),true,"restore modal opener");
 assert.equal(await overflow(),false,"no horizontal overflow after practice");
 // Inspect the internal E reference: actual external SVG symbols must load in both engines.
 await page.locator("#shapeLabEntry").click();
 await dialog.getByRole("button",{name:"中断",exact:true}).click();
 await dialog.getByRole("button",{name:"図鑑",exact:true}).click();
 await dialog.getByRole("button",{name:/^水 E 字形図鑑/}).click();
 await dialog.getByRole("button",{name:/第5代で追加された水系の形/}).click();
 const xray=dialog.locator(".sl-xray");
 await xray.scrollIntoViewIfNeeded();
 assert.ok((await xray.textContent()).includes("倉頡 SEHQ → 速成 SQ"));
 const checkSvg=async(suffix)=>{
  const use=xray.locator("svg use");
  assert.ok((await use.getAttribute("href")).endsWith(suffix));
  await page.waitForFunction(()=>{const svg=document.querySelector(".sl-xray svg");try{const b=svg?.getBBox();return b&&b.width>0&&b.height>0}catch{return false}});
 };
 await checkSvg("#s7280-internal");
 await xray.getByRole("button",{name:"単独字形",exact:true}).click();
 await checkSvg("#e-v5");
 await xray.getByRole("button",{name:"漢字全体",exact:true}).click();
 assert.equal(await xray.locator(".sl-xray-tap").textContent(),"犀");
 await xray.getByRole("button",{name:"次の例字 →",exact:true}).click();
 assert.equal(await xray.getByRole("button",{name:"筆画強調",exact:true}).isDisabled(),true);
 assert.equal(await overflow(),false,"no horizontal overflow in xray");
 await page.keyboard.press("Escape");await dialog.waitFor({state:"hidden"});
 assert.deepEqual(errors,[],"uncaught browser errors");
 console.log("PASS",viewport.width+"x"+viewport.height,reducedMotion);
 }finally{await context.close()}
}
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));let browser;
 try{browser=await (process.env.QUICK_BROWSER==="webkit"?webkit:chromium).launch({headless:true});
 for(const viewport of [{width:320,height:568},{width:375,height:667},{width:390,height:844},{width:430,height:932},{width:844,height:390},{width:1280,height:800}])await check(browser,viewport,"reduce");
 await check(browser,{width:390,height:844},"no-preference");
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
