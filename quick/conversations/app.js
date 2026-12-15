(()=>{
"use strict";
const $=id=>document.getElementById(id),audio=window.ConversationAudio;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const btn=(text,fn,cls="")=>{let b=el("button",cls,text);b.type="button";b.addEventListener("click",fn);return b};
const tone=["","😎","😲","😐","😩","🤨","😑"];
const key="quick-conversations-v1";
let prefs={rate:.85,gap:0.8,voice:"",ja:true,jy:true,tone:true,favorites:[],done:{},review:{},last:"",role:"B"};
try{const x=JSON.parse(localStorage.getItem(key));if(x&&typeof x==="object")prefs={...prefs,...x}}catch{}
if(!Array.isArray(prefs.favorites))prefs.favorites=[];if(!prefs.done||typeof prefs.done!=="object")prefs.done={};if(![.65,.85,1,1.15].includes(Number(prefs.rate)))prefs.rate=.85;if(![0,.8,2].includes(Number(prefs.gap)))prefs.gap=.8;
if(!prefs.review||typeof prefs.review!=="object"||Array.isArray(prefs.review))prefs.review={};
const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}};
let lastScrolled=-1;let data=[], current=null, mode="read", role=prefs.role==="A"?"A":"B", revealed=new Set(), turnIndex=-1, ticket=0, wait=null, running=false, dict=new Map(), personal=[], activeSingle=null;
const norm=s=>String(s??"").normalize("NFKC").toLowerCase();
const status=s=>{$("status").textContent=s;};

const review=window.QuickReview;
let reviewQueue=[],reviewIndex=0,reviewScores={again:0,hard:0,good:0},reviewShown=false;
const gradeLabels={again:"もう一度",hard:"ヒントが必要",good:"自力で返せた"};
function reviewCards(){return review.cards(data)}
function reviewSummary(){const s=review.summarize(reviewCards(),prefs.review);$("dueCount").textContent=s.due.length;$("newCount").textContent=s.fresh.length;$("goodCount").textContent=s.confident;$("reviewDue").disabled=!s.due.length;$("reviewNew").disabled=!s.fresh.length;$("reviewAll").disabled=!s.total}
function gradeReply(id,result){const rec=review.grade(review.record(prefs.review,id),result);prefs.review[id]=rec;save();return rec}
function dueLabel(rec){return new Intl.DateTimeFormat("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Tokyo"}).format(new Date(rec.due))+" JST"}
function reviewAudio(t){stop("");const token=ticket;audio.play(t.han,{rate:prefs.rate,voiceId:prefs.voice},e=>{if(token!==ticket)return;status(e.phase==="error"?e.message:e.phase==="ended"?"再生終了":"再生中…")})}
function openReview(kind){const q=review.queue(reviewCards(),prefs.review,kind,Date.now(),10);if(!q.length){reviewSummary();status("対象の問題がありません。");return}stop("");current=null;reviewQueue=q;reviewIndex=0;reviewScores={again:0,hard:0,good:0};reviewShown=false;$("home").hidden=true;$("detail").hidden=true;$("reviewScreen").hidden=false;$("reviewFinish").hidden=true;$("reviewCard").hidden=false;history.replaceState(null,"",location.pathname+location.search);drawReview();window.scrollTo(0,0)}
function drawReview(){const c=reviewQueue[reviewIndex],n=reviewQueue.length;$("reviewPosition").textContent=Math.min(reviewIndex+1,n)+" / "+n;$("reviewBar").style.width=(reviewIndex/n*100)+"%";const box=$("reviewCard");box.replaceChildren();
 if(!c){box.hidden=true;$("reviewFinish").hidden=false;$("reviewBar").style.width="100%";$("reviewResult").textContent="自力で返せた "+reviewScores.good+"件 / ヒントが必要 "+reviewScores.hard+"件 / もう一度 "+reviewScores.again+"件";return}
 box.hidden=false;box.append(el("p","eyebrow",c.title),el("p","muted",c.scene),el("h3","","相手の発言"));
 const prompt=el("div","review-prompt");const han=el("p","han",c.prompt.han);han.lang="yue-Hant-HK";const assist=el("div","muted",c.prompt.jyutping+" ／ "+c.prompt.ja);assist.hidden=true;han.hidden=true;
 const listen=btn("▶ 相手の音声",()=>reviewAudio(c.prompt),"primary"),show=btn("相手の文字を見る",()=>{han.hidden=!han.hidden;assist.hidden=han.hidden;show.textContent=han.hidden?"相手の文字を見る":"相手の文字を隠す"},"subtle");prompt.append(listen,show,han,assist);box.append(prompt,el("h3","","どう返す？"),el("p","muted","声に出してから、見本で確認。文脈に合う別の返事でもOK。"));
 const hint=el("p","muted",c.answer.ja);hint.hidden=true;box.append(btn("日本語ヒント",()=>{hint.hidden=!hint.hidden},"subtle"),hint);
 if(!reviewShown){box.append(btn("返事の例を見る",()=>{reviewShown=true;drawReview()},"primary wide"));return}
 const answer=el("div","review-answer");const ah=el("p","han",c.answer.han);ah.lang="yue-Hant-HK";answer.append(ah,el("p","jy",c.answer.jyutping),el("p","tones",c.answer.jyutping.split(/\s+/).map(x=>tone[Number(x.slice(-1))]).join(" ")),el("p","",c.answer.ja),btn("▶ 見本を聞く",()=>reviewAudio(c.answer),"turn-play"));box.append(answer,el("p","muted","見本を出す前にどこまで返せた？"));
 const ratings=el("div","review-ratings");for(const result of ["again","hard","good"])ratings.append(btn(gradeLabels[result],()=>{if(reviewQueue[reviewIndex]?.id!==c.id||!reviewShown)return;stop("");const rec=gradeReply(c.id,result);reviewScores[result]++;reviewIndex++;reviewShown=false;drawReview();status("次回："+dueLabel(rec));},"grade-"+result));box.append(ratings);
}
$("reviewDue").onclick=()=>openReview("due");$("reviewNew").onclick=()=>openReview("new");$("reviewAll").onclick=()=>openReview("all");$("reviewBack").onclick=home;$("reviewFinishHome").onclick=home;

