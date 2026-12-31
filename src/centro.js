// Começo da Assis Chateaubriand, no Centro: as torres gêmeas do conjunto Sulacap e Sul América fecham a avenida.
// Posições e alturas tiradas do mapa aberto e de fotos da rua; os desenhos das fachadas são simplificados.
import * as THREE from 'three';
import { sorteio, alturaChao, textura } from './base.js';

const cubo = new THREE.BoxGeometry(1, 1, 1);
export function centro(cena) {
  const R = sorteio(1941);
  // Fachada em textura: parede com holofote de baixo para cima e janelas acesas ao acaso.
  const face = (op) => {
    const { cols, pisos, parede, vidro = '#1b2230', jw = 0.5, jh = 0.5, p = 0.25, foco = 0.5, terreo = 0, aletas = false } = op, cw = 32, ch = 40, W = cols * cw, H = pisos * ch, acesa = Array.from({ length: cols * pisos }, () => R() < p ? 0.45 + R() * 0.55 : 0);
    const pinta = (luz) => textura(W, H, (c) => {
      if (luz) { const g = c.createLinearGradient(0, H, 0, 0); g.addColorStop(0, `rgba(255,214,160,${foco})`); g.addColorStop(1, `rgba(255,226,190,${foco * 0.42})`); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = g; } else c.fillStyle = parede; c.fillRect(0, 0, W, H);
      for (let j = 0; j < pisos; j++) for (let i = 0; i < cols; i++) { const a = acesa[j * cols + i], ult = j >= pisos - terreo, w = cw * (ult ? 0.7 : jw), h = ch * (ult ? 0.86 : jh), x = i * cw + (cw - w) / 2, y = j * ch + (ch - h) * 0.45; c.fillStyle = luz ? (a ? `rgb(${255 * a},${212 * a},${150 * a})` : '#04060a') : vidro; c.fillRect(x, y, w, h); if (!aletas) { c.fillStyle = luz ? 'rgba(20,14,8,.7)' : parede; c.fillRect(x + w / 2 - 1, y, 2, h); } }
      if (aletas) { c.fillStyle = luz ? 'rgba(210,214,226,.42)' : '#dfe2e4'; for (let i = 0; i <= cols; i++) c.fillRect(i * cw - 3, 0, 6, H); }
    });
    return new THREE.MeshStandardMaterial({ map: pinta(false), emissiveMap: pinta(true), emissive: '#ffffff', emissiveIntensity: op.brilho || 0.62, roughness: aletas ? 0.3 : 0.85 });
  };
  const topo = new THREE.MeshStandardMaterial({ color: '#8d8a84', roughness: 0.95 });
  // x de a até b, z de c até d; h conta do nível da pista. O corpo desce até o chão de verdade.
  const bloco = (a, b, c, d, h, op, base = 0) => { const pe = Math.min(base, alturaChao((c + d) / 2)), mod = op.mod || 3.4, piso = op.piso || 2.9, alto = h - pe, n = Math.max(1, Math.round(alto / piso)), lx = face({ ...op, cols: Math.max(1, Math.round((b - a) / mod)), pisos: n }), lz = face({ ...op, cols: Math.max(1, Math.round((d - c) / mod)), pisos: n }), m = new THREE.Mesh(cubo, [lz, lz, topo, topo, lx, lx]); m.position.set((a + b) / 2, pe + alto / 2, (c + d) / 2); m.scale.set(b - a, alto, d - c); cena.add(m); return m; };
  const caixa = (a, b, c, d, y, h, mat = topo) => { const m = new THREE.Mesh(cubo, mat); m.position.set((a + b) / 2, y + h / 2, (c + d) / 2); m.scale.set(b - a, h, d - c); cena.add(m); };
  const claro = { parede: '#ece8de', p: 0.2, foco: 0.62, jw: 0.46, jh: 0.5, terreo: 1, brilho: 1.15 };
  // Conjunto Sulacap e Sul América: duas torres iguais, alas mais baixas e a passagem no meio.
  for (const [a, b] of [[-33, -10], [18, 40]]) { bloco(a, b, 476, 500, 42, claro); caixa(a + 3, b - 3, 479, 497, 42, 2.6); caixa(a - 0.3, b + 0.3, 475.7, 500.3, 41.4, 0.7); }
  bloco(-15, -3, 465, 492, 17, claro); bloco(7, 23, 464, 488, 17, claro); bloco(-47, -33, 497, 509, 14, claro); bloco(40, 51, 497, 508, 14, claro);
  bloco(-26, 30, 558, 581, 17, { ...claro, foco: 0.3 }); // construção baixa vista pelo vão entre as torres
  // Empena clara e alta ao fundo do vão.
  bloco(-8, 14, 662, 683, 46, { parede: '#e4e0d8', p: 0.05, foco: 0.42, jw: 0.12, jh: 0.12 });
  // Vizinhos altos do mesmo quarteirão.
  bloco(34, 60, 557, 586, 81, { parede: '#e6e3da', p: 0.3, foco: 0.2, jw: 0.78, jh: 0.46 }); bloco(18, 63, 602, 653, 40, { parede: '#c9c3b6', p: 0.25, foco: 0.14 });
  bloco(-128, -68, 486, 511, 88, { parede: '#cfc6b4', p: 0.3, foco: 0.16, jw: 0.55 });
  // À direita de quem vai ao Centro: residencial de muitas janelas na esquina e, antes dele, o prédio de vidro com aletas brancas.
  bloco(-62, -30, 343, 391, 41, { parede: '#a9aaa4', p: 0.42, foco: 0.1, jw: 0.5, jh: 0.46, mod: 3 }); caixa(-54, -38, 352, 380, 41, 3.4);
  bloco(-46, -17, 289, 331, 38, { parede: '#39465a', vidro: '#1d2a3c', p: 0.16, foco: 0.05, jw: 0.92, jh: 0.8, mod: 2.6, piso: 3.4, aletas: true });
}
