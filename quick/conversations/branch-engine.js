/* Validated, finite dialogue graph. No AI or speech recognition. */
(function(g){"use strict";
const lineOK=l=>l&&typeof l.han==="string"&&typeof l.jy==="string"&&typeof l.ja==="string"&&l.ja.trim()&&l.han.trim()&&l.jy.trim().split(/\s+/).every(x=>/^[a-z]+[1-6]$/.test(x))&&[...l.han].filter(x=>/\p{Script=Han}/u.test(x)).length===l.jy.trim().split(/\s+/).length;
function validate(payload){
 if(payload?.schemaVersion!==1||!Array.isArray(payload.scenarios)||!payload.scenarios.length)throw Error("Invalid scenario data");
 const ids=new Set();for(const s of payload.scenarios){if(!s.id||ids.has(s.id)||!s.title||!s.scene||!Array.isArray(s.nodes))throw Error("Invalid scenario");ids.add(s.id);const map=new Map();
 for(const n of s.nodes){if(!n.id||map.has(n.id)||!lineOK(n.prompt)||!Array.isArray(n.choices))throw Error("Invalid node "+n.id);map.set(n.id,n);const seen=new Set();for(const c of n.choices){if(!c.id||seen.has(c.id)||!lineOK(c.reply)||!c.next)throw Error("Invalid choice "+c.id);seen.add(c.id)}}
 const visited=new Set(),stack=new Set();function walk(id){if(stack.has(id))throw Error("Cycle "+id);if(visited.has(id))return;const n=map.get(id);if(!n)throw Error("Missing node "+id);stack.add(id);for(const c of n.choices)walk(c.next);stack.delete(id);visited.add(id)}walk(s.start);if(visited.size!==map.size)throw Error("Unreachable nodes "+s.id);
 }return payload.scenarios;
}
function begin(s){return {node:s.start,history:[],finished:false}}
function get(s,state){return s.nodes.find(n=>n.id===state.node)}
function choose(s,state,choiceId){if(state.finished)throw Error("Finished");const n=get(s,state),c=n?.choices.find(x=>x.id===choiceId);if(!c)throw Error("Invalid choice");return {node:c.next,history:[...state.history,{node:n.id,choice:c.id}],finished:false}}
function finish(s,state){if(get(s,state)?.choices.length!==0||state.finished)throw Error("Not terminal");return {...state,finished:true}}
function routes(s){function count(id){const n=s.nodes.find(n=>n.id===id);return n.choices.length?n.choices.reduce((a,c)=>a+count(c.next),0):1}return count(s.start)}
g.QuickBranch=Object.freeze({validate,begin,get,choose,finish,routes});
})(typeof window!=="undefined"?window:globalThis);
