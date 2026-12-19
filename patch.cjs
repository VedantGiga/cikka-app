const fs=require("fs");
for(const f of ["billpay","dashboard","jobs-reward-credit","onboarding","orders","products","razorpay-route","returns","settings","uploads"]){
 const p=`src/__tests__/integration/${f}.test.ts`;let s=fs.readFileSync(p,"utf8");const nl=s.includes("\r\n")?"\r\n":"\n";
 let n=0;
 s=s.replace(/^describe(?:\.skipIf\([^\n]*?\))?\(/m,()=>{n++;return "describe.skipIf(!dbAvailable)(";});
 if(!n)throw f;
 // add import after last top-level import line
 const lines=s.split(nl);let last=-1;lines.forEach((l,i)=>{if(/^import .* from /.test(l)||/^} from /.test(l))last=i});
 lines.splice(last+1,0,'import { dbAvailable } from "../dbAvailable";');
 fs.writeFileSync(p,lines.join(nl));
}
