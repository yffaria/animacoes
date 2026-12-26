// Abre o MP4 pronto no Chrome, mede duração e som e salva quadros do arquivo final.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import puppeteer from 'puppeteer-core';
const raiz = path.resolve(import.meta.dirname, '..'), mp4 = fs.readFileSync(path.join(raiz, 'saida', process.argv[5] || 'monjolo-v3.mp4'));
const srv = http.createServer((q, r) => { if (q.url === '/v.mp4') { r.setHeader('content-type', 'video/mp4'); r.end(mp4); } else { r.setHeader('content-type', 'text/html'); r.end('<video muted></video>'); } }).listen(0, '127.0.0.1');
await new Promise((k) => srv.once('listening', k));
const nav = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const pg = await nav.newPage(); await pg.goto(`http://127.0.0.1:${srv.address().port}/`);
const r = await pg.evaluate(async (inicio, passo) => {
  const b = await (await fetch('/v.mp4')).blob(), v = document.querySelector('video'); v.src = URL.createObjectURL(b); await new Promise((k) => (v.onloadeddata = k));
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1200; const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) { v.currentTime = inicio + i * passo; await new Promise((k) => (v.onseeked = k)); x.drawImage(v, (i % 4) * 400, Math.floor(i / 4) * 300, 400, 225); x.fillStyle = '#fff'; x.fillText(v.currentTime.toFixed(2), (i % 4) * 400 + 5, Math.floor(i / 4) * 300 + 240); }
  const a = await new AudioContext().decodeAudioData(await b.arrayBuffer()), d = a.getChannelData(0), n = a.sampleRate, rms = [];
  for (let s = 0; s < a.duration - 1; s += 3) { let q = 0; for (let i = s * n; i < (s + 3) * n && i < d.length; i++) q += d[i] ** 2; rms.push(+Math.sqrt(q / (3 * n)).toFixed(3)); }
  return { dur: v.duration, w: v.videoWidth, h: v.videoHeight, som: a.duration, rms, img: c.toDataURL('image/jpeg', 0.9) };
}, Number(process.argv[2] ?? 0.5), Number(process.argv[3] ?? 2.33));
fs.writeFileSync(path.join(raiz, 'saida/quadros', process.argv[4] || 'folha.jpg'), Buffer.from(r.img.split(',')[1], 'base64')); delete r.img; console.log(r);
await nav.close(); srv.close();
