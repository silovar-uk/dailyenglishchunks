(()=>{
"use strict";
const $=id=>document.getElementById(id), engine=window.QuickBranch,audio=window.ConversationAudio;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const button=(text,fn,cls="")=>{const b=el("button",cls,text);b.type="button";b.onclick=fn;return b};
const emoji=["","😎","😲","😐","😩","🤨","😑"],key="quick-conversations-branch-v1";
let prefs={},stored={};try{prefs=JSON.parse(localStorage.getItem("quick-conversations-v1"))||{};stored=JSON.parse(localStorage.getItem(key))||{}}catch{}
if(!stored||typeof stored!=="object"||Array.isArray(stored))stored={};
const rate=[.65,.85,1,1.15].includes(Number(prefs.rate))?Number(prefs.rate):.85;
let scenarios=[],scenario=null,state=null,showPrompt=false,showAssist=true,hidePrompt=false,choicePending=false,serial=0;
const status=s=>$("status").textContent=s;
function stop(){serial++;audio.stop();status("")}
function speak(l){stop();const token=serial;audio.play(l.han,{rate,voiceId:typeof prefs.voice==="string"?prefs.voice:""},e=>{if(token!==serial)return;status(e.phase==="error"?e.message:e.phase==="ended"?"再生終了":"再生中…")})}
function routeKey(s){return s.history.map(x=>x.node+":"+x.choice).join("/")}
function completed(s){const a=stored[s.id];return Array.isArray(a)?new Set(a.filter(x=>typeof x==="string")):new Set()}
function saveRoute(){const a=completed(scenario);a.add(routeKey(state));stored[scenario.id]=[...a];try{localStorage.setItem(key,JSON.stringify(stored));return true}catch{return false}}
function renderMenu(){const list=$("scenarios");list.replaceChildren();for(const s of scenarios){const b=button("",()=>start(s),"lesson");b.append(el("strong","lesson-title",s.title),el("span","muted",s.scene),el("span","route-status",Math.min(completed(s).size,engine.routes(s))+" / "+engine.routes(s)+" ルート体験済み"));list.append(b)}}
function home(){stop();scenario=null;state=null;choicePending=false;$("menu").hidden=false;$("game").hidden=true;renderMenu();window.scrollTo(0,0)}
function start(s){stop();scenario=s;state=engine.begin(s);showPrompt=false;choicePending=false;$("menu").hidden=true;$("game").hidden=false;$("title").textContent=s.title;$("scene").textContent=s.scene;draw();window.scrollTo(0,0)}
function bubble(l,side,hidden=false){const row=el("article","turn "+side),b=el("div","bubble");b.append(el("div","speaker",side==="left"?"相手":"あなた"));
 if(hidden){b.append(el("p","branch-prompt-hidden","音声を聞いてみよう。"),button("文字を見る",()=>{showPrompt=true;draw()},"subtle"))}
 else{const h=el("div","han",l.han);h.lang="yue-Hant-HK";b.append(h);if(showAssist)b.append(el("div","jy",l.jy),el("div","tones",l.jy.split(/\s+/).map(x=>emoji[Number(x.slice(-1))]).join(" ")),el("p","translation",l.ja))}
 b.append(button("▶ 聞く",()=>speak(l),"turn-play"));row.append(b);return row}
function draw(){if(!state||!scenario)return;const transcript=$("transcript"),controls=$("interaction"),summary=$("summary");transcript.replaceChildren();controls.replaceChildren();summary.replaceChildren();summary.hidden=true;controls.hidden=false;
 for(const step of state.history){const n=scenario.nodes.find(x=>x.id===step.node),c=n.choices.find(x=>x.id===step.choice);transcript.append(bubble(n.prompt,"left"),bubble(c.reply,"right"))}
 const n=engine.get(scenario,state);if(!choicePending)transcript.append(bubble(n.prompt,"left",hidePrompt&&!showPrompt&&!state.finished));
 if(state.finished){controls.hidden=true;summary.hidden=false;summary.append(el("h3","","会話終了！"),el("p","","あなたが選んだ返事："+state.history.length+"回"),el("p","muted",Math.min(completed(scenario).size,engine.routes(scenario))+" / "+engine.routes(scenario)+" ルート体験済み"));const actions=el("div","branch-summary-actions");actions.append(button("別の返事を試す",()=>start(scenario),"primary"),button("場面一覧へ",home));summary.append(actions);return}
 if(choicePending){controls.append(el("p","muted","選んだ返事を声に出してから、相手の返事を聞こう。"),button("▶ 相手の次の発言",()=>{choicePending=false;showPrompt=false;draw();speak(n.prompt);scrollLatest()},"primary branch-next"));return}
 if(!n.choices.length){controls.append(button("会話を終える",()=>{if(state.finished)return;stop();state=engine.finish(scenario,state);const ok=saveRoute();draw();status(ok?"ルートを記録しました。":"端末に保存できませんでした。");},"primary branch-next"));return}
 controls.append(el("h3","","どう返す？"),el("p","muted","正解は一つではありません。意味が合う返事を選びましょう。"));
 for(const c of n.choices){const b=button("",()=>{if(choicePending||state.finished||engine.get(scenario,state)!==n)return;stop();state=engine.choose(scenario,state,c.id);choicePending=true;draw();speak(c.reply);scrollLatest()},"branch-choice");const h=el("div","han",c.reply.han);h.lang="yue-Hant-HK";b.append(h);if(showAssist)b.append(el("span","jy",c.reply.jy),el("span","muted",c.reply.ja));controls.append(b)}
}
function scrollLatest(){const n=$("interaction");try{n.scrollIntoView({block:"nearest",behavior:"auto"})}catch{}}
$("back").onclick=home;$("restart").onclick=()=>{if(scenario)start(scenario)};$("stopAudio").onclick=stop;$("assist").onchange=e=>{showAssist=e.target.checked;draw()};$("listenOnly").onchange=e=>{hidePrompt=e.target.checked;showPrompt=false;draw()};document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});window.addEventListener("pagehide",stop);
(async()=>{try{const res=await fetch("./data/branches.json");if(!res.ok)throw Error("HTTP "+res.status);scenarios=engine.validate(await res.json());renderMenu()}catch(e){$("scenarios").replaceChildren(el("p","error","教材を読み込めません："+e.message))}})();
})();
