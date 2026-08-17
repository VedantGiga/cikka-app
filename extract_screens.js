const fs = require('fs');
const html = fs.readFileSync('finalscreen.html', 'utf8');

// Find all screen IDs
const ids = [];
const regex = /id="([a-z0-9-]+)" [^>]*class="screen"/g;
let m;
while ((m = regex.exec(html)) !== null) ids.push(m[1]);
console.log('All screens:', ids.join(', '));

// Save each screen HTML
ids.forEach(id => {
  const start = html.indexOf(`id="${id}"`);
  if (start === -1) return;
  let tagStart = start;
  while (tagStart > 0 && html[tagStart] !== '<') tagStart--;
  
  let end = html.length;
  ids.forEach(other => {
    if (other === id) return;
    const oi = html.indexOf(`id="${other}"`);
    if (oi > start && oi < end) end = oi;
  });
  
  const slice = html.slice(tagStart, Math.min(tagStart + 8000, end));
  fs.writeFileSync(`screen_${id}.txt`, slice);
  console.log(`${id}: ${html.slice(tagStart, end).length} chars`);
});
