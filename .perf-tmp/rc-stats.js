const babel = require('@babel/core'); const fs = require('fs'); const path=require('path');
function walk(d,o=[]){for(const n of fs.readdirSync(d)){const p=path.join(d,n);const s=fs.statSync(p);if(s.isDirectory())walk(p,o);else if(/\.tsx$/.test(n))o.push(p);}return o;}
const files = walk('src'); let okC=0, badC=0; const reasons={}; const badFiles=[];
for (const f of files){ const ev=[];
  try{ babel.transformSync(fs.readFileSync(f,'utf8'),{filename:f,babelrc:false,configFile:false,presets:[['babel-preset-expo',{'react-compiler':false}]],plugins:[['babel-plugin-react-compiler',{logger:{logEvent:(_,e)=>ev.push(e)}}]]}); }catch(e){continue;}
  const ok=ev.filter(e=>e.kind==='CompileSuccess').length; const bad=ev.filter(e=>e.kind==='CompileError'||e.kind==='PipelineError');
  // count distinct failing functions by fnLoc
  const failFns=new Set(bad.map(b=>JSON.stringify(b.fnLoc?.start||'')));
  okC+=ok; badC+=failFns.size; if(failFns.size) badFiles.push([failFns.size, fs.readFileSync(f,'utf8').split('\n').length, f]);
  for(const b of bad){const d=b.detail||{};let r=String(d.reason||d.options?.reason||d.message||'').split('.')[0].slice(0,90);reasons[r]=(reasons[r]||0)+1;}
}
console.log('functions compiled:',okC,' functions bailed:',badC);
console.log(Object.entries(reasons).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([r,c])=>c+'  '+r).join('\n'));
console.log('--- files with bailed components (count, lines, file)');
console.log(badFiles.sort((a,b)=>b[1]-a[1]).slice(0,40).map(x=>x.join('  ')).join('\n'));
