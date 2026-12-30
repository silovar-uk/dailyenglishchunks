(() => {
"use strict";
const $=id=>document.getElementById(id);
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const button=(label,cls,fn)=>{const n=el("button",cls,label);n.type="button";n.addEventListener("click",fn);return n};
const dateFmt=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",year:"numeric",month:"2-digit",day:"2-digit"});
const timeFmt=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const rootNames=Object.fromEntries([... "ABCDEFGHIJKLMNOPQRSTUVWXY"].map((k,i)=>[k,[..."日月金木水火土竹戈十大中一弓人心手口尸廿山女田難卜"][i]]));
const toneEmoji=["","😎","😲","😐","😩","🤨","😑"];
const toneNames=["","高平調","高上昇調","中平調","低下降調","低上昇調","低平調"];
const tonePaths=["","M5 5 L65 5","M5 20 Q37 18 65 5","M5 13 L65 13","M5 20 L65 25","M5 25 Q37 24 65 13","M5 20 L65 20"];
const base=new Map((window.QUICK_DATA||[]).map(q=>[q.han,q]));
let phrases=[],supplement={},current=null,serial=0;
let viewMode="ordered",drawKey=null,drawBag=[],drawn=null,drawCount=0,round=0;
let ready=false,quiz=false,revealed=false,sessionDraws=0;
/* Emotion studio: practice acting intention, not altering lexical tones. */
const moods={
 neutral:{name:"🙂 自然に",rate:.88,cue:"いつもの会話の声で、相手の顔を思い浮かべて。"},
 joy:{name:"😆 喜び",rate:1.02,cue:"笑顔で、うれしさを相手に分けるつもりで。"},
 warmth:{name:"🥰 優しさ",rate:.82,cue:"相手を安心させるように、柔らかく丁寧に。"},
 surprise:{name:"😳 驚き",rate:1.0,cue:"思わず言葉が出た場面を想像。最初の反応を生き生きと。"},
 playful:{name:"🤣 おちゃめ",rate:.96,cue:"仲の良い友達に冗談を言うように、軽やかに。"},
 support:{name:"🔥 応援",rate:.94,cue:"相手の背中を押す気持ちで、はっきり力強く。"},
 longing:{name:"🥹 恋しさ",rate:.76,cue:"大切な人や場所を思い浮かべ、言葉を急がずに。"},
 tired:{name:"😮‍💨 疲れ・眠気",rate:.75,cue:"一日の終わりに、力を抜いてひと息つくように。"},
 apology:{name:"🙇 申し訳なさ",rate:.79,cue:"言い訳せず、相手に誠意が伝わるように。"},
 curiosity:{name:"🤔 興味・疑問",rate:.87,cue:"相手の答えを本当に知りたい気持ちで、聞き終えるまで待つ。"}
};
const moodKeys=Object.keys(moods);
const prefKey="quick-my-emotion-v1";
let moodPref={enabled:true,mode:"auto",intensity:"1",pace:"1",showCue:true};
try{const x=JSON.parse(localStorage.getItem(prefKey)||"null");if(x&&typeof x==="object"){moodPref={enabled:x.enabled!==false,mode:["auto","random",...moodKeys].includes(x.mode)?x.mode:"auto",intensity:["0.5","1","1.5"].includes(x.intensity)?x.intensity:"1",pace:["0.8","1","1.15"].includes(x.pace)?x.pace:"1",showCue:x.showCue!==false}}}catch{}
const practiceByDay=new Set();const chosenMoods=new Map(),randomMoods=new Map();
function practiceDay(){return dateFmt.format(new Date())}
let dayKey=practiceDay();
function loadPractice(){try{const a=JSON.parse(localStorage.getItem(prefKey+"-practice")||"null");if(a?.day===dayKey&&Array.isArray(a.keys))a.keys.filter(k=>typeof k==="string").forEach(k=>practiceByDay.add(k))}catch{}}
loadPractice();
function syncPracticeDay(){const d=practiceDay();if(d!==dayKey){dayKey=d;practiceByDay.clear();loadPractice()}}
function saveMood(){try{localStorage.setItem(prefKey,JSON.stringify(moodPref))}catch{}}
function recommend(p){
 const t=p.text,c=p.category;
 if(/唔好意思|對唔住/.test(t))return ["apology","warmth","neutral"];
 if(/掛住|陪伴|流淚/.test(t))return ["longing","warmth","neutral"];
 if(/眼瞓|好攰|做到好夜/.test(t))return ["tired","playful","neutral"];
 if(/加油/.test(t)||c==="応援")return ["support","warmth","joy"];
 if(/咩|幾點|點講|點啊|點呀|你呢|可唔可以|未呀/.test(t))return ["curiosity","playful","neutral"];
 if(/笑死/.test(t))return ["playful","surprise","joy"];
 if(/嘩|好勁/.test(t))return ["surprise","joy","playful"];
 if(/開心|好好食|生日|歡迎/.test(t))return ["joy","warmth","playful"];
 if(/多謝|唔該|辛苦/.test(t)||["気遣い","感謝"].includes(c))return ["warmth","neutral","joy"];
 if(/早唞|晚安|拜拜/.test(t))return ["warmth","neutral","playful"];
 if(c==="歌詞")return ["longing","support","neutral"];
 if(c==="リアクション")return ["joy","playful","neutral"];
 if(c==="挨拶"||c==="お祝い")return ["joy","warmth","neutral"];
 if(c==="気持ち")return ["warmth","joy","longing"];
 return ["neutral","joy","playful"];
}
function selectedMood(p){if(chosenMoods.has(p.id))return chosenMoods.get(p.id);
 if(moodPref.mode==="random"){if(!randomMoods.has(p.id)){const a=recommend(p);randomMoods.set(p.id,a[Math.floor(Math.random()*a.length)])}return randomMoods.get(p.id)}
 return moodPref.mode==="auto"?recommend(p)[0]:moodPref.mode;
}
function moodRate(key){return Math.max(.55,Math.min(1.2,(.88+(moods[key].rate-.88)*Number(moodPref.intensity))*Number(moodPref.pace)))}
function moodSelect(options,value,label){const n=el("select");n.setAttribute("aria-label",label);for(const [v,t] of options){const o=el("option","",t);o.value=v;n.append(o)}n.value=value;return n}
const moodOptions=moodKeys.map(k=>[k,moods[k].name]);
const moodStyle=el("style");moodStyle.textContent=`
.emotion-studio{margin:14px 0;padding:14px;border:1px solid #d693ba;border-radius:17px;background:linear-gradient(135deg,#392c48,#263b50);box-shadow:0 3px 0 #151a2b}
.emotion-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.emotion-head strong{color:#ffd7a4;font-size:1.08rem}.emotion-studio .eyebrow{color:#f8b8dc;font-weight:800}
.emotion-toggle[aria-pressed=true]{background:#f8b8dc;color:#432940;border-color:#f8b8dc;font-weight:800}
.emotion-settings{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:9px 0}.emotion-settings label{display:grid;gap:4px;font-size:.78rem;color:#f0dcec}.emotion-settings select{font-size:.85rem}
.emotion-card{margin:12px 0 3px;padding:12px;background:#1b263b;border:1px solid #b38ebd;border-radius:12px}
.emotion-card-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;color:#ffcfeb;font-weight:800;font-size:.85rem}
.emotion-card select{margin:8px 0;font-size:.9rem}.emotion-cue{font-size:.88rem;line-height:1.6;color:#f2d9bd;margin:7px 0}
.emotion-actions{display:flex;gap:6px;flex-wrap:wrap}.emotion-actions button{flex:1 1 125px;font-size:.82rem}
.emotion-play{background:#f8b8dc;color:#432940;font-weight:800;border-color:#f8b8dc}.emotion-play[aria-pressed=true]{background:#a34f86;color:#fff}.emotion-done[aria-pressed=true]{background:#a8f5d7;color:#173c36;border-color:#a8f5d7;font-weight:800}
.emotion-count{color:#a8f5d7;font-size:.79rem;font-weight:750}
`;document.head.append(moodStyle);
const studio=el("section","emotion-studio");studio.setAttribute("aria-label","感情を込めて読む設定");
const studioHead=el("div","emotion-head");const studioTitle=el("div");studioTitle.append(el("div","eyebrow","EMOTION STUDIO · 情感練習"),el("strong","","🎭 感情を込めて読む"));
const toggleMood=button("","emotion-toggle",()=>{moodPref.enabled=!moodPref.enabled;saveMood();refreshStudio();if(ready)render()});
studioHead.append(studioTitle,toggleMood);
const studioBody=el("div");const practiceCount=el("p","emotion-count");
const setup=el("details");setup.append(el("summary","","感情・強さ・速度の設定"));
const settingsGrid=el("div","emotion-settings");
function setting(label,key,options){const l=el("label","",label);const n=moodSelect(options,moodPref[key],label);n.addEventListener("change",()=>{moodPref[key]=n.value;if(key==="mode"){chosenMoods.clear();randomMoods.clear()}saveMood();if(ready)render()});l.append(n);settingsGrid.append(l)}
setting("感情の選び方","mode",[["auto","表現に合う感情"],["random","感情をおまかせ"],...moodOptions]);
setting("感情の強さ（速度差）","intensity",[["0.5","控えめ"],["1","自然"],["1.5","大きめ"]]);
setting("全体の速度","pace",[["0.8","ゆっくり"],["1","標準"],["1.15","会話テンポ"]]);
const cueLabel=el("label","");const cueCheck=el("input");cueCheck.type="checkbox";cueCheck.checked=moodPref.showCue;cueCheck.style.cssText="width:20px;height:20px;min-height:0;vertical-align:middle;margin-right:8px;accent-color:#f8b8dc";cueCheck.addEventListener("change",()=>{moodPref.showCue=cueCheck.checked;saveMood();if(ready)render()});cueLabel.append(cueCheck,document.createTextNode("演技ヒントを表示"));
setup.append(settingsGrid,cueLabel,el("p","muted","端末音声は速度の違いを試す補助。感情を再現する音声モデルではありません。声調を守るためピッチは固定します。"));
studioBody.append(el("p","muted","聞く → 気持ちを想像 → 自分の声で届ける。声調は保ったまま、間・強さ・表情を工夫しよう。"),practiceCount,setup);
studio.append(studioHead,studioBody);$("voiceInfo").before(studio);
function refreshPractice(){syncPracticeDay();practiceCount.textContent="今日の演技練習： "+practiceByDay.size+" パターン（表現 × 感情）"}
function refreshStudio(){toggleMood.textContent=moodPref.enabled?"ON":"OFF";toggleMood.setAttribute("aria-pressed",String(moodPref.enabled));studioBody.hidden=!moodPref.enabled;refreshPractice()}
refreshStudio();
function emotionCard(p,status){
 syncPracticeDay();
 const box=el("div","emotion-card"),head=el("div","emotion-card-head"),badge=el("span","","🎭 SAY IT WITH FEELING");
 const select=moodSelect(moodOptions,selectedMood(p),"この表現の感情");
 const cue=el("p","emotion-cue");cue.hidden=!moodPref.showCue;
 const hint=el("p","muted","声調を変えず、相手に伝えるつもりで声に出す。");
 const actions=el("div","emotion-actions");
 const listen=button("▶ テンポ見本","emotion-play",()=>play(p.speechText||p.text,moodRate(select.value),listen,status));listen.setAttribute("aria-pressed","false");
 const next=button("🎲 別の気持ち","",()=>{const pool=recommend(p).filter(k=>k!==select.value);select.value=pool[Math.floor(Math.random()*pool.length)]||"neutral";change()});
 const done=button("✓ 声に出した","emotion-done",()=>{syncPracticeDay();const key=p.id+"|"+select.value;if(practiceByDay.has(key))practiceByDay.delete(key);else practiceByDay.add(key);try{localStorage.setItem(prefKey+"-practice",JSON.stringify({day:dayKey,keys:[...practiceByDay]}))}catch{}refreshPractice();paint()});
 function paint(){const key=select.value;badge.textContent="🎭 "+moods[key].name+"で読む";cue.textContent=moods[key].cue;const checked=practiceByDay.has(p.id+"|"+key);done.setAttribute("aria-pressed",String(checked));done.textContent=checked?"✓ 練習済み":"✓ 声に出した"}
 function change(){stop();chosenMoods.set(p.id,select.value);paint()}
 select.addEventListener("change",change);head.append(badge);actions.append(listen,next,done);box.append(head,select,cue,hint,actions);paint();return box;
}
const acting=window.MyActingStudio?.create({el,button,play,stop,moods,recommend,day:practiceDay,select:moodSelect,rerender:(advance=false)=>render(advance)});
const modeBar=el("div",acting?"mode-bar mode-three":"mode-bar");
modeBar.setAttribute("role","group");modeBar.setAttribute("aria-label","学習モード");
function modeButton(symbol,title,subtitle,mode){
 const btn=button("","mode-tile mode-"+mode,()=>setMode(mode));
 const mark=el("span","mode-symbol",symbol);mark.setAttribute("aria-hidden","true");
 const copy=el("span","mode-copy");copy.append(el("span","mode-en",mode==="ordered"?"01 / STORY":mode==="random"?"02 / LUCKY DRAW":"03 / THEATER"),el("strong","mode-title",title),el("span","mode-subtitle",subtitle));
 const state=el("span","mode-state","");state.setAttribute("aria-hidden","true");btn.append(mark,copy,state);
 return btn;
}
const orderedBtn=modeButton("📚","順番に読む","コツコツ、ことばの旅","ordered");
const randomBtn=modeButton("🎰","ランダムに引く","何が出るかな？","random");
const actingBtn=acting?modeButton("🎭","なりきる","香港小劇場","acting"):null;
modeBar.append(orderedBtn,randomBtn);if(actingBtn)modeBar.append(actingBtn);
document.querySelector(".stats").before(modeBar);
const review=el("section","review-head");review.setAttribute("aria-label","ランダム復習の設定");
const reviewTop=el("div","review-top");
const roundLabel=el("span","round-label","ROUND 01");
const quizBtn=button("答えを隠す","quiz-toggle",()=>{quiz=!quiz;revealed=false;render()});
reviewTop.append(roundLabel,quizBtn);
const meter=el("progress","review-meter");meter.max=1;meter.value=0;meter.setAttribute("aria-label","一巡の進捗");
const reviewNote=el("p","review-note");
const ticket=el("div","stamp-ticket");const ticketHead=el("div","stamp-head");const stampTitle=el("strong","","５枚チャレンジ");const stampCount=el("span","stamp-count");ticketHead.append(stampTitle,stampCount);
const stamps=el("div","stamp-row");const stampCells=Array.from({length:5},()=>el("span","stamp","☆"));stamps.setAttribute("aria-hidden","true");stamps.append(...stampCells);ticket.append(ticketHead,stamps);
review.append(reviewTop,meter,reviewNote,ticket);
$("count").after(review);
const dock=el("div","draw-dock");
const nextBtn=button("もう１枚引く！","draw-next",()=>render(true));
dock.append(nextBtn);$("list").after(dock);
function setMode(mode){if(!ready||viewMode===mode)return;viewMode=mode;render()}
function updateMode(){
 for(const [btn,active] of [[orderedBtn,viewMode==="ordered"],[randomBtn,viewMode==="random"],...(actingBtn?[[actingBtn,viewMode==="acting"]]:[])]){
  btn.setAttribute("aria-pressed",String(active));btn.disabled=!ready;
  btn.querySelector(".mode-state").textContent=active?"●":"○";
 }
 const random=viewMode==="random";
 review.hidden=!random;dock.hidden=!random;studio.hidden=viewMode==="acting";
 $("sort").disabled=random;
 quizBtn.setAttribute("aria-pressed",String(quiz));quizBtn.textContent=quiz?"答えを隠す：ON":"答えを隠す：OFF";
}
function shuffled(items,previous){
 const bag=items.slice();
 for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
 if(bag.length>1&&bag[bag.length-1].id===previous?.id){[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]]}
 return bag;
}
function randomCard(items,advance){
 const key=JSON.stringify(items.map(p=>p.id).sort());
 if(key!==drawKey){drawKey=key;drawBag=[];drawn=null;drawCount=0;round=0;revealed=false}
 if(!items.length)return null;
 if(!drawn||advance){
  if(!drawBag.length){drawBag=shuffled(items,drawn);drawCount=0;round++}
  drawn=drawBag.pop();drawCount++;sessionDraws++;revealed=false;
 }
 return drawn;
}
updateMode();
const speech=window.speechSynthesis;
const voice=()=>{try{return (speech?.getVoices()||[]).find(v=>/^yue(?:[-_]|$)/i.test(v.lang)||/^(zh[-_]HK)$/i.test(v.lang)||/Cantonese|粵語|粤语|廣東話|广东话/i.test(v.name))||null}catch{return null}};
function updateVoice(){const v=voice();$("voiceInfo").textContent=v?"音声： "+v.name+"（香港広東語・端末音声）":"広東語音声が見つかりません。端末の読み上げ設定で香港広東語の音声を追加し、ページを再読み込みしてください。"}
function stop(){serial++;if(current){current.btn.setAttribute("aria-pressed","false");current.status.textContent="";current=null;try{speech.cancel()}catch{}}}
function play(text,rate,btn,status){
 if(current?.btn===btn){stop();return}
 stop();const v=voice();
 if(!v||!speech||!window.SpeechSynthesisUtterance){status.textContent="広東語音声を利用できません（普通話への代替は行いません）。";updateVoice();return}
 const token=serial;const u=new SpeechSynthesisUtterance(text);u.voice=v;u.lang=v.lang||"zh-HK";u.rate=rate;u.pitch=1;
 current={u,btn,status};btn.setAttribute("aria-pressed","true");status.textContent="再生中…";
 const finish=(msg)=>{if(token!==serial)return;btn.setAttribute("aria-pressed","false");status.textContent=msg;current=null};
 u.onend=()=>finish("");u.onerror=()=>finish("再生できませんでした。音声設定を確認してください。");
 try{speech.speak(u);if(speech.paused)speech.resume()}catch{finish("音声再生に失敗しました。")}
}
function charData(h){const q=base.get(h)||supplement[h];if(!q)return null;const cj=q.cangjie.toUpperCase();return {cj,code:cj.length===1?cj:cj[0]+cj.at(-1),source:q.source}}
function toneGraphic(t){const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 70 30");svg.setAttribute("aria-label",toneNames[t]||"声調不明");svg.setAttribute("role","img");if(tonePaths[t]){const path=document.createElementNS(svg.namespaceURI,"path");path.setAttribute("d",tonePaths[t]);path.setAttribute("stroke","#82e4cf");path.setAttribute("stroke-width","2.5");path.setAttribute("fill","none");path.setAttribute("stroke-linecap","round");svg.append(path)}return svg}
function normalize(x){return String(x??"").normalize("NFKC").toLowerCase().trim()}
function tokens(p){return p.jyutping.trim().split(/\s+/)}
function searchText(p){return normalize([p.text,p.jyutping,p.jyutping.replace(/[1-6]/g,""),p.meaning,p.note,p.category,...(p.variants||[]),...[...p.text].map(h=>charData(h)?.code),[...p.text].map(h=>charData(h)?.code).join(" "),dateFmt.format(new Date(p.addedAt))].join(" "))}
async function copy(text,status){try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text)}else{const t=el("textarea");t.value=text;document.body.append(t);t.select();const ok=document.execCommand("copy");t.remove();if(!ok)throw Error()}status.textContent="コピーしました"}catch{status.textContent="コピーできませんでした。文字を長押ししてコピーしてください。"}}
function makeCard(p){
 const card=el("article","phrase");card.id=p.id;
 const top=el("div","top");const labels=el("div");const word=el("h2","word",p.text);word.lang="yue-Hant";labels.append(word,QuickTones.wave(p.jyutping,"reading"));top.append(labels);
 const status=el("div","audio-status");status.setAttribute("aria-live","polite");
 const normal=button("▶ 音声","play",()=>play(p.speechText||p.text,.88,normal,status));normal.setAttribute("aria-label",p.text+"を再生・停止");normal.setAttribute("aria-pressed","false");top.append(normal);card.append(top,el("p","meaning",p.meaning));
 const codes=el("div","code-line");codes.setAttribute("aria-label","文字別の速成コードと声調");const syl=tokens(p);
 [...p.text].forEach((h,i)=>{const q=charData(h);const t=Number(syl[i]?.slice(-1));const item=el("div","code");item.append(el("span","",h+" "+(toneEmoji[t]||"")),el("b","",q?.code||"未登録"),el("span","",syl[i]||""));codes.append(item)});card.append(codes);
 const meta=el("div","meta");const dt=new Date(p.addedAt);const time=el("time","",dateFmt.format(dt)+" "+timeFmt.format(dt)+" 追加");time.dateTime=p.addedAt;meta.append(time,el("span","tag",p.category));card.append(meta);
 const actions=el("div","actions");const slow=button("ゆっくり再生","",()=>play(p.speechText||p.text,.63,slow,status));slow.setAttribute("aria-pressed","false");actions.append(slow,button("表現をコピー","",()=>copy(p.text,status)));card.append(actions,status);if(moodPref.enabled)card.append(emotionCard(p,status));
 const detail=el("details","detail");detail.append(el("summary","","字根・声調・使い方を詳しく見る"));if(p.note)detail.append(el("p","muted",p.note));if(p.variants?.length)detail.append(el("p","muted","別表記： "+p.variants.join(" / ")));
 const chars=el("div","chars");[...p.text].forEach((h,i)=>{const q=charData(h);const t=Number(syl[i]?.slice(-1));const c=el("div","char");const han=el("strong","",h);han.lang="yue-Hant";c.append(han,el("div","reading",syl[i]||"—"),el("div","tone",(toneEmoji[t]||"")+" "+(t||"—")+"声"),toneGraphic(t),el("div","root",q?q.code+" · "+[...q.code].map(k=>rootNames[k]||k).join(""):"速成未登録"),el("div","muted",q?"倉頡 "+q.cj:""));if(q?.source&&/^https:\/\//.test(q.source)){const a=el("a","","出典");a.href=q.source;a.target="_blank";a.rel="noopener noreferrer";c.append(a)}chars.append(c)});detail.append(chars);card.append(detail);return card;
}
function decorateDraw(card){
 card.classList.add("draw-card");card.dataset.theme=String((sessionDraws-1)%4);
 const strip=el("div","draw-ticket-strip");strip.append(el("span","","香港語言遊樂場"),el("span","","No. "+String(sessionDraws).padStart(3,"0")));card.prepend(strip);return card;
}
function randomFace(p){
 if(!quiz||revealed)return decorateDraw(makeCard(p));
 const back=decorateDraw(el("article","phrase card-back"));
 const prompt=el("p","card-kicker","秘密のカード · GUESS THE PHRASE");
 const meaning=el("h2","recall-meaning",p.meaning);
 const hint=el("p","muted","広東語で言ってみよう");
 const reveal=button("✨ 答えをオープン！","reveal-btn",()=>{
  revealed=true;stop();const face=decorateDraw(makeCard(p));face.classList.add("draw-enter");
  back.replaceWith(face);face.tabIndex=-1;face.focus({preventScroll:true});
 });
 back.append(prompt,meaning,hint,reveal);return back;
}
function render(advance=false){
 stop();refreshPractice();const query=normalize($("search").value).split(/\s+/).filter(Boolean);const category=$("category").value;const newest=$("sort").value==="new";
 const items=phrases.filter(p=>(!category||p.category===category)&&query.every(q=>searchText(p).includes(q))).sort((a,b)=>{const order=Date.parse(b.addedAt)-Date.parse(a.addedAt)||b.id.localeCompare(a.id);return newest?order:-order});
 updateMode();
 $("count").textContent=items.length+" / "+phrases.length+" 表現";const list=$("list");list.replaceChildren();
 nextBtn.disabled=items.length<2;
 if(viewMode==="acting"&&acting){list.append(acting.render(items,advance===true));return}
 if(viewMode==="random"){
  const old=drawn;
  const p=randomCard(items,advance===true);
  meter.max=Math.max(1,items.length);meter.value=drawCount;
  roundLabel.textContent="ROUND "+String(Math.max(1,round)).padStart(2,"0")+"  ·  "+drawCount+" / "+items.length;
  const complete=items.length>0&&drawCount===items.length;
  const earned=sessionDraws===0?0:(sessionDraws-1)%5+1;
  stampCount.textContent=earned+" / 5 · 合計 "+sessionDraws+" 枚";
  stampCells.forEach((s,i)=>{s.textContent=i<earned?"★":"☆";s.classList.toggle("earned",i<earned)});
  const five=earned===5;
  const messages=["好呀！ · いいね！","加油！ · がんばれ！","好勁呀！ · すごい！","再嚟！ · もう一回！"];
  reviewNote.textContent=!items.length?"検索条件を変えてカードを探そう。":complete?"🎉 全カード一巡クリア！ "+messages[2]:five?"🎊 ５枚達成！ "+messages[2]:messages[(sessionDraws-1)%messages.length]+" あと "+(items.length-drawCount)+" 枚で一巡。";
  review.classList.toggle("milestone",!!p&&(complete||five));
  nextBtn.textContent=complete&&items.length>1?"🎉 もう一巡する！":"🎰  もう１枚引く！  →";
  if(!p){list.append(el("p","empty","該当する表現がありません。検索条件を変更してください。"));return}
  const card=randomFace(p);if(old!==p||advance===true){card.classList.add("draw-enter");if(complete||five)card.classList.add("draw-celebrate")}list.append(card);return;
 }
 if(!items.length){list.append(el("p","empty","該当する表現がありません。検索条件を変更してください。"));return}
 let day="";for(const p of items){const d=dateFmt.format(new Date(p.addedAt));if(d!==day){list.append(el("h2","day",d));day=d}list.append(makeCard(p))}
}
function validate(data){
 if(data.schemaVersion!==1||!Array.isArray(data.phrases))throw Error("Invalid data schema");
 const ids=new Set(),texts=new Set();
 for(const p of data.phrases){if(!p.id||!p.text||!p.meaning||!p.category||!p.jyutping||!Number.isFinite(Date.parse(p.addedAt))||ids.has(p.id)||texts.has(p.text.normalize("NFC"))||tokens(p).length!==[...p.text].length||!tokens(p).every(s=>/^[a-z]+[1-6]$/.test(s)))throw Error("Invalid phrase: "+p.id);ids.add(p.id);texts.add(p.text.normalize("NFC"))}
}
async function init(){
 try{const res=await fetch("./data/phrases.json",{cache:"no-store"});if(!res.ok)throw Error("HTTP "+res.status);const data=await res.json();validate(data);supplement=data.supplement||{};phrases=data.phrases;
 if(acting){acting.load(null,phrases);fetch("./data/acting-scenes.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Acting scenes HTTP "+r.status);return r.json()}).then(d=>{acting.load(d,phrases);if(viewMode==="acting")render()}).catch(e=>console.warn("Acting scene templates used",e))}
 ready=true;$("total").textContent=phrases.length;const today=dateFmt.format(new Date());$("today").textContent=phrases.filter(p=>dateFmt.format(new Date(p.addedAt))===today).length;for(const cat of [...new Set(phrases.map(p=>p.category))].sort()){const opt=el("option","",cat);opt.value=cat;$("category").append(opt)}$("search").addEventListener("input",render);$("category").addEventListener("change",render);$("sort").addEventListener("change",render);render()}catch(e){$("list").replaceChildren(el("p","empty","表現データを読み込めませんでした。ページを再読み込みしてください。"));console.error(e)}
}
updateVoice();speech?.addEventListener?.("voiceschanged",updateVoice);document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});init();
})();
