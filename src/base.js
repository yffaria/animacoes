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

// Contorno do Parque Municipal no mapa, em metros: começa colado ao viaduto, do lado direito de quem sobe para a Floresta.
const LIMITE = [[17, 445], [19, 299], [27, 293], [93, 293], [146, 274], [234, 218], [306, 172], [352, 128], [438, 128], [521, 185], [594, 258], [685, 341], [767, 431], [701, 506], [112, 512], [84, 500]];
export const noParque = (x, z) => { let d = false; for (let i = 0, j = LIMITE.length - 1; i < LIMITE.length; j = i++) { const [a, b] = LIMITE[i], [c, e] = LIMITE[j]; if (b > z !== e > z && x < ((c - a) * (z - b)) / (e - b) + a) d = !d; } return d; };
export const CENTRO = (x, z) => noParque(x, z) || (Math.abs(x) < 80 && z > 284 && z < 700) || (x < -60 && x > -136 && z > 478 && z < 520);
// Copas junto ao viaduto: [x, z, altura, raio, tem pisca-pisca]. Passam da altura do tabuleiro.
export const PARQUE = (() => { const R = sorteio(525), l = []; for (let z = 298; z < 444; z += 7) for (const [x, h] of [[20, 13], [29, 14.5], [39, 14], [51, 15]]) { const zz = z + (R() - 0.5) * 4; l.push([x + (R() - 0.5) * 4, zz, h + R() * 3 + (alturaChao(zz) < -4 ? 0 : -5.5), 4.4 + R() * 1.8, R() < 0.34]); } return l; })();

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
// Luzes que só a versão ao vivo usa: lá a escolha das mais próximas é feita a cada quadro, então a lista pode crescer.
export const luzesExtras = [];
// Reflexo do chão molhado: a cena espelhada entra como textura (ver main.js).
export const agua = { t: { value: null }, m: { value: new THREE.Matrix4() }, plano: { value: new THREE.Vector4(0, 1, 0, 0) }, sub: { value: 0 }, vivo: { value: 0 } }; // vivo = 1 troca o sorteio por borrão fixo, para um quadro só
export const obstaculos = []; // {x, z, r}: postes, troncos e carros parados, usados na versão interativa
export const molhados = []; // malhas escondidas enquanto o reflexo é desenhado
export const sombraDe = { value: [-1, -1, -1, -1] }; // índice do poste de cada mapa de sombra

export const RUIDO = `
  float rh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float rn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+1.),f.x),f.y); }
  float rf(vec2 p){ return rn(p)*.5+rn(p*2.03+7.1)*.27+rn(p*4.1+3.7)*.15+rn(p*8.3+1.3)*.08; }`;

// Trechos de superfície: rodam com a posição no mundo (Pw) antes da luz.
// Sem reflexo, só escurece e dá brilho: serve para malhas que também aparecem no espelho.
export const MOLHADO = (poca, brilho, reflete = true) => `
  { float po=rf(Pw.xz*vec2(.33,.2)+4.); float g=smoothstep(3.2,4.9,abs(Pw.x))*.10;
    po=max(po+g,.72*exp(-dot((Pw.xz-vec2(3.9,32.))/vec2(3.,8.),(Pw.xz-vec2(3.9,32.))/vec2(3.,8.))*.8)+.2*rf(Pw.xz*1.3));
    float pd=smoothstep(.60,.68,po)*${poca.toFixed(2)};
    vec3 Vv=normalize(vViewPosition); normal=normalize(mix(normal,nonPerturbedNormal,pd));
    diffuseColor.rgb*=mix(.62,.34,pd); roughnessFactor=mix(${brilho.toFixed(2)}+.16*rf(Pw.xz*.9),.07,pd);
${reflete ? `    float pl=dot(uAgPlano,vec4(Pw,1.)); float perto=smoothstep(.45,.1,abs(pl));
    if(perto>.0){
      float dist=length(vViewPosition), nv=max(dot(normal,Vv),0.);
      float F=mix((.035+.6*pow(1.-nv,4.))*.62,.03+.97*pow(1.-nv,5.),pd);
      vec2 on=vec2(rn(Pw.xz*3.1),rn(Pw.zx*3.7+9.))-.5; vec3 rc=vec3(0.);
      for(int k=0;k<4;k++){ // espalha mais na vertical, como no asfalto de verdade
        float a=rh(gl_FragCoord.xy+float(k)*17.3+uAgSub*5.7)-.5,b=rh(gl_FragCoord.yx+float(k)*9.1+uAgSub*3.1)-.5;
        if(uAgVivo>.5){ b=(float(k)-1.5)*.2; a=b*.6; }
        vec4 q=uAgM*vec4(Pw-nPw*pl,1.); vec2 e=q.xy/q.w+mix(vec2(a*.012,b*.13)+on*.012,on*.0035,pd);
        rc+=min(texture2D(uAgT,clamp(e,.002,.998),uAgVivo*mix(3.6,.0,pd)).rgb,vec3(6.)); }
      totalEmissiveRadiance+=(rc*.25+vec3(.022,.013,.006))*F*perto*mix(.75,1.,pd);
    }` : ''} }`;
