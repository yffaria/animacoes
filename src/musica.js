// Três músicas originais, tocadas nota a nota pelo navegador: não há arquivo de áudio nem gravação de terceiros.
// Compasso de 16 passos. Melodia: [passo, nota MIDI, duração em passos].
const SAMBA = {
  nome: 'Samba', bpm: 100, balanco: 0.08,
  acordes: ['55 59 62 66', '52 56 59 62', '57 60 64 67', '50 54 57 60', '55 59 62 66', '55 59 62 65', '48 52 55 59/48 51 55 57', '55 59 62 64/50 54 57 60', '52 55 59 62', '57 61 64 67', '57 60 64 67', '50 54 57 60', '59 62 66 69', '52 56 59 62', '57 60 64 67/50 54 57 60', '55 59 62 64'],
  melodia: [[[0, 74, 2], [3, 71, 2], [6, 74, 2], [8, 76, 2], [11, 74, 3]], [[0, 71, 2], [3, 68, 2], [6, 71, 2], [8, 74, 2], [11, 71, 3]], [[0, 72, 2], [3, 69, 2], [6, 72, 2], [8, 76, 2], [11, 72, 3]], [[0, 74, 2], [3, 72, 2], [6, 69, 2], [8, 66, 5]],
    [[0, 67, 2], [3, 71, 2], [6, 74, 2], [8, 79, 3], [12, 78, 2]], [[0, 77, 3], [4, 74, 2], [7, 71, 2], [10, 74, 4]], [[0, 76, 3], [4, 72, 2], [6, 76, 2], [8, 75, 3], [12, 72, 3]], [[0, 74, 3], [4, 71, 2], [6, 69, 2], [8, 66, 5]],
    [[0, 79, 4], [6, 78, 2], [8, 76, 4], [14, 74, 2]], [[0, 76, 2], [3, 73, 2], [6, 76, 2], [9, 79, 5]], [[0, 79, 2], [3, 76, 2], [6, 72, 2], [8, 76, 6]], [[0, 78, 2], [3, 74, 2], [6, 72, 2], [8, 69, 6]],
    [[0, 74, 4], [6, 71, 2], [8, 74, 4], [14, 78, 2]], [[0, 76, 2], [3, 74, 2], [6, 71, 2], [8, 68, 6]], [[0, 69, 2], [2, 72, 2], [4, 76, 3], [8, 74, 2], [10, 72, 2], [12, 69, 3]], [[0, 71, 3], [4, 69, 2], [6, 67, 8]]],
};
const BOSSA = {
  nome: 'Bossa', bpm: 76, balanco: 0.1,
  acordes: ['50 57 60 65', '43 53 59 64', '48 55 59 64', '45 55 60 64', '53 57 60 64', '53 56 60 62', '52 55 59 62', '45 55 61 64', '53 57 60 64', '46 56 62 65', '52 55 59 62', '45 55 60 64', '50 57 60 65', '43 53 59 65', '48 55 57 64', '45 55 61 64'],
  melodia: [[[2, 77, 3], [6, 76, 2], [8, 74, 6]], [[2, 71, 2], [4, 74, 2], [6, 77, 2], [8, 76, 6]], [[2, 79, 3], [6, 76, 2], [8, 74, 2], [10, 71, 5]], [[4, 72, 3], [8, 76, 6]], [[2, 81, 3], [6, 79, 2], [8, 76, 6]], [[2, 80, 3], [6, 77, 2], [8, 74, 6]], [[2, 79, 3], [6, 74, 2], [8, 71, 6]], [[4, 73, 3], [8, 76, 3], [12, 73, 3]],
    [[0, 84, 6], [8, 81, 5]], [[0, 80, 6], [8, 77, 5]], [[0, 79, 6], [8, 74, 6]], [[2, 76, 2], [4, 72, 2], [6, 76, 7]], [[0, 77, 4], [6, 74, 2], [8, 69, 6]], [[2, 71, 2], [4, 74, 2], [6, 77, 2], [8, 81, 5]], [[0, 79, 11]], [[8, 73, 2], [10, 76, 5]]],
};
const AM = [[0, 76, 2], [3, 76, 2], [6, 79, 2], [8, 81, 3], [12, 79, 2]], FA = [[0, 77, 2], [3, 72, 2], [6, 77, 2], [8, 81, 3], [12, 77, 2]], DO = [[0, 79, 2], [3, 76, 2], [6, 79, 2], [8, 84, 3], [12, 83, 2]], SOL = [[0, 79, 2], [3, 74, 2], [6, 79, 2], [8, 83, 4], [14, 81, 2]];
const FESTA = {
  nome: 'Festa', bpm: 120, balanco: 0,
  acordes: Array.from({ length: 16 }, (_, i) => ['57 60 64 69', '53 57 60 69', '55 60 64 67', '55 59 62 67'][i % 4]),
  melodia: [[], [], [], [], AM, FA, DO, SOL, AM, FA, DO, [[0, 83, 3], [4, 79, 3], [8, 74, 6]], [[0, 76, 8]], [[0, 77, 8]], [[0, 79, 8]], [[0, 74, 4], [8, 79, 2], [10, 81, 2], [12, 83, 3]]],
};
export const FAIXAS = [SAMBA, BOSSA, FESTA];

