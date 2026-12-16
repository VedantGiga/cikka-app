// Runs each Cikka-*.html generator's draw() in a sandbox and dumps {bank, name, svg} JSON.
const fs = require('fs'), vm = require('vm'), path = require('path');
const [, , srcDir, outFile] = process.argv;
const out = [];
for (const f of fs.readdirSync(srcDir).filter((x) => x.endsWith('.html'))) {
  const html = fs.readFileSync(path.join(srcDir, f), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  // The page calls render() at the end to fill the DOM; we only need draw(), so skip it.
  const js = scripts.join('\n').replace(/^render\(\);?\s*$/m, '');
  const any = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : any), set: () => true, apply: () => any });
  const sandbox = { document: { querySelector: () => any, getElementById: () => any, querySelectorAll: () => [], createElement: () => any }, navigator: any, URL: any, Blob: any, Image: any, setTimeout() {}, clearTimeout() {}, console };
  vm.createContext(sandbox);
  vm.runInContext(js + '\n;globalThis.__o={variants,draw};', sandbox, { filename: f });
  const { variants, draw } = sandbox.__o;
  for (const v of variants) out.push({ file: f, index: v.index, name: v.name, svg: draw(v) });
  console.log(f, variants.length);
}
fs.writeFileSync(outFile, JSON.stringify(out));
