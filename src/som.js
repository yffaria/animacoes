// Som ao vivo: cidade ao longe, grilos, passos, trem e sinos, tudo sintetizado.
import { criarMusica, FAIXAS } from './musica.js';
export function criarSom() {
  const N = FAIXAS.length, lista = [...FAIXAS.map((_, i) => i), -1]; let minha = null; const ordem = () => (minha ? [N, ...lista] : lista), nossa = () => (faixa === N ? minha : faixa);
  let c, geral, ruido, ronco, vento, rodas, reverb, ligado = false, relogio, roda = null, compasso = 0, musica = null, calada = false, baixo = false, faixa = 0; // faixa: índice em FAIXAS; N é o arquivo da pessoa; -1 é sem música
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  function montar() {
    c = new (window.AudioContext || window.webkitAudioContext)(); const sr = c.sampleRate;
    const lim = c.createDynamicsCompressor(); geral = c.createGain(); geral.gain.value = 0; geral.connect(lim).connect(c.destination);
    ruido = c.createBuffer(1, sr * 4, sr); { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    reverb = c.createConvolver(); const ir = c.createBuffer(2, sr * 2.6, sr); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / sr / 0.6); } reverb.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.4; reverb.connect(rg).connect(geral);
    const fonte = (f, q, tipo, v) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = ruido; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = q; a.gain.value = v; s.connect(b).connect(a).connect(geral); s.start(); return a.gain; };
    fonte(170, 0.4, 'lowpass', 0.5); ronco = fonte(110, 0.5, 'lowpass', 0); vento = fonte(620, 0.5, 'bandpass', 0.02); rodas = fonte(1250, 0.8, 'bandpass', 0);
    musica = criarMusica(c, geral); musica.escolher(nossa());
    let prox = 0; const notas = [[45, 57, 60, 64], [41, 53, 60, 64], [48, 55, 59, 64], [43, 55, 59, 62]]; let n = 0;
    relogio = setInterval(() => {
      if (!ligado || c.state !== 'running') return; const t = c.currentTime;
      if (Math.random() < 0.5) { const f = 4200 + Math.random() * 500; for (let i = 0; i < 4; i++) tom(f, t + 0.05 + i * 0.045, 0.012, 0.03, 'sine'); }
      if (faixa < 0 && !calada && t > prox) { prox = t + 7.5; for (const m of notas[n++ % 4]) for (const d of [-4, 4]) { const o = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; f.type = 'lowpass'; f.frequency.value = 520; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.022, t + 3); a.gain.linearRampToValueAtTime(0, t + 9); o.connect(f).connect(a); a.connect(geral); a.connect(reverb); o.start(t); o.stop(t + 9.1); } }
    }, 700);
  }
  const tom = (f, t, v, dur, tipo, eco) => { const o = c.createOscillator(), a = c.createGain(); o.type = tipo; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a); a.connect(geral); if (eco) a.connect(reverb); o.start(t); o.stop(t + dur + 0.05); };
  const por = (v) => geral.gain.setTargetAtTime(v * (baixo ? 0.12 : 1), c.currentTime, 0.3), vivo = () => ligado && c?.state === 'running';
  return {
    ligar() { if (!c) montar(); c.resume(); if (!ligado) { ligado = true; } por(0.8); },
    alternar() { if (!c) montar(); c.resume(); ligado = !ligado; por(ligado ? 0.8 : 0); return ligado; },
    passo(v) { if (!vivo()) return; const t = c.currentTime; for (const [f, g, d] of [[190, 0.75, 0.09], [1500, 0.17, 0.07], [3800, 0.05, 0.1]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = ruido; b.type = 'bandpass'; b.frequency.value = f * (0.9 + Math.random() * 0.2); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g * (v > 2 ? 0.75 : 0.5), t + 0.004); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(a); a.connect(geral); a.connect(reverb); s.start(t, Math.random() * 3, 0.2); } },
    trem(d) { if (vivo()) ronco.setTargetAtTime(1.3 / (1 + (d / 28) ** 2), c.currentTime, 0.2); },
    skate(d) { if (vivo()) rodas.setTargetAtTime(d > 40 ? 0 : 0.22 / (1 + (d / 5) ** 2), c.currentTime, 0.12); },
    altura(k) { if (vivo()) vento.setTargetAtTime(0.02 + k * 0.12, c.currentTime, 0.4); },
    queda() { if (!vivo()) return; const t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = ruido; b.type = 'bandpass'; b.Q.value = 0.7; b.frequency.setValueAtTime(300, t); b.frequency.exponentialRampToValueAtTime(1500, t + 0.9); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(0.4, t + 0.7); a.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); s.connect(b).connect(a).connect(geral); s.start(t, 0, 1.2); },
    estouro(d) { if (!vivo()) return; const t = c.currentTime, v = 0.5 / (1 + d / 170); for (const [tipo, f, dur, g] of [['lowpass', 150, 0.9, 1], ['bandpass', 900, 0.25, 0.25], ['highpass', 3800, 1.1, 0.045]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(), i = t + (tipo === 'highpass' ? 0.35 : 0); s.buffer = ruido; b.type = tipo; b.frequency.value = f; a.gain.setValueAtTime(0.0001, i); a.gain.linearRampToValueAtTime(v * g, i + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, i + dur); s.connect(b).connect(a); a.connect(geral); a.connect(reverb); s.start(i, Math.random() * 2.5, dur + 0.1); } },
    latinha() { if (!vivo()) return; const t = c.currentTime; for (const [f, d, v, i] of [[3200, 0.03, 0.4, 0], [5200, 0.55, 0.12, 0.05]]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = ruido; b.type = 'highpass'; b.frequency.value = f; a.gain.setValueAtTime(v, t + i); a.gain.exponentialRampToValueAtTime(0.0001, t + i + d); s.connect(b).connect(a).connect(geral); s.start(t + i, Math.random() * 3, d + 0.02); } },
    gole() { if (!vivo()) return; const t = c.currentTime; for (let i = 0; i < 3; i++) { const o = c.createOscillator(), a = c.createGain(), q = t + 1 + i * 0.42; o.frequency.setValueAtTime(190, q); o.frequency.exponentialRampToValueAtTime(320, q + 0.09); a.gain.setValueAtTime(0.0001, q); a.gain.linearRampToValueAtTime(0.07, q + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, q + 0.12); o.connect(a).connect(geral); o.start(q); o.stop(q + 0.14); } },
    coracao() { if (!vivo()) return; const t = c.currentTime; tom(hz(81), t, 0.05, 0.25, 'sine', true); tom(hz(88), t + 0.09, 0.05, 0.4, 'sine', true); },
    brinde() { if (!vivo()) return; const t = c.currentTime; for (const [f, d] of [[2100, 0], [3150, 0.01], [4730, 0.02]]) tom(f, t + d, 0.06, 0.9, 'sine', true); },
    // Batucada ao longe: surdo, tamborim e chocalho em ciclo de dois compassos.
    batuque(k) {
      if (!vivo()) return; if (faixa >= 0 || baixo) k = 0; if (!roda) { roda = c.createGain(); roda.gain.value = 0; roda.connect(geral); } roda.gain.setTargetAtTime(k, c.currentTime, 0.4); if (k < 0.01) { compasso = 0; return; }
      const T = 60 / 104 / 4, t0 = c.currentTime; if (compasso < t0) compasso = t0 + 0.08; if (compasso > t0 + 0.6) return; const bate = (f, t, v, dur, tipo) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = ruido; b.type = tipo; b.frequency.value = f; b.Q.value = 1.2; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(a).connect(roda); s.start(t, Math.random() * 3, dur + 0.02); };
      for (let i = 0; i < 16; i++) { const t = compasso + i * T; bate(6500, t, i % 4 === 2 ? 0.16 : 0.07, 0.05, 'highpass'); if ('x.x.xx.x.x.xx.x.'[i] === 'x') bate(1700, t, 0.5, 0.06, 'bandpass'); if (i % 8 === 4 || i % 8 === 0) { const o = c.createOscillator(), a = c.createGain(), v = i % 8 === 4 ? 0.7 : 0.4; o.frequency.setValueAtTime(i % 8 === 4 ? 92 : 110, t); o.frequency.exponentialRampToValueAtTime(56, t + 0.2); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(a).connect(roda); o.start(t); o.stop(t + 0.36); } } compasso += 16 * T;
    },
    // Passa para a próxima música; depois da última, fica sem música.
    trocarMusica() { calada = false; { const l = ordem(); faixa = l[(l.indexOf(faixa) + 1) % l.length]; } if (musica) musica.escolher(nossa()); return faixa; },
    get musica() { return faixa < 0 ? 'desligada' : faixa === N ? 'a minha' : FAIXAS[faixa].nome; },
    // Põe o arquivo da pessoa no começo da lista. Devolve false se o navegador não souber tocar.
    async minhaMusica(arquivo) { calada = false; const antes = faixa; minha = arquivo; faixa = N; if (!musica) return true; const ok = await musica.escolher(arquivo); if (!ok) { minha = null; faixa = antes === N ? 0 : antes; musica.escolher(faixa); } return ok; },
    // A música do computador entra no lugar da de fundo, que só volta se a pessoa ligar de novo.
    calarMusica() { if (calada) return; calada = true; faixa = -1; if (musica) musica.escolher(-1); },
    // Enquanto a do computador toca, a cidade e os fogos ficam baixinhos.
    abafar(on) { if (on === baixo) return; baixo = on; if (c) por(ligado ? 0.8 : 0); },
    volumeMusica(k) { if (musica) musica.volume(k); },
    clique() { if (vivo()) tom(1900, c.currentTime, 0.05, 0.03, 'square'); },
    elevador(d) { if (!vivo()) return; const t = c.currentTime, o = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(38, t); o.frequency.linearRampToValueAtTime(62, t + 1.6); o.frequency.setValueAtTime(62, t + d - 1.2); o.frequency.linearRampToValueAtTime(36, t + d); f.type = 'lowpass'; f.frequency.value = 180; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.16, t + 1); a.gain.setValueAtTime(0.16, t + d - 0.8); a.gain.linearRampToValueAtTime(0, t + d + 0.1); o.connect(f).connect(a).connect(geral); o.start(t); o.stop(t + d + 0.2); },
    sinos() { if (!vivo()) return; const t = c.currentTime; [[0, 72], [0.4, 76], [0.8, 79], [1.4, 84]].forEach(([d, m]) => { tom(hz(m), t + d, 0.09, 2.6, 'sine', true); tom(hz(m) * 2, t + d, 0.03, 1.4, 'sine', true); }); },
  };
}
