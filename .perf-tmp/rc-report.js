const babel = require('@babel/core');
const fs = require('fs');
const files = process.argv.slice(2);
for (const f of files) {
  const events = [];
  try {
    babel.transformSync(fs.readFileSync(f, 'utf8'), {
      filename: f, babelrc: false, configFile: false,
      presets: [['babel-preset-expo', { 'react-compiler': false }]],
      plugins: [['babel-plugin-react-compiler', { logger: { logEvent: (_f, e) => events.push(e) } }]],
    });
  } catch (e) { console.log(f, 'TRANSFORM ERROR', e.message.slice(0, 120)); continue; }
  const ok = events.filter(e => e.kind === 'CompileSuccess').map(e => e.fnName);
  const bad = events.filter(e => e.kind === 'CompileError' || e.kind === 'PipelineError' || e.kind === 'CompileSkip');
  console.log(`${f}\n  compiled: ${ok.join(', ') || '-'}`);
  for (const b of bad) {
    const d = b.detail || {};
    const reason = (d.reason || d.options?.reason || d.message || b.reason || JSON.stringify(d).slice(0,140));
    const line = d.loc?.start?.line ?? d.options?.loc?.start?.line ?? b.fnLoc?.start?.line ?? '';
    console.log(`  BAILED (${b.kind}) line ${line}: ${String(reason).slice(0, 160)}`);
  }
}
