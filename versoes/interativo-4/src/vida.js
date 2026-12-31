// Quem se mexe na versão interativa além da pessoa controlada: três skatistas no viaduto e alguém andando em cima do arco.
import * as THREE from 'three';
import { VIADUTO as V, fosco, limitar, suave, mix } from './base.js';
import { criarPessoa, PASSADA } from './personagem.js';

const lerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : a + (b - a) * t;
const juntar = (A, B, t) => Object.fromEntries(Object.keys(A).map((k) => [k, lerp(A[k], B[k], t)]));
// Base do skate: pé esquerdo na frente, corpo de lado, joelhos soltos. c = quanto agacha.
const base = (c) => ({ alt: 0.86 - 0.24 * c, x: -0.05 - 0.05 * c, z: 0.0, yaw: -1.2, tomba: 0.12 + 0.5 * c, gira: 0.25, pes: [[0.0, 0.11, -0.27], [0.0, 0.11, 0.27]], ponta: 0, bracos: [[0.1, 0.55 + 0.5 * c, 0.5], [-0.1, 0.5 + 0.55 * c, 0.6]], olha: 0.75 });
// Remada: o pé direito empurra o chão e volta pelo ar.
function remada(f) {
  const ap = 0.5, k = f < ap ? f / ap : (f - ap) / (1 - ap), e = k * k * (3 - 2 * k), z = f < ap ? mix(-0.32, 0.5, k) : mix(0.5, -0.32, e), y = f < ap ? 0.02 : 0.02 + 0.2 * Math.sin(k * Math.PI);
  return { alt: 0.83 + 0.02 * Math.cos(f * 6.283), x: 0.03, z: -0.1 + 0.05 * Math.sin(f * 6.283), yaw: -0.22, tomba: 0.32, gira: 0.12 * Math.sin(f * 6.283), pes: [[-0.02, 0.11, -0.2], [0.2, y, z]], ponta: f < ap ? -0.7 * k * k : -0.7 * (1 - e), bracos: [[0.5 * Math.sin(f * 6.283 + 2.2), 0.22, 0.5], [-0.5 * Math.sin(f * 6.283 + 2.2), 0.22, 0.5]], olha: 0.12 };
}
const CICLO = 7.2, ATIVO = 2.6, NA = 30, NG = 6; // remadas no começo do ciclo; depois só desliza
const poseEm = (t) => { const w = suave(0, 0.45, t) * (1 - suave(2.1, ATIVO, t)); return juntar(base(0.12), remada(((t - 0.3) / 0.85 + 2) % 1), w); };

export function skate(corLixa, corRoda) {
  const g = new THREE.Group(), f = new THREE.Shape(), r = 0.1, m = 0.3; f.absarc(0, m, r, 0, Math.PI, false); f.absarc(0, -m, r, Math.PI, Math.PI * 2, false);
  const d = new THREE.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: false, curveSegments: 8, steps: 1 }); d.rotateX(-Math.PI / 2);
  const p = d.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.092 + 0.22 * Math.max(0, Math.abs(p.getZ(i)) - 0.27)); d.computeVertexNormals();
  g.add(new THREE.Mesh(d, fosco(corLixa, 0.95))); const roda = new THREE.CylinderGeometry(0.028, 0.028, 0.034, 12), eixo = new THREE.BoxGeometry(0.2, 0.03, 0.05); roda.rotateZ(Math.PI / 2);
  for (const z of [-0.21, 0.21]) { const e = new THREE.Mesh(eixo, fosco('#8d9094', 0.4)); e.position.set(0, 0.066, z); g.add(e); for (const x of [-0.09, 0.09]) { const w = new THREE.Mesh(roda, fosco(corRoda, 0.6)); w.position.set(x, 0.028, z); g.add(w); } }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}

