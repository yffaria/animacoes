// Roteiro: o que a pessoa, a câmera e as luzes fazem em cada instante. t em segundos.
import * as THREE from 'three';
import { limitar, suave, mix, alturaRua } from './base.js';
import { VEL } from './personagem.js';
import { PORTAO, TORRES, subidaRampa } from './cena.js';

export const DURACAO = 37, FPS = 30;
export const CORTES = [0, 7, 11.5, 15, 20];
export const T_JANELA = 32.4, T_TITULO = 33;
// Passos do áudio: início, fim e metros já andados em cada plano.
export const FASES = [[0, 7, 0], [7, 11.5, 9], [11.5, 15, 14.5], [15, 20, 17], [20, 24.9, 24]];
export const PLANO_VIADUTO = [0, 1, 0, -0.02], K = Math.hypot(1, 0.045), PLANO_SUBIDA = [0, 1 / K, 0.045 / K, -0.02 / K];
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const calc = (a) => alturaRua(a) + 0.17;

// Trajetória do último plano: anda até o portão, vira à direita e entra.
const Z0 = PORTAO.z + 3.4, R = 1.5, ATE_CURVA = Z0 - (PORTAO.z + R), ARCO = (Math.PI / 2) * R;
function chegada(d) {
  if (d < ATE_CURVA) return { x: 8.1, z: Z0 - d, r: 0 };
  if (d < ATE_CURVA + ARCO) { const a = (d - ATE_CURVA) / R; return { x: 8.1 + R - Math.cos(a) * R, z: PORTAO.z + R - Math.sin(a) * R, r: -a }; }
  return { x: 8.1 + R + d - ATE_CURVA - ARCO, z: PORTAO.z, r: -Math.PI / 2 };
}
export const subida = new THREE.CatmullRomCurve3([v(0.6, 7.9, -104.5), v(-2.5, 14, -106), v(-9, 34, -112), v(-17, 62, -128), v(-24, 84, -158), v(-26, 97, -196), v(-20, 103, -226)], false, 'centripetal');
export const alvo = new THREE.CatmullRomCurve3([v(14.5, 7.9, -112.6), v(18, 13, -114), v(25, 34, -121), v(28, 50, -122), v(33, 53, -116), v(37, 53, -98), v(35, 53, -78)], false, 'centripetal');

export function plano(t) {
  if (t < CORTES[1]) { // 1. a vista da foto, à noite
    const d = t * VEL, k = t / 7;
    return { n: 1, pessoa: { x: 6.0, z: 131 - d, y: 0.17, r: 0, d }, cam: v(mix(1.6, 2.6, k), mix(1.75, 1.45, k), 139.5 - d * 0.86), olho: v(mix(8.5, 9.5, k), mix(6.4, 8.2, k), 60), fov: 46, espelho: PLANO_VIADUTO, lua: [95, 10, 75], foco: 12, abertura: 0.008 };
  }
  if (t < CORTES[2]) { // 2. de lado, passando pelo arco, com o trem embaixo
    const u = t - CORTES[1], d = u * VEL + 9, z = 86 - u * VEL;
    return { n: 2, pessoa: { x: 6.0, z, y: 0.17, r: 0, d }, cam: v(1.5, 1.5, z + 2.2 - u * 0.2), olho: v(6.6, 1.5, z - 1.2), fov: 36, espelho: PLANO_VIADUTO, lua: [32, 6, 76], foco: 4.9, abertura: 0.02, subs: 3, expo: 1.5 };
  }
  if (t < CORTES[3]) { // 3. rente ao chão, com as torres na poça
    const u = t - CORTES[2], z = 34.6 - u * VEL;
    return { n: 3, pessoa: { x: 5.95, z, y: 0.17, r: 0, d: u * VEL + 14.5 }, cam: v(3.7, 0.3 + u * 0.015, 37 - u * 0.12), olho: v(5.6, 0.62, 27), fov: 47, espelho: PLANO_VIADUTO, lua: [32, 6, 26], foco: 14, abertura: 0.012 };
  }
  if (t < CORTES[4]) { // 4. subindo a avenida, com as torres à frente
    const u = t - CORTES[3], d = u * VEL + 17, z = -52 - u * VEL;
    return { n: 4, pessoa: { x: 7.9, z, y: calc(z), r: 0, d }, cam: v(2.2, alturaRua(z) + mix(0.8, 1.2, u / 5), z + 5.6), olho: v(mix(10.5, 13.5, u / 5), alturaRua(z) + mix(5.5, 10.5, suave(0, 5, u)), z - 24), fov: 56, espelho: PLANO_SUBIDA, lua: [85, 15, -90], foco: 9, abertura: 0.008 };
  }
  // 5. chega ao portão e a câmera sobe até a vista aérea
  const u = t - CORTES[4], d = u * VEL, c = chegada(d + 3.6), k = limitar((u - 1.8) / 15.2), e = k * k * k * (k * (k * 6 - 15) + 10);
  const m = mix(k, e, 0.7);
  return { n: 5, pessoa: { ...c, y: calc(Math.min(c.z, 0)) + subidaRampa(c.x), d: d + 24, some: c.x > 17.5 }, cam: subida.getPoint(m), olho: alvo.getPoint(m), fov: mix(50, 46, m), espelho: PLANO_SUBIDA, lua: [130, 28, -110], bruma: mix(0.6, 0.55, m), expo: mix(0.74, 1.35, suave(0.25, 0.8, m)) };
}
export const janelaAcesa = (t) => { const u = t - T_JANELA; return u < 0 ? 0 : u < 0.08 ? 0.5 : u < 0.16 ? 0.15 : suave(0.16, 0.5, u); };
export const carrosEm = (t) => {
  if (t < CORTES[1]) return [{ x: 2.7, z: 92 - t * 9 }];
  if (t < CORTES[2]) return [];
  if (t < CORTES[3]) return [{ x: 2.6, z: 6 - (t - 11.5) * 9 }];
  if (t < CORTES[4]) return [{ x: 2.6, z: -105 - (t - 15) * 9 }];
  return [{ x: 2.6, z: 260 - (t - 20) * 13 }, { x: 2.6, z: 380 - (t - 20) * 12 }, { x: 2.6, z: 60 - (t - 20) * 14 }];
};
export { TORRES };
