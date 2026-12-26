// Trilha sintetizada: cidade ao longe, grilos, passos sincronizados e um acorde que abre na subida.
import { sorteio } from './base.js';
import { DURACAO, CORTES, T_JANELA, FASES } from './roteiro.js';
import { CICLO, PASSADA } from './personagem.js';

export async function criarAudio() {
  const sr = 48000, c = new OfflineAudioContext(2, DURACAO * sr, sr), R = sorteio(12);
  const geral = c.createGain(); geral.connect(c.destination);
  geral.gain.setValueAtTime(0, 0); geral.gain.linearRampToValueAtTime(1, 1.2); geral.gain.setValueAtTime(1, DURACAO - 1.6); geral.gain.linearRampToValueAtTime(0, DURACAO);
  const ru = c.createBuffer(2, sr * 6, sr); for (let k = 0; k < 2; k++) { const d = ru.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; }
  const reverb = c.createConvolver(), ir = c.createBuffer(2, sr * 3.2, sr);
  for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.exp(-i / sr / 0.8); }
  reverb.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.5; reverb.connect(rg).connect(geral);
  const fonte = (f, q, tipo, g) => { const s = c.createBufferSource(); s.buffer = ru; s.loop = true; const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; const a = c.createGain(); a.gain.value = g; s.connect(b).connect(a).connect(geral); s.start(); return a; };
  fonte(170, 0.4, 'lowpass', 0.16);
  const vento = fonte(620, 0.5, 'bandpass', 0.008); vento.gain.setValueAtTime(0.008, CORTES.at(-1) + 1); vento.gain.linearRampToValueAtTime(0.05, 29);
  // Trem sob o viaduto: ronco grave que cresce e some, com a batida das rodas na emenda dos trilhos.
  const [a2, b2] = [CORTES[1], CORTES[2]];
  for (const [f, tipo, g] of [[110, 'lowpass', 0.55], [900, 'bandpass', 0.03]]) { const r = fonte(f, 0.5, tipo, 0).gain; r.setValueAtTime(0, a2 - 1.5); r.linearRampToValueAtTime(g, a2 + 1.2); r.setValueAtTime(g, a2 + 1.8); r.linearRampToValueAtTime(0, b2 + 2.5); }
  for (let t = a2 - 0.4; t < b2 + 1; t += 1.02) for (const d of [0, 0.17]) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = ru; b.type = 'bandpass'; b.frequency.value = 320; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.11 * Math.max(0.15, 1 - Math.abs(t - a2 - 1.4) / 4), t + d + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.14); s.connect(b).connect(g).connect(geral); g.connect(reverb); s.start(t + d, R() * 4, 0.2); }
  // Grilos
  for (let t = 0.3; t < DURACAO - 1; t += 0.55 + R() * 0.7) {
    const f = 4200 + R() * 500, pan = c.createStereoPanner(); pan.pan.value = R() * 1.6 - 0.8; pan.connect(geral);
    const vol = 0.007 * (t > 23 ? Math.max(0.15, 1 - (t - 23) / 5) : 1);
    for (let i = 0; i < 4; i++) { const o = c.createOscillator(), g = c.createGain(), a = t + i * 0.045; o.frequency.value = f; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(vol, a + 0.01); g.gain.linearRampToValueAtTime(0, a + 0.034); o.connect(g).connect(pan); o.start(a); o.stop(a + 0.04); }
  }
  // Passos: um a cada meio ciclo, na fase em que o calcanhar toca o chão.
  const ULT = CORTES.at(-1);
  for (const [a, b, d0] of FASES) for (let n = 0; n < 40; n++) {
    const f0 = d0 / PASSADA, t = a + (Math.ceil(f0 * 2) / 2 + n / 2 - f0) * CICLO; if (t >= b - 0.05) break;
    const vol = (a === 0 ? 0.16 : a === CORTES[1] ? 0.24 : a === CORTES[2] ? 0.3 : 0.18) * (a === ULT ? Math.max(0, 1 - (t - ULT) / 5.5) : 1);
    for (const [f, q, g, dur] of [[190, 1, 1.5, 0.07], [1500, 0.8, 0.35, 0.05]]) {
      const s = c.createBufferSource(), bq = c.createBiquadFilter(), gg = c.createGain(); s.buffer = ru; bq.type = 'bandpass'; bq.frequency.value = f * (0.9 + R() * 0.2); bq.Q.value = q;
      gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(vol * g, t + 0.004); gg.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05); s.connect(bq).connect(gg); gg.connect(geral); const rs = c.createGain(); rs.gain.value = 0.12; gg.connect(rs).connect(reverb); s.start(t, R() * 4, 0.2);
    }
  }
  // Acordes lentos
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const ac = [[1, 8.5, [45, 57, 60, 64, 71], 0.5], [7.5, 7, [41, 53, 60, 64, 69], 0.6], [13.5, 7.5, [48, 55, 59, 64, 67], 0.7], [20, 6.5, [41, 53, 57, 64, 72], 1], [25.5, 6, [45, 57, 60, 64, 71], 1.05], [30.2, 6.8, [48, 60, 64, 67, 74], 1.15]];
  for (const [t, dur, notas, g] of ac) for (const m of notas) for (const de of [-4, 4]) {
    const o = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = de; f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(700 + g * 500, t + dur * 0.5); f.frequency.linearRampToValueAtTime(300, t + dur);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.013 * g, t + 2); a.gain.setValueAtTime(0.013 * g, t + dur - 2); a.gain.linearRampToValueAtTime(0, t + dur); o.connect(f).connect(a); a.connect(geral); a.connect(reverb); o.start(t); o.stop(Math.min(DURACAO, t + dur));
  }
  const sino = (t, m, g) => { for (const [k, v] of [[1, 1], [2, 0.35], [3.01, 0.12]]) { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = hz(m) * k; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g * v, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + 3 / k); o.connect(a); a.connect(geral); a.connect(reverb); o.start(t); o.stop(Math.min(DURACAO, t + 3)); } };
  for (const [t, m] of [[2.2, 76], [4.1, 72], [5.9, 71], [9, 69], [10.8, 72], [13.2, 76], [16.4, 71], [18, 67], [21.5, 72], [23.4, 76], [25.6, 77], [28, 72]]) sino(t, m, 0.03);
  sino(T_JANELA, 79, 0.06); sino(T_JANELA + 0.55, 84, 0.045);
  return c.startRendering();
}
