/* Standalone conversation audio provider. Existing QuickSpeech pages are untouched. */
(function(g){
"use strict";
const synth=g.speechSynthesis;
let serial=0, current=null, timer=null;
function voices(){
 try{return (synth?.getVoices()||[]).filter(v=>/^yue(?:[-_]|$)/i.test(v.lang)||/Cantonese|粵語|粤语|廣東話|广东话/i.test(v.name)||/^zh[-_]HK$/i.test(v.lang)).sort((a,b)=>rank(b)-rank(a));}catch{return []}
}
function rank(v){return (/^yue(?:[-_]|$)/i.test(v.lang)?4:0)+(/Cantonese|粵語|粤语|廣東話|广东话/i.test(v.name)?2:0)+ (v.localService?1:0)}
function stop(){serial++;clearTimeout(timer);timer=null;const had=current||synth?.speaking||synth?.pending;current=null;if(had)try{synth.cancel()}catch{}}
function play(text,{rate=.85,voiceId=""}={},notify=()=>{}){
 stop();const token=serial;const available=voices(), v=available.find(x=>x.voiceURI===voiceId)||available[0];
 if(!v||!synth||!g.SpeechSynthesisUtterance){notify({phase:"error",message:"香港広東語の候補音声がありません。端末の読み上げ設定を確認してください。"});return false}
 let u;
 function send(phase,message=""){if(token!==serial||current!==u)return;if(phase==="ended"||phase==="error"){clearTimeout(timer);timer=null;current=null;}notify({phase,message});}
 try{
 u=new g.SpeechSynthesisUtterance(String(text));u.voice=v;u.lang=v.lang||"yue-HK";u.rate=rate;current=u;
 u.onstart=()=>send("speaking");u.onend=()=>send("ended");u.onerror=e=>send("error","音声再生エラー："+(e.error||"unknown"));
 timer=setTimeout(()=>{if(token!==serial||current!==u)return;stop();notify({phase:"error",message:"音声の応答がありません。もう一度タップしてください。"});},Math.max(20000,String(text).length*1500));
 notify({phase:"requested"});
 synth.speak(u);if(synth.paused)synth.resume();return true;
 }catch(e){clearTimeout(timer);current=null;notify({phase:"error",message:"音声再生を開始できません。"});return false}
}
g.ConversationAudio=Object.freeze({voices,play,stop});
})(window);
