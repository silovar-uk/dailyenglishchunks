// Quick Lab shape training v1 — curated component associations; schematic V glyph, not a stroke extraction.
(function installShapeLab(shapes,ROOTS){
"use strict";
const KEY="quick-lab-shapes-v1", byId=new Map(shapes.map(s=>[s.id,s])), rootKeys=Object.keys(ROOTS);
const el=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n};
const button=(label,fn,cls="")=>{const n=el("button",cls,label);n.type="button";n.addEventListener("click",fn);return n};
const append=(parent,...nodes)=>{parent.append(...nodes);return parent};
const random=(a)=>{const b=[...a];for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const localDay=(offset=0)=>{let d=new Date();d.setDate(d.getDate()+offset);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
let progress={},storageOK=true,exposed=new Set();
try{const parsed=JSON.parse(localStorage.getItem(KEY)||"{}");if(parsed&&parsed.version===1&&parsed.items&&typeof parsed.items==="object")for(const [id,p] of Object.entries(parsed.items)){if(byId.has(id)&&p&&typeof p==="object")progress[id]=p}if(Array.isArray(parsed?.exposed))for(const h of parsed.exposed)if(typeof h==="string")exposed.add(h);for(const p of Object.values(progress))for(const h of Array.isArray(p.seen)?p.seen:[])exposed.add(h)}catch{storageOK=false}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({version:1,items:progress,exposed:[...exposed]}));storageOK=true}catch{storageOK=false}};
const get=id=>progress[id]||{attempts:0,wins:0,level:0,seen:[],confusion:{},due:"",direct:false,applied:false};
const due=s=>{let p=get(s.id);return p.attempts>0&&p.due<=localDay()};
const newShape=s=>!get(s.id).attempts;
const studied=()=>shapes.filter(s=>!s.referenceOnly&&get(s.id).attempts>0).length;
function update(q,answer,helped){
 const s=q.shape,p={...get(s.id)},good=answer===q.correct,day=localDay(),priorDay=p.lastDay,priorDue=p.due;
 const seen=new Set(Array.isArray(p.seen)?p.seen:[]);
 const fresh=q.example&&!seen.has(q.example.han);
 const format=q.type==="apply"&&q.challenge?"transfer":q.type;const formats={...(p.formats||{})}, f={attempts:0,correct:0,unassisted:0,...formats[format]};f.attempts++;if(good){f.correct++;if(!helped)f.unassisted++;}formats[format]=f;p.formats=formats;
 if(q.example&&q.type==="apply")seen.add(q.example.han);
 p.seen=[...seen];p.attempts=(p.attempts||0)+1;p.wins=(p.wins||0)+Number(good);
 p.confusion={...(p.confusion||{})};p.weak={...(p.weak||{})};
 if(!good){const mistaken=q.type==="reverse"?byId.get(answer)?.key:answer;if(mistaken){p.confusion[mistaken]=(p.confusion[mistaken]||0)+1;p.weak[mistaken]=(p.weak[mistaken]??(p.confusion[mistaken]-1))+1;}p.level=Math.min(p.level||0,1);p.due=day}
 else if(helped){p.level=Math.max(1,p.level||0);p.due=day}
 else{
  if(q.type==="contrast"){const other=q.pair.a.id===s.id?q.pair.b.key:q.pair.a.key;p.weak[other]=Math.max(0,(p.weak[other]??p.confusion[other]??0)-1);}
  if(q.type==="recognize"||q.type==="reverse"||q.type==="context"||q.type==="contrast")p.direct=true;
  if(q.type==="apply"&&fresh)p.applied=true;
  let l=p.direct?2:1;
  if(p.direct&&p.applied)l=3;
  if(l===3&&q.type==="apply"&&fresh&&priorDay&&priorDay<day&&priorDue<=day)l=4;
  p.level=Math.max(p.level||0,l);p.due=localDay([0,0,1,3,7][p.level]||0);
 }
 p.lastDay=day;progress[s.id]=p;save();return good;
}
const css=el("style");css.textContent=`
#shapeLabEntry,#shapeLabMistake button{width:100%;min-height:44px;border:1px solid #55cfc7;background:#113d47;color:#b8fff4;border-radius:12px;font-weight:800;margin:7px 0;padding:8px 10px;line-height:1.4}
#shapeLabEntry small{display:block;font-weight:500;color:#a6c4d3}
#shapeLabMistake[hidden]{display:none!important}
#shapeLabDialog{position:fixed;inset:0;margin:auto;width:min(540px,100%);max-width:100%;max-height:100dvh;height: min(850px,100dvh);padding:0;border:1px solid #31526e;border-radius:16px;background:#080e21;color:#f0f5ff;overflow:auto;overscroll-behavior:contain;font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box}
#shapeLabDialog::backdrop{background:#020613b8}
#shapeLabDialog *{box-sizing:border-box}
#shapeLabDialog button,#shapeLabDialog a{touch-action:manipulation}
#shapeLabDialog button{min-height:44px;border:1px solid #405776;border-radius:10px;background:#17243b;color:#eff6ff;font:inherit;font-weight:700;padding:10px;cursor:pointer;white-space:normal;line-height:1.3;box-shadow:none;text-shadow:none}
#shapeLabDialog button:focus-visible,#shapeLabDialog a:focus-visible{outline:3px solid #ffce69;outline-offset:2px}
#shapeLabDialog button:disabled{cursor:default;opacity:.8}
#shapeLabDialog button.sl-primary{background:#5eead4;color:#082c33;border-color:#5eead4;width:100%}
#shapeLabDialog button.sl-correct{background:#134e4a;border:2px solid #5eead4}
#shapeLabDialog button.sl-wrong{background:#581c36;border:2px solid #fb7185}
#shapeLabDialog .sl-header{position:sticky;top:0;z-index:2;background:#0b172b;border-bottom:1px solid #314965;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px}
#shapeLabDialog .sl-title{font-size:18px;color:#80f4df;font-weight:800;margin:0}
#shapeLabDialog .sl-body{padding:14px 14px max(18px,env(safe-area-inset-bottom));display:grid;gap:10px}
#shapeLabDialog .sl-muted{font-size:12px;line-height:1.5;color:#adc1d7;margin:0}
#shapeLabDialog h2,#shapeLabDialog h3,#shapeLabDialog p{margin:0}
#shapeLabDialog h2{font-size:19px;color:#f1f5ff}
#shapeLabDialog h3{font-size:15px;color:#e4efff}
#shapeLabDialog .sl-card{border:1px solid #334961;border-radius:14px;background:#101d31;padding:12px;display:grid;gap:8px;min-width:0}
#shapeLabDialog .sl-row{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
#shapeLabDialog .sl-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
#shapeLabDialog .sl-roots{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}
#shapeLabDialog .sl-roots button{padding:5px 1px;font-size:22px}
#shapeLabDialog .sl-roots small,#shapeLabDialog .sl-option small{display:block;font-size:11px;color:#b5c8dc}
#shapeLabDialog .sl-glyph{height:100px;display:flex;align-items:center;justify-content:center;font-family:"PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif;font-size:80px;line-height:1;color:#f5f8ff}
#shapeLabDialog .sl-glyph svg{width:88px;height:88px;display:block}
#shapeLabDialog .sl-mini{height:48px;font-size:38px}
#shapeLabDialog .sl-mini svg{width:45px;height:45px}
#shapeLabDialog .sl-xray-visual{display:grid;place-items:center;min-width:0}
#shapeLabDialog button.sl-xray-tap{width:100%;background:#0b172b;display:grid;place-items:center;min-height:126px;padding:8px}
#shapeLabDialog .sl-xray-tap .sl-glyph{height:108px;font-size:88px}
#shapeLabDialog .sl-xray-tap .sl-glyph svg{width:100px;height:100px}
#shapeLabDialog .sl-xray-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
#shapeLabDialog .sl-xray-modes button{font-size:12px;padding:5px 3px}
#shapeLabDialog .sl-xray-modes button[aria-pressed="true"]{border-color:#5eead4;background:#134e4a;color:#d6fff8}
#shapeLabDialog .sl-xray-info{display:grid;gap:5px;min-width:0}
#shapeLabDialog .sl-xray .sl-row button{font-size:12px;padding:6px}
#shapeLabDialog .sl-question{text-align:center;min-height:155px}
#shapeLabDialog .sl-option{min-height:62px;font-size:24px}
#shapeLabDialog .sl-feedback{min-height:112px;border-top:1px solid #3a506b;padding-top:8px;display:grid;gap:6px}
#shapeLabDialog .sl-feedback[hidden]{visibility:hidden;display:grid!important}
#shapeLabDialog .sl-example{font-size:22px;color:#ffce69;font-family:"PingFang TC","Noto Sans CJK TC",sans-serif}
#shapeLabDialog .sl-bar{height:5px;background:#2d4057;border-radius:9px;overflow:hidden}
#shapeLabDialog .sl-bar b{display:block;height:100%;background:#5eead4}
#shapeLabDialog a{color:#9cddff;font-size:12px;text-decoration:underline;overflow-wrap:anywhere}
#shapeLabDialog .sl-label{color:#ffce69;font-size:12px;font-weight:700}
#shapeLabDialog .sl-status{color:#83f3df;font-size:13px}
#shapeLabDialog .sl-controls{display:grid;grid-template-columns:1fr 1fr;gap:7px}
@media(max-width:600px){#shapeLabDialog{border-radius:0;height:100dvh;width:100%;border:0}}
@media(prefers-reduced-motion:reduce){#shapeLabDialog *{animation:none!important;transition:none!important}}

/* Phase 5-1 visual hierarchy */
#shapeLabDialog{--sl-bg:#080e21;--sl-card:#101d31;--sl-muted:#adc1d7;--sl-focus:#ffce69;--sl-action:#5eead4;--sl-good:#4ade80;--sl-bad:#fb7185;--sl-line:#405776;overflow:hidden;background:var(--sl-bg)}
#shapeLabDialog[open]{display:flex;flex-direction:column}
#shapeLabDialog .sl-header{position:static;flex:none;background:var(--sl-bg);padding-top:max(10px,env(safe-area-inset-top))}
#shapeLabDialog .sl-title{color:#f0f5ff}
#shapeLabDialog .sl-body{display:flex;flex-direction:column;gap:12px;min-height:0;flex:1;overflow:auto;overscroll-behavior:contain;padding:12px 14px 16px}
#shapeLabDialog .sl-body>*{flex-shrink:0}
#shapeLabDialog .sl-footer{flex:none;border-top:1px solid var(--sl-line);background:var(--sl-bg);padding:8px 14px max(10px,env(safe-area-inset-bottom));display:grid;gap:6px}
#shapeLabDialog .sl-footer[hidden]{display:none!important}
#shapeLabDialog button.sl-primary{background:var(--sl-action);color:#082c33;border-color:var(--sl-action);min-height:48px}
#shapeLabDialog button.sl-quiet{background:transparent;color:var(--sl-muted);border-color:transparent;font-weight:600}
#shapeLabDialog .sl-muted{font-size:13px;color:var(--sl-muted)}
#shapeLabDialog .sl-hero{padding:18px;gap:12px;border-color:#34566a}
#shapeLabDialog .sl-hero h2{font-size:25px;line-height:1.25}
#shapeLabDialog .sl-kicker{font-size:12px;color:var(--sl-muted);font-weight:700}
#shapeLabDialog .sl-meter{height:6px;background:#293b51;border-radius:99px;overflow:hidden}
#shapeLabDialog .sl-meter b{display:block;height:100%;background:var(--sl-action)}
#shapeLabDialog .sl-nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
#shapeLabDialog .sl-nav button{background:transparent;border-color:transparent;color:var(--sl-muted);font-size:13px;min-height:48px}
#shapeLabDialog .sl-nav button[aria-current="page"]{background:#17243b;border-color:var(--sl-line);color:var(--sl-action)}
#shapeLabDialog .sl-mode-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#shapeLabDialog .sl-mode-grid button{text-align:left;min-height:56px;font-size:14px}
#shapeLabDialog .sl-weak-pair{font-size:28px;font-weight:800;color:var(--sl-focus);text-align:center}
#shapeLabDialog .sl-details{border:1px solid #334961;border-radius:10px;padding:0 10px;background:var(--sl-card)}
#shapeLabDialog .sl-details summary{min-height:44px;display:flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;color:var(--sl-muted)}
#shapeLabDialog .sl-details summary::before{content:"＋";color:var(--sl-focus)}
#shapeLabDialog .sl-details[open] summary::before{content:"－"}
#shapeLabDialog .sl-detail-content{display:grid;gap:8px;padding-bottom:12px}
#shapeLabDialog .sl-body.sl-quiz-body{gap:8px}
#shapeLabDialog .sl-question{min-height:0;padding:10px 8px;gap:4px;background:transparent;border-color:transparent}
#shapeLabDialog .sl-question h3{font-size:16px;line-height:1.4}
#shapeLabDialog .sl-question .sl-glyph{height:clamp(86px,17dvh,132px);font-size:clamp(72px,14dvh,112px)}
#shapeLabDialog .sl-question .sl-glyph svg{width:clamp(80px,15dvh,120px);height:clamp(80px,15dvh,120px)}
#shapeLabDialog .sl-option{position:relative;min-height:64px;font-size:26px;padding:8px}
#shapeLabDialog .sl-option:disabled{opacity:1}
#shapeLabDialog button.sl-correct{background:#123a35;border:1px solid var(--sl-good);box-shadow:inset 0 0 0 1px var(--sl-good)}
#shapeLabDialog button.sl-wrong{background:#4c1d30;border:1px solid var(--sl-bad);box-shadow:inset 0 0 0 1px var(--sl-bad)}
#shapeLabDialog .sl-option-result{position:absolute;right:5px;top:4px;font-size:10px;line-height:1;color:var(--sl-good);font-weight:800}
#shapeLabDialog .sl-wrong .sl-option-result{color:var(--sl-bad)}
#shapeLabDialog .sl-feedback{min-height:0;border:0;padding:0;gap:8px}
#shapeLabDialog .sl-feedback[hidden]{display:none!important}
#shapeLabDialog .sl-result-line{font-size:15px;font-weight:800;line-height:1.4}
#shapeLabDialog .sl-good{color:var(--sl-good)}
#shapeLabDialog .sl-bad{color:var(--sl-bad)}
#shapeLabDialog .sl-footer .sl-controls{grid-template-columns:auto 1fr;align-items:center}
#shapeLabDialog .sl-footer .sl-controls .sl-quiet:last-child{justify-self:end}
#shapeLabDialog .sl-progress-caption{color:var(--sl-muted);font-size:12px;font-variant-numeric:tabular-nums}
@media(max-height:620px){#shapeLabDialog .sl-body{padding:8px 12px;gap:8px}#shapeLabDialog .sl-body.sl-quiz-body{gap:5px}#shapeLabDialog .sl-question{padding:4px;gap:2px}#shapeLabDialog .sl-question .sl-glyph{height:76px;font-size:68px}#shapeLabDialog .sl-question .sl-glyph svg{height:70px;width:70px}#shapeLabDialog .sl-option{min-height:54px;font-size:23px;padding:5px}#shapeLabDialog .sl-footer{padding:5px 12px max(6px,env(safe-area-inset-bottom))}}
@media(max-width:350px){#shapeLabDialog .sl-body{padding-left:10px;padding-right:10px}#shapeLabDialog .sl-roots{grid-template-columns:repeat(4,minmax(0,1fr))}#shapeLabDialog .sl-hero h2{font-size:22px}}

/* Phase 5-3 */
#shapeLabDialog .sl-atlas-roots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
#shapeLabDialog .sl-atlas-root{display:grid;justify-items:center;gap:4px;min-width:0;min-height:84px;padding:6px 3px;background:var(--sl-card)}
#shapeLabDialog .sl-root-symbol{font-size:28px;line-height:1.15;color:#f0f5ff}
#shapeLabDialog .sl-root-count,#shapeLabDialog .sl-tile-meta{font-size:11px;color:var(--sl-muted);font-weight:500;line-height:1.4}
#shapeLabDialog .sl-atlas-root .sl-meter{width:85%;height:4px}
#shapeLabDialog .sl-atlas-filter{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
#shapeLabDialog .sl-atlas-filter button{padding:4px 1px;font-size:12px;background:transparent;color:var(--sl-muted)}
#shapeLabDialog .sl-atlas-filter button[aria-pressed=true]{border-color:var(--sl-action);background:#15383f;color:#b8fff4}
#shapeLabDialog .sl-atlas-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#shapeLabDialog .sl-atlas-tile{display:grid;justify-items:center;align-content:start;gap:5px;min-width:0;min-height:150px;padding:10px 6px;background:var(--sl-card);overflow-wrap:anywhere;text-align:center}
#shapeLabDialog .sl-atlas-tile .sl-glyph{height:68px;font-size:54px}
#shapeLabDialog .sl-atlas-tile .sl-glyph svg{width:60px;height:60px}
#shapeLabDialog .sl-tile-title{font-size:13px;line-height:1.4}
#shapeLabDialog .sl-learning-state{font-size:11px;color:var(--sl-muted);font-weight:700}
#shapeLabDialog .sl-learning-state[data-learning=mastered]{color:var(--sl-good)}
#shapeLabDialog .sl-learning-state[data-learning=review]{color:var(--sl-focus)}
#shapeLabDialog .sl-atlas-detail .sl-glyph{height:126px;font-size:102px}
#shapeLabDialog .sl-atlas-detail .sl-glyph svg{width:110px;height:110px}
#shapeLabDialog .sl-example-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#shapeLabDialog .sl-example-cell{border:1px solid #405776;border-radius:8px;padding:8px 3px;display:grid;gap:3px;text-align:center}
#shapeLabDialog .sl-example-han{font-size:29px;line-height:1.2}
#shapeLabDialog .sl-stat-row{display:grid;gap:5px;padding:6px 0;border-bottom:1px solid #293b51}
#shapeLabDialog .sl-stat-number{font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}
#shapeLabDialog .sl-focus-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#shapeLabDialog .sl-focus-pair>div{display:grid;gap:3px;justify-items:center;min-width:0;padding:5px}
#shapeLabDialog .sl-analysis-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
#shapeLabDialog .sl-analysis-summary>div{display:grid;gap:3px;text-align:center;padding:7px 2px}
#shapeLabDialog .sl-analysis-summary strong{font-size:22px;font-variant-numeric:tabular-nums}
#shapeLabDialog .sl-review-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:center;border-top:1px solid #334961;padding:8px 0}
#shapeLabDialog .sl-review-row button{font-size:12px;padding:6px 9px}
@media(min-width:460px){#shapeLabDialog .sl-atlas-grid{grid-template-columns:repeat(3,minmax(0,1fr))}#shapeLabDialog .sl-atlas-roots{grid-template-columns:repeat(6,minmax(0,1fr))}}

/* Phase 5-4: avoid clipped text and nested scrolling; respect zoom and short screens. */
#shapeLabDialog{height:min(850px,100dvh);max-height:100dvh}
#shapeLabDialog .sl-body{min-width:0;scroll-padding-block:12px;overflow-x:hidden}
#shapeLabDialog .sl-header{gap:8px}
#shapeLabDialog .sl-title{min-width:0;overflow-wrap:anywhere;line-height:1.35}
#shapeLabDialog .sl-header button{flex-shrink:0}
#shapeLabDialog .sl-footer{min-width:0}
#shapeLabDialog .sl-footer .sl-controls>*{min-width:0}
#shapeLabDialog .sl-card,#shapeLabDialog .sl-atlas-tile{overflow-wrap:anywhere}
#shapeLabDialog .sl-glyph{max-width:100%;flex-shrink:0}
#shapeLabDialog .sl-option{min-width:0}
#shapeLabDialog .sl-option-result{position:static;display:block;margin-top:2px;font-size:11px;line-height:1.2;min-height:1.2em}
#shapeLabDialog .sl-details summary:focus-visible{outline:3px solid var(--sl-focus);outline-offset:2px}
#shapeLabDialog .sl-atlas-root,#shapeLabDialog .sl-atlas-filter button{min-width:0}
#shapeLabDialog .sl-footer .sl-result-summary{max-height:24dvh;overflow:auto}
@media(max-height:500px){#shapeLabDialog .sl-header{padding-block:4px}#shapeLabDialog .sl-header button{min-height:44px}#shapeLabDialog .sl-question .sl-glyph{height:62px;font-size:56px}#shapeLabDialog .sl-question .sl-glyph svg{width:60px;height:60px}#shapeLabDialog .sl-footer{gap:3px}}
@media(max-width:300px){#shapeLabDialog .sl-atlas-roots{grid-template-columns:repeat(3,minmax(0,1fr))}#shapeLabDialog .sl-atlas-filter{grid-template-columns:repeat(2,minmax(0,1fr))}#shapeLabDialog .sl-example-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;document.head.append(css);
const dialog=el("dialog");dialog.id="shapeLabDialog";dialog.setAttribute("aria-label","字形ラボ");
const header=el("div","sl-header"),body=el("div","sl-body"),footer=el("div","sl-footer");footer.hidden=true;dialog.append(header,body,footer);document.body.append(dialog);
let session=null, suspended=null, view="home", opener=null, selected=null, quizDOM=null;
const text=(content)=>el("p","sl-muted",content);
const source=(url,label)=>{const a=el("a","",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
function glyph(s,mini=false){const n=el("div","sl-glyph"+(mini?" sl-mini":""));n.lang="zh-HK";
 if(s.asset||s.previewAsset){const asset=s.asset||s.previewAsset;const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");svg.setAttribute("viewBox",asset.viewBox);svg.setAttribute("role","img");svg.setAttribute("aria-label",s.label);use.setAttribute("href",(s.previewAsset&&!s.asset?"./shape-lab-preview-parts.svg?v=4#":"./shape-lab-parts.svg?v=1#")+asset.id);svg.append(use);n.append(svg);return n;}
 if(s.id==="v-tail"){const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("role","img");svg.setAttribute("aria-label","縦提、撇、捺の三画を示す模式図");const p=document.createElementNS(ns,"path");p.setAttribute("d","M19 12 L19 80 L38 68 M75 22 Q65 35 52 43 M44 17 Q53 58 90 83");p.setAttribute("fill","none");p.setAttribute("stroke","currentColor");p.setAttribute("stroke-width","6");p.setAttribute("stroke-linecap","round");p.setAttribute("stroke-linejoin","round");svg.append(p);n.append(svg)}
 else n.textContent=s.glyph;return n}
const strokeRegistry={"給:first":"stroke-parts-extra.svg?v=1","結:first":"stroke-parts-extra.svg?v=1","幾:first":"stroke-parts-extra.svg?v=1","海:first":"stroke-parts.svg?v=2","河:first":"stroke-parts.svg?v=2","港:first":"stroke-parts.svg?v=2","沒:first":"stroke-parts.svg?v=2","酒:first":"stroke-parts.svg?v=2","清:first":"stroke-parts.svg?v=2","湯:first":"stroke-parts.svg?v=2","泡:first":"stroke-parts.svg?v=2","湘:first":"stroke-parts.svg?v=2","潤:first":"stroke-parts.svg?v=2","汁:first":"stroke-parts.svg?v=2","活:first":"stroke-parts.svg?v=2","渴:first":"stroke-parts.svg?v=2","友:last":"stroke-parts-extra.svg?v=1","飯:last":"stroke-parts.svg?v=2","沒:last":"stroke-parts-extra.svg?v=1","報:last":"stroke-parts-extra.svg?v=1","熱:last":"stroke-parts.svg?v=2","魚:last":"stroke-parts.svg?v=2","馬:last":"stroke-parts.svg?v=2","嗎:last":"stroke-parts.svg?v=2","同:first":"stroke-parts-extra.svg?v=1","筷:first":"stroke-parts-extra.svg?v=1","答:first":"stroke-parts-extra.svg?v=1","管:first":"stroke-parts-extra.svg?v=1","策:first":"stroke-parts-extra.svg?v=1","算:first":"stroke-parts-extra.svg?v=1","箱:first":"stroke-parts-extra.svg?v=1","香:first":"stroke-parts-extra.svg?v=1","看:first":"stroke-parts-extra.svg?v=1","時:last":"stroke-parts-extra.svg?v=1","謝:last":"stroke-parts.svg?v=2","多:last":"stroke-parts.svg?v=2","冰:first":"stroke-parts-extra.svg?v=1","太:last":"stroke-parts-extra.svg?v=1","校:last":"stroke-parts-extra.svg?v=1","做:last":"stroke-parts-extra.svg?v=1","教:last":"stroke-parts-extra.svg?v=1","效:last":"stroke-parts-extra.svg?v=1","數:last":"stroke-parts-extra.svg?v=1","都:last":"stroke-parts-extra.svg?v=1","那:last":"stroke-parts-extra.svg?v=1","析:last":"stroke-parts-extra.svg?v=1","天:first":"stroke-parts.svg?v=2","本:last":"stroke-parts.svg?v=2","上:last":"stroke-parts-extra.svg?v=1","不:first":"stroke-parts.svg?v=2","打:last":"stroke-parts.svg?v=2","利:last":"stroke-parts-extra.svg?v=1","到:last":"stroke-parts-extra.svg?v=1","行:last":"stroke-parts.svg?v=2","劃:last":"stroke-parts-extra.svg?v=1","喇:last":"stroke-parts-extra.svg?v=1","檸:last":"stroke-parts-extra.svg?v=1","嘢:last":"stroke-parts-extra.svg?v=1","你:first":"stroke-parts.svg?v=2","什:first":"stroke-parts.svg?v=2","個:first":"stroke-parts.svg?v=2","住:first":"stroke-parts.svg?v=2","情:first":"stroke-parts-extra.svg?v=1","快:first":"stroke-parts-extra.svg?v=1","慢:first":"stroke-parts-extra.svg?v=1","悔:first":"stroke-parts-extra.svg?v=1","呢:last":"stroke-parts-extra.svg?v=1","比:last":"stroke-parts-extra.svg?v=1","老:last":"stroke-parts-extra.svg?v=1","打:first":"stroke-parts.svg?v=2","抱:first":"stroke-parts.svg?v=2","拍:first":"stroke-parts.svg?v=2","搭:first":"stroke-parts.svg?v=2","排:first":"stroke-parts.svg?v=2","推:first":"stroke-parts.svg?v=2","據:first":"stroke-parts.svg?v=2","茶:first":"stroke-parts.svg?v=2","菜:first":"stroke-parts.svg?v=2","落:first":"stroke-parts.svg?v=2","苦:first":"stroke-parts.svg?v=2","蘋:first":"stroke-parts.svg?v=2","蕉:first":"stroke-parts.svg?v=2","話:first":"stroke-parts.svg?v=2","請:first":"stroke-parts.svg?v=2","謝:first":"stroke-parts.svg?v=2","市:first":"stroke-parts.svg?v=2","站:first":"stroke-parts-extra.svg?v=1","商:first":"stroke-parts.svg?v=2","講:first":"stroke-parts.svg?v=2","夜:first":"stroke-parts.svg?v=2","這:first":"stroke-parts.svg?v=2","道:first":"stroke-parts.svg?v=2","返:first":"stroke-parts.svg?v=2","運:first":"stroke-parts.svg?v=2","邊:first":"stroke-parts.svg?v=2","遲:first":"stroke-parts.svg?v=2","公:first":"stroke-parts-extra.svg?v=1","買:last":"stroke-parts-extra.svg?v=1","賣:last":"stroke-parts-extra.svg?v=1","員:last":"stroke-parts-extra.svg?v=1","貨:last":"stroke-parts-extra.svg?v=1","質:last":"stroke-parts-extra.svg?v=1","賽:last":"stroke-parts-extra.svg?v=1","蘋:last":"stroke-parts-extra.svg?v=1","項:last":"stroke-parts-extra.svg?v=1","預:last":"stroke-parts-extra.svg?v=1","會:last":"stroke-parts.svg?v=2","早:first":"stroke-parts.svg?v=2","明:first":"stroke-parts.svg?v=2","晴:first":"stroke-parts.svg?v=2","晚:first":"stroke-parts.svg?v=2","時:first":"stroke-parts.svg?v=2","晒:first":"stroke-parts.svg?v=2","晨:first":"stroke-parts.svg?v=2","白:last":"stroke-parts.svg?v=2","香:last":"stroke-parts.svg?v=2","是:first":"stroke-parts.svg?v=2","間:last":"stroke-parts.svg?v=2","朋:first":"stroke-parts.svg?v=2","明:last":"stroke-parts.svg?v=2","朋:last":"stroke-parts.svg?v=2","有:last":"stroke-parts.svg?v=2","閒:last":"stroke-parts.svg?v=2","請:last":"stroke-parts.svg?v=2","清:last":"stroke-parts-extra.svg?v=1","睛:last":"stroke-parts-extra.svg?v=1","青:last":"stroke-parts.svg?v=2","錢:first":"stroke-parts-extra.svg?v=1","鐵:first":"stroke-parts-extra.svg?v=1","相:first":"stroke-parts.svg?v=2","校:first":"stroke-parts.svg?v=2","樣:first":"stroke-parts.svg?v=2","梅:first":"stroke-parts.svg?v=2","杯:first":"stroke-parts.svg?v=2","標:first":"stroke-parts.svg?v=2","棟:first":"stroke-parts.svg?v=2","想:first":"stroke-parts.svg?v=2","橙:first":"stroke-parts.svg?v=2","檸:first":"stroke-parts.svg?v=2","茶:last":"stroke-parts.svg?v=2","菜:last":"stroke-parts-extra.svg?v=1","米:last":"stroke-parts.svg?v=2","冰:last":"stroke-parts.svg?v=2","度:last":"stroke-parts-extra.svg?v=1","炮:first":"stroke-parts.svg?v=2","媽:last":"stroke-parts.svg?v=2","蕉:last":"stroke-parts-extra.svg?v=1","去:first":"stroke-parts.svg?v=2","地:first":"stroke-parts.svg?v=2","埋:first":"stroke-parts.svg?v=2","場:first":"stroke-parts.svg?v=2","塊:first":"stroke-parts.svg?v=2","坐:last":"stroke-parts.svg?v=2","在:last":"stroke-parts.svg?v=2","早:last":"stroke-parts.svg?v=2","什:last":"stroke-parts.svg?v=2","計:last":"stroke-parts.svg?v=2","汁:last":"stroke-parts.svg?v=2","太:first":"stroke-parts.svg?v=2","天:last":"stroke-parts.svg?v=2","快:last":"stroke-parts-extra.svg?v=1","仲:last":"stroke-parts.svg?v=2","粥:first":"stroke-parts.svg?v=2","粥:last":"stroke-parts.svg?v=2","解:first":"stroke-parts-extra.svg?v=1","坐:first":"stroke-parts-extra.svg?v=1","今:first":"stroke-parts.svg?v=2","飲:last":"stroke-parts.svg?v=2","以:last":"stroke-parts.svg?v=2","食:first":"stroke-parts.svg?v=2","肉:last":"stroke-parts-extra.svg?v=1","想:last":"stroke-parts.svg?v=2","意:last":"stroke-parts.svg?v=2","思:last":"stroke-parts.svg?v=2","聽:last":"stroke-parts.svg?v=2","唔:first":"stroke-parts.svg?v=2","叫:first":"stroke-parts.svg?v=2","嗎:first":"stroke-parts.svg?v=2","呢:first":"stroke-parts.svg?v=2","咩:first":"stroke-parts.svg?v=2","咖:first":"stroke-parts.svg?v=2","啡:first":"stroke-parts.svg?v=2","嘢:first":"stroke-parts.svg?v=2","啦:first":"stroke-parts.svg?v=2","啊:first":"stroke-parts.svg?v=2","喇:first":"stroke-parts.svg?v=2","嘅:first":"stroke-parts.svg?v=2","喝:first":"stroke-parts.svg?v=2","味:first":"stroke-parts.svg?v=2","品:first":"stroke-parts.svg?v=2","員:first":"stroke-parts.svg?v=2","唔:last":"stroke-parts.svg?v=2","問:last":"stroke-parts.svg?v=2","河:last":"stroke-parts.svg?v=2","右:last":"stroke-parts.svg?v=2","品:last":"stroke-parts.svg?v=2","司:last":"stroke-parts.svg?v=2","知:last":"stroke-parts.svg?v=2","站:last":"stroke-parts-extra.svg?v=1","告:last":"stroke-parts.svg?v=2","喎:first":"stroke-parts-calibrated.svg?v=1","咪:first":"stroke-parts.svg?v=2","哂:first":"stroke-parts.svg?v=2","呀:first":"stroke-parts.svg?v=2","囉:first":"stroke-parts.svg?v=2","話:last":"stroke-parts.svg?v=2","如:last":"stroke-parts.svg?v=2","喎:last":"stroke-parts-calibrated.svg?v=1","屋:first":"stroke-parts.svg?v=2","好:first":"stroke-parts.svg?v=2","媽:first":"stroke-parts.svg?v=2","姐:first":"stroke-parts.svg?v=2","妹:first":"stroke-parts.svg?v=2","奶:first":"stroke-parts.svg?v=2","如:first":"stroke-parts.svg?v=2","要:last":"stroke-parts.svg?v=2","思:first":"stroke-parts.svg?v=2","略:first":"stroke-parts.svg?v=2","點:first":"stroke-parts-extra.svg?v=1","果:first":"stroke-parts-calibrated.svg?v=1","東:last":"stroke-parts-extra.svg?v=1","外:last":"stroke-parts.svg?v=2","下:last":"stroke-parts.svg?v=2","上:first":"stroke-parts-extra.svg?v=1","係:last":"stroke-parts.svg?v=2","你:last":"stroke-parts.svg?v=2","說:last":"stroke-parts-extra.svg?v=1","港:last":"stroke-parts-extra.svg?v=1","跑:last":"stroke-parts-extra.svg?v=1","泡:last":"stroke-parts-extra.svg?v=1","炮:last":"stroke-parts-extra.svg?v=1","碗:last":"stroke-parts-extra.svg?v=1","就:last":"stroke-parts-extra.svg?v=1","包:last":"stroke-parts-extra.svg?v=1","飽:last":"stroke-parts-extra.svg?v=1","多:first":"stroke-parts.svg?v=2","雨:last":"stroke-parts-extra.svg?v=1","睡:first":"stroke-parts-extra.svg?v=1","睛:first":"stroke-parts-extra.svg?v=1","見:first":"stroke-parts-extra.svg?v=1","弟:first":"stroke-parts-extra.svg?v=1","小:last":"stroke-parts-extra.svg?v=1","好:last":"stroke-parts.svg?v=2","叉:first":"stroke-parts-extra.svg?v=1","標:last":"stroke-parts-extra.svg?v=1","理:last":"stroke-parts-extra.svg?v=1","屋:last":"stroke-parts-extra.svg?v=1","潤:last":"stroke-parts-extra.svg?v=1","成:first":"stroke-parts-extra.svg?v=1","我:last":"stroke-parts.svg?v=2","碼:first":"stroke-parts-extra.svg?v=1","豬:first":"stroke-parts-extra.svg?v=1","工:first":"stroke-parts.svg?v=2","知:first":"stroke-parts.svg?v=2","比:first":"stroke-parts-extra.svg?v=1","動:last":"stroke-parts-extra.svg?v=1","勁:last":"stroke-parts-extra.svg?v=1","奶:last":"stroke-parts-extra.svg?v=1","關:last":"stroke-parts.svg?v=2","開:last":"stroke-parts.svg?v=2","收:first":"stroke-parts-extra.svg?v=1"};
function assetFor(s,ex){if(!ex)return null;const file=strokeRegistry[ex.han+":"+ex.side];return file?"./"+file+"#s"+ex.han.codePointAt(0).toString(16)+"-"+ex.side:null}
function contextualGlyph(s,ex,preview=false){const url=preview&&s.previewAsset?.sourceFile==="quick/shape-lab-candidate-context.svg"?"./shape-lab-candidate-context.svg?v=3#s"+ex.han.codePointAt(0).toString(16)+"-"+ex.side:assetFor(s,ex);if(!url)return glyph({glyph:ex.han});const n=el("div","sl-glyph"),ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");svg.setAttribute("viewBox","0 0 1024 1024");svg.setAttribute("role","img");svg.setAttribute("aria-label",ex.han+"の"+(ex.side==="internal"?"内部字根":ex.side==="first"?"字首":"字末")+"を強調");use.setAttribute("href",url);svg.append(use);n.append(svg);return n}
const standalone=s=>!s.contextOnly&&!s.referenceOnly&&(!s.previewAsset||!!s.standaloneReview);
const quizShapes=shapes.filter(s=>!s.referenceOnly);
const contrastPairs=[["u-hook","v-bend","右端が上に返る形と、折れて止まる形を比べる。"],["b-cover","j-roof","屋根の上の点の有無を見分ける。"],["m-cliff","i-roof","屋根に点が付くかを見分ける。"],["e-water","p-heart","さんずいとりっしんべんの点・縦画の配置を区別する。"],["basic-a","b-eye","日と目の上側に現れる囲みを区別する。"],["h-slash","i-dot","左払いと点を区別する。"],["l-vertical","n-hook","縦画と末尾の鉤を区別する。"],["c-top-dots","t-bottom","二点と横画を含む形を区別する。"],["f-dots","y-dots","四点と二点を区別する。"],["p-wrap","s-box","つつみがまえと横向きの囲みを区別する。"],["v-angled","u-hook","折れ・曲がりの形を比較する。"],["basic-g","g-earth","土と士は同じG系統。"]].map(([a,b,note])=>({a:byId.get(a),b:byId.get(b),note})).filter(p=>p.a&&p.b&&p.a.key!==p.b.key&&standalone(p.a)&&standalone(p.b));
function contrastQuestions(){return contrastPairs.flatMap(p=>[p.a,p.b].map(shape=>({shape,type:"contrast",pair:p,correct:shape.key,options:random([p.a.key,p.b.key])})));}
function pairScore(p){const a=get(p.a.id),b=get(p.b.id);return (a.weak?.[p.b.key]??a.confusion?.[p.b.key]??0)+(b.weak?.[p.a.key]??b.confusion?.[p.a.key]??0)}
function rankedPairs(){return random(contrastPairs).sort((a,b)=>pairScore(b)-pairScore(a))}
function startContrast(){selected=null;const pairs=rankedPairs().slice(0,5);start(pairs.flatMap(p=>random([p.a,p.b]).map(shape=>({shape,type:"contrast",pair:p,correct:shape.key,options:random([p.a.key,p.b.key])}))),false,"contrast")}
function weakPairs(){return rankedPairs().filter(p=>pairScore(p)>0)}
function transferPool(){return quizShapes.filter(s=>get(s.id).attempts>0).flatMap(s=>s.examples.filter(e=>!exposed.has(e.han)).map(example=>({shape:s,example})))}
function startTransfer(){selected=null;const chosen=[],used=new Set();for(const x of random(transferPool()).sort((a,b)=>Number(get(b.shape.id).level>=2)-Number(get(a.shape.id).level>=2))){if(used.has(x.example.han))continue;used.add(x.example.han);const q=makeQ(x.shape,"apply",x.example);if(q){q.challenge=true;chosen.push(q)}if(chosen.length>=10)break;}if(!chosen.length){body.append(text("未表示の応用例がありません。先に通常練習を進めてください。"));return}start(chosen,false,"transfer")}
function noteChars(note){return [...(note||"")].filter(h=>/\p{Script=Han}/u.test(h));}
function markExposure(chars){let changed=false;for(const h of chars)if(h&&!exposed.has(h)){exposed.add(h);changed=true;}if(changed)save();}
function statsSummary(){const totals={};for(const p of Object.values(progress))for(const [type,f] of Object.entries(p.formats||{})){const a=totals[type]||{attempts:0,correct:0,unassisted:0};a.attempts+=f.attempts||0;a.correct+=f.correct||0;a.unassisted+=f.unassisted||0;totals[type]=a;}return totals}
const formatNames={recognize:"字形認識",reverse:"逆引き",context:"筆画強調",apply:"字首・字末",contrast:"比較",transfer:"未表示漢字"};
function coverage(){const examples=quizShapes.reduce((n,s)=>n+s.examples.length,0),highlighted=quizShapes.reduce((n,s)=>n+s.examples.filter(e=>assetFor(s,e)).length,0),direct=quizShapes.filter(standalone).length;return {roots:new Set(shapes.map(s=>s.key)).size,patterns:shapes.length,quizPatterns:quizShapes.length,referenceOnly:shapes.length-quizShapes.length,basic:shapes.filter(s=>s.kind==="basic").length,direct,preview:shapes.filter(s=>s.previewAsset&&!s.standaloneReview).length,reviewed:shapes.filter(s=>s.standaloneReview).length,diagrammed:shapes.filter(s=>standalone(s)||s.previewAsset).length,examples,highlighted,comparison:contrastPairs.length*2,materials:direct*2+examples+highlighted+contrastPairs.length*2}}
function contextFor(s){return random(s.examples.filter(x=>assetFor(s,x)))[0]||null}
function base(title){quizDOM=null;header.replaceChildren(el("h2","sl-title",title),button(session?.micro?"元の問題へ":"閉じる",()=>dialog.close(),"sl-quiet"));body.className="sl-body";body.replaceChildren();footer.replaceChildren();footer.hidden=true;body.scrollTop=0;dialog.scrollTop=0}
function setFooter(...nodes){footer.replaceChildren(...nodes);footer.hidden=false;}
function details(label,...nodes){const d=el("details","sl-details"),summary=el("summary","",label),content=el("div","sl-detail-content");content.append(...nodes);d.append(summary,content);return d;}
function labNav(active){const n=el("nav","sl-nav");n.setAttribute("aria-label","字形ラボの主要画面");for(const [key,label,fn] of [["home","練習",home],["atlas","図鑑",showAtlas],["analysis","記録",showAnalysis]]){const b=button(label,fn);if(key===active)b.setAttribute("aria-current","page");n.append(b)}setFooter(n);}
function open(event){if(!dialog.open){opener=event?.currentTarget||entry||document.activeElement;window.QuickBeforeShapeLab?.();dialog.showModal()}if(session)renderQuestion();else home()}
dialog.addEventListener("close",()=>{if(session?.micro){session=suspended;suspended=null}if(opener?.isConnected!==false)opener?.focus?.({preventScroll:true});else entry?.focus?.({preventScroll:true})});
function makeQ(shape,type="recognize",example=null){
 if(shape.referenceOnly)return null;
 if(!standalone(shape)){if(type!=="apply"&&type!=="context"){example=contextFor(shape)||exampleFor(shape);type=assetFor(shape,example)?"context":"apply"}if(type==="context"&&!assetFor(shape,example))type="apply";if(!example)example=exampleFor(shape);if(!example)return null;}
 if(type==="apply"&&!example)type="recognize";
 if(type!=="apply"&&type!=="context")example=null;
 if(type==="context"&&!assetFor(shape,example)){type="recognize";example=null;}
 if(type==="reverse"){
   const pool=random(quizShapes.filter(x=>x.key!==shape.key&&standalone(x)));const near=pool.filter(x=>shape.confusable.includes(x.key));
   const others=[...near,...pool.filter(x=>!near.includes(x))].slice(0,3);
   return {shape,type,correct:shape.id,options:random([shape,...others]).map(x=>x.id)};
 }
 const p=get(shape.id),mistakes=Object.keys(p.confusion||{}).filter(k=>ROOTS[k]&&k!==shape.key).sort((a,b)=>(p.weak?.[b]??p.confusion[b])-(p.weak?.[a]??p.confusion[a]));
 let keys=[...new Set([shape.key,...mistakes,...shape.confusable,...random(rootKeys)])].slice(0,4);
 return {shape,type,example,correct:shape.key,options:random(keys)};
}
function exampleFor(s,avoid=""){const p=get(s.id);return random(s.examples.filter(x=>x.han!==avoid)).sort((a,b)=>Number((p.seen||[]).includes(a.han))-Number((p.seen||[]).includes(b.han)))[0]||(!avoid?s.examples[0]:null)}
function startDaily(kind="daily",returnTo=null){
 const pool=selected?quizShapes.filter(s=>s.key===selected):quizShapes;
 const available=kind==="auxiliary"?pool.filter(s=>s.kind!=="basic"):kind==="basic"?pool.filter(s=>s.kind==="basic"):pool;
 const chosen=[],add=(pool,n)=>{for(const s of random(pool)){if(chosen.length>=10||n<=0)break;if(chosen.includes(s))continue;chosen.push(s);n--}};
 if(kind==="review"){add(available.filter(due),10);add(available.filter(s=>get(s.id).attempts&&get(s.id).level<3),10);if(!chosen.length){body.append(text("復習対象はまだありません。今日の練習から始めよう。"));return}}
 else{add(available.filter(due),4);add(available.filter(newShape),3);add(available.filter(s=>!due(s)&&!newShape(s)),2);add(available.filter(s=>s.examples.length),1)}
 add(available,10);
 const questions=chosen.map((s,i)=>{const ex=exampleFor(s),ctx=contextFor(s);if(ex&&(i===chosen.length-1||(get(s.id).direct&&i%2===0)))return makeQ(s,"apply",ex);if(i%3===1)return makeQ(s,"reverse");if(ctx&&i%3===2)return makeQ(s,"context",ctx);return makeQ(s)});
 if(selected&&questions.length<3){const s=available[0];if(s&&questions.length<3)questions.push(makeQ(s,"reverse"));if(s&&questions.length<3)questions.push(makeQ(s,"apply",exampleFor(s)))}
 start(questions.slice(0,10),false,"daily",returnTo);
}
function start(questions,micro,mode="daily",returnTo=null){questions=questions.filter(Boolean);if(!questions.length){(returnTo||home)();return}session={questions,index:0,correct:0,unassisted:0,answer:null,helped:false,micro,mode,returnTo};renderQuestion()}
function leaveSession(){const se=session;if(se?.micro){dialog.close();return}session=null;(se?.returnTo||home)()}
function microQuestions(s,avoid=""){if(s.referenceOnly)return [];if(standalone(s)){const ex=exampleFor(s,avoid),qs=[makeQ(s),makeQ(s,"reverse")];if(ex)qs.push(makeQ(s,"apply",ex));return qs.filter(Boolean)}const candidates=random(s.examples.filter(e=>e.han!==avoid));const distinct=[...new Map(candidates.map(e=>[e.han,e])).values()];return distinct.slice(0,3).map((e,i)=>makeQ(s,i===0&&assetFor(s,e)?"context":"apply",e)).filter(Boolean)}
function micro(id,avoid="",trigger=null){const s=byId.get(id);if(!s)return;const qs=microQuestions(s,avoid);if(!qs.length)return;if(!dialog.open){opener=trigger||document.activeElement;window.QuickBeforeShapeLab?.();dialog.showModal()}if(session&&!session.micro)suspended=session;start(qs,true)}
function home(){view="home";selected=null;base("字形ラボ");
 const cov=coverage(),mastered=quizShapes.filter(s=>get(s.id).level>=3).length,dueCount=quizShapes.filter(due).length,intro=el("div","sl-card sl-hero"),meter=el("div","sl-meter"),fill=el("b");fill.style.width=(mastered/Math.max(1,cov.quizPatterns)*100)+"%";meter.setAttribute("role","progressbar");meter.setAttribute("aria-label","Lv.3以上の字形");meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax",String(cov.quizPatterns));meter.setAttribute("aria-valuenow",String(mastered));meter.append(fill);
 append(intro,el("div","sl-kicker","今日のおすすめ"),el("h2","","字形を覚える"),text("10問 · 補助字形と字根をつなげる"),button("今日の10問を始める",()=>startDaily(),"sl-primary"),text("習熟 Lv.3以上 "+mastered+" / "+cov.quizPatterns+" 系統 · 復習 "+dueCount+"件"),meter);body.append(intro);
 if(!storageOK)body.append(text("学習記録を保存できません。今回の練習は続けられます。"));
 const smart=el("div","sl-card"),wp=weakPairs(),count=new Set(transferPool().map(x=>x.example.han)).size;smart.append(el("h3","","弱点攻略"));
 if(wp.length)smart.append(el("div","sl-weak-pair",ROOTS[wp[0].a.key]+" ↔ "+ROOTS[wp[0].b.key]),text("混同しやすい字形を優先して練習"));
 else smart.append(text("間違えた字形が増えると、苦手ペアを優先します。"));
 const weakActions=el("div","sl-mode-grid");weakActions.append(button("苦手・期限到来の復習",()=>startDaily("review")),button("似た形を見分ける（"+cov.comparison+"問）",startContrast));smart.append(weakActions);body.append(smart);
 const modes=el("div","sl-card"),grid=el("div","sl-mode-grid");grid.append(button("基本24字母を練習",()=>startDaily("basic")),button("補助字形だけ練習",()=>startDaily("auxiliary")));append(modes,el("h3","","目的別に学ぶ"),grid,button("未表示漢字チャレンジ（最大10問）",startTransfer),text("未表示の候補 "+count+"字 · 字形ラボ内の記録に基づく"));body.append(modes);labNav("home");
}
function learningState(s){const p=get(s.id);return s.referenceOnly?"reference":!p.attempts?"unseen":due(s)?"review":p.level>=3?"mastered":"learning"}
const learningLabels={reference:"図鑑のみ",unseen:"未学習",review:"復習時期",mastered:"習熟 Lv.3以上",learning:"学習中"};
function statusLabel(s){const k=learningState(s),n=el("span","sl-learning-state",learningLabels[k]);n.setAttribute("data-learning",k);return n;}
function meter(n,max,label){const m=el("div","sl-meter"),b=el("b");m.setAttribute("role","progressbar");m.setAttribute("aria-label",label);m.setAttribute("aria-valuemin","0");m.setAttribute("aria-valuemax",String(Math.max(1,max)));m.setAttribute("aria-valuenow",String(n));b.style.width=(max?100*n/max:0)+"%";m.append(b);return m}
function previewShape(s,mini=true){if(s.previewAsset)return {node:glyph(s,mini),caption:s.standaloneReview?"典拠照合済み抽出図":"参考抽出図・未校閲",han:null};if(!s.contextOnly)return {node:glyph(s,mini),caption:s.reviewStatus==="schematic"?"模式図":s.asset?"抽出図":"単独字形",han:s.glyph||null};const ex=s.examples.find(e=>assetFor(s,e))||s.examples[0];return ex?{node:assetFor(s,ex)?contextualGlyph(s,ex):glyph({glyph:ex.han},mini),caption:assetFor(s,ex)?"例字・筆画強調":"例字（全体）",han:ex.han}:{node:el("span","sl-muted","図準備中"),caption:"単独図未整備",han:null}}
function showAtlas(){view="atlas";selected=null;base("補助字形図鑑");const cov=coverage(),card=el("div","sl-card"),grid=el("div","sl-atlas-roots");card.append(el("h3","","字根を選ぶ"),text(cov.roots+" / 24 字根収録 · "+cov.quizPatterns+"系統が出題対応"),text("単独図 "+cov.diagrammed+"/"+cov.patterns+"系統（うち参考抽出図 "+cov.preview+"）。単独出題 "+cov.direct+"系統。"),text("数字とバーは Lv.3以上 / 出題対応系統。"));
 for(const [key,name] of Object.entries(ROOTS)){const g=quizShapes.filter(s=>s.key===key),n=g.filter(s=>get(s.id).level>=3).length,b=button("",()=>catalog(key),"sl-atlas-root");b.append(el("span","sl-root-symbol",name),el("span","sl-root-count",key+" · "+n+"/"+g.length),meter(n,g.length,name+"の習熟系統"));b.setAttribute("aria-label",name+" "+key+" 字形図鑑、習熟 "+n+"/"+g.length);grid.append(b)}card.append(grid);body.append(card,details("教材情報・出典",text("基本 "+cov.basic+" / 補助 "+(cov.patterns-cov.basic)+" 系統 · 図鑑のみ "+cov.referenceOnly+" 系統"),text("例字対応 "+cov.examples+"件 · 強調図 "+cov.highlighted+"件 · 比較 "+cov.comparison+"問 · "+cov.materials+"問相当"),text("字形・筆画の完全校閲は未完了。"),source("https://www.hkcards.com/b1/qk-radical0","補助字形の基礎"),source("https://www.cangjieworkbook.com/ja/reference/radicals","字根表")));labNav("atlas")}
function catalog(key,filter="all"){view="catalog";selected=key;base(ROOTS[key]+" "+key+" / 字形図鑑");body.append(button("← 図鑑へ",showAtlas,"sl-quiet"));
 const group=shapes.filter(s=>s.key===key).sort((a,b)=>Number(b.kind==="basic")-Number(a.kind==="basic")),mastered=group.filter(s=>!s.referenceOnly&&get(s.id).level>=3).length,playable=group.filter(s=>!s.referenceOnly).length,intro=el("div","sl-card");
 intro.append(el("h2","",ROOTS[key]+" の字形グループ"),text(group.length+"系統 · Lv.3以上 "+mastered+"/"+playable),meter(mastered,playable,"この字根の習熟系統"),text("形をタップすると詳しい解説を表示します。"));body.append(intro);
 const filters=el("div","sl-atlas-filter");filters.setAttribute("role","group");filters.setAttribute("aria-label","字形の絞り込み");for(const [id,label] of [["all","すべて"],["review","復習時期"],["unseen","未学習"],["mastered","Lv.3以上"]]){const b=button(label,()=>catalog(key,id));b.setAttribute("aria-pressed",String(filter===id));filters.append(b)}body.append(filters);
 const grid=el("div","sl-atlas-grid"),visible=group.filter(s=>filter==="all"||filter==="mastered"&&!s.referenceOnly&&get(s.id).level>=3||learningState(s)===filter),seen=[];
 for(const s of visible){const pv=previewShape(s),b=button("",()=>shapeDetail(s.id,filter),"sl-atlas-tile");b.append(pv.node,el("span","sl-tile-title",s.label),el("span","sl-tile-meta",pv.caption),statusLabel(s));b.setAttribute("aria-label",s.label+"、"+pv.caption+"、"+learningLabels[learningState(s)]);grid.append(b);if(pv.han)seen.push(pv.han);seen.push(...noteChars(s.label))}
 if(visible.length)body.append(grid);else body.append(text("この条件に当てはまる字形はありません。"));markExposure(seen);
 const practice=button("この字根を練習",()=>{selected=key;startDaily("daily",()=>catalog(key,filter))},"sl-primary");practice.disabled=!playable;setFooter(practice)}
function exampleCells(exs){const g=el("div","sl-example-grid");for(const ex of exs){const c=el("div","sl-example-cell"),h=el("span","sl-example-han",ex.han);h.lang="zh-HK";c.append(h,text((ex.side==="first"?"字首":"字末")+" · "+ex.code[0]+ex.code.slice(-1)),source(ex.source,"辞典"));g.append(c)}return g}

// X-ray viewer: reference diagrams are never promoted to quiz assets.
function xrayCard(s, fixedExample=null){
 const examples=fixedExample?[fixedExample]:[...s.examples,...(s.internalExamples||[])];
 if(!examples.length)return null;
 const a=s.previewAsset||s.asset,initial=examples.find(e=>a&&e.han===a.sourceCharacter&&e.side===a.side)||examples.find(e=>assetFor(s,e))||examples[0];
 let index=examples.indexOf(initial),mode="highlight";
 const card=el("div","sl-card sl-xray"),visual=el("div","sl-xray-visual"),controls=el("div","sl-xray-modes"),info=el("div","sl-xray-info"),pager=el("div","sl-row");
 const heading=el("h3","","字形レントゲン"),counter=el("span","sl-muted"),prev=button("← 前の例字",()=>move(-1)),next=button("次の例字 →",()=>move(1));
 const modes=[["full","漢字全体"],["highlight","筆画強調"],["shape","単独字形"]];
 const modeButtons=modes.map(([key,label])=>button(label,()=>{mode=key;render()}));
 controls.setAttribute("role","group");controls.setAttribute("aria-label","字形の表示方法");controls.append(...modeButtons);
 const tap=button("",()=>{const available=modes.map(x=>x[0]).filter(can);mode=available[(available.indexOf(mode)+1)%available.length];render()},"sl-xray-tap");
 const pos=e=>e.side==="internal"?"内部字根":e.side==="first"?"字首":"字末";
 const current=()=>examples[index];
 const previewMatch=e=>!!s.previewAsset&&e.han===s.previewAsset.sourceCharacter&&e.side===s.previewAsset.side;
 const canHighlight=e=>previewMatch(e)||!!assetFor(s,e);
 const can=k=>k!=="highlight"||canHighlight(current());
 function move(delta){index=(index+delta+examples.length)%examples.length;mode=canHighlight(current())?"highlight":"full";render()}
 function render(){
  const e=current(),matched=previewMatch(e),available=canHighlight(e);
  if(!can(mode))mode="full";
  const node=mode==="shape"?glyph(s):mode==="highlight"?contextualGlyph(s,e,matched):glyph({glyph:e.han});
  tap.replaceChildren(node);tap.setAttribute("aria-label",e.han+"・"+modes.find(x=>x[0]===mode)[1]+"。タップで表示を切り替え");
  visual.replaceChildren(tap);
  for(let i=0;i<modes.length;i++){const b=modeButtons[i],k=modes[i][0];b.disabled=!can(k);b.setAttribute("aria-pressed",String(k===mode));}
  const quick=e.code.length===1?e.code:e.code[0]+e.code.slice(-1);
  const caption=mode==="full"?"漢字全体（端末フォント）":mode==="highlight"?(matched?(s.standaloneReview?"典拠照合済み強調図":"参考強調図・未校閲"):"登録済み強調図"):(s.previewAsset?(s.standaloneReview?"典拠照合済み単独図":"参考単独図・未校閲"):"字形ラボの単独図");
  info.replaceChildren(el("strong","",e.han+" · "+pos(e)+" · "+ROOTS[s.key]+" "+s.key),text("倉頡 "+e.code+" → 速成 "+quick),text(caption));
  if(!available)info.append(text("この例字の筆画強調図は未整備です。"));
  if(mode==="shape"&&(!a||e.han!==a.sourceCharacter||e.side!==a.side))info.append(text("共通の字形見本です。この例字から切り出した図ではありません。"));
  if(s.standaloneReview){info.append(text(s.standaloneReview.basis),text("典拠と筆画順を照合した見本。専門家による独立校閲は未実施。"));}else if(matched&&s.previewAsset.caution)info.append(text(s.previewAsset.caution));
  if(e.side==="internal")info.append(text("内部の字根は速成の入力キーではありません。"));
  info.append(source(e.source,"例字の辞典"));
  counter.textContent=(index+1)+" / "+examples.length+" 例字";
  markExposure([e.han]);
 }
 card.append(heading,text("漢字をタップすると、全体・強調・単独図を切り替えられます。"),visual,controls,info);
 if(examples.length>1){pager.append(prev,counter,next);card.append(pager)}
 render();return card;
}

function shapeDetail(id,filter="all",from="atlas"){const s=byId.get(id);if(!s)return;view="detail";selected=s.key;base(ROOTS[s.key]+" "+s.key+" / 字形詳細");const back=from==="analysis"?showAnalysis:()=>catalog(s.key,filter);body.append(button(from==="analysis"?"← 学習分析へ":"← 字形一覧へ",back,"sl-quiet"));
 const pv=previewShape(s,false),p=get(id),c=el("div","sl-card sl-atlas-detail");c.append(el("h2","",s.label),pv.node,el("span","sl-tile-meta",pv.caption),statusLabel(s),text(s.note));body.append(c);markExposure([pv.han,...noteChars(s.note),...noteChars(s.label)].filter(Boolean));
 const xray=xrayCard(s);if(xray)body.append(xray);
 if(s.internalExamples?.length){const internal=el("div","sl-card"),grid=el("div","sl-example-grid");internal.append(el("h3","","内部字根の例字（第5代）"),text("倉頡の途中のEと、速成の先頭・末尾を区別しましょう。"));for(const e of s.internalExamples){const c=el("div","sl-example-cell"),h=el("span","sl-example-han",e.han);h.lang="zh-HK";c.append(h,text("倉頡 "+e.code+" / 速成 "+e.code[0]+e.code.slice(-1)),source(e.source,"辞典"));grid.append(c)}internal.append(grid,source(s.versionSource,"第3代・第5代の違い"));body.append(internal);markExposure(s.internalExamples.map(e=>e.han));}
 const examples=el("div","sl-card"),first=s.examples.slice(0,3);examples.append(el("h3","","例字 "+s.examples.length+"件"));if(first.length){examples.append(exampleCells(first));markExposure(first.map(e=>e.han));if(s.examples.length>3){const rest=el("div");rest.hidden=true;const label="残りの例字を見る（"+(s.examples.length-3)+"件）",more=button(label,()=>{const opening=rest.hidden;rest.hidden=!opening;more.setAttribute("aria-expanded",String(opening));more.textContent=opening?"残りの例字を閉じる":label;if(opening){rest.replaceChildren(exampleCells(s.examples.slice(3)));markExposure(s.examples.slice(3).map(e=>e.han))}});more.setAttribute("aria-expanded","false");examples.append(more,rest)}}else examples.append(text("字首・字末の例字はありません。"));if(!s.internalExamples?.length||first.length)body.append(examples);
 const stats=el("div","sl-card");stats.append(el("h3","","この字形の記録"),text("Lv."+(p.level||0)+" / 4 · "+p.wins+"/"+p.attempts+" 正解"),text(p.due?"次の復習日 "+p.due:"復習日は未設定"));for(const [k,f] of Object.entries(p.formats||{}))stats.append(statRow(formatNames[k]||k,f));body.append(stats,details("字形の出典・注意事項",text(s.standaloneReview?"字根表・例字コード・筆画順を照合。専門家による独立校閲は未実施。":s.asset?"既存の強調筆画から抽出。独立した再校閲は未実施。":s.reviewStatus==="schematic"?"模式・近似図。":"参考資料による分類。筆画の完全校閲は未完了。"),source(s.source,"形の出典")));
 if(!s.referenceOnly){const qs=microQuestions(s);setFooter(button("この形だけ"+qs.length+"問練習",()=>start(microQuestions(s),false,"focused",()=>shapeDetail(id,filter,from)),"sl-primary"))}else setFooter(button("一覧へ戻る",back,"sl-primary"))}
function statRow(label,f){const row=el("div","sl-stat-row"),top=el("div","sl-row"),n=f?.attempts||0,ok=f?.unassisted||0;top.append(el("span","",label),el("span","sl-stat-number",n?Math.round(ok/n*100)+"%":"未測定"));row.append(top);if(n)row.append(meter(ok,n,label+"の自力正答率"),text("ヒントなし "+ok+"/"+n+" 問"));else row.append(text("回答記録なし"));return row}
function reviewShapes(){return quizShapes.filter(s=>get(s.id).attempts>0&&(due(s)||get(s.id).level<3)).sort((a,b)=>Number(due(b))-Number(due(a))||(get(b.id).attempts-get(b.id).wins)-(get(a.id).attempts-get(a.id).wins)||get(a.id).level-get(b.id).level||a.id.localeCompare(b.id))}
function practicePair(p){selected=null;start(random([p.a,p.b]).map(shape=>({shape,type:"contrast",pair:p,correct:shape.key,options:random([p.a.key,p.b.key])})),false,"contrast",showAnalysis)}
function showAnalysis(){view="analysis";selected=null;base("学習分析");body.append(button("← 字形ラボへ",home,"sl-quiet"));const cov=coverage(),tot=statsSummary(),weak=weakPairs(),review=reviewShapes(),mastered=quizShapes.filter(s=>get(s.id).level>=3).length,dueCount=quizShapes.filter(due).length;
 const overview=el("div","sl-card"),summary=el("div","sl-analysis-summary");for(const [label,value] of [["学習済み",studied()+"/"+cov.quizPatterns],["Lv.3以上",String(mastered)],["復習時期",String(dueCount)]]){const c=el("div");c.append(el("strong","",value),el("span","sl-muted",label));summary.append(c)}overview.append(el("h3","","学習状況"),summary,meter(mastered,cov.quizPatterns,"Lv.3以上の系統"));body.append(overview);
 const nextCard=el("div","sl-card");nextCard.append(el("h3","","次に練習する"));if(weak.length){const p=weak[0],pair=el("div","sl-focus-pair");for(const s of [p.a,p.b]){const x=el("div"),pv=previewShape(s);x.append(pv.node,el("span","",ROOTS[s.key]+" "+s.key),el("span","sl-tile-meta",s.label));pair.append(x);markExposure([pv.han,...noteChars(s.label)].filter(Boolean))}nextCard.append(text("最優先の混同ペア · 残る混同 "+pairScore(p)),pair,button("このペアを2問練習",()=>practicePair(p),"sl-primary"))}
 else if(review.length){const s=review[0];nextCard.append(text(ROOTS[s.key]+" "+s.key+" · "+s.label),button("この字形を復習",()=>start(microQuestions(s),false,"focused",showAnalysis),"sl-primary"))}else nextCard.append(text("現在、優先復習対象はありません。"),button("今日の練習へ",()=>startDaily("daily",showAnalysis),"sl-primary"));body.append(nextCard);
 const card=el("div","sl-card");card.append(el("h3","","出題形式別の自力正答率"),text("形式別の記録開始以降。ヒント使用の正解は含めません。"));for(const [k,label] of Object.entries(formatNames))card.append(statRow(label,tot[k]));body.append(card);
 const pair=el("div","sl-card");pair.append(el("h3","","その他の苦手ペア"));for(const p of weak.slice(1,6)){const row=el("div","sl-review-row");row.append(text(ROOTS[p.a.key]+" ↔ "+ROOTS[p.b.key]+" · 残る混同 "+pairScore(p)),button("2問練習",()=>practicePair(p)));pair.append(row)}if(weak.length<=1)pair.append(text("その他の混同ペアはありません。"));body.append(pair);
 const list=el("div","sl-card");list.append(el("h3","","字形別の復習候補"),text("期限到来を優先し、次に累積誤答数で並べています。"));for(const s of review.slice(0,6)){const p=get(s.id),row=el("div","sl-review-row");row.append(button(ROOTS[s.key]+" "+s.key+" · "+s.label+" / "+(p.attempts-p.wins)+"誤答",()=>shapeDetail(s.id,"all","analysis"),"sl-quiet"),button("練習",()=>start(microQuestions(s),false,"focused",showAnalysis)));list.append(row)}if(!review.length)list.append(text("復習候補はありません。"));body.append(list,details("学習記録の設定",text("字形ラボだけの学習記録を消去します。"),button("字形ラボの記録を消去",()=>{if(confirm("字形ラボの記録だけを消去しますか？")){progress={};exposed=new Set();save();home()}})));labNav("analysis")}
function renderQuestion(){
 view="quiz";const se=session;if(!se){home();return}if(se.index>=se.questions.length){finish();return}
 const q=se.questions[se.index],s=q.shape,answered=se.answer!==null;
 if(q.example)markExposure([q.example.han]);
 if(!quizDOM||quizDOM.session!==se||quizDOM.question!==q){
  base(se.micro?se.questions.length+"問ミニレッスン":se.mode==="transfer"?"未表示漢字チャレンジ":se.mode==="contrast"?"苦手ペア攻略":se.mode==="focused"?"字形の集中練習":"字形トレーニング");body.className="sl-body sl-quiz-body";
  const line=el("div","sl-row"),score=el("span","sl-progress-caption","正解 "+se.correct+"問");line.append(el("span","sl-progress-caption",(se.index+1)+" / "+se.questions.length),score);const bar=el("div","sl-bar"),fill=el("b");bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","問題の進捗");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax",String(se.questions.length));bar.append(fill);body.append(line,bar);
  const panel=el("div","sl-card sl-question"),prompt=q.type==="contrast"?"似た字形を見分けよう。どちらの字根？":q.type==="reverse"?"この字根に属する形は？":(q.type==="apply"||q.type==="context")?"この漢字の"+(q.example.side==="first"?"字首":"字末")+"は？":"この部品はどの字根？";
  panel.append(el("h3","",prompt));
  if(q.type==="reverse")panel.append(glyph({glyph:ROOTS[s.key]}),text(s.key+" キー"));
  else if(q.type==="apply")panel.append(glyph({glyph:q.example.han}),text(q.challenge?"字形ラボ内で未表示の漢字":"強調なしで考えよう"));
  else if(q.type==="context")panel.append(contextualGlyph(s,q.example),el("p","sl-label","金色の筆画を字根に分類"));
  else panel.append(glyph(s),text(s.reviewStatus==="schematic"?"補助字形の模式図":"漢字の部品として判断"));
  panel.tabIndex=-1;body.append(panel);
  const grid=el("div","sl-grid"),options=[];grid.setAttribute("role","group");grid.setAttribute("aria-label","回答の選択肢");
  q.options.forEach((val,i)=>{const b=button("",()=>answer(val),"sl-option");let label;if(q.type==="reverse"){const option=byId.get(val);b.append(glyph(option,true),el("small","",String(i+1)));label=(i+1)+"番 "+option.label;}else{b.append(document.createTextNode(ROOTS[val]),el("small","",val+" · "+(i+1)));label=ROOTS[val]+" "+val;}const marker=el("span","sl-option-result","");marker.setAttribute("aria-hidden","true");b.append(marker);b.setAttribute("aria-label",label);options.push({b,val,label,marker});grid.append(b)});body.append(grid);
  const feedback=el("div","sl-feedback");body.append(feedback);quizDOM={session:se,question:q,score,bar,fill,panel,grid,options,feedback};if(!answered)panel.focus({preventScroll:true});
 }
 const {score,bar,fill,options,feedback}=quizDOM;
 score.textContent="正解 "+se.correct+"問";const completed=se.index+Number(answered);fill.style.width=(completed/se.questions.length*100)+"%";bar.setAttribute("aria-valuenow",String(completed));
 for(const {b,val,label,marker} of options){b.disabled=answered;if(answered&&!b.resultMarked){if(val===q.correct||val===se.answer){const right=val===q.correct;b.classList.add(right?"sl-correct":"sl-wrong");marker.textContent=right?"✓ 正解":"× 誤答";b.setAttribute("aria-label",label+(right?" 正解":" 誤答"));}b.resultMarked=true;}}
 feedback.replaceChildren();feedback.hidden=!answered&&!se.helped;
 const controls=el("div","sl-controls"),back=button("中断",leaveSession,"sl-quiet");
 const action=button(answered?(se.index+1===se.questions.length?"結果を見る":"次の問題 →"):"ヒント",()=>{if(answered)next();else{se.helped=true;renderQuestion()}},answered?"sl-primary":"sl-quiet");controls.append(back,action);
 if(answered){
  const good=se.answer===q.correct,summary=el("div","sl-result-summary");summary.setAttribute("role","status");summary.setAttribute("aria-live","polite");summary.append(el("div","sl-result-line "+(good?"sl-good":"sl-bad"),(good?"✓ 正解":"× 正解は")+"　"+ROOTS[s.key]+" "+s.key));
  if(q.example)summary.append(text("倉頡 "+q.example.code+" → 速成 "+q.example.code[0]+q.example.code.slice(-1)));
  const reserved=new Set(se.questions.slice(se.index+1).filter(x=>x.challenge).map(x=>x.example?.han)),examples=q.challenge?[q.example.han]:[...new Set(s.examples.map(e=>e.han))].filter(h=>!reserved.has(h)).slice(0,2);
  markExposure(q.challenge?examples:[...examples,...noteChars(s.note)]);
  if(q.type==="contrast"){const comparison=el("div","sl-grid");for(const other of [q.pair.a,q.pair.b]){const c=el("div","sl-card");append(c,glyph(other,true),text(ROOTS[other.key]+" "+other.key+" · "+other.label));comparison.append(c)}feedback.append(comparison,text(q.pair.note));}
  else if(!q.challenge)feedback.append(text(s.note));
  if(q.example){
   const host=el("div","sl-xray-answer"),toggle=button("この漢字の字形レントゲンを見る",()=>{
    const opening=host.hidden;host.hidden=!opening;toggle.setAttribute("aria-expanded",String(opening));toggle.textContent=opening?"字形レントゲンを閉じる":"この漢字の字形レントゲンを見る";
    if(opening&&!host.children.length){const card=xrayCard(s,q.example);if(card)host.append(card);}
   },"sl-quiet");host.hidden=true;toggle.setAttribute("aria-expanded","false");feedback.append(toggle,host);
  }
  feedback.append(details("例字・出典を見る",el("div","sl-example",examples.join("　")||"例字準備中"),source(q.example?q.example.source:s.source,"分解・字形の出典")));setFooter(summary,controls);
 }else if(se.helped){if(!q.challenge)markExposure(noteChars(s.note));const hint=el("div","sl-card");hint.setAttribute("role","status");hint.append(el("h3","sl-label","ヒント： "+ROOTS[s.key]+" "+s.key),text(q.challenge?"ヒント使用のため自力正答には含まれません。":s.note));feedback.append(hint);setFooter(controls);}
 else setFooter(controls);
 if(!storageOK)footer.append(text("保存できませんでした。今回の練習は続けられます。"));
 if(answered)action.focus({preventScroll:true});
}
function answer(val){const se=session;if(!se||se.answer!==null||view!=="quiz")return;const q=se.questions[se.index];if(!q.options.includes(val))return;se.answer=val;const good=update(q,val,se.helped);if(good){se.correct++;if(!se.helped)se.unassisted++;}window.QuickShapeLabSound?.(good);renderQuestion()}
function next(){if(!session||session.answer===null)return;session.index++;session.answer=null;session.helped=false;renderQuestion()}
function finish(){view="finish";const se=session;base("トレーニング結果");const c=el("div","sl-card");append(c,el("h2","",se.correct+" / "+se.questions.length+" 正解"),text(se.mode==="transfer"?"ヒントなし正解 "+se.unassisted+" / "+se.questions.length+"。字形ラボ内の未表示漢字への応用を測定。":"字形ごとの記録を更新しました。別の漢字でも判断できるか、次の復習で確認しよう。"));body.append(c);
 const ids=[...new Set(se.questions.map(q=>q.shape.id))];for(const id of ids){const s=byId.get(id),p=get(id),r=el("div","sl-card");append(r,el("h3","",ROOTS[s.key]+" "+s.key+" · "+s.label),text("Lv."+p.level+" / 4　"+p.wins+"/"+p.attempts+" 正解"),...(se.micro?[]:[button("この字形を確認",()=>{session=null;shapeDetail(s.id,"all",se.returnTo===showAnalysis?"analysis":"atlas")})]));body.append(r)}
 setFooter(button(se.micro?"元の速成問題へ戻る":se.returnTo===showAnalysis?"学習分析へ戻る":se.returnTo?"図鑑へ戻る":"字形ラボへ戻る",leaveSession,"sl-primary"));
}
dialog.addEventListener("cancel",e=>{e.preventDefault();dialog.close()});
dialog.addEventListener("keydown",e=>e.stopPropagation());
document.addEventListener("keydown",e=>{if(!dialog.open||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==="Tab"||e.key==="Escape")return;
 if(view==="quiz"&&session){const q=session.questions[session.index],k=e.key.toUpperCase();if(e.key==="Enter"&&session.answer!==null&&!["BUTTON","A","SUMMARY"].includes(String(e.target?.tagName||"").toUpperCase())){e.preventDefault();e.stopImmediatePropagation();next();return}
 if(session.answer===null&&q){const val=/^[1-4]$/.test(k)?q.options[Number(k)-1]:q.type!=="reverse"&&q.options.includes(k)?k:null;if(val){e.preventDefault();e.stopImmediatePropagation();answer(val);return}}}
 if(/^[a-z0-9]$/i.test(e.key)||e.key==="Backspace"){e.stopImmediatePropagation()}},true);
const entry=button("✦ 字形ラボ",open);entry.id="shapeLabEntry";entry.append(el("small","","補助字形クイズ・図鑑・苦手攻略"));const nav=document.getElementById("quickLearningNav");nav?.after(entry);
const bridge=el("div");bridge.id="shapeLabMistake";bridge.hidden=true;const nextButton=document.getElementById("next");nextButton?.after(bridge);
function clearMistake(){bridge.hidden=true;bridge.replaceChildren()}
function showMistake(q,input){clearMistake();if(!q||q.code.length!==2)return;const matches=[];for(const [i,side] of [[0,"first"],[1,"last"]])if(input[i]!==q.code[i])for(const s of shapes)if(s.key===q.code[i]&&s.examples.some(x=>x.han===q.han&&x.side===side))matches.push(s);
 for(const s of [...new Set(matches)]){const n=microQuestions(s,q.han).length;if(n)bridge.append(button("✦ "+ROOTS[s.key]+"の「"+s.label+"」だけ"+n+"問練習",event=>micro(s.id,q.han,event?.currentTarget)))}
 if(!bridge.children.length){bridge.append(button("✦ 字形ラボで補助字形を確認",open))}
 bridge.hidden=false;
}
window.QuickShapeLab={open,showMistake,clearMistake,version:10,coverage};
})(window.QUICK_SHAPE_DATA||[
  {
    "id": "v-tail",
    "key": "V",
    "label": "辰・艮などに現れる末尾形",
    "glyph": null,
    "note": "縦提と、その右の撇・捺を組み合わせた女系の形。図は形の模式図。",
    "examples": [
      {
        "han": "晨",
        "side": "last",
        "code": "AMMV",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%99%A8.html"
      },
      {
        "han": "振",
        "side": "last",
        "code": "QMMV",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%8C%AF.html"
      },
      {
        "han": "表",
        "side": "last",
        "code": "QMV",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%A1%A8.html"
      },
      {
        "han": "食",
        "side": "last",
        "code": "OIAV",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%A3%9F.html"
      }
    ],
    "confusable": [
      "K",
      "O",
      "U"
    ],
    "source": "https://www.xn--0vqu8au0tro7d.com/keyboard/%E5%A5%B3"
  },
  {
    "id": "v-fold",
    "key": "V",
    "label": "糸偏の先頭の撇折",
    "glyph": "𠃋",
    "note": "糸偏の最初の折れ形。糸偏全体ではない。",
    "examples": [
      {
        "han": "給",
        "side": "first",
        "code": "VFOMR",
        "source": "https://www.hkcards.com/cj/cj-char-%E7%B5%A6.html"
      },
      {
        "han": "結",
        "side": "first",
        "code": "VFGR",
        "source": "https://www.hkcards.com/cj/cj-char-%E7%B5%90.html"
      }
    ],
    "confusable": [
      "U",
      "L",
      "I"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/v"
  },
  {
    "id": "e-water",
    "key": "E",
    "label": "さんずい",
    "glyph": "氵",
    "note": "水を左の偏にした形。",
    "examples": [
      {
        "han": "海",
        "side": "first",
        "code": "EOWY",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%B5%B7.html"
      },
      {
        "han": "河",
        "side": "first",
        "code": "EMNR",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%B2%B3.html"
      },
      {
        "han": "港",
        "side": "first",
        "code": "ETCU",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%B8%AF.html"
      },
      {
        "han": "沒",
        "side": "first",
        "code": "ENE",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%B2%92.html"
      },
      {
        "han": "酒",
        "side": "first",
        "code": "EMCW",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%85%92.html"
      },
      {
        "han": "清",
        "side": "first",
        "code": "EQMB",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%B8%85.html"
      }
    ],
    "confusable": [
      "I",
      "Y",
      "F"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/e"
  },
  {
    "id": "e-again",
    "key": "E",
    "label": "又",
    "glyph": "又",
    "note": "又を部品として取ると水。又の単独入力はNK。",
    "examples": [
      {
        "han": "友",
        "side": "last",
        "code": "KE",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%8F%8B.html"
      },
      {
        "han": "飯",
        "side": "last",
        "code": "OIHE",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%A3%AF.html"
      },
      {
        "han": "沒",
        "side": "last",
        "code": "ENE",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%B2%92.html"
      }
    ],
    "confusable": [
      "K",
      "N",
      "H"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/e"
  },
  {
    "id": "f-dots",
    "key": "F",
    "label": "四点",
    "glyph": "灬",
    "note": "火の下部形。",
    "examples": [
      {
        "han": "熱",
        "side": "last",
        "code": "GIF",
        "source": "https://www.hkcards.com/cj/cj-char-%E7%86%B1.html"
      },
      {
        "han": "魚",
        "side": "last",
        "code": "NWF",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%AD%9A.html"
      },
      {
        "han": "馬",
        "side": "last",
        "code": "SQSF",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%A6%AC.html"
      },
      {
        "han": "嗎",
        "side": "last",
        "code": "RSQF",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%97%8E.html"
      },
      {
        "han": "寫",
        "side": "last",
        "code": "JHXF",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%AF%AB.html"
      },
      {
        "han": "然",
        "side": "last",
        "code": "BKF",
        "source": "https://www.hkcards.com/cj/cj-char-%E7%84%B6.html"
      }
    ],
    "confusable": [
      "E",
      "C",
      "P"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/f"
  },
  {
    "id": "b-frame",
    "key": "B",
    "label": "外枠",
    "glyph": "冂",
    "note": "月の外枠に対応する形。",
    "examples": [
      {
        "han": "同",
        "side": "first",
        "code": "BMR",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%90%8C.html"
      },
      {
        "han": "再",
        "side": "last",
        "code": "MGB",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%86%8D.html"
      },
      {
        "han": "市",
        "side": "last",
        "code": "YLB",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%B8%82.html"
      }
    ],
    "confusable": [
      "W",
      "R",
      "J"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/b"
  },
  {
    "id": "b-cover",
    "key": "B",
    "label": "わかんむり",
    "glyph": "冖",
    "note": "上に点のない覆い形。宀とは別。",
    "examples": [],
    "confusable": [
      "J",
      "N",
      "I"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/b"
  },
  {
    "id": "g-earth",
    "key": "G",
    "label": "士",
    "glyph": "士",
    "note": "部品の士は土系。単独の士はJM。",
    "examples": [],
    "confusable": [
      "J",
      "M",
      "Q"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/g"
  },
  {
    "id": "h-bamboo",
    "key": "H",
    "label": "竹かんむり",
    "glyph": "⺮",
    "note": "竹の偏旁形。",
    "examples": [
      {
        "han": "筷",
        "side": "first",
        "code": "HPDK",
        "source": "https://www.hkcards.com/cj/cj-char-%E7%AD%B7.html"
      },
      {
        "han": "答",
        "side": "first",
        "code": "HOMR",
        "source": "https://www.hkcards.com/cj/cj-char-%E7%AD%94.html"
      }
    ],
    "confusable": [
      "T",
      "O",
      "Q"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/h"
  },
  {
    "id": "h-slash",
    "key": "H",
    "label": "左払い",
    "glyph": "丿",
    "note": "独立した左払いは竹。",
    "examples": [
      {
        "han": "香",
        "side": "first",
        "code": "HDA",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%A6%99.html"
      },
      {
        "han": "得",
        "side": "first",
        "code": "HOAMI",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%BE%97.html"
      },
      {
        "han": "白",
        "side": "first",
        "code": "HA",
        "source": "https://www.hkcards.com/cj/cj-char-%E7%99%BD.html"
      },
      {
        "han": "看",
        "side": "first",
        "code": "HQBU",
        "source": "https://www.hkcards.com/cj/cj-char-%E7%9C%8B.html"
      }
    ],
    "confusable": [
      "L",
      "I",
      "M"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/h"
  },
  {
    "id": "i-dot",
    "key": "I",
    "label": "点",
    "glyph": "丶",
    "note": "独立した点は戈。",
    "examples": [
      {
        "han": "時",
        "side": "last",
        "code": "AGDI",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%99%82.html"
      },
      {
        "han": "謝",
        "side": "last",
        "code": "YRHHI",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%AC%9D.html"
      },
      {
        "han": "多",
        "side": "last",
        "code": "NINI",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%A4%9A.html"
      }
    ],
    "confusable": [
      "Y",
      "H",
      "N"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/i"
  },
  {
    "id": "i-private",
    "key": "I",
    "label": "むの形",
    "glyph": "厶",
    "note": "去の下の折れと点は戈系。",
    "examples": [
      {
        "han": "去",
        "side": "last",
        "code": "GI",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%8E%BB.html"
      }
    ],
    "confusable": [
      "V",
      "E",
      "P"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/i"
  },
  {
    "id": "i-roof",
    "key": "I",
    "label": "まだれ",
    "glyph": "广",
    "note": "上に点がある屋根形。厂と区別する。",
    "examples": [
      {
        "han": "度",
        "side": "first",
        "code": "ITE",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%BA%A6.html"
      },
      {
        "han": "麼",
        "side": "first",
        "code": "ICVI",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%BA%BC.html"
      }
    ],
    "confusable": [
      "M",
      "J",
      "Y"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/i"
  },
  {
    "id": "j-roof",
    "key": "J",
    "label": "うかんむり",
    "glyph": "宀",
    "note": "上に点がある覆い形。冖とは別。",
    "examples": [
      {
        "han": "家",
        "side": "first",
        "code": "JMSO",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%AE%B6.html"
      },
      {
        "han": "寫",
        "side": "first",
        "code": "JHXF",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%AF%AB.html"
      },
      {
        "han": "客",
        "side": "first",
        "code": "JHER",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%AE%A2.html"
      }
    ],
    "confusable": [
      "B",
      "I",
      "Y"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/j"
  },
  {
    "id": "k-cross",
    "key": "K",
    "label": "交差形",
    "glyph": "乂",
    "note": "大に属する交差形。",
    "examples": [
      {
        "han": "校",
        "side": "last",
        "code": "DYCK",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%A0%A1.html"
      },
      {
        "han": "做",
        "side": "last",
        "code": "OJRK",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%81%9A.html"
      },
      {
        "han": "教",
        "side": "last",
        "code": "JDOK",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%95%99.html"
      }
    ],
    "confusable": [
      "O",
      "H",
      "E"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/k"
  },
  {
    "id": "k-left",
    "key": "K",
    "label": "横線と左払い",
    "glyph": "𠂇",
    "note": "大の一部に対応する形。",
    "examples": [
      {
        "han": "有",
        "side": "first",
        "code": "KB",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%9C%89.html"
      },
      {
        "han": "左",
        "side": "first",
        "code": "KM",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%B7%A6.html"
      },
      {
        "han": "右",
        "side": "first",
        "code": "KR",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%8F%B3.html"
      },
      {
        "han": "友",
        "side": "first",
        "code": "KE",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%8F%8B.html"
      },
      {
        "han": "在",
        "side": "first",
        "code": "KLG",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%9C%A8.html"
      }
    ],
    "confusable": [
      "M",
      "H",
      "J"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/k"
  },
  {
    "id": "l-vertical",
    "key": "L",
    "label": "縦画",
    "glyph": "丨",
    "note": "独立した縦画は中。",
    "examples": [
      {
        "han": "叫",
        "side": "last",
        "code": "RVL",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%8F%AB.html"
      },
      {
        "han": "都",
        "side": "last",
        "code": "JANL",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%83%BD.html"
      },
      {
        "han": "那",
        "side": "last",
        "code": "SQNL",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%82%A3.html"
      }
    ],
    "confusable": [
      "H",
      "N",
      "I"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/l"
  },
  {
    "id": "m-line",
    "key": "M",
    "label": "横画",
    "glyph": "一",
    "note": "横画を一として取る。",
    "examples": [
      {
        "han": "天",
        "side": "first",
        "code": "MK",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%A4%A9.html"
      },
      {
        "han": "本",
        "side": "last",
        "code": "DM",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%9C%AC.html"
      },
      {
        "han": "上",
        "side": "last",
        "code": "YM",
        "source": "https://www.hkcards.com/cj/cj-char-%E4%B8%8A.html"
      }
    ],
    "confusable": [
      "J",
      "H",
      "Y"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/m"
  },
  {
    "id": "n-hook",
    "key": "N",
    "label": "縦鉤",
    "glyph": "亅",
    "note": "鉤を含む筆画は弓系。",
    "examples": [
      {
        "han": "打",
        "side": "last",
        "code": "QMN",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%89%93.html"
      },
      {
        "han": "利",
        "side": "last",
        "code": "HDLN",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%88%A9.html"
      },
      {
        "han": "到",
        "side": "last",
        "code": "MGLN",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%88%B0.html"
      }
    ],
    "confusable": [
      "L",
      "U",
      "V"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/n"
  },
  {
    "id": "o-person",
    "key": "O",
    "label": "にんべん",
    "glyph": "亻",
    "note": "人の左偏形。",
    "examples": [
      {
        "han": "你",
        "side": "first",
        "code": "ONF",
        "source": "https://www.hkcards.com/cj/cj-char-%E4%BD%A0.html"
      },
      {
        "han": "他",
        "side": "first",
        "code": "OPD",
        "source": "https://www.hkcards.com/cj/cj-char-%E4%BB%96.html"
      },
      {
        "han": "佢",
        "side": "first",
        "code": "OSS",
        "source": "https://www.hkcards.com/cj/cj-char-%E4%BD%A2.html"
      },
      {
        "han": "什",
        "side": "first",
        "code": "OJ",
        "source": "https://www.hkcards.com/cj/cj-char-%E4%BB%80.html"
      },
      {
        "han": "個",
        "side": "first",
        "code": "OWJR",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%80%8B.html"
      },
      {
        "han": "住",
        "side": "first",
        "code": "OYG",
        "source": "https://www.hkcards.com/cj/cj-char-%E4%BD%8F.html"
      }
    ],
    "confusable": [
      "H",
      "K",
      "L"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/o"
  },
  {
    "id": "p-heart",
    "key": "P",
    "label": "りっしんべん",
    "glyph": "忄",
    "note": "心の左偏形。",
    "examples": [
      {
        "han": "情",
        "side": "first",
        "code": "PQMB",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%83%85.html"
      },
      {
        "han": "快",
        "side": "first",
        "code": "PDK",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%BF%AB.html"
      },
      {
        "han": "慢",
        "side": "first",
        "code": "PAWE",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%85%A2.html"
      }
    ],
    "confusable": [
      "I",
      "F",
      "E"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/p"
  },
  {
    "id": "p-spoon",
    "key": "P",
    "label": "匕",
    "glyph": "匕",
    "note": "部品としての匕系の形は心。単独の匕はUH。",
    "examples": [
      {
        "han": "呢",
        "side": "last",
        "code": "RSP",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%91%A2.html"
      },
      {
        "han": "比",
        "side": "last",
        "code": "PP",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%AF%94.html"
      }
    ],
    "confusable": [
      "U",
      "V",
      "H"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/p"
  },
  {
    "id": "q-hand",
    "key": "Q",
    "label": "てへん",
    "glyph": "扌",
    "note": "手の左偏形。",
    "examples": [
      {
        "han": "打",
        "side": "first",
        "code": "QMN",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%89%93.html"
      },
      {
        "han": "抱",
        "side": "first",
        "code": "QPRU",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%8A%B1.html"
      },
      {
        "han": "拍",
        "side": "first",
        "code": "QHA",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%8B%8D.html"
      }
    ],
    "confusable": [
      "J",
      "H",
      "K"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/q"
  },
  {
    "id": "t-grass",
    "key": "T",
    "label": "草かんむり",
    "glyph": "艹",
    "note": "草冠に対応する廿系の形。",
    "examples": [
      {
        "han": "茶",
        "side": "first",
        "code": "TOD",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%8C%B6.html"
      },
      {
        "han": "菜",
        "side": "first",
        "code": "TBD",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%8F%9C.html"
      }
    ],
    "confusable": [
      "H",
      "J",
      "Q"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/t"
  },
  {
    "id": "w-box",
    "key": "W",
    "label": "囲み",
    "glyph": "囗",
    "note": "内部に別の筆画を含む囲み。空の口とは区別。",
    "examples": [],
    "confusable": [
      "R",
      "B",
      "A"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/w"
  },
  {
    "id": "y-top",
    "key": "Y",
    "label": "点と横線",
    "glyph": "亠",
    "note": "言などの上に現れる点・横の形。",
    "examples": [
      {
        "han": "話",
        "side": "first",
        "code": "YRHJR",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%A9%B1.html"
      },
      {
        "han": "請",
        "side": "first",
        "code": "YRQMB",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%AB%8B.html"
      },
      {
        "han": "讀",
        "side": "first",
        "code": "YRGWC",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%AE%80.html"
      },
      {
        "han": "謝",
        "side": "first",
        "code": "YRHHI",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%AC%9D.html"
      },
      {
        "han": "市",
        "side": "first",
        "code": "YLB",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%B8%82.html"
      }
    ],
    "confusable": [
      "I",
      "M",
      "J"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/y"
  },
  {
    "id": "y-road",
    "key": "Y",
    "label": "しんにょう",
    "glyph": "辶",
    "note": "外側を先に処理する形。",
    "examples": [
      {
        "han": "這",
        "side": "first",
        "code": "YYMR",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%80%99.html"
      },
      {
        "han": "過",
        "side": "first",
        "code": "YBBR",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%81%8E.html"
      },
      {
        "han": "道",
        "side": "first",
        "code": "YTHU",
        "source": "https://www.hkcards.com/cj/cj-char-%E9%81%93.html"
      },
      {
        "han": "返",
        "side": "first",
        "code": "YHE",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%BF%94.html"
      }
    ],
    "confusable": [
      "E",
      "N",
      "H"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/y"
  },
  {
    "id": "c-eight",
    "key": "C",
    "label": "八",
    "glyph": "八",
    "note": "八状の部品を金として取る。",
    "examples": [
      {
        "han": "公",
        "side": "first",
        "code": "CI",
        "source": "https://www.hkcards.com/cj/cj-char-%E5%85%AC.html"
      },
      {
        "han": "買",
        "side": "last",
        "code": "WLBUC",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%B2%B7.html"
      },
      {
        "han": "賣",
        "side": "last",
        "code": "GWLC",
        "source": "https://www.hkcards.com/cj/cj-char-%E8%B3%A3.html"
      }
    ],
    "confusable": [
      "O",
      "F",
      "H"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/c"
  },
  {
    "id": "a-say",
    "key": "A",
    "label": "曰",
    "glyph": "曰",
    "note": "日と同系統の囲み形。",
    "examples": [
      {
        "han": "會",
        "side": "last",
        "code": "OMWA",
        "source": "https://www.hkcards.com/cj/cj-char-%E6%9C%83.html"
      }
    ],
    "confusable": [
      "W",
      "B",
      "R"
    ],
    "source": "https://www.cangjieworkbook.com/ja/reference/radical/a"
  }
],window.QUICK_SHAPE_ROOTS||{"A":"日","B":"月","C":"金","D":"木","E":"水","F":"火","G":"土","H":"竹","I":"戈","J":"十","K":"大","L":"中","M":"一","N":"弓","O":"人","P":"心","Q":"手","R":"口","S":"尸","T":"廿","U":"山","V":"女","W":"田","Y":"卜"});
