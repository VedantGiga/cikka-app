const babel=require('@babel/core'),fs=require('fs');
for(const f of process.argv.slice(2)){const ev=[];try{babel.transformSync(fs.readFileSync(f,'utf8'),{filename:f,babelrc:false,configFile:false,presets:[['babel-preset-expo',{'react-compiler':false}]],plugins:[['babel-plugin-react-compiler',{logger:{logEvent:(_,e)=>ev.push(e)}}]]});}catch(e){console.log(f,'ERR');continue;}
const bad=ev.filter(e=>e.kind==='CompileError'||e.kind==='PipelineError');const ok=ev.filter(e=>e.kind==='CompileSuccess').map(e=>e.fnName);
if(!bad.length){console.log('OK  ',f,'['+ok.join(',')+']');continue;}
const seen=new Set();console.log('FAIL',f);
for(const b of bad){const d=b.detail||{};const det=d.options||d;let line=det.loc?.start?.line??(det.details&&det.details[0]?.loc?.start?.line)??'';
const r=String(det.reason||d.reason||det.description||'').slice(0,100);const k=line+r;if(seen.has(k))continue;seen.add(k);console.log('   fn@'+(b.fnLoc?.start?.line)+' L'+line+': '+r);}}
