"use strict";
const fs=require("node:fs"),path=require("node:path");
function build(manifest,read){
 const symbols=[],assets={};
 for(const x of manifest){
  if(!/^[a-z0-9-]+$/.test(x.id)||assets[x.id]||!["first","last"].includes(x.side)||[...x.han].length!==1||!["stroke-parts.svg","stroke-parts-extra.svg","stroke-parts-calibrated.svg"].includes(x.file))throw Error("Invalid extraction "+x.id);
  const sourceId="s"+x.han.codePointAt(0).toString(16)+"-"+x.side;
  const m=read(x.file).match(new RegExp('<symbol\\s+id="'+sourceId+'"[^>]*>([\\s\\S]*?)<\\/symbol>'));
  if(!m||!m[1].includes('transform="translate(0 900) scale(1 -1)"'))throw Error("Missing source "+x.id);
  const paths=[...m[1].matchAll(/<path fill="#ffce69" d="([^"]+)"\/>/g)].map(p=>p[1]);
  if(paths.length!==x.expectedPaths||!paths.length)throw Error("Changed source path count "+x.id);
  const xs=[],ys=[];
  for(const p of paths){
   if(!/^[MLCQZ0-9 .\-]+$/.test(p))throw Error("Unsupported path "+x.id);
   const v=p.match(/-?\d+(?:\.\d+)?/g).map(Number);
   if(v.length%2)throw Error("Invalid coordinates "+x.id);
   for(let i=0;i<v.length;i+=2){xs.push(v[i]);ys.push(900-v[i+1]);}
  }
  const minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
  const size=Math.ceil(Math.max(maxX-minX,maxY-minY)*1.25);
  const viewBox=[Math.floor((minX+maxX-size)/2),Math.floor((minY+maxY-size)/2),size,size].join(" ");
  symbols.push('<symbol id="'+x.id+'" viewBox="'+viewBox+'"><g transform="translate(0 900) scale(1 -1)">'+paths.map(p=>'<path fill="currentColor" d="'+p+'"/>').join("")+'</g></symbol>');
  assets[x.id]={id:x.id,sourceCharacter:x.han,side:x.side,sourceFile:"quick/"+x.file,viewBox,verification:"existing-highlight-preview",caution:x.caution};
 }
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg">\n<metadata>Generated from existing Quick Lab overlays. Make Me a Hanzi / Arphic outlines; see ARPHICPL.TXT. Candidate extractions, not independently reviewed.</metadata>\n'+symbols.join("\n")+'\n</svg>\n',assets};
}
module.exports=build;
if(require.main===module){const read=p=>fs.readFileSync(path.join(__dirname,p),"utf8");const result=build(JSON.parse(read("shape-extraction.json")),read);const target=path.join(__dirname,"shape-lab-preview-parts.svg");if(process.argv.includes("--check")){if(fs.readFileSync(target,"utf8")!==result.svg)throw Error("Generated SVG is stale");}else{fs.writeFileSync(target,result.svg);}}
