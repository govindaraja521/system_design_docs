// Usage: node topng.js <path-to-puppeteer-module>  -> converts ../*.svg to ../*.png (2x)
const fs = require('fs'), path = require('path');
const puppeteer = require(process.argv[2]);
(async () => {
  const dir = path.join(__dirname, '..');
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  for (const f of fs.readdirSync(dir).filter(x => x.endsWith('.svg'))) {
    const svg = fs.readFileSync(path.join(dir, f), 'utf8');
    const m = svg.match(/width="(\d+)" height="(\d+)"/);
    const p = await b.newPage();
    await p.setViewport({ width: +m[1], height: +m[2], deviceScaleFactor: 1.5 });
    await p.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    await p.screenshot({ path: path.join(dir, f.replace('.svg', '.png')) });
    await p.close();
    console.log('png', f);
  }
  await b.close();
})();