function validate(d){if(d.schemaVersion!==1||!Array.isArray(d.conversations)||!d.conversations.length)throw Error("教材形式が不正です");const ids=new Set();for(const c of d.conversations){if(!c.id||!c.title||!c.category||!Array.isArray(c.turns)||!c.turns.length||ids.has(c.id))throw Error("会話IDまたは内容が不正です");ids.add(c.id);for(const t of c.turns){if(ids.has(t.id)||!["A","B"].includes(t.speaker)||!t.han||!t.ja||!t.jyutping)throw Error("発言が不正です");ids.add(t.id);const syll=t.jyutping.trim().split(/\s+/);if(syll.some(x=>!/^[a-z]+[1-6]$/.test(x))||syll.length!==[...t.han].filter(x=>/\p{Script=Han}/u.test(x)).length)throw Error("粤拼と文字が不一致: "+t.id)}}return d.conversations}
function stop(msg="停止しました"){ticket++;clearTimeout(wait);wait=null;running=false;activeSingle=null;audio.stop();turnIndex=-1;updatePlayback();status(msg)}
function updatePlayback(){document.querySelectorAll("[data-turn]").forEach(n=>{const idx=Number(n.dataset.turn),on=idx===turnIndex;n.dataset.future=String(running&&idx>turnIndex);n.classList.toggle("active",on);const b=n.querySelector(".turn-play");if(b){b.textContent=on&&activeSingle===turnIndex?"■ 停止":"▶ 聞く";b.setAttribute("aria-pressed",String(on&&activeSingle===turnIndex))}});$("playAll").textContent=running?"■ 停止":mode==="reply"?"▶ 相手と練習":"▶ 会話を再生";$("position").textContent=current&&turnIndex>=0?(turnIndex+1)+" / "+current.turns.length:"—";$("nextTurn").hidden=!(running&&mode==="reply"&&current?.turns[turnIndex]?.speaker===role);if(!running)lastScrolled=-1;else if(turnIndex>=0&&lastScrolled!==turnIndex){lastScrolled=turnIndex;const active=document.querySelector("[data-turn=\""+turnIndex+"\"]");active?.scrollIntoView({block:"center",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}}
function refreshVoices(){const list=audio.voices(),select=$("voice");select.replaceChildren();select.append(new Option("自動選択",""));for(const v of list)select.append(new Option(v.name+" / "+v.lang,v.voiceURI));select.value=list.some(v=>v.voiceURI===prefs.voice)?prefs.voice:"";$("voiceStatus").textContent=list.length?"音声候補："+(list.find(v=>v.voiceURI===select.value)||list[0]).name+"（合成音声）":"広東語音声の候補がありません。端末の読み上げ音声設定を確認してください。";}
function playSingle(i){if(activeSingle===i){stop();return}stop("");turnIndex=i;activeSingle=i;const token=ticket;updatePlayback();audio.play(current.turns[i].han,{rate:prefs.rate,voiceId:prefs.voice},e=>{if(ticket!==token)return;if(e.phase==="ended"||e.phase==="error"){activeSingle=null;turnIndex=-1;updatePlayback();status(e.phase==="error"?e.message:"再生終了");}else status("発言 "+(i+1)+" を再生中…")})}
function advance(i,token){if(token!==ticket||!running||!current)return;if(i>=current.turns.length){running=false;turnIndex=-1;updatePlayback();status("会話終了！");return}turnIndex=i;updatePlayback();const t=current.turns[i];if(mode==="reply"&&t.speaker===role){status("あなたの番。声に出して、できたら「次へ」。");return}audio.play(t.han,{rate:prefs.rate,voiceId:prefs.voice},e=>{if(token!==ticket||!running)return;if(e.phase==="ended"){status("次の発言へ…");wait=setTimeout(()=>advance(i+1,token),Math.max(0,Number(prefs.gap)||0)*1000)}else if(e.phase==="error"){running=false;turnIndex=-1;updatePlayback();status(e.message+" 個別再生も試してください。")}else status("発言 "+(i+1)+" を再生中…")})}
function playAll(){if(running){stop();return}if(!current)return;stop("");running=true;advance(0,ticket)}
function updateFav(){const yes=current&&prefs.favorites.includes(current.id);$("favorite").textContent=yes?"★ 保存済み":"☆ 保存";$("favorite").setAttribute("aria-pressed",String(!!yes))}
const categoryMeta={
 "":["🏮","全街","all"],
 "広東語学習":["🗣️","學廣東話","jade"],
 "日常":["💬","傾偈","blue"],
 "挨拶":["👋","打招呼","gold"],
 "気遣い":["🍵","關心","jade"],
 "お誘い":["🗓️","約人","rose"],
 "約束":["📍","約定","blue"],
 "趣味":["🎵","興趣","violet"],
 "食事":["🥟","食嘢","gold"],
 "街歩き":["🚋","行街","blue"],
 "応援":["🎉","加油","rose"],
 "仕事":["💼","返工","violet"]
};
const signNodes=new Map();
function catMeta(cat){return categoryMeta[cat]||["💬",cat,"jade"]}
function categoryOrder(){const cats=[...new Set(data.map(c=>c.category))];return ["",...Object.keys(categoryMeta).filter(k=>k&&cats.includes(k)),...cats.filter(k=>!Object.hasOwn(categoryMeta,k))]}
function initCategorySigns(){
 const group=$("categorySigns");if(!group)return;
 group.replaceChildren();signNodes.clear();
 for(const cat of categoryOrder()){
  const [emoji,han,theme]=catMeta(cat);
  const b=btn("",()=>{$("category").value=cat;list()},"category-sign");
  b.dataset.theme=theme;b.setAttribute("aria-pressed","false");
  const top=el("span","sign-top");const pic=el("span","sign-icon",emoji);pic.setAttribute("aria-hidden","true");
  const count=el("span","sign-count","0");top.append(pic,count);
  const title=el("span","sign-han",han);title.lang="yue-Hant-HK";
  b.append(top,title,el("span","sign-ja",cat||"すべて"));
  group.append(b);signNodes.set(cat,{b,count});
 }
 group.hidden=false;$("category").hidden=true;
}
function matchesSearch(c,q){return norm([c.title,c.category,c.scene,...c.turns.flatMap(t=>[t.han,t.jyutping,t.jyutping.replace(/[1-6]/g,""),t.ja])].join(" ")).includes(q)}
function list(){
 const q=norm($("search").value).trim(),cat=$("category").value,only=$("onlySaved").checked;
 const base=data.filter(c=>(!only||prefs.favorites.includes(c.id))&&matchesSearch(c,q));
 const cs=base.filter(c=>!cat||c.category===cat);
 const tally=new Map();for(const c of base)tally.set(c.category,(tally.get(c.category)||0)+1);
 for(const [key,node] of signNodes){const n=key?tally.get(key)||0:base.length;node.count.textContent=String(n);node.b.setAttribute("aria-pressed",String(key===cat));node.b.setAttribute("aria-label",(key||"すべての場面")+"、"+n+"会話");node.b.classList.toggle("sign-empty",n===0)}
 const active=$("activeCategory");active.textContent=cat||"すべての場面";active.hidden=false;
 $("clearFilters").hidden=!(cat||q||only);
 $("count").textContent=cs.length+" / "+data.length+" 会話";$("list").replaceChildren();
 for(const c of cs){const b=btn("",()=>open(c.id),"lesson");const copy=el("span","lesson-copy");copy.append(el("span","lesson-title",c.title),el("span","lesson-preview",c.turns[0].han),el("span","muted",c.category+" · "+c.turns.length+"発言"+(prefs.done[c.id]?" · 練習済み":"")+(prefs.favorites.includes(c.id)?" · ★ 保存済み":"")));const avatar=el("span","lesson-avatar",catMeta(c.category)[0]);avatar.setAttribute("aria-hidden","true");const arrow=el("span","lesson-chevron","›");arrow.setAttribute("aria-hidden","true");b.append(avatar,copy,arrow);$("list").append(b)}
 if(!cs.length){const empty=el("div","market-empty");empty.append(el("strong","","該当する会話がありません"),el("p","muted","検索語や保存・カテゴリーの条件を変えてみてね。"),btn("すべての会話に戻る",resetFilters,"primary"));$("list").append(empty)}
}
function resetFilters(){$("search").value="";$("category").value="";$("onlySaved").checked=false;list()}
function open(id,hash=true,nextMode="read"){const c=data.find(x=>x.id===id);if(!c)return;stop("");current=c;mode=nextMode;revealed.clear();prefs.last=id;save();if(hash)history.replaceState(null,"","#"+id);$("home").hidden=true;$("reviewScreen").hidden=true;$("detail").hidden=false;$("title").textContent=c.title;$("scene").textContent=c.category+" · "+c.scene;updateFav();render();if($("randomNext"))$("randomNext").disabled=!data.some(x=>x.id!==current.id);window.scrollTo(0,0)}
function openRandomConversation(){if(!current)return;const candidates=data.filter(c=>c.id!==current.id);if(!candidates.length)return;const next=candidates[Math.floor(Math.random()*candidates.length)];open(next.id,true,mode)}
function home(){stop("");current=null;history.replaceState(null,"",location.pathname+location.search);$("home").hidden=false;$("detail").hidden=true;$("reviewScreen").hidden=true;list();reviewSummary();$("resume").hidden=!data.some(c=>c.id===prefs.last);window.scrollTo(0,0)}
function drawChars(t,panel){const tokens=t.jyutping.split(/\s+/);let j=0;for(const ch of t.han){if(!/\p{Script=Han}/u.test(ch))continue;const reading=tokens[j++];const b=btn("",()=>showChar(ch,reading,panel),"char-button");b.append(el("b","",ch),el("small","",reading));panel.append(b)}}
function showChar(ch,reading,panel){let box=panel.parentElement.querySelector(".char-detail");if(!box){box=el("div","char-detail");panel.parentElement.append(box)}box.replaceChildren();const d=dict.get(ch),cj=d?.cangjie?.toUpperCase();box.append(el("strong","",ch+"  "+reading+" "+(tone[Number(reading.slice(-1))]||"")),el("p","",cj?"倉頡 "+cj+" ／ 速成 "+(cj.length===1?cj:cj[0]+cj.at(-1)):"速成辞書未登録"));const a=el("a","","粤典で調べる ↗");a.href="https://cantowords.com/dictionary/"+encodeURIComponent(ch);a.target="_blank";a.rel="noopener";box.append(a);if(d?.source&&/^https:\/\//.test(d.source)){const source=el("a","related","倉頡コード出典 ↗");source.href=d.source;source.target="_blank";source.rel="noopener";box.append(source)}const related=personal.filter(p=>p.text.includes(ch)).slice(0,3);for(const p of related){const a=el("a","related",p.text+" — "+p.meaning);a.href="../my/#"+encodeURIComponent(p.id);box.append(a)}}
function render(){if(!current)return;$("modeRead").setAttribute("aria-pressed",String(mode==="read"));$("modeReply").setAttribute("aria-pressed",String(mode==="reply"));$("roleWrap").hidden=mode!=="reply";$("role").value=role;$("turns").replaceChildren();current.turns.forEach((t,i)=>{const self=t.speaker===role;const row=el("article","turn "+(self?"right":"left"));row.dataset.turn=i;if(!self){const avatar=el("span","chat-avatar","🙂");avatar.setAttribute("aria-hidden","true");row.append(avatar)}const bubble=el("div","bubble");const label=el("div","speaker",mode==="reply"?(self?"あなた":"相手"):(self?"あなた役":"相手役"));bubble.append(label);const hidden=mode==="reply"&&t.speaker===role&&!revealed.has(t.id);if(hidden){bubble.append(el("p","prompt","広東語で返してみよう。"),btn("日本語ヒント",()=>{hint.hidden=!hint.hidden},"subtle"));const hint=el("p","muted",t.ja);hint.hidden=true;bubble.append(hint,btn("返事の例を見る",()=>{revealed.add(t.id);render()},"subtle"))}else{const h=el("div","han",t.han);h.lang="yue-Hant-HK";bubble.append(h);const actions=el("div","actions");const p=btn("▶ 聞く",()=>playSingle(i),"turn-play");p.setAttribute("aria-label",t.han+"を再生");p.setAttribute("aria-pressed","false");actions.append(p,btn("コピー",async()=>{try{await navigator.clipboard.writeText(t.han);status("コピーしました")}catch{status("コピーできません。長押しで選択してください。")}},"subtle"));bubble.append(actions);const learn=el("details","learning-details");learn.append(el("summary","","発音・意味・速成"));if(prefs.jy)learn.append(el("div","jy",t.jyutping));if(prefs.tone)learn.append(el("div","tones",t.jyutping.split(/\s+/).map(x=>tone[Number(x.slice(-1))]).join(" ")));if(prefs.ja)learn.append(el("p","translation",t.ja));const details=el("details","chars");details.append(el("summary","","文字・速成を確認"));const panel=el("div","char-grid");drawChars(t,panel);details.append(panel);learn.append(details);bubble.append(learn);if(mode==="reply"&&t.speaker===role&&i>0){const rating=el("div","turn-rating");const rec=review.record(prefs.review,t.id);rating.append(el("p","muted",rec?"前回："+gradeLabels[rec.lastGrade]+" ／ 次回 "+dueLabel(rec):"自力で返せた？（自己評価）"));const buttons=el("div","review-ratings");for(const result of ["again","hard","good"])buttons.append(btn(gradeLabels[result],()=>{const next=gradeReply(t.id,result);render();status("記録しました。次回："+dueLabel(next));},"grade-"+result));rating.append(buttons);bubble.append(rating)}}row.append(bubble);$("turns").append(row)});updatePlayback()}
function setMode(m){stop("");mode=m;revealed.clear();render();status(m==="reply"?"役を選び、相手の音声を再生してください。":"会話全体または各発言を聞けます。")}
$("back").onclick=home;$("search").oninput=list;$("category").onchange=list;$("onlySaved").onchange=list;$("clearFilters").onclick=resetFilters;$("resume").onclick=()=>open(prefs.last);$("recommend").onclick=()=>{const c=data.find(x=>x.id==="tired")||data[0];if(c){open(c.id);playAll()}};
if($("randomNext"))$("randomNext").onclick=openRandomConversation;
$("playAll").onclick=playAll;$("stop").onclick=()=>stop();$("nextTurn").onclick=()=>{if(running)advance(turnIndex+1,ticket)};
$("modeRead").onclick=()=>setMode("read");$("modeReply").onclick=()=>setMode("reply");$("role").onchange=e=>{stop("");role=e.target.value;prefs.role=role;save();revealed.clear();render()};
$("favorite").onclick=()=>{if(!current)return;const id=current.id;prefs.favorites=prefs.favorites.includes(id)?prefs.favorites.filter(x=>x!==id):[...prefs.favorites,id];save();updateFav()};
$("complete").onclick=()=>{if(!current)return;prefs.done[current.id]=new Date().toISOString();save();status("練習済みとして記録しました。")};
for(const [id,k] of [["showJa","ja"],["showJy","jy"],["showTone","tone"]]){const n=$(id);n.checked=!!prefs[k];n.onchange=()=>{prefs[k]=n.checked;save();render()}}
for(const [id,k] of [["rate","rate"],["gap","gap"]]){const n=$(id);n.value=String(prefs[k]);if(!n.value)n.value=id==="rate"?"0.85":"0.8";n.onchange=()=>{stop("");prefs[k]=Number(n.value);save()}}
$("voice").onchange=e=>{stop("");prefs.voice=e.target.value;save();refreshVoices()};$("voiceTest").onclick=()=>{stop("");audio.play("你好，今日好開心呀！",{rate:prefs.rate,voiceId:prefs.voice},e=>status(e.phase==="error"?e.message:e.phase==="ended"?"テスト終了":"テスト音声を再生中…"))};
window.speechSynthesis?.addEventListener?.("voiceschanged",refreshVoices);document.addEventListener("visibilitychange",()=>{if(document.hidden)stop("")});window.addEventListener("pagehide",()=>stop(""));refreshVoices();
async function init(){try{const r=await fetch("./data/conversations.json");if(!r.ok)throw Error("HTTP "+r.status);const payload=await r.json();data=validate(payload);dict=new Map((window.QUICK_DATA||[]).map(q=>[q.han,q]));try{const p=await fetch("../my/data/phrases.json");if(p.ok){const d=await p.json();personal=Array.isArray(d.phrases)?d.phrases:[];for(const [h,v] of Object.entries(d.supplement||{}))if(!dict.has(h))dict.set(h,v)}}catch{}for(const [h,v] of Object.entries(payload.supplement||{}))if(!dict.has(h))dict.set(h,v);for(const cat of [...new Set(data.map(c=>c.category))])$("category").append(new Option(cat,cat));initCategorySigns();const id=location.hash.slice(1);if(data.some(c=>c.id===id))open(id,false);else home();reviewSummary();$("recommend").disabled=false;}catch(e){$("list").replaceChildren(el("p","error","教材を読み込めませんでした："+e.message));}}
init();
})();
