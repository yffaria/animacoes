// Cinco músicas originais, tocadas nota a nota pelo navegador: não há arquivo de áudio nem gravação de terceiros.
// Compasso de 16 passos. Melodia: [passo, nota MIDI, duração em passos].
const SAMBA = {
  nome: 'Samba', voltas: 2, bpm: 100, balanco: 0.08,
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
// Trilha de cinema: cordas repetidas, metais graves e tambores que crescem até um final em tom maior.
const EPICA = {
  nome: 'Épica', bpm: 92, balanco: 0,
  acordes: ['50 57 62 65', '46 53 62 65', '53 57 60 65', '48 55 60 64', '50 57 62 65', '46 53 58 62', '43 55 58 62', '45 57 61 64', '46 58 62 65', '48 60 64 67', '50 57 62 65', '53 60 65 69', '46 58 62 65', '48 60 64 67', '50 57 62 66', '50 57 62 66'],
  melodia: [[], [], [], [], [[0, 69, 12], [12, 67, 4]], [[0, 65, 16]], [[0, 67, 8], [8, 70, 8]], [[0, 69, 16]], [[0, 74, 12], [12, 72, 4]], [[0, 76, 12], [12, 74, 4]], [[0, 77, 8], [8, 76, 4], [12, 74, 4]], [[0, 72, 8], [8, 77, 8]], [[0, 77, 12], [12, 79, 4]], [[0, 79, 8], [8, 76, 8]], [[0, 78, 16]], [[0, 81, 14]]],
};
// Videogame antigo: ondas quadradas, baixo saltitante e melodia rápida.
const ARCADE = {
  nome: 'Arcade', voltas: 2, bpm: 146, balanco: 0,
  acordes: ['48 60 64 67', '43 59 62 67', '45 60 64 69', '41 60 65 69', '48 60 64 67', '43 59 62 67', '41 60 65 69', '43 59 62 67', '45 60 64 69', '40 59 64 67', '41 60 65 69', '48 60 64 67', '50 62 65 69', '43 59 62 67', '48 60 64 67', '48 60 64 67'],
  melodia: [[[0, 76, 2], [2, 79, 2], [4, 84, 3], [8, 83, 2], [10, 79, 2], [12, 76, 3]], [[0, 74, 2], [2, 79, 2], [4, 83, 3], [8, 81, 2], [10, 79, 2], [12, 74, 3]], [[0, 72, 2], [2, 76, 2], [4, 81, 3], [8, 79, 2], [10, 76, 2], [12, 72, 3]], [[0, 69, 2], [2, 72, 2], [4, 77, 3], [8, 76, 2], [10, 77, 2], [12, 81, 3]],
    [[0, 79, 2], [4, 79, 2], [6, 76, 2], [8, 84, 4], [13, 83, 2]], [[0, 83, 2], [4, 83, 2], [6, 79, 2], [8, 86, 4], [13, 83, 2]], [[0, 84, 2], [2, 81, 2], [4, 77, 2], [8, 81, 2], [10, 84, 2], [12, 89, 3]], [[0, 86, 3], [4, 83, 3], [8, 79, 2], [10, 81, 2], [12, 83, 3]],
    [[0, 84, 4], [6, 81, 2], [8, 76, 4]], [[0, 83, 4], [6, 79, 2], [8, 76, 4]], [[0, 81, 2], [2, 84, 2], [4, 81, 2], [8, 77, 4]], [[0, 79, 2], [2, 84, 2], [4, 79, 2], [8, 76, 4]], [[0, 77, 2], [2, 81, 2], [4, 86, 4], [10, 84, 2], [12, 81, 3]], [[0, 83, 2], [2, 86, 2], [4, 91, 4], [10, 89, 2], [12, 86, 3]], [[0, 88, 2], [3, 88, 2], [6, 84, 2], [8, 79, 2], [10, 84, 2], [12, 88, 3]], [[0, 84, 6]]],
};
// Rock de virada: a melodia tradicional escocesa "Auld Lang Syne" (a Valsa da Despedida), em domínio público, com levada de rock dos anos 60.
const V1 = [[0, 77, 5], [6, 77, 2], [8, 77, 4], [12, 81, 4]], V2 = [[0, 79, 5], [6, 77, 2], [8, 79, 4], [12, 81, 4]], V3 = [[0, 77, 5], [6, 77, 2], [8, 81, 4], [12, 84, 4]], V4 = [[0, 86, 11], [12, 86, 4]], V5 = [[0, 84, 5], [6, 81, 2], [8, 81, 4], [12, 77, 4]], V7 = [[0, 77, 5], [6, 74, 2], [8, 74, 4], [12, 72, 4]];
const VIRADA = {
  nome: 'Virada', bpm: 152, balanco: 0, voltas: 2,
  acordes: ['53 57 60 65', '48 55 58 64', '53 57 60 65', '46 53 58 62', '53 57 60 65', '48 55 58 64', '46 53 58 62/48 55 58 64', '53 57 60 65', '53 57 60 65', '48 55 58 64', '53 57 60 65', '46 53 58 62', '53 57 60 65', '48 55 58 64', '46 53 58 62/48 55 58 64', '53 57 60 65'],
  melodia: [V1, V2, V3, V4, V5, V2, V7, [[0, 77, 11], [12, 86, 4]], V5, [[0, 79, 5], [6, 77, 2], [8, 79, 4], [12, 86, 4]], [[0, 84, 5], [6, 81, 2], [8, 81, 4], [12, 84, 4]], V4, V5, V2, V7, [[0, 77, 11], [12, 72, 4]]],
};
// Eletrônica de verão: a melodia do "Hino à Alegria", de Beethoven (1824), em domínio público, com batida de pista.
const A1 = [[0, 76, 4], [4, 76, 4], [8, 77, 4], [12, 79, 4]], A2 = [[0, 79, 4], [4, 77, 4], [8, 76, 4], [12, 74, 4]], A3 = [[0, 72, 4], [4, 72, 4], [8, 74, 4], [12, 76, 4]], A4 = [[0, 76, 6], [6, 74, 2], [8, 74, 7]], A8 = [[0, 74, 6], [6, 72, 2], [8, 72, 7]];
const ALEGRIA = {
  nome: 'Alegria', bpm: 124, balanco: 0, voltas: 2,
  acordes: ['48 60 64 67', '43 59 62 67', '45 60 64 69', '43 59 62 67', '48 60 64 67', '43 59 62 67', '45 60 64 69', '43 59 62 67/48 60 64 67', '43 59 62 67', '43 59 62 67/45 60 64 69', '43 59 62 67/40 59 64 68', '45 60 64 69/43 59 62 67', '48 60 64 67', '43 59 62 67', '45 60 64 69', '43 59 62 67/48 60 64 67'],
  melodia: [A1, A2, A3, A4, A1, A2, A3, A8, [[0, 74, 4], [4, 74, 4], [8, 76, 4], [12, 72, 4]], [[0, 74, 4], [4, 76, 2], [6, 77, 2], [8, 76, 4], [12, 72, 4]], [[0, 74, 4], [4, 76, 2], [6, 77, 2], [8, 76, 4], [12, 74, 4]], [[0, 72, 4], [4, 74, 4], [8, 67, 7]], A1, A2, A3, A8],
};
export const FAIXAS = [VIRADA, ALEGRIA, EPICA, ARCADE, SAMBA, BOSSA, FESTA];

export function criarCompositor(c, saida, eco, ruido) {
  const hz = (m) => 440 * 2 ** ((m - 69) / 12); let bus = null;
  // Uma saída de eco para cada intensidade, dividida por todas as notas: criar uma por nota pesa no celular.
  const ecos = new Map(); const manda = (no, e) => { no.connect(bus); if (!e) return; if (!ecos.has(e)) { const a = c.createGain(); a.gain.value = e; a.connect(eco); ecos.set(e, a); } no.connect(ecos.get(e)); };
  // Voz genérica: onda, filtro que fecha com o tempo e envelope.
  const nota = (m, t, d, v, { onda = 'triangle', corte = 3000, fim = corte, ataque = 0.006, solta = 0.08, seco = false, treme = 0, e = 0, desvio = 0 } = {}) => {
    const o = c.createOscillator(), f = c.createBiquadFilter(), a = c.createGain(); o.type = onda; o.frequency.value = hz(m); o.detune.value = desvio; f.type = 'lowpass'; if (fim === corte) f.frequency.value = corte; else { f.frequency.setValueAtTime(corte, t); f.frequency.exponentialRampToValueAtTime(fim, t + d); }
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
    } else if (F === VIRADA) {
      for (let p = 0; p < 16; p++) { if (p % 2 === 0) chiado('highpass', 6500, em(p), p % 4 ? 0.05 : 0.09, 0.09); if (p % 8 === 4) { chiado('bandpass', 1800, em(p), 0.15, 0.34, 0.6); bumbo(210, 150, em(p), 0.1, 0.2); for (const a of [0.008, 0.02, 0.031]) chiado('bandpass', 1250, em(p) + a, 0.06, i >= 8 ? 0.17 : 0.08, 1.4); } }
      for (const p of [0, 6, 8, 10]) bumbo(120, 50, em(p), 0.17, p % 8 ? 0.36 : 0.55);
      if (i % 4 === 3) for (const [p, f] of [[10, 190], [11, 190], [13, 150], [14, 120], [15, 100]]) bumbo(f, f * 0.6, em(p), 0.17, 0.34);
      if (i % 8 === 0) chiado('highpass', 4800, t0, 1.4, 0.16);
      [0, 0, 4, 4, 7, 7, 9, 7].forEach((q, k) => { const p = k * 2; nota(grave(p) + q, em(p), T * 1.75, 0.24, { onda: 'triangle', corte: 900, solta: 0.03 }); });
      for (const p of [2, 6, 7, 10, 14]) ac(p).slice(1).forEach((m, k) => { for (const d of [-9, 9]) nota(m + 12, em(p) + k * 0.004, T * 1.5, 0.038, { onda: 'sawtooth', corte: 3800, fim: 1500, ataque: 0.003, solta: 0.03, desvio: d, e: 0.08 }); });
      for (const [p, m, d] of F.melodia[i]) { const L = d * T * 0.93; for (const x of [-7, 7]) nota(m, em(p), L, 0.075, { onda: 'sawtooth', corte: 3000, ataque: 0.012, desvio: x, treme: d > 4 ? 16 : 0, e: 0.25 }); nota(m - 12, em(p), L, 0.06, { onda: 'square', corte: 1500, ataque: 0.012, e: 0.15 });
        if (volta % 2 || i >= 8) { const n0 = ac(p).map((x) => x % 12); let h = m - 3; while (!n0.includes(h % 12)) h--; nota(h, em(p), L, 0.065, { onda: 'sawtooth', corte: 2200, ataque: 0.02, desvio: 4, e: 0.25 }); } }
    } else if (F === ALEGRIA) {
      const pausa = i >= 8 && i < 12, cheio = !pausa, D = 16 * T;
      for (let p = 0; p < 16; p++) { if (cheio && p % 4 === 0) bumbo(155, 45, em(p), 0.3, 0.72); if (cheio && p % 4 === 2) chiado('highpass', 7800, em(p), 0.11, 0.14); if (p % 2 && cheio) chiado('highpass', 9800, em(p), 0.03, 0.04); if (p % 8 === 4 && (cheio || i < 11)) for (const [a, v] of [[0, 0.16], [0.011, 0.24]]) chiado('bandpass', 1500, em(p) + a, 0.15, v, 0.8); }
      if (i === 11) for (let p = 0; p < 16; p++) { chiado('bandpass', 1200 + p * 150, em(p), 0.07, 0.05 + p * 0.016); if (p > 7) chiado('bandpass', 2600 + p * 150, em(p + 0.5), 0.05, 0.03 + p * 0.012); } if (i === 0 || i === 12) chiado('highpass', 4000, t0, 2, 0.2);
      // Os acordes abrem depois de cada batida do bumbo, como se ele empurrasse o som.
      for (const p of [0, 4, 8, 12]) ac(p).forEach((m) => { for (const d of [-11, 0, 11]) nota(m + (pausa ? 0 : 12), em(p) + (cheio ? T * 0.55 : 0), T * (cheio ? 3.3 : 4), cheio ? 0.03 : 0.022, { onda: 'sawtooth', corte: pausa ? 700 + (i - 8) * 500 : 3600, ataque: cheio ? 0.1 : 0.03, solta: 0.05, desvio: d, e: 0.25 }); });
      if (cheio) for (const p of [2, 3, 6, 7, 10, 11, 14, 15]) nota(grave(p), em(p), T * 0.9, 0.2, { onda: 'sawtooth', corte: 700, fim: 220, solta: 0.02 }); else nota(grave(0), t0, D * 0.96, 0.14, { onda: 'sine', corte: 300, ataque: 0.04 });
      for (const [p, m, d] of F.melodia[i]) { for (const x of [-8, 8]) nota(m, em(p), d * T * (pausa ? 0.95 : 0.7), 0.085, { onda: 'sawtooth', corte: pausa ? 1800 : 4200, fim: 1600, ataque: 0.008, desvio: x, e: 0.4 }); if (cheio && volta % 2) nota(m + 12, em(p), d * T * 0.6, 0.045, { onda: 'square', corte: 5000, fim: 2000, e: 0.4 }); if (cheio && volta % 2) nota(m + 12, em(p) + 3 * T, T, 0.018, { onda: 'square', corte: 3500, e: 0.5 }); }
    } else if (F === EPICA) {
      const forca = i < 4 ? 0.35 + i * 0.08 : i < 8 ? 0.7 : 1, cheio = i >= 8, D = 16 * T;
      for (let p = 0; p < 16; p++) { const m = ac(p)[[1, 2, 3, 2][p % 4]], v = (p % 4 ? 0.045 : 0.075) * forca; for (const d of cheio ? [-6, 6] : [0]) nota(m, em(p), T * 0.85, v, { onda: 'sawtooth', corte: 700 + 1100 * forca, ataque: 0.012, desvio: d, e: 0.35 }); if (cheio && p % 2 === 0) nota(m + 12, em(p), T * 1.5, 0.03, { onda: 'sawtooth', corte: 2200, ataque: 0.01, e: 0.35 }); }
      ac(0).forEach((m, k) => { for (const d of [-8, 8]) nota(m, t0, D * 0.99, 0.022 * forca, { onda: 'sawtooth', corte: 400 + 700 * forca, ataque: 0.5, solta: 0.3, desvio: d + k, e: 0.5 }); });
      nota(grave(0), t0, D * 0.98, 0.16 * forca, { onda: 'sine', corte: 400, ataque: 0.08, solta: 0.3 }); if (i >= 4) for (const d of [-9, 0, 9]) nota(grave(0), t0, D * (cheio ? 0.7 : 0.5), 0.07 * forca, { onda: 'sawtooth', corte: cheio ? 900 : 480, fim: 140, ataque: 0.05, desvio: d, e: 0.4 }); // metais graves
      if (i >= 4) for (const p of cheio ? [0, 3, 6, 8, 11, 12, 14] : [0, 6, 8]) { bumbo(110, 42, em(p), 0.5, (p % 8 ? 0.28 : 0.55) * forca); chiado('lowpass', 420, em(p), 0.16, 0.2 * forca); }
      if (i % 8 === 7) for (let p = 8; p < 16; p++) { bumbo(130, 60, em(p), 0.25, 0.1 + (p - 8) * 0.04); chiado('highpass', 5000, em(p), 0.1, 0.01 + (p - 8) * 0.008); }
      if (i === 8 || i === 12) chiado('highpass', 4200, t0, 2.2, 0.16);
      for (const [p, m, d] of F.melodia[i]) for (const [x, o, v] of cheio ? [[-6, 0, 0.055], [6, 0, 0.055], [0, -12, 0.06]] : [[-5, 0, 0.045], [5, 0, 0.045]]) nota(m + o, em(p), d * T * 0.98, v, { onda: 'sawtooth', corte: cheio ? 2300 : 1300, ataque: 0.09, solta: 0.12, desvio: x, treme: 9, e: 0.5 });
    } else if (F === ARCADE) {
      for (let p = 0; p < 16; p++) { if (p % 4 === 0) bumbo(170, 55, em(p), 0.13, 0.32); if (p % 8 === 4) chiado('bandpass', 2600, em(p), 0.1, 0.17, 0.6); if (p % 2) chiado('highpass', 8500, em(p), 0.03, 0.05); if (p % 2 === 0) nota(grave(p) + (p % 4 ? 12 : 0), em(p), T * 1.5, 0.11, { onda: 'triangle', corte: 3000, solta: 0.02 }); nota(ac(p)[1 + (p % 3)] + 12, em(p), T * 0.8, 0.02, { onda: 'square', corte: 5000, solta: 0.01 }); }
      if (i % 4 === 3) for (const p of [13, 14, 15]) chiado('bandpass', 2000 + p * 60, em(p), 0.07, 0.12, 0.7);
      for (const [p, m, d] of F.melodia[i]) { nota(m, em(p), d * T * 0.88, 0.065, { onda: 'square', corte: 6500, solta: 0.02, treme: d > 3 ? 22 : 0, e: 0.12 }); if (volta % 2) nota(m - 12, em(p), d * T * 0.88, 0.03, { onda: 'square', corte: 4000, solta: 0.02 }); }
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
  // Escreve "quantos" compassos da faixa k a partir do compasso "de"; devolve a duração de um compasso.
  return (k, de, quantos, t0) => { bus = c.createGain(); bus.connect(saida); const F = FAIXAS[k], N = 16 * (F.voltas || 1); let t = t0; for (let i = 0; i < quantos; i++) t += tocar(F, (de + i + N) % N, t); return (t - t0) / quantos; };
}
