/* Hong Kong Little Theater: no microphone, no scoring, no external services. */
(function(root){
"use strict";
const KEY="quick-my-acting-v1";
const defaults={order:"shuffle",curated:false,hide:false,hint:true,reading:true,intensity:2};
const intensityText=["","控えめ：気持ちを内側に持ち、相手にそっと届ける。","自然：目の前の相手に普段どおり届ける。","大きめ：表情や身体も使い、気持ちをはっきり伝える。声調は保つ。"];
const fallback={
 neutral:["目の前の相手と普段の会話をしている。","自然に伝えたい。","自然な会話として伝える"],
 joy:["気の合う友達と楽しい時間を過ごしている。","この楽しさを分け合いたい。","明るく伝える"],
 warmth:["親しい相手と落ち着いて話している。","相手に優しく伝えたい。","親しみを込める"],
 surprise:["思いがけない出来事があった直後。","予想外だった！","驚きを表す"],
 playful:["友達と冗談を交えて話している。","ちょっと笑わせたい。","軽やかに伝える"],
 support:["相手に前向きな気持ちを届けたい場面。","応援しているよ。","背中を押す"],
 longing:["大切な思い出を振り返っている。","この気持ちを伝えたい。","余韻を残す"],
 tired:["長い一日を終えたところ。","少し力を抜きたい。","力を抜いて伝える"],
 apology:["相手に申し訳ない気持ちを伝えたい。","誠意を届けたい。","丁寧に伝える"],
 curiosity:["相手と話しながら理解を深めたい。","もっと知りたい。","興味を伝える"]
};
function indexData(data,phrases,moods){
 const ids=new Map(phrases.map(p=>[p.id,p])),out=new Map();
 if(data?.schemaVersion!==1||!Array.isArray(data.entries))return out;
 for(const e of data.entries){
  const p=ids.get(e.phraseId);
  if(!p||!Array.isArray(e.parts)||!e.parts.length||e.parts.some(x=>typeof x!=="string"||!x)||e.parts.join("")!==p.text||!Array.isArray(e.scenes))continue;
  const scenes=e.scenes.filter(s=>moods[s.emotion]&&["scene","subtext","intention"].every(k=>typeof s[k]==="string"&&s[k])&&Number.isInteger(s.emphasis)&&s.emphasis>=0&&s.emphasis<e.parts.length&&(!s.partnerId||ids.has(s.partnerId)));
  if(scenes.length)out.set(p.id,{parts:e.parts,scenes});
 }
 return out;
}
function makeBag(items,previous,random=Math.random){
 const bag=items.slice();
 for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
 if(bag.length>1&&bag.at(-1).id===previous){[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]]}
 return bag;
}
function create(ctx){
 const {el,button,play,stop,moods,recommend,day,select}=ctx;
 let settings={...defaults},history=new Set(),historyDay=day(),index=new Map(),all=new Map(),dataState="loading",poolKey=null,pool=[],bag=[],current=null,sceneIdx=0,round=1,visited=0,reveal=true,mixerOpen=false;
 let mixer={pleasant:70,energy:60,closeness:80,expression:50},focusTarget=null;
 function read(k){try{return JSON.parse(localStorage.getItem(KEY+k)||"null")}catch{return null}}
 function save(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch{}}
 const stored=read("-settings");
 if(stored&&typeof stored==="object"){
  settings={order:["shuffle","ordered"].includes(stored.order)?stored.order:defaults.order,curated:stored.curated===true,hide:stored.hide===true,hint:stored.hint!==false,reading:stored.reading!==false,intensity:[1,2,3].includes(stored.intensity)?stored.intensity:2};
 }
 function syncDay(){const d=day();if(d!==historyDay){historyDay=d;history.clear()}const h=read("-history");if(h?.day===d&&Array.isArray(h.keys))h.keys.filter(x=>typeof x==="string").forEach(x=>history.add(x))}
 syncDay();
 function setPref(key,value){settings[key]=value;save("-settings",settings)}
 function load(data,phrases){all=new Map(phrases.map(p=>[p.id,p]));index=indexData(data,phrases,moods);dataState=index.size?"ready":"fallback";poolKey=null}
 function lesson(p){
  if(index.has(p.id))return {...index.get(p.id),curated:true};
  const keys=p.category==="歌詞"?["neutral","longing"]:recommend(p);
  return {curated:false,parts:[p.text],scenes:[...new Set(keys)].filter(k=>fallback[k]).map(emotion=>{
   const [scene,subtext,intention]=fallback[emotion];
   return {emotion,scene:p.category==="歌詞"?"歌の一節を朗読する練習。":scene,subtext,intention,emphasis:null};
  })};
 }
 function sceneKey(p,s,i){return p.id+"|"+(index.has(p.id)?"c":"f")+"|"+i+"|"+s.emotion}
 function reset(items){pool=items;bag=[];current=null;sceneIdx=0;round=1;visited=0;reveal=!settings.hide}
 function choose(items,advance){
  const key=JSON.stringify([settings.order,settings.curated,items.map(x=>x.id)]);
  if(key!==poolKey){poolKey=key;reset(items)}
  if(!pool.length)return null;
  if(!current||advance){
   if(!bag.length){
    if(current)round++;
    visited=0;bag=settings.order==="ordered"?pool.slice().reverse():makeBag(pool,current?.id);
   }
   current=bag.pop();visited++;sceneIdx=0;reveal=!settings.hide;
  }
  return current;
 }
 function textBlock(label,content,cls=""){const n=el("div","act-block "+cls);n.append(el("div","act-kicker",label),el("p","act-copy",content));return n}
 function toggle(label,value,fn){const n=el("label","act-check"),input=el("input");input.type="checkbox";input.checked=value;input.addEventListener("change",()=>fn(input.checked));n.append(input,document.createTextNode(label));return n}
 function action(label,cls,fn){const b=button(label,cls,fn);return b}
 function render(items,advance=false){
  syncDay();
  const filtered=settings.curated?items.filter(p=>index.has(p.id)):items;
  const p=choose(filtered,advance);
  const panel=el("article","acting-stage");panel.setAttribute("aria-label","香港小劇場");
  const hero=el("div","act-marquee");hero.append(el("div","act-kicker","MY CANTONESE THEATER · 香港小劇場"),el("h2","","🎭 入戲啦！"),el("p","","Every phrase is a little scene. 一言一句、小さな物語。"));panel.append(hero);
  const stat=el("div","act-stat");stat.append(el("span","","今日の演技 "+history.size+" シーン"),el("span","",p?"ROUND "+round+" · "+visited+" / "+pool.length:"0 / 0"));panel.append(stat);
  const meter=el("progress","act-meter");meter.max=Math.max(1,pool.length);meter.value=visited;meter.setAttribute("aria-label","表現一巡の進捗");panel.append(meter);
  const prefs=el("details","act-prefs");prefs.append(el("summary","","⚙ 舞台設定"));
  const prefGrid=el("div","act-pref-grid");
  function prefSelect(label,key,options){const l=el("label","",label),n=select(options,String(settings[key]),label);n.addEventListener("change",()=>{stop();setPref(key,key==="intensity"?Number(n.value):n.value);if(key==="order")poolKey=null;redraw("settings")});l.append(n);prefGrid.append(l)}
  prefSelect("出題順","order",[["shuffle","ランダム・一巡重複なし"],["ordered","一覧の順番"]]);
  prefSelect("演技の強さ","intensity",[["1","控えめ"],["2","自然"],["3","大きめ"]]);
  prefs.append(prefGrid,toggle("個別シーンのある表現だけ",settings.curated,v=>{setPref("curated",v);poolKey=null;redraw("settings")}),toggle("最初は広東語を隠す",settings.hide,v=>{setPref("hide",v);reveal=!v;redraw("settings")}),toggle("演技ヒントを表示",settings.hint,v=>{setPref("hint",v);redraw("settings")}),toggle("粤拼を表示",settings.reading,v=>{setPref("reading",v);redraw("settings")}));
  prefs.open=focusTarget==="settings";panel.append(prefs);
  function redraw(target){stop();focusTarget=target||null;ctx.rerender()}
  function focusLater(n){if(!focusTarget)return;const target=focusTarget;focusTarget=null;requestAnimationFrame(()=>{if(target==="settings")prefs.querySelector("summary")?.focus({preventScroll:true});else if(n.isConnected)n.focus({preventScroll:true})})}
  if(!p){panel.append(el("p","empty",dataState==="fallback"&&settings.curated?"個別教材を読み込めませんでした。舞台設定で全表現を選んでください。":"該当する表現がありません。検索・カテゴリー・舞台設定を変更してください。"));focusLater(prefs);return panel}
  const l=lesson(p),s=l.scenes[sceneIdx]||l.scenes[0];
  const sk=sceneKey(p,s,sceneIdx);
  const sceneHead=el("div","act-scene-head");sceneHead.append(el("span","act-chip",l.curated?"個別シナリオ":"共通演技テンプレート"),el("span","act-chip","SCENE "+(sceneIdx+1)+" / "+l.scenes.length));panel.append(sceneHead);
  const scene=el("section","act-scene");scene.append(el("div","act-kicker","01 · IMAGINE / 場面を想像"),el("h3","",moods[s.emotion].name),el("p","act-situation",s.scene),textBlock("心の中のセリフ",s.subtext,"act-inner"),textBlock("相手に伝えたいこと",s.intention));panel.append(scene);
  const status=el("p","audio-status");status.setAttribute("aria-live","polite");
  if(s.partnerId&&all.has(s.partnerId)){
   const partner=all.get(s.partnerId),dialog=el("details","act-dialog");dialog.append(el("summary","","💬 掛け合い｜相手のセリフから"));
   const line=el("p","act-partner",partner.text);line.lang="yue-Hant";
   const listen=action("▶ 相手の発音","",()=>play(partner.speechText||partner.text,.88,listen,status));listen.setAttribute("aria-pressed","false");
   dialog.append(line);if(settings.reading)dialog.append(root.QuickTones.wave(partner.jyutping));dialog.append(el("p","muted",partner.meaning),listen);panel.append(dialog);
  }
  const script=el("section","act-script");script.append(el("div","act-kicker","02 · SAY IT / セリフ"));
  const line=el("div","act-line");line.lang=reveal?"yue-Hant":"ja";
  if(reveal){
   let offset=0;const syl=p.jyutping.trim().split(/\s+/);
   l.parts.forEach((part,i)=>{
    const chunk=el("span","act-chunk"+(settings.hint&&i===s.emphasis?" act-emphasis":""));
    const han=el("strong","",part);chunk.append(han);
    if(settings.reading){const length=[...part].length;chunk.append(root.QuickTones.wave(syl.slice(offset,offset+length).join(" "),"","small"));offset+=length}
    line.append(chunk);
   });
  }else line.append(el("strong","",p.meaning));
  script.append(line);
  if(reveal)script.append(el("p","act-meaning",p.meaning));
  else script.append(el("p","muted","広東語を思い出してから、セリフを開こう。"));
  const scriptActions=el("div","act-actions");
  const listen=action("▶ 発音見本","",()=>play(p.speechText||p.text,.88,listen,status));listen.disabled=!reveal;listen.setAttribute("aria-pressed","false");
  const slow=action("ゆっくり","",()=>play(p.speechText||p.text,.63,slow,status));slow.disabled=!reveal;slow.setAttribute("aria-pressed","false");
  scriptActions.append(listen,slow,action(reveal?"セリフを隠す":"✨ セリフを開く","",()=>{reveal=!reveal;redraw("scene")}));script.append(scriptActions);
  if(reveal&&settings.hint){
   const direction=el("div","act-direction");direction.append(el("div","act-kicker","演技譜 · DIRECTION"),el("p","",moods[s.emotion].cue),el("p","",intensityText[settings.intensity]),el("p","muted",l.curated?"色は演技上の強調。区切りは意味のまとまりで、必ず止まる必要はありません。":"共通ヒントです。表現に合わない場面は無理に演じず次へ。"),el("p","muted","音程を示す譜ではありません。声調を維持して、表情・間・強さを工夫。"));script.append(direction)
  }
  script.append(status,el("p","muted","端末音声は発音見本。感情を再現する音声ではありません。"));panel.append(script);
  const moodBox=el("section","act-switch");moodBox.append(el("div","act-kicker","03 · SWITCH / 気持ちを切り替える"));
  const buttons=el("div","act-mood-grid");
  l.scenes.forEach((x,i)=>{const b=action(moods[x.emotion].name,"act-mood",()=>{sceneIdx=i;redraw("scene")});b.setAttribute("aria-pressed",String(i===sceneIdx));if(history.has(sceneKey(p,x,i)))b.textContent+=" ✓";buttons.append(b)});
  moodBox.append(buttons);
  const roulette=action("🎲 別の気持ち","",()=>{const opts=l.scenes.map((_,i)=>i).filter(i=>i!==sceneIdx);if(opts.length){sceneIdx=opts[Math.floor(Math.random()*opts.length)];redraw("scene")}});roulette.disabled=l.scenes.length<2;moodBox.append(roulette);
  const mix=el("details","act-mixer");mix.open=mixerOpen;mix.addEventListener("toggle",()=>{mixerOpen=mix.open});mix.append(el("summary","","🎚 Emotion Mixer（自由演技）"));
  const mixCue=el("p","act-copy");
  function updateMix(){mixCue.textContent=(mixer.pleasant>=60?"明るさ":mixer.pleasant<=35?"寂しさ":"穏やかさ")+"を意識し、"+(mixer.energy>=60?"生き生きと":"落ち着いて")+"。"+(mixer.closeness>=60?"親しい相手":"少し改まった相手")+"に向け、"+(mixer.expression>=60?"表情にも気持ちを出す。":"控えめに伝える。")}
  for(const [k,label] of [["pleasant","快・不快（悲しい ↔ うれしい）"],["energy","活性度（静か ↔ 活発）"],["closeness","距離（改まった ↔ 親密）"],["expression","表出（控えめ ↔ 大胆）"]]){
   const lab=el("label","act-range",label),input=el("input");input.type="range";input.min="0";input.max="100";input.step="5";input.value=String(mixer[k]);input.setAttribute("aria-label",label);input.addEventListener("input",()=>{mixer[k]=Number(input.value);updateMix()});lab.append(input);mix.append(lab)
  }
  updateMix();mix.append(mixCue,el("p","muted","自由演技用のヒント。選択中のシーン・音声・記録には影響しません。"));moodBox.append(mix);panel.append(moodBox);
  const bottom=el("div","act-bottom");const done=action(history.has(sk)?"✓ 今日演じた！":"🎭 気持ちを込めて読んだ！","act-done",()=>{syncDay();history.add(sk);save("-history",{day:historyDay,keys:[...history]});redraw("done")});done.disabled=!reveal||history.has(sk);bottom.append(done);
  const next=action(visited===pool.length?"🎬 もう一巡する！":"次のセリフへ →","act-next",()=>{focusTarget="scene";ctx.rerender(true)});bottom.append(next);panel.append(bottom,el("p","muted","録音・採点なし。記録は自己申告で、この端末だけに保存します。"));
  panel.tabIndex=-1;focusLater(focusTarget==="done"?next:panel);
  return panel;
 }
 return {load,render};
}
root.MyActingStudio={create,indexData,makeBag};
})(window);
