// Vizinhança real do Monjolo, da esquina da Sapucaí até a Avenida Francisco Sales. Só a versão interativa usa.
// Plantas medidas na foto de satélite e fachadas do Street View de dez/2022. Cores à noite, alturas e fundos de lote são aproximados.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sorteio, mix, alturaRua, fosco, copias, textura, GASTO, MOLHADO, luzesExtras } from './base.js';

// Área em que a cidade sorteada não põe casa, árvore nem rua.
export const VIZ = (x, z) => z < -36 && z > -276 && ((x < -6 && x > -128) || (x > 6 && x < 120));
// Trechos da avenida onde desembocam ruas: sem carro parado nem árvore.
export const BOCA = (l, z) => (z < -245 && z > -274) || (l < 0 && ((z < -119 && z > -134) || (z < -177 && z > -194))) || (l > 0 && z < -164 && z > -174);
const cor = (c, k = 1) => new THREE.Color(c).multiplyScalar(k), QUENTE = [1, 0.68, 0.36], RUA = [1, 0.78, 0.52], y0 = alturaRua;

export function vizinhos(cena, halos, k) {
  const R = sorteio(525), cx = [], jan = [], cil = [], tel = [], duas = [], bola = [], extras = [];
  const poe = (...m) => m.forEach((o) => { if (o.computeBoundingSphere) { o.computeBoundingSphere(); o.frustumCulled = true; } cena.add(o); });
  const luz = (x, y, z, f, c) => luzesExtras.push({ x, y, z, f, c });
  // Fachada: x corre para a direita de quem olha de frente, y é a altura e z é o avanço na direção de quem olha.
  const frente = (ox, oz, g, base) => {
    const c = Math.cos(g), s = Math.sin(g), P = (x, y, z) => [ox + x * c + z * s, base + y, oz - x * s + z * c], r = [0, g, 0];
    const f = {
      P, g, cx: (w, h, d, x, y, z, t) => cx.push({ p: P(x, y + h / 2, z - d / 2), s: [w, h, d], r, c: cor(t) }),
      vidro: (w, h, x, y, z, a = 0) => jan.push({ p: P(x, y + h / 2, z), s: [w, h, 1], r, c: a ? cor(R() < 0.8 ? '#ffd9a0' : '#cfe0ff', a) : cor('#ffffff', 0.012) }),
      janela: (w, h, x, y, z, a, mold, folga = 0.14) => { if (mold) cx.push({ p: P(x, y + h / 2, z + 0.02), s: [w + folga * 2, h + folga * 2, 0.1], r, c: cor(mold) }); f.vidro(w, h, x, y, z + (mold ? 0.08 : 0.02), a); },
      col: (raio, h, x, y, z, t) => cil.push({ p: P(x, y + h / 2, z), s: [raio, h, raio], c: cor(t) }),
      telhado: (w, h, d, x, y, z, t = '#855544') => tel.push({ p: P(x, y + h / 2, z - d / 2), s: [w * 0.7071, h, d * 0.7071], r, c: cor(t) }),
      cumeeira: (w, h, d, x, y, z, t = '#94492f') => duas.push({ p: P(x, y, z - d / 2), s: [w, h, d], r, c: cor(t) }),
      placa: (txt, w, h, x, y, z, fundo, letra, brilho = 0) => { const t = textura(Math.round(96 * (w / h)), 96, (q, W, H) => { q.fillStyle = fundo; q.fillRect(0, 0, W, H); q.fillStyle = letra; q.font = '700 62px "Avenir Next", Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, W / 2, H / 2 + 4, W * 0.92); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), brilho ? new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color().setScalar(brilho) }) : fosco('#ffffff', 0.6, { map: t })); m.position.set(...P(x, y, z)); m.rotation.y = g; poe(m); },
      luz: (x, y, z, w, c = QUENTE) => { const p = P(x, y, z); luz(...p, w, c); }, globo: (x, y, z, w = 8) => { const p = P(x, y, z); bola.push({ p, s: [0.14, 0.14, 0.14] }); halos.push({ p, c: QUENTE, t: 1.4, f: 0.26 }); if (w) luz(...p, w, QUENTE); },
    };
    return f;
  };
  const esq = (z, x = -17, lado = -1) => frente(x, z, (-lado * Math.PI) / 2, y0(z) + 0.85); // de frente para a avenida
  const aceso = (p) => (R() < p ? 0.55 + R() * 0.7 : 0);
  // Prédio de planta livre: percorre as faces e distribui janelas em cada uma.
  const edificio = (poli, op) => {
    const { h, pe = 3, terreo = 3.6, t, passo = 3, jw = 1.4, jh = 1.35, p = 0.2, faces, mold, laje, topo = true, base = Math.min(...poli.map((q) => y0(q[1]))) } = op;
    const mx = poli.reduce((a, q) => a + q[0], 0) / poli.length, mz = poli.reduce((a, q) => a + q[1], 0) / poli.length;
    const s = new THREE.Shape(poli.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ExtrudeGeometry(s, { depth: h + 3, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, base - 3, 0);
    const cs = cor(t), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) cs.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); extras.push(g);
    const fs = poli.map((A, i) => { const B = poli[(i + 1) % poli.length], ex = (A[0] + B[0]) / 2, ez = (A[1] + B[1]) / 2, L = Math.hypot(B[0] - A[0], B[1] - A[1]); let nx = (B[1] - A[1]) / L, nz = -(B[0] - A[0]) / L; if (nx * (ex - mx) + nz * (ez - mz) < 0) { nx = -nx; nz = -nz; } const f = frente(ex, ez, Math.atan2(nx, nz), base); f.L = L; return f; });
    fs.forEach((f, i) => {
      if (faces && !faces.includes(i)) return; const nj = Math.max(1, Math.floor((f.L - 1) / passo));
      for (let y = terreo; y + jh + 0.6 < h; y += pe) { for (let j = 0; j < nj; j++) f.janela(jw, jh, (j - (nj - 1) / 2) * (f.L / nj), y + 0.95, 0, aceso(p), mold, 0.09); if (laje) f.cx(f.L, 0.14, 0.2, 0, y - 0.1, 0.1, laje); }
      f.cx(f.L + 0.3, 0.45, 0.35, 0, h - 0.1, 0.16, op.beira || t);
    });
    if (topo) cx.push({ p: [mx, base + h + 1.4, mz], s: [5, 2.8, 4], r: [0, fs[0].g, 0], c: cor(t, 0.9) });
    return fs;
  };
  const ret = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  // ---- Chão: gramados na frente dos lotes, ruas que chegam à avenida e a praça.
  const grama = fosco('#46572f', 1, { map: k.ruido(8, 175, 90, 60) }), cimento = fosco('#99958b', 0.85, { map: k.ruido(22, 185, 50, 80) }, MOLHADO(0.3, 0.5, false));
  const piso = (poli, dy, mat) => { const g = new THREE.ShapeGeometry(new THREE.Shape(poli.map(([x, z]) => new THREE.Vector2(x, -z)))); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setY(i, y0(p.getZ(i)) + dy); uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); } g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; poe(m); };
  const via = (pts, larg, dy, mat) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, w = larg / 2, e = i ? w * 0.45 : 0; piso([[a[0] - ux * e - uz * w, a[1] - uz * e + ux * w], [b[0] - uz * w, b[1] + ux * w], [b[0] + uz * w, b[1] - ux * w], [a[0] - ux * e + uz * w, a[1] - uz * e - ux * w]], dy + i * 0.002, mat); } };
  const asf = fosco('#3b3c41', 0.6, {}, MOLHADO(0.5, 0.45, false)), pas = fosco('#8c8780', 0.8, { map: k.ruido(3, 190, 40, 80) }, MOLHADO(0.4, 0.55, false)), tinta = fosco('#d9d6cc', 0.6);
  const tab = [[-6.5, -126.5], [-15, -131], [-34, -127], [-66, -96], [-100, -62]], uru = [[-6.5, -183.5], [-18.5, -176.5], [-56, -213], [-94, -250]];
  poe(k.rampa(-17, -9.55, -37, -120.5, 0.95, 0.2, grama), k.rampa(9.55, 15, -39.5, -84, 0.2, 0.95, grama), k.rampa(9.55, 15.2, -146, -164, 0.2, 0.7, grama), k.rampa(9.55, 17, -175, -245, 0.2, 0.9, grama), k.rampa(-14, -9.55, -196, -245, 0.7, 0.2, grama));
  piso([[-9.55, -134], [-34, -132], [-37, -136], [-19.5, -151.5], [-17.5, -172], [-9.55, -177]], 0.16, cimento); piso([[-11, -137], [-24, -137.5], [-18, -146], [-11.5, -146]], 0.23, grama); piso([[-11, -151], [-15.5, -151], [-15, -168], [-11, -170]], 0.23, grama);
  via(tab, 11, 0.05, pas); via(tab, 7, 0.19, asf); via(uru, 11, 0.05, pas); via(uru, 7, 0.19, asf);
  for (const l of [-1, 1]) for (const [a, b] of [[-248, -258.5], [-261.5, -272]]) poe(k.faixa(l < 0 ? -210 : 6.6, l < 0 ? -6.6 : 240, a, b, 0.2, asf, 3));
  for (let i = 0; i < 7; i++) { poe(k.faixa(-11 - i * 0.02, -8, -123.6 - i * 0.95, -124.1 - i * 0.95, 0.215, tinta, 0.5)); poe(k.faixa(-5 + i * 1.55, -4.2 + i * 1.55, -168, -171.5, 0.04, tinta, 1)); }
  const entrada = (x0, x1, za, zb, h0, h1) => poe(k.rampa(x0, x1, za, zb, h0, h1, cimento));
  entrada(-19, -9.5, -52, -62, 0.98, 0.21); entrada(-19, -9.5, -82, -86, 0.98, 0.21); entrada(-19, -9.5, -92.5, -97, 0.98, 0.21); entrada(-22, -9.5, -103, -107.5, 0.98, 0.21);
  entrada(9.5, 16, -51.5, -57.5, 0.21, 0.98); entrada(9.5, 16, -45, -48.5, 0.21, 0.98); entrada(9.5, 16, -164, -174.5, 0.19, 0.75); entrada(9.5, 18, -220, -224, 0.21, 0.93);

  // ==== Lado esquerdo de quem sobe
  { // Lote vazio com muro manchado, colado ao Chagas Dória.
    const f = esq(-43, -15.8); f.cx(12.6, 2.9, 0.25, 0, -0.6, 0, '#8a8478'); for (let i = -2; i <= 2; i++) f.cx(0.35, 3, 0.35, i * 3, -0.6, 0.06, '#7b7568'); f.cx(3.4, 2.5, 0.1, 4.4, -0.3, 0.06, '#8d8f8c');
  }
  { // Prédio de concreto vazio, à venda: térreo de vidro recuado e volume de réguas verticais em cima.
    const f = esq(-64.5, -19); f.cx(26, 5, 17, 0, -1.5, -2, '#2b2c2d'); for (let i = -4; i <= 4; i++) f.col(0.2, 3.6, i * 3.1, -0.4, -0.6, '#77756e'); for (let i = 0; i < 9; i++) f.janela(2.5, 2.5, -11.2 + i * 2.8, 0.3, -2, i === 4 ? 0.35 : 0, '#1c1d1e', 0.06);
    f.cx(27, 0.35, 20, 0, 3.2, 0.5, '#8d8a82'); f.cx(27, 3.9, 19.5, 0, 3.55, 0, '#77746d'); for (let x = -13.3; x <= 13.4; x += 0.76) f.cx(0.14, 3.9, 0.34, x, 3.55, 0.32, '#8f8c84');
    f.cx(12.5, 3, 15, -6.5, 7.45, 0.9, '#6d6a64'); for (let x = -12.6; x <= -0.3; x += 0.62) f.cx(0.36, 2.9, 0.1, x, 7.5, 1 + 0.05 * (Math.round(x * 3) % 2), '#827f77'); f.cx(9, 2.4, 9, 8, 7.45, -5, '#7d7a73');
    f.placa('VENDE-SE', 3.4, 0.8, -1.2, 2.75, 0.75, '#e9e6df', '#b3201d'); f.placa('ALUGA-SE', 2.6, 0.7, 2.6, 2.75, 0.75, '#e9e6df', '#b3201d'); f.luz(0, 2.6, 2, 9, RUA);
    for (let x = 1.2; x < 13.4; x += 0.2) f.cx(0.03, 1.9, 0.03, x, -0.1, 3, '#222427'); f.cx(12.4, 0.06, 0.06, 7.2, 1.75, 3, '#222427');
  }
  { // Sobrado eclético de pedra, de 1920 e poucos: três janelas altas, sacada e frontão curvo.
    const f = esq(-84.3, -18.2), P = '#aaa79f', C = '#c4c0b6', M = '#5b3323'; f.cx(11.4, 9.2, 20, 0, -1.2, 0, P);
    for (let y = 0.4; y < 7.4; y += 0.55) f.cx(11.46, 0.05, 0.06, 0, y, 0.03, '#8b8880'); for (const x of [-5.55, -1.95, 1.95, 5.55]) f.cx(0.55, 8, 0.25, x, 0, 0.14, C);
    f.cx(11.9, 0.28, 0.5, 0, 3.75, 0.32, C); f.cx(12.1, 0.4, 0.7, 0, 7.75, 0.45, C); f.cx(11.5, 0.9, 0.35, 0, 8.1, 0.1, P); f.cx(11.8, 0.18, 0.5, 0, 9, 0.2, C);
    cil.push({ p: f.P(0, 9, -0.02), s: [1.75, 0.36, 1.75], r: [Math.PI / 2, 0, f.g], c: cor(C) }); for (const x of [-5.6, -2.6, 2.6, 5.6]) { f.cx(0.45, 0.7, 0.45, x, 9.1, 0.15, C); bola.escura ??= []; bola.escura.push({ p: f.P(x, 9.95, -0.07), s: [0.22, 0.26, 0.22], c: cor(C) }); }
    for (const x of [-3.75, 0, 3.75]) { f.cx(1.7, 3.1, 0.12, x, 4.25, 0.08, C); f.cx(1.2, 2.55, 0.12, x, 4.4, 0.12, M); f.cx(0.05, 2.5, 0.03, x, 4.42, 0.15, '#2e1810'); for (let y = 4.55; y < 6.8; y += 0.17) f.cx(1.1, 0.04, 0.03, x, y, 0.15, '#7a4630'); cil.push({ p: f.P(x, 7.0, 0.1), s: [0.85, 0.2, 0.42], r: [Math.PI / 2, 0, f.g], c: cor(C) }); }
    for (const x of [-3.75, 3.75]) { f.janela(1.15, 1.35, x, 0.9, 0.05, x > 0 ? 0.7 : 0, M, 0.1); f.janela(1.15, 0.55, x, 2.75, 0.05, x > 0 ? 0.7 : 0, C, 0.12); }
    f.cx(1.35, 2.7, 0.14, 0, 0.1, 0.12, M); f.cx(2.6, 0.22, 1.1, 0, 3.85, 1.1, C); for (let x = -1.2; x <= 1.21; x += 0.2) f.col(0.045, 0.8, x, 4.05, 1.0, C); f.cx(2.6, 0.1, 0.16, 0, 4.85, 1.08, C); f.cx(2.3, 0.5, 1.2, 0, 2.95, 1.2, '#1c1d22');
    f.globo(-1.4, 2.6, 0.5, 12); f.globo(1.4, 2.6, 0.5, 0);
  }
  { // Casa térrea amarela com varanda.
    const f = esq(-95, -21), A = '#bda673', B = '#d9d3c2'; f.cx(9.4, 5, 13, 0, -1, 0, A); f.telhado(10.4, 1.7, 14, 0, 4, 0.5, '#6f6a62'); f.cx(9.8, 0.3, 0.5, 0, 3.75, 0.25, B); f.cx(9.5, 0.7, 0.14, 0, -0.3, 0.1, '#a3874f');
    for (const x of [-3.2, -1.3, 2.2]) f.janela(1.2, 1.5, x, 1.1, 0.02, x > 0 ? 0.8 : 0, B); f.cx(3.4, 0.2, 2.4, -2.2, 3.4, 2.4, B); for (const x of [-3.7, -0.7]) f.cx(0.3, 3.4, 0.3, x, 0, 2.3, B); for (let x = -3.4; x < -0.8; x += 0.24) f.col(0.05, 0.7, x, 0, 2.15, B); f.globo(-2.2, 3.1, 1.4, 9);
  }
  { // Sobrado azul-claro de telha vermelha com o arco da entrada.
    const f = esq(-104, -23), A = '#94a2ae', B = '#ccd1d3'; f.cx(9.2, 7.6, 11, 0, -1, 0, A); f.telhado(10.6, 2, 12.4, 0, 6.6, 0.7); f.cx(9.6, 0.16, 0.6, 0, 6.5, 0.4, '#6e4a38'); f.cx(9.3, 0.14, 0.1, 0, 3.5, 0.08, B);
    f.cx(2.5, 1.7, 0.12, 2, 0, 0.09, '#1d2024'); cil.push({ p: f.P(2, 1.7, 0.03), s: [1.25, 0.12, 1.25], r: [Math.PI / 2, 0, f.g], c: cor('#1d2024') }); f.cx(4.2, 2.1, 1.4, -2.3, 4.0, 1.4, A); for (const x of [-3.4, -1.3]) f.janela(1.1, 1.2, x, 4.5, 1.42, x < -2 ? 0.8 : 0, '#6f9a8c'); f.janela(1.3, 1.2, 2.2, 4.5, 0.02, 0.6, '#6f9a8c'); f.janela(1.5, 1.2, -2.4, 1.1, 0.02, 0, '#6f9a8c');
    f.cx(10, 1.5, 0.22, -0.4, -0.5, 5.2, '#868d92'); f.globo(2, 2.6, 0.7, 10);
  }
  edificio(ret(-52, -36, -101, -85), { h: 17, t: '#b7a88c', laje: '#c9bda4', jw: 1.7, beira: '#a3947a' }).forEach((f, i) => { if (i === 1) for (let y = 3.6; y < 15; y += 3) { f.cx(6, 1, 1.3, 0, y, 1.3, '#c4b698'); } }); // bege, com sacadas, atrás das casas
  { // Casarão de tijolo aparente em ruínas, na esquina da Rua Tabaiares.
    const f = esq(-114.3, -17), T = '#6e463a', D = '#4f3129', B = '#a08a78'; f.cx(10.6, 6.4, 13, 0, -1.1, 0, T); f.telhado(9.6, 1.5, 12, 0, 5, -0.5, '#61443a'); f.cx(10.9, 0.35, 0.4, 0, 4.6, 0.2, D); f.cx(10.8, 0.18, 0.3, 0, 5.3, 0.12, B); f.cx(10.8, 0.8, 0.12, 0, -0.5, 0.1, D);
    for (const x of [-0.4, 1.7, 3.8]) { f.cx(1.5, 3.2, 0.12, x, 0.8, 0.07, B); f.janela(1.0, 2.6, x, 1.05, 0.12, 0); f.cx(1.0, 0.08, 0.06, x, 2.8, 0.17, D); } f.cx(2.7, 2.9, 0.12, -3.5, -0.3, 0.08, '#4d2c22');
    const g = frente(-23.5, -119.6, Math.PI, y0(-119) + 0.4); for (const x of [-4, -1.4, 1.2, 3.8]) { g.cx(1.4, 3, 0.1, x, 1.0, 0.05, B); g.janela(0.95, 2.4, x, 1.25, 0.1, 0); }
  }
  { // Prédio branco de oito andares na ponta da quadra, com bar no térreo virado para a praça.
    const fs = edificio([[-37, -137], [-19, -152], [-17.6, -165], [-23, -170.5], [-52, -143]], { h: 27, t: '#c8c5bc', terreo: 4.2, passo: 2.9, jw: 1.5, jh: 1.5, p: 0.26, laje: '#d5d2ca', beira: '#8d8a84' });
    fs.forEach((f, i) => { if (i > 2) return; f.cx(f.L + 0.4, 0.3, 1.8, 0, 3.7, 1.7, '#b8b5ac'); const n = Math.floor(f.L / 3.6); for (let j = 0; j < n; j++) { const x = (j - (n - 1) / 2) * 3.6, a = i === 0 && j >= n - 3; f.janela(2.8, 2.6, x, 0.7, 0.05, a ? 1.3 : i === 1 && j === 1 ? 0.7 : 0, a ? '#5a1814' : '#55534e', 0.12); if (a) f.luz(x, 2.7, 2.2, 13); } });
    const b = fs[0]; b.placa('BAR', 2.4, 0.7, b.L / 2 - 5.4, 3.95, 1.75, '#1c1310', '#ffcf7a', 0.9); for (let i = 0; i < 6; i++) { const x = b.L / 2 - 1.6 - i * 1.6; b.col(0.4, 0.05, x, 1.05, 3.4, '#b3261f'); b.col(0.04, 0.8, x, 0.3, 3.4, '#8d8a84'); for (const d of [-0.62, 0.62]) { b.cx(0.42, 0.05, 0.42, x + d, 0.75, 3.6, '#b3261f'); b.cx(0.05, 0.45, 0.42, x + d * 1.3, 0.8, 3.6, '#b3261f'); b.cx(0.36, 0.45, 0.36, x + d, 0.3, 3.58, '#8d1d18'); } }
  }
  { // Lâmina modernista de vidro verde, com montantes brancos, na esquina da Francisco Sales.
    const x0 = -27.5, x1 = -14.4, za = -201, zb = -242, base = y0(-205) + 0.5, B = '#cdd0ca', h = 37;
    const v = fosco('#2c5a4c', 0.2, {}, `{ float a=Pw.z/1.29,b=(Pw.y-${(base + 9.6).toFixed(2)})/3.05; vec2 f=abs(fract(vec2(a,b))-.5); float m=max(smoothstep(.44,.47,f.x),smoothstep(.46,.48,f.y)); float pt=step(fract(b),.36); vec3 c=mix(vec3(.05,.085,.08),vec3(.10,.27,.20),pt); c=mix(c,c*1.7,step(.8,rh(floor(vec2(a,b)))));
      diffuseColor.rgb=mix(c,vec3(.50,.53,.50),m*step(.5,abs(nPw.x))); float s=rh(vec2(floor(a/3.),floor(b)*3.+1.)); totalEmissiveRadiance+=step(.5,abs(nPw.x))*(1.-m)*(1.-pt)*step(.80,s)*mix(vec3(1.,.74,.42),vec3(.72,.9,.95),step(.9,s))*(.16+.5*fract(s*57.)); totalEmissiveRadiance+=vec3(.012,.026,.022)*pt*(1.-m); }`);
    const L = za - zb, mz = (za + zb) / 2; poe(k.caixa(x1 - x0 - 1, h - 9, L - 1, v, (x0 + x1) / 2, base + 9 + (h - 9) / 2, mz));
    const f = frente(x1, mz, Math.PI / 2, base); f.cx(L, 0.9, 13.1, 0, 8.2, 0, B); f.cx(L, 1.2, 13.1, 0, h, 0, B); for (const s of [-1, 1]) f.cx(0.5, h - 8, 13.1, s * (L / 2 - 0.25), 8.6, 0, '#d3d4ce'); for (let i = 0; i <= 8; i++) f.cx(0.34, h, 0.55, (i - 4) * ((L - 0.5) / 8), 0, 0.2, B);
    f.cx(26, 9, 12, -7, -1.5, -0.8, '#8f918c'); for (let i = 0; i < 5; i++) { const x = -17.6 + i * 5.15; f.cx(4.7, 0.5, 0.2, x, 4.3, -0.65, B); for (let j = 0; j < 3; j++) f.janela(1.3, 2.4, x + (j - 1) * 1.5, 5.2, -0.78, aceso(0.3), '#d3d4ce', 0.07); f.janela(4.1, 2.5, x, 1.0, -0.78, i > 0 && i < 3 ? 1.1 : 0, '#5a5d5c', 0.08); }
    f.cx(24, 0.28, 3, -8, 3.85, 2.2, B); f.placa('', 3, 0.8, -8.2, 4.55, 0, '#3d2a63', '#fff'); f.luz(-8, 3.2, 2.4, 16, [1, 0.9, 0.78]); // pilotis com a parede lilás do lado da Francisco Sales
    f.cx(15, 7.5, 6, 13, 0.6, -5, '#77709a'); for (let i = 0; i < 3; i++) f.janela(1.5, 0.9, 8.6 + i * 2.6, 5.6, -4.98, 0.35, '#d3d4ce', 0.06); f.luz(13, 6.6, -2, 15, [0.95, 0.9, 1]);
    f.cx(14, 0.6, 1.4, 13, -0.3, 2.2, '#2f3d24'); f.cx(9, 0.6, 0.12, 4, -0.2, 3.6, '#7d3a2c');
    const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fosco('#c9bfa8', 0.95)); o.rotation.x = -Math.PI / 2; o.scale.set(34, 36, 1); o.position.set(-45, y0(-222) + 0.4, -222); poe(o);
  }

  // ==== Lado direito
  { // Sobrado cinza de telhado colonial, com varanda de madeira escura.
    const f = esq(-44, 16.5, 1), A = '#8f897c', M = '#3a241c'; f.cx(9.6, 7.6, 14, 0, -1.2, 0, A); f.telhado(11, 2.1, 15.4, 0, 6.4, 0.7, '#8a4a32'); f.cx(10.4, 0.18, 0.7, 0, 6.25, 0.6, M); f.cx(4.4, 0.25, 2.2, -2.8, 3.2, 1.9, A); f.cx(4.4, 0.9, 0.1, -2.8, 3.45, 1.85, M); for (const x of [-4.9, -2.8, -0.7]) f.cx(0.18, 2.9, 0.18, x, 3.4, 1.85, M); f.cx(4.8, 0.2, 2.4, -2.8, 6.2, 2.1, M);
    f.janela(1.5, 2.2, -2.8, 3.6, 0.03, 0.9, M); for (const x of [1.4, 3.6]) { f.janela(1.2, 1.2, x, 4.3, 0.03, 0, M); f.janela(1.2, 1.3, x, 1.2, 0.03, x < 2 ? 0.5 : 0, M); } f.cx(1.1, 2.4, 0.1, -2.6, 0, 0.06, '#1d1512'); f.cx(9.4, 1.6, 0.25, 0.2, -0.7, 3.2, '#5e5a52'); f.globo(-1.4, 2.7, 0.5, 9);
  }
  { // Casa amarela recuada, com muro de colunas e portão branco.
    const f = esq(-55.3, 15.2, 1), A = '#bfa566', B = '#dcd8cb'; f.cx(11.4, 6, 12, 0, -1.2, -9, A); f.cumeeira(12, 2, 13, 0, 4.8, -8.5, '#8d8a80'); for (const x of [-3.4, -0.2, 3]) f.janela(1.5, 1.5, x, 1.7, -8.98, x < -1 ? 0.8 : 0, B); f.cx(3.4, 0.14, 0.3, 0, 5.2, -8.8, B);
    for (const x of [-5.2, -2.9, 1.9, 5.1]) { f.cx(0.55, 3.2, 0.55, x, -0.6, 0.2, A); f.cx(0.75, 0.18, 0.75, x, 2.6, 0.3, B); } f.cx(2, 2.6, 0.22, -4.1, -0.6, 0, A); f.cx(3, 2.6, 0.22, 3.5, -0.6, 0, A); for (let x = -2.5; x < 1.6; x += 0.17) f.cx(0.05, 2.1 + 0.35 * Math.cos((x + 0.45) * 0.75), 0.05, x, 0, 0, B); for (const y of [0.15, 1.7]) f.cx(4.4, 0.08, 0.08, -0.5, y, 0, B); f.globo(-2.9, 3.05, -0.05, 9); f.globo(1.9, 3.05, -0.05, 0);
  }
  edificio(ret(66, 100, -78, -56), { h: 37, t: '#8d9198', passo: 3.4, laje: '#a3a7ab', p: 0.24, base: y0(-60) }); // torre cinza atrás dos painéis laranja
  { // Prédio comercial do número 499, logo depois do Monjolo: caixa de placas claras sobre vidro escuro.
    const base = y0(-150) + 0.7, f = frente(15.2, -157, -Math.PI / 2, base), B = '#c3c8c9'; f.cx(16, 4.6, 22, 0, -1, -1.4, '#191d20'); for (let i = 0; i < 6; i++) f.janela(2.4, 2.7, -6.6 + i * 2.65, 0.5, -1.38, i % 4 === 1 ? 0.8 : 0.25, '#2c3134', 0.06);
    f.cx(16.4, 8.6, 23, 0, 3.6, 0, B); for (let y = 4.8; y < 12; y += 1.22) f.cx(16.44, 0.04, 0.04, 0, y, 0.025, '#929899'); for (let x = -6.2; x < 8; x += 2.05) f.cx(0.04, 8.6, 0.04, x, 3.6, 0.025, '#929899'); f.cx(15, 1.6, 0.1, 1, 12.2, -2, '#4e6468'); f.cx(0.5, 13.4, 0.8, 8.1, -0.6, 0.3, '#7d8285');
    f.cx(1.8, 3, 1.8, 9.2, -0.4, 0.4, '#a7adae'); f.cx(0.9, 1.2, 0.1, 9.2, 2.7, 0.5, '#b3201d');
    f.cx(10.2, 12.6, 20, -13.2, -1, -3.2, '#2a3236'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) f.janela(2.0, 2.5, -16.4 + i * 2.15, 0.35 + j * 3.6, -3.18, j ? aceso(0.55) : 1.1, '#5d686c', 0.07); f.cx(10.4, 0.3, 4.4, -13.2, 3.2, 0.6, B); f.placa('499', 1.3, 0.6, -13, 3.62, 0.5, '#c3c8c9', '#2a3236');
    f.cx(1.6, 10, 0.2, -18.9, -0.4, -3, '#8f2d22'); for (let i = 0; i < 26; i++) f.cx(0.2 + R() * 0.5, 0.25 + R() * 0.6, 0.06, -18.9 + (R() - 0.5) * 1.1, 0.4 + R() * 8.4, -2.95, ['#d8a08e', '#5e1812', '#c46a52'][i % 3]); f.luz(-13, 3, 1.2, 26, [1, 0.92, 0.8]); f.luz(0, 3, 0.6, 12, [0.9, 0.95, 1]);
    edificio(ret(38, 74, -178, -149.5), { h: 13.5, t: '#b9b8b0', passo: 3.4, jw: 2.2, base: y0(-160), topo: false }); edificio(ret(74.5, 101, -178, -149.5), { h: 15.5, t: '#c2c1ba', passo: 3.2, jw: 2, base: y0(-160) }); for (let i = 0; i < 9; i++) cx.push({ p: [42 + i * 6.6, y0(-160) + 14.6 + (i > 4 ? 2 : 0), -160 - (i % 3) * 5], s: [3.2, 1.6, 2.6], c: cor('#a5a8a8') });
  }
  { // Lotes seguintes: praça arborizada, casas de telha, prédio baixo de janelas verticais.
    const m = esq(-190, 17.5, 1); m.cx(20, 2.2, 0.25, 0, -0.8, 0, '#8d8576'); const f = esq(-206.5, 18.5, 1); f.cx(11, 8.6, 17, 0, -1, 0, '#b3ab98'); f.cx(11.4, 0.5, 0.6, 0, 7.4, 0.3, '#c4bca9'); for (let x = -4.8; x < 5; x += 1.2) { f.janela(0.62, 2.9, x, 3.9, 0.03, R() < 0.2 ? 0.6 : 0, '#8a8272', 0.05); } f.cx(10.6, 2.2, 0.1, 0, 0.2, 0.05, '#6d5a48');
    const g = esq(-219.3, 18, 1), A = '#9d927e'; g.cx(11, 13.6, 13, 0, -1, 0, A); for (let y = 3.6; y < 11; y += 3.1) { g.cx(5, 1, 1.2, -2.4, y, 1.2, '#b0a58f'); g.janela(3.6, 1.6, -2.4, y + 0.9, 0.03, aceso(0.5), '#5a5346', 0.06); for (const x of [2, 4]) g.janela(1.2, 1.4, x, y + 0.9, 0.03, aceso(0.4), '#6d6456', 0.08); } g.cx(4, 2.5, 0.1, 2.6, -0.1, 0.05, '#23211e'); g.cx(3.6, 2.4, 0.1, -2.6, 0, 0.05, '#6e6a62'); g.cx(11.3, 0.25, 1.4, 0, 2.9, 1.3, '#b0a58f'); g.globo(0.2, 2.6, 0.7, 10);
  }
  { // Torre residencial em lâmina: a empena cega, com uma faixa no meio, fica de frente para a avenida.
    const base = y0(-232) + 0.7, fs = edificio(ret(19, 69, -241, -227.5), { h: 47, t: '#bcb7a8', passo: 3.1, terreo: 6.5, p: 0.24, laje: '#cbc6b8', faces: [0, 2], base, beira: '#a9a497' }), e = fs.find((q) => Math.abs(q.L - 13.5) < 0.1 && q.P(0, 0, 0)[0] < 30);
    e.cx(1.7, 46, 0.16, 0, 1, 0.1, '#9a8f7c'); e.cx(1, 46.6, 0.3, 6.3, 0, 0.2, '#cbc6b8'); e.cx(1, 46.6, 0.3, -6.3, 0, 0.2, '#cbc6b8'); for (const x of [-4.2, 4.2]) { e.cx(2.6, 3.2, 0.1, x, 0, 0.05, '#2a2622'); cil.push({ p: e.P(x, 3.2, 0), s: [1.3, 0.1, 1.3], r: [Math.PI / 2, 0, e.g], c: cor('#2a2622') }); }
    e.cx(13, 1.1, 1.2, 0, -0.6, 6.6, '#33452a'); e.cx(6, 2.4, 0.2, -1.5, -0.4, 2.6, '#8f8a80'); e.luz(0, 3.4, 3.4, 12, RUA);
  }

  // ==== Miolo das quadras, visto por cima e entre os prédios: posição e cor do telhado pelo satélite, fachada genérica.
  const fundo = [], telhas = ['#96664e', '#7f5543', '#a07860', '#6f5043'], par = ['#c4b79c', '#b5ab9a', '#cfc6b2', '#a79c8c', '#bfa988'], T45 = Math.PI / 4;
  const casa = (x, z, w, d, h, g = 0, tl = 1) => { const y = y0(z), c = cor(par[Math.floor(R() * 5)]); fundo.push({ p: [x, y + h / 2 - 0.6, z], s: [w, h + 1, d], r: [0, g, 0], c }); if (tl) tel.push({ p: [x, y + h + 0.75, z], s: [w * 0.76, 1.7, d * 0.76], r: [0, g, 0], c: cor(telhas[Math.floor(R() * 4)], 0.9 + R() * 0.2) }); else cx.push({ p: [x, y + h + 0.05, z], s: [w + 0.3, 0.3, d + 0.3], r: [0, g, 0], c: cor('#a9a8a2') }, { p: [x + 1, y + h + 0.9, z], s: [w * 0.25, 1.6, d * 0.25], r: [0, g, 0], c: cor('#8f8d87') }); };
  for (const q of [[-50, -50, 24, 22, 8, 0], [-52, -72, 16, 12, 7, 0], [-34, -100, 9, 8, 6, 0], [-40, -112, 14, 9, 6, 0], [-86, -106, 12, 11, 7, T45], [-76, -114, 15, 13, 7, T45], [-64, -126, 11, 20, 6, T45], [-55, -134, 9, 18, 6, T45], [-104, -112, 13, 12, 9, T45, 0], [-68, -144, 16, 12, 7, T45], [-62, -165, 26, 12, 9, T45, 0], [-46, -172, 12, 11, 7, T45], [-66, -186, 30, 16, 11, T45, 0], [-78, -203, 26, 13, 9, T45, 0], [-86, -219, 14, 13, 8, T45], [-98, -228, 14, 16, 22, T45, 0], [-104, -188, 16, 62, 11, T45], [-122, -170, 16, 40, 11, T45],
    [40, -44, 11, 10, 6, 0], [36, -56, 13, 9, 5, 0], [54, -46, 11, 16, 9, 0, 0], [80, -43, 10, 14, 7, 0], [96, -44, 13, 13, 8, 0, 0], [52, -66, 14, 16, 7, 0, 0], [108, -88, 14, 20, 7, 0], [106, -104, 13, 10, 6, 0, 0], [105, -116, 12, 9, 6, 0], [107, -128, 11, 9, 9, 0, 0], [36, -190, 13, 15, 6, 0], [51, -189, 16, 11, 6, 0], [71, -189, 14, 15, 7, 0], [54, -211, 13, 18, 7, 0, 0], [86, -211, 24, 14, 7, 0], [83, -233, 9, 20, 10, 0, 0], [98, -232, 12, 20, 9, 0, 0]]) casa(...q);
  edificio([[-113, -126], [-90, -149], [-79, -138], [-102, -115]], { h: 40, t: '#a9a496', passo: 2.4, jw: 1.1, laje: '#8d897d', p: 0.18, base: y0(-130) }); // torre de escritórios perto da Sapucaí
  fundo.push({ p: [40, y0(-287) + 17, -287], s: [21, 36, 26], c: cor('#b7b0a2') }, { p: [66, y0(-290) + 20, -290], s: [15, 42, 18], c: cor('#8a5548') });

  // Postes de concreto e fiação dos dois lados, como nas fotos, e luz nas ruas laterais.
  const poc = [], tr = [], fios = []; const fio = (a, b, q) => fios.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => new THREE.Vector3(mix(a[0], b[0], t), mix(a[1], b[1], t) - 4 * t * (1 - t) * q, mix(a[2], b[2], t)))), 8, 0.018, 3));
  let ant = null; for (let z = -38; z > -246; z -= 29) { const x = -9.35, y = y0(z); poc.push({ p: [x, y + 4.6, z], s: [0.15, 9.4, 0.15] }); tr.push({ p: [x, y + 8.8, z], s: [1.9, 0.12, 0.1] }); if (ant) { for (const d of [-0.8, 0, 0.8]) fio([x + d, ant[0] + 8.9, ant[1]], [x + d, y + 8.9, z], 0.7); for (const h of [6.5, 6.85, 7.1]) fio([x, ant[0] + h, ant[1]], [x, y + h, z], 0.85); } k.obstaculo({ x, z, r: 0.2 }); ant = [y, z]; }
  for (const [x, z] of [[-24, -124], [-46, -108], [-70, -84], [-29, -181], [-52, -203], [-76, -227], [-40, -245.5], [-90, -245.5], [36, -245.5], [86, -245.5]]) { const y = y0(z); poc.push({ p: [x, y + 4, z], s: [0.12, 8, 0.12] }); bola.push({ p: [x, y + 7.9, z], s: [0.3, 0.1, 0.3] }); halos.push({ p: [x, y + 7.7, z], c: RUA, t: 2.2, f: 0.4 }); luz(x, y + 7.6, z, 46, RUA); }
  const est = [], cores = ['#8f2622', '#a9adb0', '#d8d8d4', '#2b2e33', '#33507a']; for (const [a, b] of [[tab[1], tab[2]], [tab[2], tab[3]], [tab[3], tab[4]], [uru[1], uru[2]], [uru[2], uru[3]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); for (let d = 5; d < L - 4; d += 5.6) if (R() < 0.75) { const x = mix(a[0], b[0], d / L) + Math.cos(g) * 2.4, z = mix(a[1], b[1], d / L) - Math.sin(g) * 2.4; est.push({ p: [x, y0(z) + 0.2, z], r: [0, g, 0], c: cor(cores[Math.floor(R() * 5)]) }); } }
  const pc = k.pecasCarro(), lata = fosco('#ffffff', 0.35, { metalness: 0.15 }); poe(copias(pc.corpo, lata, est), copias(pc.teto, lata, est), copias(pc.cabine, fosco('#0b0d12', 0.12), est.map(({ p, r }) => ({ p, r }))));

  // ---- Tudo que é igual vai junto para a placa de vídeo.
  const cubo = new THREE.BoxGeometry(1, 1, 1), parede = fosco('#ffffff', 0.9, {}, GASTO(0.55)), telha = fosco('#ffffff', 0.95, {}, `{ float u=abs(nPw.x)>abs(nPw.z)?Pw.z:Pw.x; float d=smoothstep(70.,25.,length(vViewPosition)); diffuseColor.rgb*=(.75+.4*rf(Pw.xz*.9))*(1.-.4*d*smoothstep(.25,.5,abs(fract(u/.24)-.5))); }`);
  const piram = new THREE.CylinderGeometry(0.1, 1, 1, 4); piram.rotateY(Math.PI / 4); const prisma = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.5, 0], [0.5, 0], [0, 1]].map((p) => new THREE.Vector2(...p))), { depth: 1, bevelEnabled: false }); prisma.translate(0, 0, -0.5);
  const vm = parede.clone(); vm.vertexColors = true; vm.onBeforeCompile = parede.onBeforeCompile; vm.customProgramCacheKey = parede.customProgramCacheKey;
  const corpo = new THREE.Mesh(mergeGeometries(extras.map((g) => (g.index ? g.toNonIndexed() : g))), vm); corpo.castShadow = corpo.receiveShadow = true;
  const esf = new THREE.SphereGeometry(1, 12, 9), tubo = new THREE.CylinderGeometry(1, 1, 1, 20);
  poe(corpo, copias(cubo, parede, cx), copias(tubo, parede, cil), copias(piram, telha, tel), copias(prisma, telha, duas), copias(cubo, k.matPredio(), fundo), copias(new THREE.PlaneGeometry(1, 1), k.matJanela(), jan, false), copias(esf, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 1.5) }), bola, false), copias(esf, parede, bola.escura));
  poe(copias(tubo, fosco('#85817a', 0.9), poc), copias(cubo, fosco('#5f5a52', 0.9), tr), new THREE.Mesh(mergeGeometries(fios), fosco('#0c0c0e', 0.8)));
}