// Manchas de chuva, escorrido e poeira nas paredes.
export const GASTO = (f) => `
  { float hz=abs(nPw.x)>abs(nPw.z)?Pw.z:Pw.x; float m=rf(vec2(hz*.35,Pw.y*.22)+nPw.xz*7.), e=rn(vec2(hz*5.,Pw.y*.16)); float r2=rf(vec2(hz,Pw.y)*3.);
    diffuseColor.rgb*=1.-${f.toFixed(2)}*(smoothstep(.35,.75,m)*.55+smoothstep(.55,.95,e)*.4+(r2-.5)*.35); }`;

export function iluminar(mat, extra, trecho = '') {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLuz: postes.pos, uLuzCor: postes.cor, uLuzN: postes.n, uSomb: sombraDe, uAgT: agua.t, uAgM: agua.m, uAgPlano: agua.plano, uAgSub: agua.sub, uAgVivo: agua.vivo });
    const sb = [0, 1, 2, 3].map((i) => `sb[${i}]=receiveShadow?getShadow(spotShadowMap[${i}],spotLightShadows[${i}].shadowMapSize,1.,spotLightShadows[${i}].shadowBias,spotLightShadows[${i}].shadowRadius,vSpotLightCoord[${i}]):1.;`).join('\n');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec4 uLuz[${MAX}]; uniform vec3 uLuzCor[${MAX}]; uniform int uLuzN; uniform int uSomb[4];
        uniform sampler2D uAgT; uniform mat4 uAgM; uniform vec4 uAgPlano; uniform float uAgSub,uAgVivo; ${RUIDO}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${trecho && `{ vec3 Pw=transpose(mat3(viewMatrix))*(-vViewPosition-viewMatrix[3].xyz), nPw=transpose(mat3(viewMatrix))*nonPerturbedNormal; ${trecho} }`}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 P=-vViewPosition, V=normalize(vViewPosition), N=normal;
          float r=max(material.roughness,.08), a=r*r, a2=a*a;
          float sb[4]; sb[0]=sb[1]=sb[2]=sb[3]=1.;
          #if defined(USE_SHADOWMAP) && NUM_SPOT_LIGHT_SHADOWS == 4
          ${sb}
          #endif
          for(int i=0;i<${MAX};i++){ if(i>=uLuzN) break;
            vec3 L=(viewMatrix*vec4(uLuz[i].xyz,1.)).xyz-P; float d2=dot(L,L);
            if(d2>4900.) continue; L/=sqrt(d2);
            float nl=max(dot(N,L),0.); if(nl<=0.) continue;
            for(int k=0;k<4;k++) if(uSomb[k]==i) nl*=sb[k];
            vec3 c=uLuzCor[i]*uLuz[i].w*nl/(5.+d2)*smoothstep(4900.,1200.,d2);
            vec3 H=normalize(L+V); float nh=max(dot(N,H),0.), nv=max(dot(N,V),.05);
            float dd=nh*nh*(a2-1.)+1.; float D=a2/(3.1416*dd*dd);
            float F=.04+.96*pow(1.-max(dot(H,V),0.),5.);
            reflectedLight.directDiffuse+=c*material.diffuseColor;
            reflectedLight.directSpecular+=c*min(D*F*.25/(nl*nv+.12),12.);
          } }`);
    extra?.(s);
  };
  mat.customProgramCacheKey = () => 'poste' + trecho + (extra ? mat.uuid : '');
  return mat;
}
export const fosco = (cor, rough = 0.9, extra = {}, trecho = '') => iluminar(new THREE.MeshStandardMaterial({ color: cor, roughness: rough, ...extra }), null, trecho);

// Malha com muitas cópias a partir de uma lista de {p, s, r, c}.
const tmp = new THREE.Object3D();
export const blocos = { lado: 0 }; // ao vivo: listas grandes são cortadas em quadras, e a que está fora da tela não é desenhada
export function copias(geo, mat, lista, sombra = true, depois) {
  if (blocos.lado && lista.length > 300) {
    const q = new Map(), g = new THREE.Group(); lista.forEach((it) => { const k = Math.floor(it.p[0] / blocos.lado) + '|' + Math.floor(it.p[2] / blocos.lado); q.has(k) ? q.get(k).push(it) : q.set(k, [it]); });
    for (const l of q.values()) { const m = uma(depois ? geo.clone() : geo, mat, l, sombra); depois?.(m, l); m.frustumCulled = true; m.computeBoundingSphere(); g.add(m); } return g;
  }
  const m = uma(geo, mat, lista, sombra); depois?.(m, lista); return m;
}
function uma(geo, mat, lista, sombra) {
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
