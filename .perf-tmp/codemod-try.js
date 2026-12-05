// Rewrites a try statement that is the LAST statement of a closure nested in a component/hook:
//   try { A } catch (e) { B } finally { C }
// → return await runTryAsync(async () => { A }, async (e) => { B }, async () => { C });   (async closures)
// → return runTry(() => { A }, (e) => { B }, () => { C });                              (sync closures)
// Skips anything where moving A/B/C into arrow functions could change meaning.
const fs=require('fs'),path=require('path'),parser=require('@babel/parser'),traverse=require('@babel/traverse').default;
const DRY=process.argv.includes('--dry'); const only=process.argv.slice(2).filter(a=>!a.startsWith('--'));
function walk(d,o=[]){for(const n of fs.readdirSync(d)){const p=path.join(d,n);if(fs.statSync(p).isDirectory())walk(p,o);else if(/\.tsx$/.test(n))o.push(p);}return o;}
const targets = JSON.parse(fs.readFileSync('.perf-tmp/try-targets.json','utf8'));
const files = Object.keys(targets);
const isFn=n=>/Function|ArrowFunction|ObjectMethod|ClassMethod/.test(n.type);
const fnName=p=>{const n=p.node; if(n.id&&n.id.name) return n.id.name; const par=p.parent; if(par.type==='VariableDeclarator'&&par.id.name) return par.id.name; return '';};
let total=0, skipped=[];
for(const f of files){
  const src=fs.readFileSync(f,'utf8'); if(!/\btry\s*\{/.test(src)) continue;
  let ast; try{ast=parser.parse(src,{sourceType:'module',plugins:['typescript','jsx']});}catch{continue;}
  const edits=[]; let needSync=false, needAsync=false;
  const lines = targets[f]||[];
  traverse(ast,{TryStatement(p){
    const L0=p.node.loc.start.line, L1=p.node.loc.end.line;
    if(!lines.some(l=>l>=L0&&l<=L1)) return;
    // innermost try containing the reported line wins
    let inner=false; p.traverse({Function(q){q.skip();}, TryStatement(q){ const a=q.node.loc.start.line,b=q.node.loc.end.line; if(lines.some(l=>l>=a&&l<=b)) inner=true; }});
    if(inner) return;
    const fnP=p.getFunctionParent(); if(!fnP) return;
    // must be nested inside a component (Capitalized) or hook (useX) function
    let anc=fnP.parentPath, owner=null; while(anc){ if(isFn(anc.node)){ const nm=fnName(anc); if(/^[A-Z]/.test(nm)||/^use[A-Z]/.test(nm)){owner=anc;break;} } anc=anc.parentPath; }
    if(!owner) return;
    const body=fnP.node.body; const where=`${f}:${p.node.loc.start.line}`;
    // try must be the last statement directly in the closure body
    let isLast = body.type==='BlockStatement' && body.body[body.body.length-1]===p.node;
    if(!isLast){
      // allowed only if no `return` inside A/B/C (then control flow continues identically after the call)
      let hasReturn=false; p.traverse({Function(q){q.skip();}, ReturnStatement(){hasReturn=true;}});
      if(hasReturn){ skipped.push(where+' (not last + has return)'); return; }
    }
    // reject constructs whose meaning changes inside a new arrow function
    let bad='';
    p.traverse({
      Function(q){ q.skip(); },
      ThisExpression(){ if(fnP.node.type!=='ArrowFunctionExpression') bad='this'; },
      Identifier(q){ if(q.node.name==='arguments'&&q.isReferencedIdentifier()) bad='arguments'; },
      BreakStatement(q){ if(!q.findParent(x=>x===p||x.isLoop()||x.isSwitchStatement())?.isLoop?.() && !q.findParent(x=>x.isSwitchStatement()&&x.isDescendant(p))) bad='break'; },
      ContinueStatement(q){ const loop=q.findParent(x=>x.isLoop()); if(!loop||!loop.isDescendant(p)) bad='continue'; },
      YieldExpression(){ bad='yield'; },
    });
    if(fnP.node.generator) bad='generator';
    if(bad){ skipped.push(where+` (${bad})`); return; }
    const isAsync=!!fnP.node.async; const t=p.node; const s=n=>src.slice(n.start,n.end);
    const A=s(t.block);
    const B=t.handler? `${isAsync?'async ':''}(${t.handler.param?s(t.handler.param):''}) => ${s(t.handler.body)}` : 'null';
    const C=t.finalizer? `${isAsync?'async ':''}() => ${s(t.finalizer)}` : 'null';
    const call = isAsync ? `${isLast?'return ':''}await runTryAsync(async () => ${A}, ${B}, ${C});` : `${isLast?'return ':''}runTry(() => ${A}, ${B}, ${C});`;
    isAsync?needAsync=true:needSync=true;
    edits.push({start:t.start,end:t.end,text:call});
    p.skip();
  }});
  if(!edits.length) continue;
  // drop edits nested inside other edits (outer one carries inner text verbatim; re-run handles inner)
  edits.sort((a,b)=>a.start-b.start); const top=[]; for(const e of edits){ if(top.length&&e.start<top[top.length-1].end) continue; top.push(e);} 
  let out=src; for(const e of top.sort((a,b)=>b.start-a.start)) out=out.slice(0,e.start)+e.text+out.slice(e.end);
  const names=[needSync&&'runTry',needAsync&&'runTryAsync'].filter(Boolean).filter(n=>!new RegExp(`\b${n}\b[^(]`).test(src));
  if(names.length){ const lastImport=[...out.matchAll(/^import[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm)].pop(); const ins=`import { ${names.join(', ')} } from '@/utils/tryFlow';\n`; if(lastImport){const at=lastImport.index+lastImport[0].length; out=out.slice(0,at)+'\n'+ins.trimEnd()+out.slice(at);} else out=ins+out; }
  total+=top.length; if(!DRY) fs.writeFileSync(f,out); console.log(String(top.length).padStart(3),f);
}
console.log('TOTAL',total,DRY?'(dry)':''); console.log('SKIPPED',skipped.length); skipped.forEach(s=>console.log('   ',s));
