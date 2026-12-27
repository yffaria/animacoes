// Transforma uma função de distância em malha (surface nets): junta corpo, manga e capuz numa peça só.
import * as THREE from 'three';

export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export function capsula(x, y, z, a, b, ra, rb) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h);
}
export const elipse = (x, y, z, c, r) => { const X = (x - c[0]) / r[0], Y = (y - c[1]) / r[1], Z = (z - c[2]) / r[2], k = Math.hypot(X, Y, Z); return (k - 1) * Math.min(r[0], r[1], r[2]); };
const h3 = (x, y, z) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function ruido3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), m = (a, b, t) => a + (b - a) * t;
  return m(m(m(h3(i, j, k), h3(i + 1, j, k), u), m(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), m(m(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), m(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) - 0.5;
}

export function criarMalha(min, max, cel) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / cel) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), mapa = new Int32Array(nx * ny * nz);
  const MAXV = 60000, pos = new Float32Array(MAXV * 3), nor = new Float32Array(MAXV * 3), idx = new Uint32Array(MAXV * 6), g = new THREE.BufferGeometry();
  const ap = new THREE.BufferAttribute(pos, 3), an = new THREE.BufferAttribute(nor, 3), ai = new THREE.BufferAttribute(idx, 1);
  g.setAttribute('position', ap); g.setAttribute('normal', an); g.setIndex(ai);
  const at = (i, j, k) => i + nx * (j + ny * k), PASSO = [1, nx, nx * ny];
  const cantos = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  g.userData.refazer = (f) => {
    // Blocos longe da superfície recebem um valor só: a função é cara e quase todo o volume é vazio.
    const B = 4, meio = (B - 1) / 2 * cel, folga = meio * 1.7321 * 1.25 + 0.012 + cel;
    for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
      const d = f(min[0] + I * cel + meio, min[1] + J * cel + meio, min[2] + K * cel + meio), longe = Math.abs(d) > folga;
      for (let k = K; k < K + B && k < nz; k++) for (let j = J; j < J + B && j < ny; j++) for (let i = I; i < I + B && i < nx; i++) val[at(i, j, k)] = longe ? d : f(min[0] + i * cel, min[1] + j * cel, min[2] + k * cel);
    }
    let nv = 0, ni = 0;
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const p = at(i, j, k); let m = 0; for (let c = 0; c < 8; c++) if (val[p + cantos[c]] < 0) m |= 1 << c;
      if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, q = 0;
      for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b)) { const a0 = val[p + cantos[c]], a1 = val[p + cantos[c | b]]; if (a0 < 0 === a1 < 0) continue; const t = a0 / (a0 - a1); sx += (c & 1) + (b === 1 ? t : 0); sy += ((c >> 1) & 1) + (b === 2 ? t : 0); sz += ((c >> 2) & 1) + (b === 4 ? t : 0); q++; }
      sx /= q; sy /= q; sz /= q; mapa[p] = nv;
      pos[nv * 3] = min[0] + (i + sx) * cel; pos[nv * 3 + 1] = min[1] + (j + sy) * cel; pos[nv * 3 + 2] = min[2] + (k + sz) * cel;
      // Normal pelo gradiente interpolado dentro da célula.
      const V = (c) => val[p + cantos[c]], L = (a, b, t) => a + (b - a) * t;
      const gx = L(L(V(1) - V(0), V(3) - V(2), sy), L(V(5) - V(4), V(7) - V(6), sy), sz), gy = L(L(V(2) - V(0), V(3) - V(1), sx), L(V(6) - V(4), V(7) - V(5), sx), sz), gz = L(L(V(4) - V(0), V(5) - V(1), sx), L(V(6) - V(2), V(7) - V(3), sx), sy), l = Math.hypot(gx, gy, gz) || 1;
      nor[nv * 3] = gx / l; nor[nv * 3 + 1] = gy / l; nor[nv * 3 + 2] = gz / l; nv++;
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const p = at(i, j, k), a = val[p] < 0;
      for (let e = 0; e < 3; e++) { if (a === val[p + PASSO[e]] < 0) continue; const u = PASSO[(e + 1) % 3], v = PASSO[(e + 2) % 3], q = [mapa[p], mapa[p - u], mapa[p - u - v], mapa[p - v]]; if (!a) q.reverse(); idx.set([q[0], q[1], q[2], q[0], q[2], q[3]], ni); ni += 6; }
    }
    ap.needsUpdate = an.needsUpdate = ai.needsUpdate = true; g.setDrawRange(0, ni);
  };
  // Cópia enxuta da malha atual, para guardar poses prontas.
  g.userData.fotografar = () => {
    const ni = g.drawRange.count, nv = ni ? idx.subarray(0, ni).reduce((a, b) => Math.max(a, b), 0) + 1 : 0, c = new THREE.BufferGeometry();
    c.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, nv * 3), 3)); c.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, nv * 3), 3)); c.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(idx.subarray(0, ni)) : idx.slice(0, ni), 1)); return c;
  };
  return g;
}
export const peca = (min, max, cel, f) => { const g = criarMalha(min, max, cel); g.userData.refazer(f); return g; };
