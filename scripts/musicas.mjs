// Grava as músicas de src/composicoes.js em src/musicas/*.m4a, com o trecho de repetição em lacos.json.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import esbuild from 'esbuild'; import puppeteer from 'puppeteer-core';
const raiz = path.resolve(import.meta.dirname, '..'), dir = path.join(raiz, 'src/musicas'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'musicas-')); fs.mkdirSync(dir, { recursive: true });
const js = esbuild.buildSync({ entryPoints: [path.join(raiz, 'src/composicoes.js')], bundle: true, format: 'iife', globalName: 'MU', write: false }).outputFiles[0].text;
const nav = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, protocolTimeout: 600000 });
try {
  const um = async (k) => {
    const pg = await nav.newPage(); await pg.evaluate(js + ';window.MU=MU');
    const r = await pg.evaluate(async (k) => {
      const F = MU.FAIXAS[k], sr = 44100, B = 240 / F.bpm, N = 16 * (F.voltas || 1), c = new OfflineAudioContext(1, Math.ceil(sr * ((N + 3) * B + 0.2)), sr);
      const ruido = c.createBuffer(1, sr * 4, sr), d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const eco = c.createConvolver(), ir = c.createBuffer(1, sr * 2.6, sr), e = ir.getChannelData(0); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * Math.exp(-i / sr / 0.6); eco.buffer = ir; const g = c.createGain(); g.gain.value = 0.4; eco.connect(g).connect(c.destination);
      // Dois compassos antes e um depois: o eco do fim já está no começo, e a emenda não aparece.
      MU.criarCompositor(c, c.destination, eco, ruido)(k, -2, N + 3, 0.1); const x = (await c.startRendering()).getChannelData(0);
      const de = 0.1 + 2 * B - 0.012, ate = de + N * B; let s = 0, pico = 0; for (let i = 0; i < x.length; i++) { s += x[i] ** 2; pico = Math.max(pico, Math.abs(x[i])); }
      const rms = Math.sqrt(s / x.length), v = 0.13 / rms, y = new Int16Array(x.length); let p2 = 0; for (let i = 0; i < x.length; i++) { const a = x[i] * v, z = Math.abs(a) > 0.6 ? Math.sign(a) * (0.6 + 0.36 * Math.tanh((Math.abs(a) - 0.6) / 0.36)) : a; p2 = Math.max(p2, Math.abs(z)); y[i] = z * 32767; }
      const u = new Uint8Array(y.buffer); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return { nome: F.nome, de, ate, pcm: btoa(t), info: `${(N * B).toFixed(1)} s, pico original ${pico.toFixed(2)}, ganho ${v.toFixed(2)}, pico ${p2.toFixed(2)}` };
    }, k);
    const pcm = Buffer.from(r.pcm, 'base64'), cab = Buffer.alloc(44); cab.write('RIFF', 0); cab.writeUInt32LE(36 + pcm.length, 4); cab.write('WAVEfmt ', 8); cab.writeUInt32LE(16, 16); cab.writeUInt16LE(1, 20); cab.writeUInt16LE(1, 22); cab.writeUInt32LE(44100, 24); cab.writeUInt32LE(88200, 28); cab.writeUInt16LE(2, 32); cab.writeUInt16LE(16, 34); cab.write('data', 36); cab.writeUInt32LE(pcm.length, 40);
    const arquivo = r.nome.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase(), wav = path.join(tmp, arquivo + '.wav'), m4a = path.join(dir, arquivo + '.m4a'); fs.writeFileSync(wav, Buffer.concat([cab, pcm]));
    execFileSync('/usr/bin/afconvert', ['-f', 'm4af', '-d', 'aac', '-b', '64000', wav, m4a]); await pg.close(); console.log(r.nome, r.info, (fs.statSync(m4a).size / 1024).toFixed(0) + ' KB');
    return { nome: r.nome, arquivo, de: +r.de.toFixed(5), ate: +r.ate.toFixed(5) };
  };
  const lacos = []; for (let k = 0; k < 7; k++) lacos.push(await um(k)); fs.writeFileSync(path.join(dir, 'lacos.json'), JSON.stringify(lacos, null, 1) + '\n');
} finally { await nav.close(); fs.rmSync(tmp, { recursive: true }); }
