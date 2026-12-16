// Render every card-art SVG to a small WebP thumbnail for the "Choose your card" picker.
// usage: node thumbs.js <appRoot> [onlyId]
const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");
const sharp = require("sharp");

const root = process.argv[2];
const only = process.argv[3];
const W = 360; // ~2x the ~162px picker tile
const outDir = path.join(root, "assets/images/card-art-thumbs");
fs.mkdirSync(outDir, { recursive: true });

function entries() {
  const out = [];
  const dir = path.join(root, "src/components/card/bankCardArts");
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".ts"))) {
    const s = fs.readFileSync(path.join(dir, f), "utf8");
    const re = /^\s*([a-z0-9_]+): "(.*)",?\s*$/gm;
    let m;
    while ((m = re.exec(s))) out.push([m[1], JSON.parse(`"${m[2]}"`)]);
  }
  const hdfc = fs.readFileSync(path.join(root, "src/components/card/hdfcCardArts.ts"), "utf8");
  const re2 = /^\s*([a-z0-9_]+): `([\s\S]*?)`,?\s*$/gm;
  let m2;
  while ((m2 = re2.exec(hdfc))) out.push([m2[1], m2[2]]);
  return out;
}

const squareClip = (x) =>
  x
    .replace(/(<clipPath\b[^>]*>\s*<rect\b[^>]*?)\s+rx="[^"]*"/g, "$1")
    .replace(/(<clipPath\b[^>]*>\s*<rect\b[^>]*?)\s+ry="[^"]*"/g, "$1");

(async () => {
  const done = [];
  for (const [id, raw] of entries()) {
    if (only && id !== only) continue;
    try {
      let xml = squareClip(raw);
      // resvg cannot decode embedded WebP: convert those to PNG first.
      for (const w of [...xml.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)]) {
        const pngBuf = await sharp(Buffer.from(w[1], "base64")).png().toBuffer();
        xml = xml.split(w[0]).join("data:image/png;base64," + pngBuf.toString("base64"));
      }
      const png = new Resvg(xml, { fitTo: { mode: "width", value: W } }).render().asPng();
      await sharp(png).webp({ quality: 82 }).toFile(path.join(outDir, `${id}.webp`));
      done.push(id);
    } catch (e) {
      console.error("FAIL", id, e.message);
    }
  }
  fs.writeFileSync(path.join(__dirname, "thumbs-done.json"), JSON.stringify(done));
  console.log("rendered", done.length);
})();
