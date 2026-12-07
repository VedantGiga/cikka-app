const babel=require('@babel/core'),fs=require('fs'),path=require('path');
function walk(d,o=[]){for(const n of fs.readdirSync(d)){const p=path.join(d,n);if(fs.statSync(p).isDirectory())walk(p,o);else if(/\.tsx$/.test(n))o.push(p);}return o;}
const out={};
for(const f of walk('src')){const ev=[];try{babel.transformSync(fs.readFileSync(f,'utf8'),{filename:f,babelrc:false,configFile:false,presets:[['babel-preset-expo',{'react-compiler':false}]],plugins:[['babel-plugin-react-compiler',{logger:{logEvent:(_,e)=>ev.push(e)}}]]});}catch{continue;}
for(const b of ev){if(b.kind!=='CompileError'&&b.kind!=='PipelineError')continue;const d=b.detail||{};const det=d.options||d;const r=String(det.reason||d.reason||'');
if(!/TryStatement|try\/catch/i.test(r))continue;const l=det.loc?.start?.line;if(l)(out[f]=out[f]||[]).push(l);}}
fs.writeFileSync('.perf-tmp/try-targets.json',JSON.stringify(out));console.log(Object.entries(out).map(([f,l])=>f+' '+[...new Set(l)].join(',')).join('\n'));