export async function criarVida(cena, aviso, pessoa) {
  // ---- Skatistas: cada um segue uma volta comprida na pista da esquerda, com um balanço de lado.
  const roupas = [
    { jaqueta: '#8e2f2b', calca: '#2b2d33', pele: '#c58f6d', cabelo: '#2b1a10', tenis: '#e4e0d6' },
    { jaqueta: '#d9d4c6', calca: '#3d4a38', pele: '#5a3827', cabelo: '#0e0b0a', tenis: '#23262b' },
    { jaqueta: '#2f5f7a', calca: '#6b6152', pele: '#a56f4c', cabelo: '#17100d', tenis: '#b3261f' },
  ];
  const quadros = [], XC = -2.5, RA = 1.75;
  const gente = roupas.map((c) => criarPessoa({ ...c, g: 1.5, mochila: false, aberto: true, semPose: true }));
  for (let i = 0; i < NA + NG; i++) { gente[0].userData.livre(i < NA ? poseEm((i / (NA - 1)) * ATIVO) : base((i - NA) / (NG - 1))); quadros.push(gente[0].userData.costurar()); if (i % 6 === 5) { aviso(i / 60); await new Promise((r) => setTimeout(r)); } }
  const turma = gente.map((p, i) => {
    const g = new THREE.Group(), s = skate(['#26272b', '#5a2d22', '#2a3a2f'][i], ['#e8e2d2', '#c9a13a', '#dedede'][i]); g.add(p, s); cena.add(g);
    return { p, g, s, z0: [98, 98, 26][i], z1: [142, 142, 72][i], u: [8, 55, 30][i], v: 3, t: [0, 3.1, 5.2][i], v0: [3.3, 3.3, 3.6][i], desvio: 0, h: 0, x: 0, z: 0, tomba: 0, pulo: 0 };
  });
  // ---- Skate da pessoa controlada: vai preso na mochila e, em uso, ela é trocada por um corpo na pose de skatista (mesma roupa já costurada acima).
  const CORES = ['#7a2f22', '#ffc873'], preso = skate(...CORES); preso.rotation.set(-Math.PI / 2, 0, 0); const nas = new THREE.Group(); nas.position.set(0, 0.27, 0.385); nas.rotation.z = 0.16; nas.add(preso);
  for (const y of [0.13, -0.1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.028, 0.012), fosco('#16201f', 0.7)); t.position.set(0, y, -0.082); nas.add(t); for (const x of [-0.12, 0.12]) { const u = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.028, 0.12), t.material); u.position.set(x, y, -0.14); nas.add(u); } } pessoa.userData.tronco.add(nas);
  const piloto = { g: new THREE.Group(), p: criarPessoa({ g: 1.5, aberto: true, semPose: true }), s: skate(...CORES), tc: ATIVO, y: 0, incl: 0, tomba: 0, h: 0, ag: 0, ar: -1, uma: false }; piloto.g.add(piloto.p, piloto.s); piloto.g.visible = false; cena.add(piloto.g);
  piloto.montar = (y, h) => Object.assign(piloto, { tc: 0, y, h, tomba: 0, incl: 0, ag: 1, ar: -1, uma: false });
  piloto.remar = () => { piloto.tc = 0.12; piloto.uma = true; }; // uma pernada só
  piloto.pular = () => { if (piloto.ar >= 0) return false; piloto.ar = 0; piloto.tc = ATIVO + 1; piloto.uma = false; return true; };
  piloto.passo = (dt, { x, y, z, h, v, forca, incl }) => {
    const o = piloto; if (o.ar >= 0) { o.ar += dt; if (o.ar > 0.95) o.ar = -1; } else if (o.uma) { const antes = o.tc; o.tc += dt * 1.15; if (antes < 1.15 && o.tc >= 1.15) o.tc += 0.85; if (o.tc > ATIVO) o.uma = false; } else if (forca) { o.tc += dt; if (o.tc > ATIVO + 1.6) o.tc = 0; } else o.tc = o.tc < ATIVO ? o.tc + dt : ATIVO + 1.2; // só rema quando pede velocidade
    const w = Math.atan2(Math.sin(h - o.h), Math.cos(h - o.h)) / Math.max(dt, 1e-3); o.h = h; const s = Math.min(1, dt * 8); o.tomba += (limitar(w * v * 0.05, -0.28, 0.28) - o.tomba) * s; o.incl += (incl - o.incl) * s; o.y += (y - o.y) * Math.min(1, dt * 14); o.ag += ((forca ? 0.12 : 0.3) + Math.abs(o.tomba) * 0.8 - o.ag) * Math.min(1, dt * 4);
    // Pulo: agacha, bate a ponta de trás, sobe com o skate nos pés e amortece.
    const ar = o.ar < 0 ? 0 : limitar((o.ar - 0.1) / 0.6); o.alto = 4 * ar * (1 - ar) * 0.5; if (o.ar >= 0) o.ag = 0.85 * (1 - suave(0.08, 0.17, o.ar)) + 0.6 * suave(0.2, 0.42, o.ar) * (1 - suave(0.72, 0.95, o.ar)); o.s.rotation.x = 0.38 * Math.sin(ar * Math.PI * 2) * (1 - ar * 0.5);
    o.g.position.set(x, o.y + o.alto, z); o.g.rotation.set(o.incl, h, o.tomba, 'YXZ');
    if (o.tc < ATIVO) { o.p.userData.livre(poseEm(o.tc)); o.p.userData.roupa(quadros[Math.round((o.tc / ATIVO) * (NA - 1))]); } else { const a = limitar(o.ag); o.p.userData.livre(base(a)); o.p.userData.roupa(quadros[NA + Math.round(a * (NG - 1))]); }
  };
  const volta = (o) => 2 * (o.z1 - o.z0) + 2 * Math.PI * RA;
  const lugar = (o, u) => { const L = o.z1 - o.z0, A = Math.PI * RA, t = volta(o); u = ((u % t) + t) % t; const b = (k) => 0.4 * Math.sin(k * Math.PI * 4) * Math.sin(k * Math.PI);
    if (u < L) return [XC + RA + b(u / L), o.z1 - u]; u -= L; if (u < A) { const a = u / RA; return [XC + RA * Math.cos(a), o.z0 - RA * Math.sin(a)]; } u -= A; if (u < L) return [XC - RA + b(u / L), o.z0 + u]; u -= L; const a = u / RA; return [XC - RA * Math.cos(a), o.z1 + RA * Math.sin(a)]; };
  // ---- No arco da esquerda.
  const equi = criarPessoa({ jaqueta: '#e6e1d3', calca: '#26282d', pele: '#8d5b3f', g: 1.3, mochila: false, aberto: true, equilibrio: true, semPose: true });
  await equi.userData.gravar((k) => aviso(0.6 + 0.4 * k), [[1, 0], [12, 0.5], [24, 1]]); cena.add(equi); equi.matrixAutoUpdate = false;
  const c = (V.arcoA + V.arcoB) / 2, sA = (V.arcoA - V.arcoB) / 2 + 0.6, yArco = (z) => V.alturaArco * (1 - ((z - c) / sA) ** 2) + 0.4, rampa = (z) => (-2 * V.alturaArco * (z - c)) / sA ** 2;
  const eq = { z: c + 12, d: -1, h: 0, dist: 0, m: 1, espera: 0, vel: 0 }, M = new THREE.Matrix4(), S = new THREE.Matrix4();

  // Medidas do arco para quem sobe nele. ocupado = lado em que está a pessoa controlada; o equilibrista dá licença.
  const arco = { c, meia: 0.47, x: V.meia + 0.1, ponta: sA - 1.4, y: (z) => yArco(z) + 0.03, rampa, ocupado: 0 };

  function passo(dt, t, g, camP, alto) {
    let perto = 1e9;
    for (const o of turma) {
      o.g.visible = !alto; if (alto) continue; const tc = (o.t += dt) % CICLO, rema = tc < ATIVO; let alvo = o.v0 * (rema ? 1.12 : 1 - 0.22 * (tc - ATIVO) / (CICLO - ATIVO));
      const L = volta(o); for (const q of turma) if (q !== o && q.z0 === o.z0) { const f = (((q.u - o.u) % L) + L) % L; if (f < 9) alvo *= limitar((f - 2) / 7, 0.2); }
      const [x, z] = lugar(o, o.u), [xf, zf] = lugar(o, o.u + 0.25), curva = Math.min(1, Math.max(0, (o.z0 + 1.5 - z) / 1.5, (z - o.z1 + 1.5) / 1.5)); alvo = Math.min(alvo, mix(9, 2.3, curva));
      // Desvia da pessoa controlada e reduz quando ela está logo à frente.
      const dx = g.x - x, dz = g.z - z, frente = (dx * (xf - x) + dz * (zf - z)) / 0.25, lado = Math.abs(dx) < 1.3 && Math.abs(dz) < 7 && !g.chegou ? (dx >= 0 ? -1 : 1) * (1.3 - Math.abs(dx)) : 0; if (lado && frente > 0 && frente < 3) alvo *= 0.45;
      o.desvio += (limitar(lado, -1.1, 1.1) - o.desvio) * Math.min(1, dt * 2.5); o.v += (alvo - o.v) * Math.min(1, dt * 1.8); o.u += o.v * dt;
      const h = Math.atan2(-(xf - x), -(zf - z)); let dh = h - o.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); const w = dh / Math.max(dt, 1e-3); o.h = h; o.tomba += (limitar(w * o.v * 0.085, -0.3, 0.3) - o.tomba) * Math.min(1, dt * 6);
      // Um ollie de vez em quando, na parte reta.
      const tp = tc - 4.6, pula = curva < 0.05 && Math.floor(o.t / CICLO) % 2 === 1; if (tp > 0 && tp < 0.1 && pula) o.pulo = 1; const ar = o.pulo ? limitar(tp / 0.52) : 0; if (tp > 1.2) o.pulo = 0;
      const y = o.pulo ? 4 * ar * (1 - ar) * 0.36 : 0, ag = 0.12 + 0.12 * curva + (pula ? 0.75 * suave(-0.6, -0.1, tp) * (1 - suave(0.0, 0.14, tp)) + (o.pulo ? 0.6 * suave(0.1, 0.3, tp) * (1 - suave(0.6, 1.0, tp)) : 0) : 0);
      o.x = x + o.desvio; o.z = z; o.g.position.set(o.x, 0.03 + y, z); o.g.rotation.set(0, h, o.tomba, 'YXZ'); o.s.rotation.x = o.pulo ? 0.35 * Math.sin(ar * Math.PI * 2) : 0;
      if (rema) { o.p.userData.livre(poseEm(tc)); o.p.userData.roupa(quadros[Math.round((tc / ATIVO) * (NA - 1))]); } else { const n = Math.round(limitar(ag) * (NG - 1)); o.p.userData.livre(base(limitar(ag))); o.p.userData.roupa(quadros[NA + n]); }
      perto = Math.min(perto, Math.hypot(o.x - camP.x, z - camP.z) + y * 40);
    }
    // Vai e volta sobre o arco, sem descer até a ponta.
    const fim = eq.d < 0 ? eq.z < c - 21 : eq.z > c + 21; if (fim) { eq.espera += dt; if (eq.espera > 3.4) { eq.d *= -1; eq.espera = 0; } }
    const quer = fim ? 0 : 0.85; eq.vel += (quer - eq.vel) * Math.min(1, dt * 3); if (!fim || eq.vel > 0.02) eq.z += eq.d * eq.vel * dt; eq.dist += eq.vel * dt; eq.m = limitar(eq.vel / 0.7);
    const giro = fim ? suave(0.9, 3.0, eq.espera) * Math.PI : 0; eq.h = (eq.d < 0 ? 0 : Math.PI) + giro;
    const incl = rampa(eq.z) * -Math.cos(eq.h); equi.userData.posar(eq.dist, eq.m, t);
    equi.visible = arco.ocupado !== -1; S.identity(); S.elements[9] = -incl; M.makeRotationY(eq.h).setPosition(-V.meia - 0.1, yArco(eq.z) + 0.06, eq.z); equi.matrix.copy(M).multiply(S); equi.matrixWorldNeedsUpdate = true;
    return perto;
  }
  return { passo, turma, eq, equi, piloto, arco };
}
