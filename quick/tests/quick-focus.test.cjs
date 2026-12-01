// Phase 5-2: ordinary quiz input/result states, without a browser layout dependency.
const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"),path=require("node:path");
const verify=function verify(html,assert){
 const roots={A:"日",B:"月",D:"木",J:"十",V:"女"};
 class Node{constructor(){this.dataset={};this.attributes={};this.children=[];this.flags=new Set();this.textContent="";this.classList={toggle:(k,v)=>v?this.flags.add(k):this.flags.delete(k),add:k=>this.flags.add(k),remove:k=>this.flags.delete(k),contains:k=>this.flags.has(k)};this.parts={};}querySelector(k){return this.parts[k]??=new Node()}querySelectorAll(){return this.children}setAttribute(k,v){this.attributes[k]=v}append(...n){this.children.push(...n)}replaceChildren(...n){this.children=n}}
 const nodes={};const $=id=>nodes[id]??=new Node();
 $("slot0").parentElement=new Node();$("slot1").parentElement=$("slot0").parentElement;
 for(const k of Object.keys(roots)){const b=new Node();b.dataset.key=k;$("keyboard").children.push(b)}
 const state={q:{code:"AV",han:"晨"},typed:"",done:false};const motion=[];
 const window={QuickMotion:{fillSlot:i=>motion.push(["fill",i]),clearSlot:i=>motion.push(["clear",i])}};
 const document={createElement:()=>new Node()};
 const slots=html.slice(html.indexOf("function slots("),html.indexOf("function render()"));
 const brief=html.slice(html.indexOf("function resultSide("),html.indexOf("/* The original glyph"));
 const hint=html.match(/\$\("hint"\)\.onclick=(.*?);[\r\n]/)?.[1];
 assert(slots.startsWith("function slots("),"slots function found");assert(brief.startsWith("function resultSide("),"result function found");assert(hint,"hint function found");
 const api=new Function("$","ROOTS","state","window","document",`let typed="",done=false,helped=false;const current=()=>state.q;${slots}\n${brief}\nreturn {step(){typed=state.typed;done=state.done;slots();},side:resultSide,brief:showAnswerBrief,hint(){(${hint})();return helped;}}`)($,roots,state,window,document);
 const stage=()=> $("quickQuiz").dataset.stage,side=i=>$("slot"+i).dataset.state;
 api.step();assert(stage()==="first"&&side(0)==="current"&&side(1)==="waiting","first only");assert($("check").disabled,"check disabled");
 state.typed="A";api.step();assert(stage()==="last"&&side(0)==="selected"&&side(1)==="current","second active");assert($("slot0").querySelector(".slot-value").textContent==="日 A","root and key");assert(!$("slot0").querySelector(".slot-state").textContent.includes("正解"),"no premature correctness");assert(api.hint()&&$("hintBox").textContent.includes("字末は 女 V"),"hint follows slot");
 state.typed="AA";api.step();assert(stage()==="check"&&!$("check").disabled&&side(0)==="selected"&&side(1)==="selected","ready");assert($("keyboard").children[0].dataset.inputOrder==="1·2","repeat input order");
 state.done=true;api.step();assert(stage()==="result"&&side(0)==="correct"&&side(1)==="wrong","result only after grading");
 assert(api.side(state.q,"JV")==="first"&&api.side(state.q,"AJ")==="last"&&api.side(state.q,"JJ")==="first"&&api.side(state.q,"AV")==="last","error-side priority");
 api.brief(state.q,"AA",false);assert($("answerBrief").children[0].textContent==="× 正解は AV"&&$("answerBrief").children[2].textContent.includes("字末"),"correct code and target");
 state.q={code:"A",han:"日"};state.typed="";state.done=false;api.step();assert(stage()==="basic"&&$("slot1").flags.has("hidden"),"single-key state");
 state.typed="A";state.done=true;api.step();assert(side(0)==="correct"&&api.side(state.q,"J")==="basic","single-key grading");api.brief(state.q,"A",true);assert($("answerBrief").children[0].textContent==="✓ 正解","correct brief");
 state.q=null;state.typed="";state.done=false;api.step();assert(stage()==="complete"&&$("slot0").parentElement.flags.has("hidden"),"completion");
 assert(html.indexOf('id="answerBrief"')>html.indexOf('id="slot1"')&&html.indexOf('id="next"')<html.indexOf('id="resultWorkspace"'),"result hierarchy order");
 assert(html.includes("QuickAnatomy.mount(anatomy,q,resultSide(q,typed))"),"error side connected");
};
test("ordinary quiz focus and answer hierarchy",()=>verify(fs.readFileSync(path.join(__dirname,"../index.html"),"utf8"),assert.ok));
