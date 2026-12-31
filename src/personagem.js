// Pessoa genérica com caminhada procedural: o pé de apoio fica parado no chão, sem deslizar.
import * as THREE from 'three';
import { fosco } from './base.js';
import { capsula, elipse, smin, ruido3, criarMalha, peca } from './malha.js';

export const PASSADA = 1.32, VEL = 1.3, CICLO = PASSADA / VEL;
const COXA = 0.44, CANELA = 0.43, APOIO = 0.6;

const TECIDO = (e) => `{ float tf=rh(floor(gl_FragCoord.xy)); diffuseColor.rgb*=${e.toFixed(2)}+.12*rn(Pw.xy*900.)+.04*tf; }`;

const moldes = {}; // cabeça, mãos e tênis são iguais para todos: calcula uma vez só por nível de detalhe
// op: cores da roupa, mochila (false tira), g (1 = detalhe máximo; maior = malha mais leve), aberto (braços e pernas mais abertos)
export function criarPessoa(op = {}) {
  const gr = op.g || 1, molde = (nome, min, max, cel, f) => (moldes[nome + gr] ??= peca(min, max, cel * gr, f));
  const jaqueta = fosco(op.jaqueta || '#b8741f', 0.78, {}, TECIDO(0.9)), calca = fosco(op.calca || '#27324a', 0.92, {}, TECIDO(0.88)), pele = fosco(op.pele || '#8d5b3f', 0.55), escuro = fosco('#171312', 0.4);
  const cabelo = fosco(op.cabelo || '#17100d', 0.85), tenis = fosco(op.tenis || '#a9a59c', 0.6), sola = fosco('#3a3a3c', 0.9), mochila = fosco('#294343', 0.7, {}, TECIDO(0.88)), fita = fosco('#16201f', 0.7);
  const raiz = new THREE.Group(), quadril = new THREE.Group(), tronco = new THREE.Group();
  raiz.add(quadril); quadril.add(tronco);
  const poe = (pai, geo, mat, p = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.frustumCulled = false; pai.add(m); return m; };

  // Cabeça: crânio, maxilar, nariz, lábios e pescoço fundidos; cabelo curto e crespo por cima.
  const cabeca = new THREE.Group(); cabeca.position.set(0, 0.585, -0.012); tronco.add(cabeca);
  const cranio = (x, y, z) => elipse(x, y, z, [0, 0.165, 0.008], [0.077, 0.094, 0.095]);
  const rosto = (x, y, z) => {
    let d = smin(cranio(x, y, z), elipse(x, y, z, [0, 0.105, -0.03], [0.056, 0.066, 0.062]), 0.05);
    d = smin(d, capsula(x, y, z, [0, -0.06, 0.03], [0, 0.09, 0.012], 0.054, 0.05), 0.035);
    d = smin(d, capsula(x, y, z, [0, 0.158, -0.086], [0, 0.124, -0.104], 0.007, 0.0125), 0.018); // nariz
    d = smin(d, elipse(Math.abs(x), y, z, [0.014, 0.12, -0.094], [0.009, 0.007, 0.009]), 0.008);
    d = smin(d, capsula(x, y, z, [-0.014, 0.095, -0.086], [0.014, 0.095, -0.086], 0.0075, 0.0075), 0.008); // lábios
    d = smin(d, elipse(x, y, z, [0, 0.062, -0.076], [0.02, 0.014, 0.014]), 0.02); // queixo
    d = smin(d, capsula(Math.abs(x), y, z, [0.012, 0.176, -0.083], [0.045, 0.176, -0.07], 0.008, 0.007), 0.014); // sobrancelha
    d = Math.max(d, -elipse(Math.abs(x), y, z, [0.03, 0.158, -0.094], [0.015, 0.009, 0.012]));
    return smin(d, elipse(Math.abs(x), y, z, [0.08, 0.135, 0.012], [0.009, 0.029, 0.018]), 0.008);
  };
  poe(cabeca, molde('rosto', [-0.11, -0.08, -0.13], [0.11, 0.28, 0.12], 0.005, rosto), pele);
  poe(cabeca, molde('cabelo', [-0.11, 0.05, -0.12], [0.11, 0.3, 0.13], 0.0055, (x, y, z) => { const linha = 0.196 - Math.max(0, z + 0.045) * 1.45 - (Math.abs(x) > 0.05 && z < 0.0 ? 0.03 : 0); return Math.max(cranio(x, y, z) - 0.013 + ruido3(x * 95, y * 95, z * 95) * 0.011, Math.max(linha, 0.075) - y); }), cabelo);
  for (const l of [-1, 1]) poe(cabeca, new THREE.SphereGeometry(0.0095, 12, 10), escuro, [0.03 * l, 0.157, -0.0785]);

  if (op.mulher) { // cabelo comprido, batom e, se for de vestido, a saia rodada
    poe(cabeca, molde('longo', [-0.14, -0.2, -0.07], [0.14, 0.24, 0.18], 0.0075, (x, y, z) => { const X = Math.abs(x); let d = smin(capsula(x, y, z, [0, 0.17, 0.04], [0, -0.09, 0.095], 0.08, 0.055), capsula(X, y, z, [0.078, 0.17, 0.015], [0.085, -0.05, 0.05], 0.022, 0.026), 0.04); d = smin(d, capsula(X, y, z, [0.04, -0.02, 0.09], [0.05, -0.12, 0.1], 0.04, 0.022), 0.03); return d + ruido3(x * 60, y * 9, z * 60) * 0.012; }), cabelo);
    const b = poe(cabeca, new THREE.SphereGeometry(1, 10, 8), fosco('#a8323a', 0.45), [0, 0.0955, -0.0925]); b.scale.set(0.0165, 0.0062, 0.0055);
    if (op.saia) { const q = new THREE.LatheGeometry([[0.112, 0.07], [0.128, 0.0], [0.15, -0.09], [0.178, -0.22], [0.208, -0.36], [0.226, -0.47], [0.22, -0.472]].map((p) => new THREE.Vector2(...p)), 40), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = Math.max(0, -p.getY(i)), m = 1 + Math.sin(a * 11) * 0.11 * Math.min(1, k * 2.4); p.setX(i, p.getX(i) * m); p.setZ(i, p.getZ(i) * m * (1 + k * 0.35)); } q.computeVertexNormals(); jaqueta.side = THREE.DoubleSide; raiz.userData.saia = poe(quadril, q, jaqueta); }
  }
  // Mochila com bolso, tampa e alças.
  const caixaR = (x, y, z, c, h, r) => { const X = Math.abs(x - c[0]) - h[0] + r, Y = Math.abs(y - c[1]) - h[1] + r, Z = Math.abs(z - c[2]) - h[2] + r; return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; };
  if (op.mochila !== false) poe(tronco, molde('moch', [-0.2, 0.0, 0.05], [0.2, 0.56, 0.32], 0.01, (x, y, z) => { let d = caixaR(x, y, z, [0, 0.285, 0.165], [0.145 - Math.max(0, y - 0.35) * 0.2, 0.215, 0.085], 0.07); d = smin(d, caixaR(x, y, z, [0, 0.19, 0.25], [0.11, 0.1, 0.035], 0.03), 0.015); return d + ruido3(x * 14, y * 20, z * 14) * 0.012 + (Math.abs(y - 0.4 - x * x) < 0.006 ? 0.004 : 0); }), mochila);
  if (op.mochila !== false) poe(tronco, molde('alca', [-0.17, 0.05, -0.17], [0.17, 0.6, 0.14], 0.0085, (x, y, z) => { const X = Math.abs(x); let d = 9; const c = [[0.1, 0.46, 0.1], [0.1, 0.545, 0.03], [0.1, 0.52, -0.075], [0.105, 0.38, -0.118], [0.125, 0.2, -0.1], [0.155, 0.1, 0.0], [0.13, 0.1, 0.12]]; for (let i = 0; i < 6; i++) d = Math.min(d, capsula(X, y, z, c[i], c[i + 1], 0.017, 0.017)); return d; }), fita);

  const peG = molde('pe', [-0.07, -0.1, -0.2], [0.07, 0.07, 0.1], 0.006, (x, y, z) => Math.max(smin(elipse(x, y, z, [0, -0.045, -0.075], [0.044, 0.038, 0.1]), capsula(x, y, z, [0, -0.04, 0.02], [0, 0.03, 0.008], 0.04, 0.034), 0.045), -(y + 0.068)));
  const solaG = molde('sola', [-0.07, -0.11, -0.2], [0.07, -0.04, 0.1], 0.006, (x, y, z) => { const k = Math.min(1, Math.max(0, (z + 0.125) / 0.15)), d = Math.hypot(x, z - (-0.125 + k * 0.15)) - 0.049; return Math.max(d, Math.abs(y + 0.073) - 0.012); });
  const maoG = molde('mao', [-0.06, -0.16, -0.07], [0.06, 0.04, 0.06], 0.006, (x, y, z) => smin(smin(elipse(x, y, z, [0, -0.045, 0], [0.021, 0.045, 0.036]), capsula(x, y, z, [0, -0.08, 0.004], [0.004, -0.115, -0.018], 0.018, 0.011), 0.02), capsula(x, y, z, [0, -0.03, -0.03], [0, -0.075, -0.042], 0.011, 0.009), 0.012));
  const lados = [-1, 1].map((l) => {
    const [coxa, canela, pe, braco, ante] = Array.from({ length: 5 }, () => new THREE.Group());
    coxa.position.set(0.085 * l, -0.03, 0); canela.position.y = -COXA; pe.position.y = -CANELA; coxa.add(canela); canela.add(pe); quadril.add(coxa);
    poe(pe, peG, tenis); poe(pe, solaG, sola);
    braco.position.set((op.mulher ? 0.15 : 0.178) * l, 0.462, 0); ante.position.y = -0.28; braco.add(ante); tronco.add(braco); poe(ante, maoG, pele, [0, -0.25, 0]);
    return { l, coxa, canela, pe, braco, ante };
  });
  // Jaqueta e calça são refeitas a cada pose: a dobra do cotovelo e do joelho sai sozinha.
  const F = !!op.mulher, lJ = op.aberto ? 0.78 : 0.36, lC = op.aberto ? 0.6 : 0.24;
  const gJ = criarMalha([-lJ, -0.17, -0.44], [lJ, op.altura || 0.64, 0.44], 0.0145 * gr), gC = criarMalha([-lC, -0.98, -0.66], [lC, 0.15, 0.66], 0.0165 * gr);
  const mJ = poe(tronco, gJ, jaqueta), mC = poe(quadril, gC, calca);
  const V = new THREE.Vector3(), ponto = (g, y, ate) => { V.set(0, y, 0); for (let o = g; o !== ate; o = o.parent) { o.updateMatrix(); V.applyMatrix4(o.matrix); } return V.toArray(); };
  const E = F ? 0.7 : 1; let feita = null, prontas = null, goles = null; // E: espessura de braços e pernas
  function vestir(chave, mover = 1, mb = mover, ergue = 0) {
    if (prontas) { const n = prontas.length - 1, f = chave / PASSADA, pega = (m, i) => { const l = prontas[Math.round(m * n)]; return l[Math.round((f - Math.floor(f)) * l.length) % l.length][i]; }; mJ.geometry = ergue > 0 && goles ? goles[Math.round(ergue * (goles.length - 1))] : pega(mb, 0); mC.geometry = pega(mover, 1); return; }
    if (chave === feita) return; feita = chave;
    const B = lados.map((s) => [ponto(s.braco, 0, tronco), ponto(s.ante, 0, tronco), ponto(s.ante, -0.235, tronco)]);
    gJ.userData.refazer((x, y, z) => {
      const Z = z / 0.88; let d = Math.min(capsula(x, y, Z, [-0.055, 0.37, 0], [-0.062, 0, 0], 0.128, 0.13), capsula(x, y, Z, [0.055, 0.37, 0], [0.062, 0, 0], 0.128, 0.13));
      if (F) { const X = Math.abs(x); d = smin(capsula(X, y, Z, [0.035, 0.37, 0], [0.028, 0.17, 0], 0.1, 0.082), capsula(X, y, Z, [0.028, 0.17, 0], [0.05, -0.04, 0], 0.082, 0.112), 0.05); d = smin(d, elipse(X, y, z, [0.055, 0.31, -0.065], [0.06, 0.06, 0.05]), 0.05); }
      d = smin(d, F ? capsula(x, y, Z, [-0.105, 0.45, 0], [0.105, 0.45, 0], 0.058, 0.058) : capsula(x, y, Z, [-0.13, 0.455, 0], [0.13, 0.455, 0], 0.08, 0.08), 0.1) * 0.92;
      if (!F) d = smin(d, elipse(x, y, z, [0, 0.5, 0.06], [0.125, 0.085, 0.075]), 0.04); // capuz
      d = Math.max(d, -(y + 0.115)); if (y < -0.07) d += 0.007; // barra
      d += ruido3(x * 9 + y * 5, y * 19, z * 9) * (F ? 0.008 : 0.02) * (1 - Math.min(1, Math.max(0, (y - 0.3) * 4)));
      for (const [o, c, p] of B) {
        const m = Math.min(1, Math.hypot(x - c[0], y - c[1], z - c[2]) / 0.13); if (m > 0.99 && Math.min(capsula(x, y, z, o, c, 0.07, 0.07), capsula(x, y, z, c, p, 0.07, 0.07)) > 0.08) continue;
        const a = smin(capsula(x, y, z, o, c, 0.067 * E, 0.056 * E), capsula(x, y, z, c, p, 0.056 * E, 0.043 * E), 0.03) + ruido3(x * 12, y * 26, z * 26) * (0.022 - 0.012 * m) * (F ? 0.4 : 1);
        d = smin(d, a, 0.035);
      }
      return Math.max(d, -capsula(x, y, z, [0, 0.52, -0.02], [0, 0.72, -0.03], 0.058, 0.09)); // gola aberta
    });
    const P = lados.map((s) => [ponto(s.coxa, 0, quadril), ponto(s.canela, 0, quadril), ponto(s.canela, -0.4, quadril)]);
    gC.userData.refazer((x, y, z) => {
      let d = capsula(x, y, z, [-0.055, 0, 0.004], [0.055, 0, 0.004], 0.092, 0.092); let r = 9;
      for (const [o, c, p] of P) {
        const b = Math.hypot(x - p[0], y - p[1], z - p[2]), j = Math.hypot(x - c[0], y - c[1], z - c[2]);
        const a = smin(capsula(x, y, z, o, c, 0.084 * (F ? 0.86 : 1), 0.066 * (F ? 0.78 : 1)), capsula(x, y, z, c, p, 0.066 * (F ? 0.78 : 1), 0.054 * E), 0.03); if (a > 0.09) { r = Math.min(r, a); continue; }
        r = Math.min(r, a + ruido3(x * 13, y * 24 + z * 8, z * 13) * (0.012 + 0.016 * Math.max(0, 1 - j / 0.13) + 0.02 * Math.max(0, 1 - b / 0.16)) * (F ? 0.25 : 1));
      }
      return Math.max(smin(d, r, 0.03), y - 0.06);
    });
  }
  raiz.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  // Braço direito do repouso (0) até a latinha encostar na boca (1).
  const erguer = (k) => { const s = lados[1], L = (a, b) => a + (b - a) * k; s.braco.rotation.set(L(0, 1.379), L(0, 0.647), L(0.09, 0.281)); s.ante.rotation.x = L(0.28, 2.074); };
  raiz.userData.gravarGoles = (n = 14) => { const l = [], volta = prontas; prontas = null; raiz.userData.gole = 0; raiz.userData.posar(0, 0); for (let k = 0; k <= n; k++) { erguer(k / n); feita = null; vestir(k); l.push(gJ.userData.fotografar()); } goles = l; prontas = volta; };
  // Põe a latinha na palma: em pé enquanto anda, virada na boca durante o gole.
  raiz.userData.segurar = (o, G, vazia = 0) => { const k = Math.max(0, (G - 0.25) / 0.75), v = Math.max(0, k * 2 - 1); o.position.set(...ponto(lados[1].ante, -0.31, tronco)); o.position.x -= 0.036; o.position.z -= 0.012 * (1 - v); o.position.y += 0.012 * v; o.rotation.set(v * (0.95 + 0.65 * vazia), 0, 0); };
  // dist = metros já andados; mover = 0 parado, 1 andando.
  raiz.userData.cabeca = cabeca; raiz.userData.maos = lados.map((s) => s.ante); raiz.userData.olhar = (yaw, pitch = 0) => { cabeca.rotation.y += yaw; cabeca.rotation.x += pitch; };
  raiz.userData.guarda = () => prontas; raiz.userData.vestirDe = (outra) => { prontas = outra.userData.guarda(); }; // roupas já costuradas servem em outro corpo igual
  raiz.userData.tronco = tronco; // some na visão em primeira pessoa e carrega o skate na mochila
  raiz.userData.materiais = { jaqueta, calca, pele, cabelo };
  raiz.userData.posar = (dist, mover = 1, respiro = 0) => {
    const f = dist / PASSADA, G = raiz.userData.gole || 0, mb = mover * (1 - Math.min(1, G / 0.25)), ergue = Math.max(0, (G - 0.25) / 0.75); // para beber, o braço primeiro para de balançar e depois sobe
    const bal = Math.cos((f - 0.3) * Math.PI * 4);
    const alt = 0.95 - 0.005 * mover + 0.025 * bal * mover;
    quadril.position.set(Math.sin(f * Math.PI * 2) * 0.018 * mover, alt, 0);
    quadril.rotation.y = Math.sin(f * Math.PI * 2 + 0.3) * 0.09 * mover;
    tronco.rotation.set(-0.05 * mover + Math.sin(respiro * 1.6) * 0.006, -Math.sin(f * Math.PI * 2 + 0.3) * 0.17 * mover, 0);
    cabeca.rotation.set(0.03, Math.sin(f * Math.PI * 2 + 0.3) * 0.08 * mover, 0);
    for (const s of lados) {
      let p = (f + (s.l > 0 ? 0.5 : 0)) % 1; if (p < 0) p += 1;
      const meio = (PASSADA * APOIO) / 2; let z, y = 0, pont;
      if (p < APOIO) { // apoio: recua na velocidade exata do corpo
        const k = p / APOIO; z = -meio + k * 2 * meio;
        pont = k < 0.15 ? 0.32 * (1 - k / 0.15) : k > 0.62 ? -0.75 * ((k - 0.62) / 0.38) ** 1.5 : 0;
        if (k > 0.62) y = 0.1 * ((k - 0.62) / 0.38) ** 1.5;
      } else {
        const k = (p - APOIO) / (1 - APOIO), e = k * k * (3 - 2 * k);
        z = meio - e * 2 * meio; y = 0.1 * (1 - e) + Math.sin(k * Math.PI) * 0.07;
        pont = -0.75 * (1 - e) + 0.32 * e;
      }
      z *= mover; y *= mover; pont *= mover;
      // Cinemática inversa de dois ossos; frente = -Z.
      const dy = alt - 0.03 - (0.085 + y), dz = z, d = Math.min(Math.hypot(dy, dz), COXA + CANELA - 0.002);
      const aQ = Math.acos((COXA ** 2 + d ** 2 - CANELA ** 2) / (2 * COXA * d));
      const aJ = Math.PI - Math.acos((COXA ** 2 + CANELA ** 2 - d ** 2) / (2 * COXA * CANELA));
      const dir = Math.atan2(-dz, dy);
      s.coxa.rotation.x = dir + aQ; s.canela.rotation.x = -aJ; s.pe.rotation.x = -(dir + aQ - aJ) + pont;
      const b = Math.sin(f * Math.PI * 2 + (s.l > 0 ? 0 : Math.PI) + 1.35);
      if (op.equilibrio) { s.braco.rotation.set(0.1, 0, s.l * (1.32 + 0.1 * Math.sin(f * Math.PI * 2 + s.l))); s.ante.rotation.x = 0.22; continue; }
      s.braco.rotation.set(b * 0.36 * mb, 0, 0.09 * s.l); s.ante.rotation.x = 0.28 + (0.18 + b * 0.16) * mb; if (ergue && s.l > 0) erguer(ergue);
    }
    if (ergue) cabeca.rotation.x += 0.27 * Math.max(0, ergue * 2 - 1);
    vestir(dist, mover, mb, ergue);
  };
  // Ao vivo não dá tempo de refazer a roupa a cada quadro: guarda o ciclo inteiro antes de começar.
  raiz.userData.gravar = async (aviso, niveis = [[1, 0], [8, 1 / 3], [12, 2 / 3], [36, 1]]) => {
    const total = niveis.reduce((a, [n]) => a + n, 0), lista = []; let feitas = 0;
    for (const [n, m] of niveis) { const l = []; for (let k = 0; k < n; k++) { feita = null; raiz.userData.posar((k / n) * PASSADA, m); l.push([gJ.userData.fotografar(), gC.userData.fotografar()]); if (++feitas % 9 === 0) { aviso(feitas / total); await new Promise((r) => setTimeout(r)); } } lista.push(l); }
    prontas = lista; aviso(1);
  };
  // Pose livre (skate, sentado): P = {alt, x, z, yaw, tomba, gira, pes: [[x,y,z],[x,y,z]], ponta, bracos: [[x,z,ante],…], olha}. Os pés são dados no eixo do skate.
  raiz.userData.livre = (P) => {
    raiz.rotation.y = P.yaw; const c = Math.cos(P.yaw), n = Math.sin(P.yaw);
    quadril.position.set(P.x * c - P.z * n, P.alt, P.x * n + P.z * c); quadril.rotation.set(0, 0, 0); tronco.rotation.set(-P.tomba, P.gira, 0); cabeca.rotation.set(P.tomba * 0.7, P.olha, 0);
    lados.forEach((s, i) => {
      const [fx, fy, fz] = P.pes[i], bx = fx * c - fz * n - quadril.position.x - 0.085 * s.l, bz = fx * n + fz * c - quadril.position.z, by = fy + 0.085 - (P.alt - 0.03);
      const d = Math.min(Math.hypot(bx, by, bz), COXA + CANELA - 0.002), aQ = Math.acos((COXA ** 2 + d ** 2 - CANELA ** 2) / (2 * COXA * d)), aJ = Math.PI - Math.acos((COXA ** 2 + CANELA ** 2 - d ** 2) / (2 * COXA * CANELA));
      const th = Math.asin(Math.max(-1, Math.min(1, -bz / d))), fi = Math.atan2(bx, -by); s.coxa.rotation.order = 'ZXY'; s.coxa.rotation.set(th + aQ, 0, fi); s.canela.rotation.x = -aJ; s.pe.rotation.set(-(th + aQ - aJ) + (i ? P.ponta : 0), 0, -fi);
      s.braco.rotation.set(P.bracos[i][0], 0, P.bracos[i][1] * s.l); s.ante.rotation.x = P.bracos[i][2];
    });
  };
  raiz.userData.sentar = (abre = 0.12) => { quadril.position.set(0, 0, 0); tronco.rotation.x = -0.12; for (const s of lados) { s.coxa.rotation.order = 'ZXY'; s.coxa.rotation.set(1.45, 0, abre * s.l); s.canela.rotation.x = -1.4; s.braco.rotation.set(0.5, 0, 0.1 * s.l); s.ante.rotation.x = 0.75; } };
  raiz.userData.costurar = () => { feita = null; vestir(Math.random()); return [gJ.userData.fotografar(), gC.userData.fotografar()]; };
  raiz.userData.roupa = ([a, b]) => { mJ.geometry = a; mC.geometry = b; };
  if (!op.semPose) raiz.userData.posar(0);
  return raiz;
}
