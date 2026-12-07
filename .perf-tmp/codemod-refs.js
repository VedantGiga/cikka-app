// Rewrites `X = useRef(<expr>).current` → `X = useState(() => <expr>)[0]` (identical semantics:
// one stable value created on first render) and makes sure `useState` is imported.
const fs = require('fs'); const path = require('path');
const parser = require('@babel/parser'); const traverse = require('@babel/traverse').default;
const DRY = process.argv.includes('--dry');
function walk(d,o=[]){for(const n of fs.readdirSync(d)){const p=path.join(d,n);if(fs.statSync(p).isDirectory())walk(p,o);else if(/\.tsx?$/.test(n)&&!n.endsWith('.d.ts'))o.push(p);}return o;}
let total=0, filesChanged=0;
for (const f of walk('src')) {
  const src = fs.readFileSync(f,'utf8');
  if (!/useRef/.test(src) || !/\.current/.test(src)) continue;
  let ast; try { ast = parser.parse(src,{sourceType:'module',plugins:['typescript','jsx']}); } catch { continue; }
  const edits=[]; let usesReactNs=false;
  traverse(ast,{ MemberExpression(p){
    const n=p.node; if(n.computed||n.property.name!=='current') return;
    const call=n.object; if(call.type!=='CallExpression' || call.arguments.length!==1) return;
    const c=call.callee; let ns=false;
    if(c.type==='Identifier'&&c.name==='useRef'){} else if(c.type==='MemberExpression'&&c.object.name==='React'&&c.property.name==='useRef'){ns=true;} else return;
    if(call.arguments[0].type==='SpreadElement') return;
    // only when used as a plain value binding:  const x = useRef(..).current
    if(p.parent.type!=='VariableDeclarator' || p.parent.init!==n) return;
    const arg=src.slice(call.arguments[0].start,call.arguments[0].end);
    const tp=call.typeParameters?src.slice(call.typeParameters.start,call.typeParameters.end):'';
    const argExpr = call.arguments[0].type==='ObjectExpression' ? `(${arg})` : arg;
    edits.push({start:n.start,end:n.end,text:`${ns?'React.':''}useState${tp}(() => ${argExpr})[0]`});
    if(ns) usesReactNs=true;
  }});
  if(!edits.length) continue;
  let out=src; for(const e of edits.sort((a,b)=>b.start-a.start)) out=out.slice(0,e.start)+e.text+out.slice(e.end);
  const needsNamed = edits.some(e=>!e.text.startsWith('React.'));
  if(needsNamed){
    const m = out.match(/import\s+(React\s*,\s*)?\{([^}]*)\}\s+from\s+['"]react['"];?/);
    if(m){ if(!/\buseState\b/.test(m[2])){ out=out.replace(m[0], m[0].replace('{'+m[2]+'}', '{'+m[2].replace(/\s*$/,'')+(m[2].trim().endsWith(',')?' ':', ')+'useState }')); } }
    else if(/import\s+React\s+from\s+['"]react['"]/.test(out)){ out=out.replace(/import\s+React\s+from\s+(['"])react\1;?/, "import React, { useState } from 'react';"); }
    else { out = "import { useState } from 'react';\n" + out; }
  }
  total+=edits.length; filesChanged++;
  if(!DRY) fs.writeFileSync(f,out);
  console.log(String(edits.length).padStart(4), f);
}
console.log('TOTAL', total, 'in', filesChanged, 'files', DRY?'(dry run)':'');