export function criarMusica(c, saida, eco, ruido) {
  const hz = (m) => 440 * 2 ** ((m - 69) / 12), geral = c.createGain(); geral.connect(saida); let atual = -1, bus = null, compasso = 0, quando = 0, ambiente = null;
  const manda = (no, e) => { no.connect(bus); if (e) { const a = c.createGain(); a.gain.value = e; no.connect(a).connect(eco); ligados.push(a); } }; let ligados = [];
  // Voz genérica: onda, filtro que fecha com o tempo e envelope.
  const nota = (m, t, d, v, { onda = 'triangle', corte = 3000, fim = corte, ataque = 0.006, solta = 0.08, seco = false, treme = 0, e = 0, desvio = 0 } = {}) => {
    const o = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(); o.type = onda; o.frequency.value = hz(m); o.detune.value = desvio; f.type = 'lowpass'; f.frequency.setValueAtTime(corte, t); f.frequency.exponentialRampToValueAtTime(fim, t + d);
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(v, t + ataque); if (seco) a.gain.exponentialRampToValueAtTime(0.0001, t + d); else { a.gain.setValueAtTime(v, t + Math.max(ataque, d - solta)); a.gain.linearRampToValueAtTime(0.0001, t + d + 0.02); }
    if (treme) { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = 5.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(treme, t + Math.min(d, 0.45)); l.connect(g).connect(o.detune); l.start(t); l.stop(t + d + 0.05); }
    o.connect(f).connect(a); manda(a, e); o.start(t); o.stop(t + d + 0.05);
  };
  const chiado = (tipo, f, t, d, v, q = 1) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = ruido; b.type = tipo; b.frequency.value = f; b.Q.value = q; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(a); manda(a); s.start(t, Math.random() * 3, d + 0.02); };
  const bumbo = (f0, f1, t, d, v) => { const o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.09); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a); manda(a); o.start(t); o.stop(t + d + 0.02); };
  // Escreve um compasso inteiro a partir do tempo t0.
  const tocar = (F, n, t0) => {
    const T = 60 / F.bpm / 4, i = n % 16, em = (p) => t0 + (p + (p % 2 ? F.balanco * 2 : 0)) * T, partes = F.acordes[i].split('/').map((s) => s.split(' ').map(Number)), ac = (p) => partes[p >= 8 && partes[1] ? 1 : 0], grave = (p) => { let b = ac(p)[0]; while (b > 47) b -= 12; return b; }, volta = Math.floor(n / 16);
    if (F === SAMBA) {
      for (let p = 0; p < 16; p++) { chiado('highpass', 7000, em(p), 0.045, p % 4 === 2 ? 0.1 : p % 4 === 0 ? 0.06 : 0.035); if ('x.x..x.x.x.xx.x.'[p] === 'x') chiado('bandpass', 1900, em(p), 0.05, 0.24, 2.5); }
      for (const p of [0, 8]) bumbo(98, 66, em(p), 0.26, 0.24); for (const p of [4, 12]) bumbo(84, 52, em(p), 0.42, 0.48); if (i % 4 === 3) bumbo(98, 60, em(14), 0.22, 0.3);
      for (const p of [0, 3, 6, 8, 11, 14]) ac(p).forEach((m, k) => nota(m + 12, em(p) + k * 0.007, 0.2, 0.05, { onda: 'sawtooth', corte: 3600, fim: 700, seco: true, e: 0.12 }));
      for (const [p, q] of [[0, 0], [4, 7], [8, 0], [12, 7], [15, 0]]) nota(grave(p) + q, em(p), T * 2.6, 0.2, { corte: 700 });
      for (const [p, m, d] of F.melodia[i]) if (volta % 2 && i < 8) nota(m, em(p), 0.32, 0.13, { onda: 'triangle', corte: 5000, fim: 1400, seco: true, e: 0.3 }); else nota(m, em(p), d * T * 0.94, 0.12, { corte: 2600, ataque: 0.03, treme: 14, e: 0.35 });
    } else if (F === BOSSA) {
      for (let p = 0; p < 16; p += 2) chiado('highpass', 8200, em(p), 0.05, p % 4 ? 0.035 : 0.055); for (const p of [0, 3, 6, 10, 12]) chiado('bandpass', 2300, em(p), 0.035, 0.13, 5);
      for (const p of [0, 6, 8, 14]) bumbo(80, 48, em(p), 0.2, p % 8 ? 0.16 : 0.26);
      for (const p of [0, 3, 6, 10, 13]) ac(p).slice(1).forEach((m, k) => { nota(m, em(p) + k * 0.012, 0.6, 0.075, { onda: 'triangle', corte: 2200, fim: 500, seco: true, e: 0.25 }); });
      for (const [p, q, d] of [[0, 0, 5], [6, 7, 2], [8, 7, 5], [14, 0, 2]]) nota(grave(p) + (q && grave(p) > 43 ? q - 12 : q), em(p), T * d, 0.2, { onda: 'sine', corte: 900 });
      for (const [p, m, d] of F.melodia[i]) { nota(m, em(p), d * T * 0.96, 0.1, { onda: 'sine', corte: 4000, ataque: 0.04, treme: 16, e: 0.5 }); nota(m, em(p), d * T * 0.96, 0.022, { onda: 'sawtooth', corte: 1500, ataque: 0.05, treme: 16, e: 0.4 }); }
    } else {
      const quebra = i >= 12, entra = i < 4;
      for (let p = 0; p < 16; p++) { if (p % 4 === 0 && !quebra) bumbo(150, 46, em(p), 0.3, 0.6); if (p % 4 === 2) chiado('highpass', 7600, em(p), 0.09, 0.11); else if (!entra) chiado('highpass', 9500, em(p), 0.03, 0.035); if (p % 8 === 4 && !entra) for (const [a, v] of [[0, 0.16], [0.012, 0.2]]) chiado('bandpass', 1500, em(p) + a, 0.13, v, 0.9); }
      if (i === 15) for (let p = 0; p < 16; p++) chiado('bandpass', 1300 + p * 120, em(p), 0.07, 0.03 + p * 0.011);
      for (let p = 0; p < 16; p++) { const m = ac(p)[[0, 2, 1, 3, 2, 1, 3, 2][p % 8]] + 12; nota(m, em(p), 0.17, 0.05, { onda: 'square', corte: entra || quebra ? 1100 + (i % 4) * 450 : 2400, fim: 500, seco: true, e: 0.3 }); }
      for (const p of quebra ? [0] : [2, 6, 10, 14]) nota(grave(p), em(p), quebra ? T * 15 : T * 1.7, 0.14, { onda: 'sawtooth', corte: quebra ? 260 : 620, fim: 220 });
      for (const p of [0, 4, 8, 12]) ac(p).forEach((m) => { for (const d of [-7, 7]) nota(m, em(p) + T * 0.7, T * 3.1, 0.026, { onda: 'sawtooth', corte: 1500, ataque: 0.07, solta: 0.05, desvio: d, e: 0.2 }); });
      for (const [p, m, d] of F.melodia[i]) for (const x of [-6, 6]) nota(m, em(p), d * T * 0.95, 0.085, { onda: 'sawtooth', corte: 3400, fim: 1500, ataque: 0.012, desvio: x, e: 0.4 });
    }
    return 16 * T;
  };
  const M = {
    get atual() { return atual; },
    escolher(k) { // a faixa anterior some aos poucos com tudo o que já estava marcado para tocar
      if (bus) { const b = bus, l = ligados; for (const a of l) a.gain.setTargetAtTime(0, c.currentTime, 0.08); b.gain.setTargetAtTime(0, c.currentTime, 0.12); setTimeout(() => { b.disconnect(); for (const a of l) a.disconnect(); }, 2500); }
      atual = k; bus = null; ligados = []; if (k < 0) return; bus = c.createGain(); bus.gain.value = 0.85; bus.connect(geral); compasso = 0; quando = c.currentTime + 0.12;
    },
    agendar(ate) { if (atual < 0) return; if (quando < c.currentTime - 0.05) quando = c.currentTime + 0.1; if (ligados.length > 900) ligados = ligados.slice(-500); while (quando < ate) quando += tocar(FAIXAS[atual], compasso++, quando); },
    volume(k) { if (k !== ambiente) { ambiente = k; geral.gain.setTargetAtTime(k, c.currentTime, 0.5); } },
  };
  return M;
}
