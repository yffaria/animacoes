// Uso: npm run render | npm run quadros -- 2 9.5 14 | npm run ver
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import esbuild from 'esbuild'; import puppeteer from 'puppeteer-core';
const raiz = path.resolve(import.meta.dirname, '..'), saida = path.join(raiz, 'saida'), args = process.argv.slice(2);
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const { outputFiles } = await esbuild.build({ entryPoints: [path.join(raiz, 'src/main.js')], bundle: true, format: 'esm', write: false, minify: false });
const srv = http.createServer((q, r) => {
  if (q.url.startsWith('/salvar')) { const f = fs.createWriteStream(path.join(saida, `monjolo-v3${q.url.slice(7)}.mp4`)); q.pipe(f); f.on('finish', () => r.end('ok')); return; }
  if (q.url === '/app.js') { r.setHeader('content-type', 'text/javascript'); return r.end(outputFiles[0].contents); }
  r.setHeader('content-type', 'text/html'); r.end(fs.readFileSync(path.join(raiz, 'src/index.html')));
}).listen(args[0] === '--ver' ? 4173 : 0, '127.0.0.1');
await new Promise((k) => srv.once('listening', k)); const url = `http://127.0.0.1:${srv.address().port}/`;
if (args[0] === '--ver') console.log(`Abra ${url}#ver no Chrome (Ctrl+C encerra)`);
else {
  const nav = await puppeteer.launch({ executablePath: chrome, headless: true, protocolTimeout: 3.6e6, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    const pg = await nav.newPage(); let erro = false;
    pg.on('console', (m) => console.log(m.text())); pg.on('pageerror', (e) => { erro = true; console.error('ERRO', e.message); });
    await pg.goto(url); await pg.waitForFunction('window.pronto', { timeout: 60000 });
    const t0 = Date.now();
    if (args[0] === '--quadros') {
      fs.mkdirSync(path.join(saida, 'quadros'), { recursive: true });
      for (const t of args.slice(1).map(Number)) {
        const b = await pg.evaluate((s) => { window.desenhar(s); return document.getElementById('tela').toDataURL('image/jpeg', 0.9); }, t);
        fs.writeFileSync(path.join(saida, 'quadros', `t${t}.jpg`), Buffer.from(b.split(',')[1], 'base64')); console.log(t, Date.now() - t0, 'ms');
      }
    } else console.log(await pg.evaluate(() => window.exportar()), ((Date.now() - t0) / 1000).toFixed(0) + 's');
    if (erro) process.exitCode = 1;
  } finally { await nav.close(); srv.close(); }
}
