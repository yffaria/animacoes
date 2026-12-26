// Utilidades: sorteio com semente fixa, relevo e luz dos postes.
import * as THREE from 'three';

export function sorteio(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { const t = limitar((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

// Eixos: a avenida corre em -Z (sentido bairro Floresta); +X é o lado direito, o do Monjolo.
// z = 0 é o cruzamento onde o viaduto termina. Unidade: metro.
export const VIADUTO = { ini: 400, fim: 0, arcoA: 105, arcoB: 45, alturaArco: 8.5, meia: 7.6 };
export const alturaRua = (z) => (z >= 0 ? 0 : Math.min(-z * 0.045, 14));
export const alturaChao = (z) => {
  if (z <= 0) return alturaRua(z);
  if (z < 18) return -8 * suave(0, 18, z);
  if (z < 370) return -8;
  return -8 * (1 - suave(370, 400, z));
};

// Cada poste ilumina os materiais por um laço no shader: dezenas de luzes sem custo de sombra.
const MAX = 96;
export const postes = {
  pos: { value: Array.from({ length: MAX }, () => new THREE.Vector4(0, -999, 0, 0)) },
  cor: { value: Array.from({ length: MAX }, () => new THREE.Vector3(1, 1, 1)) },
  n: { value: 0 },
};
export function novaLuz(x, y, z, forca, cor) {
  const i = postes.n.value++;
  if (i >= MAX) throw new Error('luzes demais');
  postes.pos.value[i].set(x, y, z, forca);
  postes.cor.value[i].set(...cor);
  return i;
}
export function iluminar(mat, extra) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uLuz = postes.pos; s.uniforms.uLuzCor = postes.cor; s.uniforms.uLuzN = postes.n;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec4 uLuz[${MAX}]; uniform vec3 uLuzCor[${MAX}]; uniform int uLuzN;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 P=-vViewPosition, V=normalize(vViewPosition), N=normal;
          float r=max(material.roughness,.08), a=r*r, a2=a*a;
          for(int i=0;i<${MAX};i++){ if(i>=uLuzN) break;
            vec3 L=(viewMatrix*vec4(uLuz[i].xyz,1.)).xyz-P; float d2=dot(L,L);
            if(d2>4900.) continue; L/=sqrt(d2);
            float nl=max(dot(N,L),0.); if(nl<=0.) continue;
            vec3 c=uLuzCor[i]*uLuz[i].w*nl/(5.+d2)*smoothstep(4900.,1200.,d2);
            vec3 H=normalize(L+V); float nh=max(dot(N,H),0.), nv=max(dot(N,V),.05);
            float dd=nh*nh*(a2-1.)+1.; float D=a2/(3.1416*dd*dd);
            float F=.04+.96*pow(1.-max(dot(H,V),0.),5.);
            reflectedLight.directDiffuse+=c*material.diffuseColor;
            reflectedLight.directSpecular+=c*min(D*F*.25/(nl*nv+.12),12.);
          } }`);
    extra?.(s);
  };
  mat.customProgramCacheKey = () => 'poste' + (extra ? extra.toString().length + mat.uuid : '');
  return mat;
}
export const fosco = (cor, rough = 0.9, extra = {}) => iluminar(new THREE.MeshStandardMaterial({ color: cor, roughness: rough, ...extra }));

// Malha com muitas cópias a partir de uma lista de {p, s, r, c}.
const tmp = new THREE.Object3D();
export function copias(geo, mat, lista, sombra = true) {
  const m = new THREE.InstancedMesh(geo, mat, lista.length);
  lista.forEach((it, i) => {
    tmp.position.set(...it.p); tmp.scale.set(...(it.s || [1, 1, 1])); tmp.rotation.set(...(it.r || [0, 0, 0]));
    tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix);
    if (it.c) m.setColorAt(i, it.c);
  });
  m.castShadow = m.receiveShadow = sombra;
  m.frustumCulled = false;
  return m;
}
export function textura(w, h, pintar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
