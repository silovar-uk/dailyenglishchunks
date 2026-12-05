/* Self-rated reply recall; independent of the conversation and audio engines. */
(function(g){
"use strict";
const intervals=[1,3,7,14,30,60],day=86400000;
const grades=["again","hard","good"];
function valid(r){return !!r&&typeof r==="object"&&Number.isFinite(r.due)&&Number.isInteger(r.stage)&&r.stage>=0&&r.stage<=intervals.length&&Number.isInteger(r.attempts)&&r.attempts>=0}
function grade(previous,result,now=Date.now()){
 if(!grades.includes(result))throw Error("Unknown grade");
 const old=valid(previous)?previous:null;let stage=old?.stage||0,delay;
 if(result==="again"){stage=0;delay=10*60000}
 else if(result==="hard"){stage=Math.max(0,stage-1);delay=day}
 else{delay=intervals[Math.min(stage,intervals.length-1)]*day;stage=Math.min(stage+1,intervals.length)}
 return {stage,due:now+delay,lastAt:now,lastGrade:result,attempts:(old?.attempts||0)+1,successes:(Number.isInteger(old?.successes)?old.successes:0)+(result==="good"?1:0)};
}
function cards(conversations){return conversations.flatMap(c=>c.turns.slice(1).map((answer,i)=>({id:answer.id,conversationId:c.id,title:c.title,scene:c.scene,prompt:c.turns[i],answer})))}
function record(records,id){return Object.prototype.hasOwnProperty.call(records||{},id)&&valid(records[id])?records[id]:null}
function summarize(all,records,now=Date.now()){
 const due=[],fresh=[],later=[];let confident=0;
 for(const card of all){const r=record(records,card.id);if(!r)fresh.push(card);else {if(r.lastGrade==="good")confident++;(r.due<=now?due:later).push(card)}}
 due.sort((a,b)=>record(records,a.id).due-record(records,b.id).due);later.sort((a,b)=>record(records,a.id).due-record(records,b.id).due);
 return {due,fresh,later,confident,total:all.length};
}
function queue(all,records,kind,now=Date.now(),limit=10){const s=summarize(all,records,now);return (kind==="due"?s.due:kind==="new"?s.fresh:kind==="all"?[...s.due,...s.fresh,...s.later]:[]).slice(0,limit)}
g.QuickReview=Object.freeze({grade,cards,record,summarize,queue,intervals:Object.freeze(intervals.slice())});
})(typeof window!=="undefined"?window:globalThis);
