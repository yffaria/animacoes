// Pessoa genérica com caminhada procedural: o pé de apoio fica parado no chão, sem deslizar.
import * as THREE from 'three';
import { fosco } from './base.js';

export const PASSADA = 1.32, VEL = 1.3, CICLO = PASSADA / VEL;
const COXA = 0.44, CANELA = 0.43, APOIO = 0.6;

const osso = (r1, r2, h, mat) => { // tronco de cone que nasce na junta e desce
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 18), mat); c.position.y = -h / 2;
  const e = new THREE.Mesh(new THREE.SphereGeometry(r1, 18, 12), mat);
  const e2 = new THREE.Mesh(new THREE.SphereGeometry(r2, 18, 12), mat); e2.position.y = -h;
  g.add(c, e, e2); return g;
};

export function criarPessoa() {
  const jaqueta = fosco('#c8862b', 0.85), calca = fosco('#27324a', 0.95), pele = fosco('#8d5b3f', 0.7);
  const cabelo = fosco('#1b1411', 0.8), tenis = fosco('#a9a59c', 0.7), sola = fosco('#3a3a3c', 0.9), mochila = fosco('#2f4a4a', 0.8);
  const raiz = new THREE.Group(), quadril = new THREE.Group(), tronco = new THREE.Group();
  raiz.add(quadril); quadril.add(tronco);
  const add = (pai, geo, mat, p, s = [1, 1, 1], r = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); pai.add(m); return m;
  };
  const esf = new THREE.SphereGeometry(1, 28, 20);
  add(quadril, esf, calca, [0, 0, 0], [0.155, 0.12, 0.1]);
  // Tronco: perfil torneado e achatado na profundidade.
  const perfil = [[0.0, -0.13], [0.17, -0.12], [0.178, 0.03], [0.165, 0.2], [0.185, 0.36], [0.19, 0.44], [0.15, 0.51], [0.07, 0.55], [0, 0.56]];
  const curva = new THREE.SplineCurve(perfil.map((p) => new THREE.Vector2(...p)));
  add(tronco, new THREE.LatheGeometry(curva.getPoints(40), 32), jaqueta, [0, 0.02, 0], [1, 1, 0.68]);
  add(tronco, new THREE.TorusGeometry(0.085, 0.038, 12, 24), jaqueta, [0, 0.56, 0.015], [1, 0.95, 1], [Math.PI / 2 - 0.25, 0, 0]);
  add(tronco, esf, jaqueta, [0, 0.5, 0.1], [0.115, 0.1, 0.06]); // capuz caído
  add(tronco, esf, mochila, [0, 0.29, 0.165], [0.145, 0.2, 0.095]);
  add(tronco, esf, mochila, [0, 0.21, 0.235], [0.1, 0.09, 0.04]);
  const cabeca = new THREE.Group(); cabeca.position.set(0, 0.6, -0.01); tronco.add(cabeca);
  add(cabeca, new THREE.CylinderGeometry(0.05, 0.055, 0.12, 16), pele, [0, 0, 0]);
  add(cabeca, esf, pele, [0, 0.14, -0.012], [0.082, 0.112, 0.096]);
  add(cabeca, esf, cabelo, [0, 0.165, 0.012], [0.093, 0.108, 0.103]);
  add(cabeca, esf, pele, [0.083, 0.13, 0], [0.014, 0.027, 0.02]);
  add(cabeca, esf, pele, [-0.083, 0.13, 0], [0.014, 0.027, 0.02]);
  add(cabeca, esf, pele, [0, 0.125, -0.105], [0.014, 0.02, 0.02]);

  const lados = [-1, 1].map((l) => {
    const coxa = osso(0.088, 0.062, COXA, calca), canela = osso(0.06, 0.047, CANELA, calca), pe = new THREE.Group();
    coxa.position.set(0.085 * l, -0.03, 0); canela.position.y = -COXA; pe.position.y = -CANELA;
    coxa.add(canela); canela.add(pe); quadril.add(coxa);
    add(pe, esf, tenis, [0, -0.032, -0.045], [0.046, 0.05, 0.122]);
    add(pe, esf, sola, [0, -0.066, -0.045], [0.048, 0.019, 0.127]);
    const braco = osso(0.062, 0.05, 0.29, jaqueta), ante = osso(0.05, 0.04, 0.25, jaqueta);
    braco.position.set(0.19 * l, 0.47, 0); ante.position.y = -0.29; braco.add(ante); tronco.add(braco);
    add(ante, esf, pele, [0, -0.3, -0.005], [0.032, 0.055, 0.036]);
    return { l, coxa, canela, pe, braco, ante };
  });
  raiz.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  // dist = metros já andados; mover = 0 parado, 1 andando.
  raiz.userData.posar = (dist, mover = 1, respiro = 0) => {
    const f = dist / PASSADA;
    const bal = Math.cos((f - 0.3) * Math.PI * 4);
    const alt = 0.95 - 0.02 * mover + 0.02 * bal * mover;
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
      s.braco.rotation.set(b * 0.42 * mover, 0, 0.07 * s.l); s.ante.rotation.x = 0.28 + (0.18 + b * 0.16) * mover;
    }
  };
  raiz.userData.posar(0);
  return raiz;
}
