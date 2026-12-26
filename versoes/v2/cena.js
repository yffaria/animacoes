// Cenário: Viaduto Santa Tereza, avenida Assis Chateaubriand, as duas torres e a cidade em volta.
import * as THREE from 'three';
import { sorteio, suave, mix, VIADUTO as V, alturaRua, alturaChao, novaLuz, fosco, iluminar, copias, textura } from './base.js';

const QUENTE = [1.0, 0.66, 0.33], RUA = [1.0, 0.78, 0.52];
export const TORRES = [
  { x: 35, z: -125 }, // mais perto da avenida
  { x: 62, z: -95 },
];
export const TORRE = { andares: 18, pe: 2.95, larg: 26, prof: 26, base: 5.2 };
// Medidas tiradas do Street View de dez/2022 (número 525): a portaria fica recuada, no alto de uma rampa.
export const PORTAO = { x: 15, z: -113 };
export const NIVEL = 2.3; // o jardim e as torres ficam acima da calçada
export const subidaRampa = (x) => 0.95 * Math.min(1, Math.max(0, (x - 9.6) / 5));

export function criarCena() {
  const cena = new THREE.Scene();
  cena.fog = new THREE.FogExp2('#131a30', 0.0016);
  cena.add(new THREE.HemisphereLight('#5a6fa8', '#2a2230', 0.75));
  const lua = new THREE.DirectionalLight('#8fa6e0', 0.75);
  lua.castShadow = true; lua.shadow.mapSize.set(4096, 4096); lua.shadow.bias = -0.0004; lua.shadow.normalBias = 0.05;
  cena.add(lua, lua.target);
  const halos = []; // brilhos das lâmpadas
  ceu(cena); terreno(cena); viaduto(cena, halos); avenida(cena, halos);
  const janelaCasa = torres(cena, halos);
  cidade(cena, halos); condominio(cena, halos); arvores(cena);
  const carros = criarCarros(cena);
  cena.add(brilhos(halos));
  return { cena, lua, janelaCasa, carros };
}

function ceu(cena) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
      float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.);
        vec3 c=mix(vec3(.062,.060,.105),vec3(.012,.022,.062),smoothstep(0.,.55,y));
        c+=vec3(.12,.058,.028)*exp(-y*9.);
        vec2 q=v.xz/(y+.22); float nu=smoothstep(.46,.8,fb(q*1.5+3.));
        c=mix(c,vec3(.085,.075,.10)*(1.+.6*exp(-y*5.)),nu*.6*smoothstep(.02,.2,y));
        vec2 g=vec2(atan(v.z,v.x)*130.,asin(v.y)*130.); vec2 id=floor(g); float r=h(id);
        vec2 o=fract(g)-.5-(vec2(h(id+3.),h(id+9.))-.5)*.6;
        c+=step(.982,r)*exp(-dot(o,o)*60.)*(.25+.75*h(id+5.))*smoothstep(.08,.35,y)*(1.-nu)*vec3(.8,.88,1.);
        gl_FragColor=vec4(c,1.); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; cena.add(s);
  cena.userData.ceu = s;
  // Morros ao fundo, só silhueta.
  const R = sorteio(5), pts = [], N = 180; const fases = [R() * 6, R() * 6, R() * 6];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, r = 1750;
    const h = 70 + 55 * Math.sin(a * 3 + fases[0]) + 28 * Math.sin(a * 7 + fases[1]) + 12 * Math.sin(a * 17 + fases[2]) + 45;
    pts.push(Math.cos(a) * r, -40, Math.sin(a) * r, Math.cos(a) * r, Math.max(25, h), Math.sin(a) * r);
  }
  const g = new THREE.BufferGeometry(), idx = [];
  for (let i = 0; i < N; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx);
  cena.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#0d1122', side: THREE.DoubleSide, fog: false })));
}

// Faixa que acompanha a altura da rua.
function faixa(x0, x1, z0, z1, dy, mat, passo = 6, uv = 4) {
  const n = Math.max(1, Math.ceil(Math.abs(z1 - z0) / passo)), p = [], u = [], ix = [];
  for (let i = 0; i <= n; i++) {
    const z = mix(z0, z1, i / n), y = alturaRua(z) + dy;
    p.push(x0, y, z, x1, y, z); u.push(x0 / uv, z / uv, x1 / uv, z / uv);
    if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

const ruido = (semente, base, varia, manchas) => {
  const R = sorteio(semente);
  const t = textura(512, 512, (c, w, h) => {
    const im = c.createImageData(w, h);
    for (let i = 0; i < w * h; i++) { const v = base + (R() - 0.5) * varia; im.data.set([v, v, v, 255], i * 4); }
    c.putImageData(im, 0, 0);
    for (let i = 0; i < manchas; i++) {
      const x = R() * w, y = R() * h, r = 15 + R() * 70, g = c.createRadialGradient(x, y, 0, x, y, r), v = R() > 0.5 ? 255 : 0;
      g.addColorStop(0, `rgba(${v},${v},${v},.10)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = g;
      for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { c.setTransform(1, 0, 0, 1, ox, oy); c.fillRect(x - r, y - r, 2 * r, 2 * r); }
      c.setTransform(1, 0, 0, 1, 0, 0);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

function terreno(cena) {
  const g = new THREE.PlaneGeometry(2400, 2400, 100, 300); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, alturaChao(p.getZ(i)) - 0.12);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, fosco('#3b3d44', 1)); m.receiveShadow = true; cena.add(m);
  // Pátio ferroviário sob os arcos.
  cena.add(caixa(900, 0.1, 78, fosco('#4a3f38', 1), 0, -8.02, 72));
  const tr = [], dorm = [];
  for (const z of [48, 54, 62, 68, 78, 84, 96, 102]) {
    for (const d of [-0.7, 0.7]) tr.push({ p: [0, -7.85, z + d], s: [900, 0.16, 0.08] });
    for (let x = -160; x < 220; x += 0.9) dorm.push({ p: [x, -7.95, z], s: [0.25, 0.1, 2.4] });
  }
  const cubo = new THREE.BoxGeometry(1, 1, 1);
  cena.add(copias(cubo, fosco('#9aa0a8', 0.35, { metalness: 0.4 }), tr), copias(cubo, fosco('#3a2f28', 1), dorm));
}
function caixa(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m;
}

function poste(cena, halos, lista, sem = 0) {
  // Postes antigos: coluna vermelha com dois globos, como na foto.
  const ferro = fosco('#8e3f4c', 0.55), P = { base: [], fuste: [], anel: [], braco: [], ponta: [] }, globo = [], tampa = [];
  for (const { x, y, z } of lista) {
    P.base.push({ p: [x, y + 0.55, z], s: [0.2, 1.1, 0.2] }); P.fuste.push({ p: [x, y + 3.1, z], s: [0.085, 4.6, 0.085] });
    P.fuste.push({ p: [x, y + 5.9, z], s: [0.05, 1.2, 0.05] });
    for (const [h, s] of [[1.12, 0.2], [1.3, 0.14], [3.3, 0.13], [4.0, 0.15], [5.35, 0.12]]) P.anel.push({ p: [x, y + h, z], s: [s, 0.07, s] });
    P.ponta.push({ p: [x, y + 6.6, z], s: [0.08, 0.16, 0.08] });
    P.braco.push({ p: [x, y + 4.05, z], s: [0.045, 0.06, 1.3] });
    for (const d of [-0.6, 0.6]) {
      P.fuste.push({ p: [x, y + 4.2, z + d], s: [0.06, 0.3, 0.06] });
      globo.push({ p: [x, y + 4.72, z + d], s: [0.21, 0.36, 0.21] }); tampa.push({ p: [x, y + 5.08, z + d], s: [0.15, 0.2, 0.15] });
      halos.push({ p: [x, y + 4.74, z + d], c: QUENTE, t: 2.0, f: 0.3 });
    }
    novaLuz(x, y + 4.72, z, 26, QUENTE);
  }
  const cil = new THREE.CylinderGeometry(1, 1, 1, 14), cubo = new THREE.BoxGeometry(1, 1, 1), esf = new THREE.SphereGeometry(1, 18, 14);
  cena.add(copias(new THREE.CylinderGeometry(0.7, 1, 1, 8), ferro, P.base), copias(cil, ferro, P.fuste), copias(cil, ferro, P.anel), copias(cubo, ferro, P.braco), copias(esf, ferro, P.ponta));
  cena.add(copias(new THREE.ConeGeometry(1, 1, 12), ferro, tampa, false));
  cena.add(copias(esf, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.4, 1.4) }), globo, false));
}

let asfalto, calcada, concreto, concretoTex;
function materiais() {
  if (asfalto) return;
  asfalto = fosco('#4a4b50', 0.42, { map: ruido(1, 150, 70, 60), bumpMap: ruido(2, 128, 160, 0), bumpScale: 0.6 });
  calcada = fosco('#8c8780', 0.72, { map: ruido(3, 190, 40, 80) });
  concreto = fosco('#77736b', 0.92); concretoTex = fosco('#8f8a80', 0.92, { map: ruido(4, 190, 36, 120) });
}

function viaduto(cena, halos) {
  materiais();
  const cubo = new THREE.BoxGeometry(1, 1, 1), M = V.meia;
  const L = V.ini - V.fim, meio = (V.ini + V.fim) / 2;
  cena.add(faixa(-5.2, 5.2, 440, 0, 0.02, asfalto), faixa(-6.6, 6.6, 0, -330, 0.02, asfalto), faixa(-1200, 1200, 440, 460, 0.0, asfalto, 20));
  for (const l of [-1, 1]) {
    cena.add(faixa(l < 0 ? -M : 5.2, l < 0 ? -5.2 : M, V.ini, 0, 0.17, calcada));
    cena.add(caixa(0.18, 0.19, L, fosco('#a39d92', 0.8), l * 5.2, 0.095, meio));
    cena.add(caixa(0.5, 1.3, L, concreto, l * (M + 0.05), -0.75, meio)); // viga lateral
  }
  cena.add(caixa(2 * M, 0.5, L, concreto, 0, -0.35, meio));
  // Pilares.
  const pil = [];
  for (let z = 20; z < 390; z += 18) if (z < V.arcoB - 4 || z > V.arcoA + 4) for (const x of [-5.5, 0, 5.5]) pil.push({ p: [x, -4.3, z], s: [0.9, 7.6, 0.9] });
  for (const z of [V.arcoA, V.arcoB]) for (const x of [-M, M]) pil.push({ p: [x, -4.3, z], s: [1.6, 7.6, 2.6] });
  // Guarda-corpo com vãos inclinados, como o da foto.
  const bal = [];
  for (const x of [-M, M]) {
    for (let z = 1; z < V.ini; z += 0.42) bal.push({ p: [x, 0.6, z], s: [0.15, 0.72, 0.13], r: [Math.floor(z / 0.42) % 2 ? 0.3 : -0.3, 0, 0] });
    for (let z = 0; z <= V.ini; z += 4.2) bal.push({ p: [x, 0.62, z], s: [0.34, 1.12, 0.36] });
    bal.push({ p: [x, 1.04, meio], s: [0.3, 0.15, L] }, { p: [x, 0.24, meio], s: [0.28, 0.14, L] });
  }
  cena.add(copias(cubo, concreto, pil), copias(cubo, concreto, bal));
  // Um par de arcos sobre a linha do trem, com pendurais verticais.
  const c = (V.arcoA + V.arcoB) / 2, s = (V.arcoA - V.arcoB) / 2;
  const yArco = (z) => V.alturaArco * (1 - ((z - c) / s) ** 2);
  const pend = [];
  for (const x of [-M - 0.1, M + 0.1]) {
    const f = new THREE.Shape(), n = 60;
    for (let i = 0; i <= n; i++) { const z = c - s - 0.6 + (2 * s + 1.2) * (i / n), y = V.alturaArco * (1 - ((z - c) / (s + 0.6)) ** 2) + 0.35; i ? f.lineTo(z, y) : f.moveTo(z, y); }
    for (let i = n; i >= 0; i--) { const z = c - s + 1.2 + (2 * s - 2.4) * (i / n); f.lineTo(z, (V.alturaArco - 0.95) * (1 - ((z - c) / (s - 1.2)) ** 2) - 0.1); }
    const g = new THREE.ExtrudeGeometry(f, { depth: 0.85, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 4 });
    g.scale(1, 1, 1); g.rotateY(-Math.PI / 2); // (z,y,prof) -> mundo
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
    const m = new THREE.Mesh(g, concretoTex); m.position.x = x + 0.425; m.castShadow = m.receiveShadow = true; cena.add(m);
    for (let z = V.arcoB + 3; z < V.arcoA - 2; z += 2.9) { const h = yArco(z) - 0.6; if (h > 0.6) pend.push({ p: [x, h / 2, z], s: [0.42, h, 0.42] }); }
  }
  cena.add(copias(cubo, concreto, pend));
  // Pintura do asfalto.
  const tinta = fosco('#d9d6cc', 0.6), tr = [];
  for (let z = 395; z > -320; z -= 8) tr.push(faixa(-0.07, 0.07, z, z - 3.4, 0.035, tinta));
  tr.push(faixa(-4.75, -4.62, 400, 6, 0.035, tinta), faixa(4.62, 4.75, 400, 6, 0.035, tinta));
  for (let x = -4.6; x < 4.6; x += 0.9) tr.push(faixa(x, x + 0.45, -1, -4.5, 0.036, tinta));
  tr.forEach((m) => cena.add(m));
  const lista = [];
  for (let i = 0; i < 19; i++) for (const x of [-M + 0.45, M - 0.45]) lista.push({ x, y: 0.17, z: 8 + i * 21 });
  poste(cena, halos, lista);
}

function avenida(cena, halos) {
  // Trecho em subida depois do cruzamento.
  const muro = fosco('#a59a88', 0.9), meiofio = fosco('#a39d92', 0.8);
  cena.add(faixa(-400, 400, 0, -9, 0.0, asfalto, 3));
  for (const l of [-1, 1]) {
    const a = l * 6.6, b = l * 9.6;
    cena.add(faixa(Math.min(a, b), Math.max(a, b), -9, -330, 0.17, calcada), faixa(Math.min(a, a + l * 0.16), Math.max(a, a + l * 0.16), -9, -330, 0.19, meiofio));
  }
  // Muros baixos dos lotes vizinhos.
  const ms = [];
  for (let z = -14; z > -320; z -= 4) for (const l of [-1, 1]) {
    if (l > 0 && z < -60 && z > -146) continue;
    ms.push({ p: [l * 9.85, alturaRua(z) + 0.9, z], s: [0.25, 2.2, 4.05] });
  }
  const cubo = new THREE.BoxGeometry(1, 1, 1); cena.add(copias(cubo, muro, ms));
  // Iluminação moderna da avenida.
  const haste = fosco('#6b6f78', 0.5), h = [];
  for (let i = 0; i < 8; i++) for (const l of [-1, 1]) {
    const z = -8 - i * 30 - (l > 0 ? 0 : 15), y = alturaRua(z);
    h.push({ p: [l * 7.1, y + 4, z], s: [0.13, 8, 0.13] }, { p: [l * 6.2, y + 8, z], s: [1.9, 0.09, 0.09] }, { p: [l * 5.3, y + 7.97, z], s: [0.6, 0.1, 0.26] });
    halos.push({ p: [l * 5.3, y + 7.88, z], c: RUA, t: 2.2, f: 0.45 });
    novaLuz(l * 5.3, y + 7.8, z, 62, RUA);
  }
  cena.add(copias(cubo, haste, h));
}

function torres(cena, halos) {
  // Fachada conforme o Street View: creme, faixas cinza-azuladas, floreira sob cada janela, 18 fileiras de janelas.
  const creme = fosco('#e9e1c6', 0.85, { emissive: '#efe0bd', emissiveIntensity: 0.022 }), azul = fosco('#a0a298', 0.85, { emissive: '#a0a298', emissiveIntensity: 0.02 });
  const friso = fosco('#d8cfab', 0.85), esc = fosco('#5b5d60', 0.7);
  const T = TORRE, H = T.andares * T.pe + T.base, cubo = new THREE.BoxGeometry(1, 1, 1), R = sorteio(77);
  const corpos = [], frisos = [], azuis = [], lajes = [], jan = [], topos = []; let casa = null;
  const cortina = textura(128, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(1, '#a89c8c'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) { c.fillStyle = `rgba(60,40,20,${i % 2 ? 0.16 : 0.02})`; c.fillRect(i * 3, 0, 3, 128); c.fillRect(128 - i * 3, 0, 3, 128); }
    c.fillStyle = '#17181c'; c.fillRect(0, 0, 128, 5);
  });
  const acesa = () => {
    const r = R(); if (r > 0.38) return new THREE.Color(0.035, 0.045, 0.075).multiplyScalar(0.6 + R());
    const k = 0.55 + R() * 0.75; return r < 0.05 ? new THREE.Color(0.55, 0.75, 1.0).multiplyScalar(k) : new THREE.Color(1.35, 0.78 + R() * 0.16, 0.36 + R() * 0.16).multiplyScalar(k);
  };
  const caix = []; // esquadrias claras
  TORRES.forEach((t, ti) => {
    const y0 = alturaChao(t.z) + NIVEL, W = T.larg, D = T.prof, ala = 9.4, alaD = 8.4, rec = 3.2;
    const bx = (w, h, d, x, y, z, L = corpos) => L.push({ p: [t.x + x, y0 + y, t.z + z], s: [w, h, d] });
    bx(W - 2 * rec, H - 1.2, D - 2 * rec, 0, (H - 1.2) / 2 - 1.5, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const ax = sx * (W / 2 - ala / 2), az = sz * (D / 2 - alaD / 2);
      bx(ala, H + 1.5, alaD, ax, H / 2 - 0.75, az);
      bx(ala + 0.3, 1.0, alaD + 0.3, ax, H + 0.45, az, azuis); // platibanda
      // Faces da avenida: faixa larga na quina, coluna creme com janela, faixa estreita.
      const hz = H + 0.5, cy = H / 2 - 1.2 + 0.6;
      bx(0.1, hz, 2.7, sx * (W / 2 + 0.03), cy, sz * (D / 2 - 1.35), azuis);
      bx(0.1, hz, 1.6, sx * (W / 2 + 0.03), cy, sz * (D / 2 - alaD + 0.8), azuis);
      // Faces do viaduto: faixas estreitas nas bordas de cada ala.
      bx(1.1, hz, 0.1, sx * (W / 2 - 0.55), cy, sz * (D / 2 + 0.03), azuis);
      bx(1.0, hz, 0.1, sx * (W / 2 - ala + 0.5), cy, sz * (D / 2 + 0.03), azuis);
    }
    topos.push({ p: [t.x, y0 + H - 0.4, t.z], s: [1, 1, 1] }); // topo chanfrado
    bx(W + 2, 1.8, D + 2, 0, -0.75, 0, lajes);
    halos.push({ p: [t.x, y0 + H + 2.2, t.z], c: [1, 0.12, 0.08], t: 1.8, f: 0.7 });
    const janela = (x, y, z, rot, w, h, floreira) => {
      const n = [Math.round(Math.sin(rot)), Math.round(Math.cos(rot))], P = (d, dy, lat = 0) => [t.x + x + n[0] * d + n[1] * lat, y0 + y + dy, t.z + z + n[1] * d - n[0] * lat];
      const S = (ww, hh, dd) => (n[0] ? [dd, hh, ww] : [ww, hh, dd]);
      const it = { p: P(0.1, 0), s: [w, h, 1], r: [0, rot, 0], c: acesa() }; jan.push(it);
      for (const l of [-w / 2, 0, w / 2]) caix.push({ p: P(0.12, 0, l), s: S(0.07, h, 0.09) });
      for (const dy of [-h / 2, h * 0.2, h / 2]) caix.push({ p: P(0.12, dy), s: S(w + 0.07, 0.06, 0.09) });
      if (floreira) frisos.push({ p: P(0.3, -h / 2 - 0.42), s: S(w + 0.45, 0.5, 0.6) });
      return it;
    };
    for (let f = 0; f < T.andares; f++) {
      const y = T.base + f * T.pe - 0.2, topo = f === T.andares - 1;
      for (const s of [-1, 1]) {
        const rz = s > 0 ? 0 : Math.PI, rx = (s * Math.PI) / 2;
        for (const x of [-10.2, -6.4, 6.4, 10.2]) {
          const j = janela(x, y, s * (D / 2), rz, 1.55, 1.4, true);
          if (ti === 0 && s < 0 && f === 13 && x === -6.4) { casa = j; j.c.setRGB(0.02, 0.025, 0.045); }
        }
        for (const x of [-2.6, 0, 2.6]) janela(x, y, s * (D / 2 - rec), rz, x ? 1.0 : 1.3, 0.85, false);
        for (const l of [-1, 1]) {
          janela(s * (W / 2), y, l * (D / 2 - 4.75), rx, 1.75, 1.4, true);
          janela(s * (W / 2), y + 0.35, l * (D / 2 - 1.2), rx, 0.8, 0.6, false);
          janela(s * (W / 2 - rec), y, l * 2.2, rx, topo ? 2.9 : 2.0, 1.3, !topo);
        }
      }
    }
  });
  cena.add(copias(cubo, creme, corpos), copias(cubo, friso, frisos), copias(cubo, azul, azuis), copias(cubo, esc, lajes), copias(cubo, fosco('#d9dad6', 0.6), caix));
  const chanfro = new THREE.CylinderGeometry(3.4, 8.2, 4.4, 8, 1).toNonIndexed(); chanfro.rotateY(Math.PI / 8); chanfro.computeVertexNormals(); cena.add(copias(chanfro, creme, topos));
  const plano = new THREE.PlaneGeometry(1, 1), mj = new THREE.MeshBasicMaterial({ map: cortina });
  const mjan = copias(plano, mj, jan, false); cena.add(mjan);
  const iCasa = jan.indexOf(casa);
  for (const t of TORRES) for (const d of [-8, 8]) {
    const y = alturaChao(t.z) + NIVEL + 1;
    novaLuz(t.x + d, y, t.z + 21, 30, QUENTE); novaLuz(t.x + d, y, t.z - 21, 30, QUENTE); novaLuz(t.x - 18.5, y, t.z + d, 20, QUENTE);
  }

  const base = new THREE.Color(0.02, 0.025, 0.045), viva = new THREE.Color(5.2, 3.1, 1.25), cc = new THREE.Color();
  return {
    pos: new THREE.Vector3(...casa.p),
    acender: (k) => { mjan.setColorAt(iCasa, cc.lerpColors(base, viva, k)); mjan.instanceColor.needsUpdate = true; },
  };
}

// Malha em rampa entre dois x, acompanhando a rua.
function rampa(x0, x1, z0, z1, h0, h1, mat, uv = 3) {
  const n = Math.ceil(Math.abs(z1 - z0)), p = [], u = [], ix = [];
  for (let i = 0; i <= n; i++) {
    const z = mix(z0, z1, i / n), y = alturaRua(z); p.push(x0, y + h0, z, x1, y + h1, z); u.push(x0 / uv, z / uv, x1 / uv, z / uv);
    if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

function condominio(cena, halos) {
  // Portaria real do número 525: marquise de pedra com o letreiro, vidro, porta, dois portões verdes e rampa listrada.
  const cubo = new THREE.BoxGeometry(1, 1, 1), X = PORTAO.x, y = alturaRua(PORTAO.z) + 0.95, R = sorteio(55);
  const pedra = fosco('#b9b4a8', 0.6, { map: ruido(21, 205, 50, 160) }), lisa = fosco('#a29d92', 0.7), verde = fosco('#1f4a3c', 0.5), vidro = fosco('#0d1414', 0.12), cinza = fosco('#8d8c86', 0.85);
  const murop = fosco('#86837a', 0.95, { map: textura(256, 256, (c) => { // muro de pedra
    c.fillStyle = '#5a5046'; c.fillRect(0, 0, 256, 256); const r = sorteio(3);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 7; i++) { const v = 150 + r() * 90; c.fillStyle = `rgb(${v},${v * 0.92},${v * 0.8})`; c.beginPath(); c.roundRect(i * 40 + (j % 2) * 20 + 2, j * 32 + 2, 36 - r() * 5, 28 - r() * 3, 7); c.fill(); }
  }) });
  const gramado = fosco('#4a5c33', 1, { map: ruido(8, 175, 90, 60) }), lista = [], barras = [];
  const add = (w, h, d, x, yy, z, m) => { const o = caixa(w, h, d, m, x, yy, z); cena.add(o); return o; };
  // Rampa de pedra com faixas claras e escuras.
  cena.add(rampa(9.6, X + 4, -103.8, -114.2, 0.19, 1.14, fosco('#b8b2a4', 0.8, { map: ruido(22, 180, 90, 80) })));
  for (let z = -104.6; z > -113; z -= 1.75) cena.add(rampa(9.7, X - 0.4, z, z - 0.8, 0.215, 1.115, fosco('#6d655a', 0.85)));
  // Marquise e pilares.
  const zE = -120.4, zD = -104.4, zm = (zE + zD) / 2;
  add(1.0, 0.85, zE - zD, X, y + 3.55, zm, pedra).scale.z = -1; add(5, 0.25, 16, X + 2.6, y + 3.85, zm, cinza);
  for (const z of [-118.4, -115.9, -113.75, -112.15, -108.55, -104.7]) add(0.6, 3.2, 0.42, X, y + 1.55, z, lisa);
  add(0.3, 3.1, 2.0, X + 0.1, y + 1.55, -119.5, cinza); add(0.3, 1.1, 1.8, X, y + 0.5, -114.8, pedra);
  add(0.06, 2.9, 2.2, X + 0.15, y + 1.6, -117.15, vidro); add(0.06, 1.7, 1.8, X + 0.15, y + 2.1, -114.8, vidro);
  add(0.3, 0.6, 1.3, X, y + 2.85, -112.95, pedra); add(0.12, 0.08, 2.2, X - 0.02, y + 1.0, -117.15, fosco('#7a4a2c', 0.6));
  // Interior aceso da portaria e túnel da garagem.
  add(0.1, 3.1, 6.4, X + 3.6, y + 1.55, -115.2, fosco('#c9bfa8', 0.8)); add(3.6, 0.1, 6.4, X + 1.9, y + 0.03, -115.2, fosco('#8a8073', 0.5));
  add(0.4, 3.6, 8.4, X + 5, y + 1.4, -108.2, fosco('#15171a', 0.9)); add(5, 0.6, 7.4, X + 2.6, y + 3.3, -108.4, cinza);
  novaLuz(X + 1.8, y + 2.7, -115.2, 5.5, [1, 0.86, 0.66]);
  // Letreiro em relevo.
  const placa = (w, h, texto, tam, x, yy, z) => {
    const t = textura(1024, Math.round((1024 * h) / w), (c, W2, H2) => {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${tam}px "Snell Roundhand", "Brush Script MT", cursive`;
      if (texto === '525') c.font = `700 ${tam}px "Avenir Next", sans-serif`;
      c.fillStyle = 'rgba(255,250,235,.95)'; c.fillText(texto, W2 / 2 - 4, H2 / 2 - 4); c.fillStyle = '#2c2823'; c.fillText(texto, W2 / 2 + 3, H2 / 2 + 3); c.fillStyle = '#4a443b'; c.fillText(texto, W2 / 2, H2 / 2);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fosco('#ffffff', 0.7, { map: t, transparent: true, depthWrite: false })); m.rotation.y = -Math.PI / 2; m.position.set(x, yy, z); m.renderOrder = 1; cena.add(m);
  };
  placa(6.6, 0.8, 'Parque Monjolo', 116, X - 0.52, y + 3.55, -116); placa(1.1, 0.5, '525', 400, X - 0.17, y + 2.86, -112.95);
  // Globos da marquise e do jardim.
  const globos = [], g = (x, yy, z, f) => { globos.push({ p: [x, yy, z], s: [0.2, 0.2, 0.2] }); halos.push({ p: [x, yy, z], c: QUENTE, t: 1.5, f: 0.28 }); novaLuz(x - 0.25, yy, z, f, QUENTE); };
  g(X - 0.75, y + 3.35, -119.5, 7); g(X - 0.75, y + 3.35, -112.2, 9); g(X - 0.75, y + 3.35, -105, 7);
  const zp = -118.2, yb = alturaRua(zp) + 0.6; add(0.08, 2.3, 0.08, 11.2, yb + 1.1, zp, verde); g(11.2, yb + 2.4, zp, 10);
  cena.add(copias(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.3, 1.5) }), globos, false));
  // Semáforos da garagem.
  for (const z of [-110.3, -106.6]) { add(0.12, 0.3, 0.75, X - 0.55, y + 3.6, z, fosco('#15171a', 0.6)); for (const [d, c] of [[-0.18, [2.5, 0.15, 0.1]], [0.18, [0.005, 0.02, 0.01]]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) })); m.rotation.y = -Math.PI / 2; m.position.set(X - 0.62, y + 3.6, z + d); cena.add(m); } }
  // Portões e gradil verdes.
  const portao = (a, b) => { for (let z = a; z > b; z -= 0.16) barras.push({ p: [X - 0.05, y + 1.55, z], s: [0.035, 3.05, 0.035] }); for (const h of [0.12, 1.15, 2.2, 3.05]) barras.push({ p: [X - 0.05, y + h, (a + b) / 2], s: [0.06, 0.08, a - b] }); };
  portao(-104.95, -108.3); portao(-108.8, -111.9);
  for (const [a, b] of [[-84, -104], [-121, -146]]) for (let z = a; z > b; z -= 0.17) {
    const yy = alturaRua(z) + NIVEL; barras.push({ p: [X + 0.3, yy + 0.85, z], s: [0.03, 1.7, 0.03] });
  }
  for (const [a, b] of [[-84, -104], [-121, -146]]) for (let z = a - 1; z > b; z -= 2) for (const h of [0.15, 1.55]) barras.push({ p: [X + 0.3, alturaRua(z) + NIVEL + h, z], s: [0.05, 0.05, 2.02] });
  cena.add(copias(cubo, verde, barras));
  // Canteiros em declive, muro de pedra e nível do jardim.
  cena.add(rampa(9.6, X, -84, -103.8, 0.2, 1.15, gramado), rampa(9.6, X, -114.2, -146, 0.2, 1.15, gramado));
  cena.add(faixa(X + 0.4, 84, -78, -104.4, NIVEL, gramado), faixa(X + 5.2, 84, -104.4, -120.4, NIVEL, gramado), faixa(X + 0.4, 84, -120.4, -148, NIVEL, gramado));
  for (const [a, b] of [[-84, -104], [-120.5, -146]]) for (let z = a - 1; z > b; z -= 2) lista.push({ p: [X + 0.25, alturaRua(z) + NIVEL - 0.65, z], s: [0.4, 1.5, 2.04] });
  for (const [x, a, b] of [[9.75, -114.3, -122], [12.2, -114.3, -120]]) for (let z = a - 0.5; z > b; z -= 1) lista.push({ p: [x, alturaRua(z) + (x > 10 ? 0.75 : 0.35), z], s: [0.3, 0.6, 1.02] });
  for (const z of [-103.7, -114.25]) for (let x = 9.8; x < X; x += 0.8) lista.push({ p: [x, alturaRua(z) + 0.2 + subidaRampa(x), z], s: [0.82, 0.45, 0.28] });
  cena.add(copias(cubo, murop, lista));
  // Vizinho do lado do viaduto: painéis vazados cor de laranja sobre fundo verde.
  const ripas = [], fx = 10.9, laranja = fosco('#8f5a3c', 0.85);
  add(13, 5.2, 19, fx + 6.6, alturaRua(-73) + 2.4, -73, fosco('#2b3b33', 0.95)); add(15, 0.3, 21, fx + 6.4, alturaRua(-73) + 5.6, -73, fosco('#74787c', 0.6));
  for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) if (R() < 0.68) { const v = R() < 0.5; for (let k = 0; k < 5; k++) ripas.push({ p: [fx, alturaRua(-73) + 1 + j * 1.6 + (v ? 0 : (k - 2) * 0.3), -64.8 - i * 1.65 + (v ? (k - 2) * 0.3 : 0)], s: v ? [0.14, 1.5, 0.2] : [0.14, 0.2, 1.5] }); }
  cena.add(copias(cubo, laranja, ripas));
  novaLuz(8.6, alturaRua(-73) + 3.6, -73, 16, QUENTE);
  palmeiras(cena);
  estacionados(cena);
}

function palmeiras(cena) {
  const R = sorteio(64), folhas = [], tron = [];
  const t = textura(128, 512, (c) => { c.strokeStyle = '#7f9a52'; c.lineCap = 'round'; for (let y = 14; y < 505; y += 9) { const l = 60 * Math.sin(Math.min(1, (512 - y) / 130 + 0.12) * 1.57) * (0.55 + 0.45 * Math.min(1, y / 160)); c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(64, y); c.lineTo(64 + s * l, Math.max(2, y - 24)); c.stroke(); } } c.strokeStyle = '#a9b070'; c.lineWidth = 6; c.beginPath(); c.moveTo(64, 512); c.lineTo(64, 6); c.stroke(); });
  const g = new THREE.PlaneGeometry(1, 1, 2, 10); g.translate(0, 0.5, 0); const p = g.attributes.position; // folha arqueada
  for (let i = 0; i < p.count; i++) { const k = p.getY(i), x = p.getX(i); p.setXYZ(i, x * 0.34, Math.sin(k * 1.9) * 0.42 - Math.abs(x) * 0.12, k * 0.9); } g.computeVertexNormals();
  const palma = (x, z, h, r, n, yb) => {
    const i0 = (R() - 0.5) * 0.16, i1 = (R() - 0.5) * 0.16;
    if (h > 0.6) tron.push({ p: [x + (i1 * h) / 2 * -1, yb + h / 2, z + (i0 * h) / 2], s: [0.09, h, 0.09], r: [i0, 0, i1] });
    for (let k = 0; k < n; k++) folhas.push({ p: [x - i1 * h, yb + h, z + i0 * h], s: [r, r * (0.7 + R() * 0.7), r], r: [-(R() * 0.7 - 0.15), (k / n) * 6.283 + R() * 0.4, 0] , c: new THREE.Color().setScalar(0.65 + R() * 0.35) });
  };
  const nivel = (x, z) => alturaRua(z) + (x > 15.4 ? NIVEL : 0.2 + subidaRampa(x));
  for (const [x, z] of [[12.6, -99.5], [13.1, -100.4], [12.2, -100.9], [13.4, -98.7], [13.2, -94.6], [12.5, -95.4], [13.7, -95.6], [17.5, -97], [18.4, -100], [17.2, -91], [13.2, -90], [18, -128], [17.4, -134]]) palma(x, z, 3.6 + R() * 2.2, 2.3 + R() * 0.5, 13, nivel(x, z));
  for (const [x, z] of [[11.6, -92.2], [11.4, -116.4], [11.8, -87.5]]) palma(x, z, 0.5, 1.5, 22, nivel(x, z)); // cicas e agaves baixas
  const m = iluminar(new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.6 }));
  const f = copias(g, m, folhas); f.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.4 });
  cena.add(f, copias(new THREE.CylinderGeometry(0.8, 1.1, 1, 10), fosco('#7d7466', 0.95), tron));
}

// Carro em três malhas: lata, vidros e rodas. Frente em -Z.
function pecasCarro() {
  const ext = (pts, d, b) => { const f = new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }); g.translate(0, 0, -d / 2); g.rotateY(Math.PI / 2); return g; };
  const corpo = ext([[-2.0, 0.32], [2.0, 0.32], [2.04, 0.62], [1.92, 0.86], [0.95, 0.95], [-1.75, 0.98], [-2.04, 0.88]], 1.5, 0.08);
  const cabine = ext([[0.95, 0.95], [0.35, 1.38], [-1.15, 1.4], [-1.75, 0.98]], 1.32, 0.05), teto = ext([[0.32, 1.4], [0.3, 1.45], [-1.1, 1.47], [-1.18, 1.42]], 1.28, 0.05);
  const roda = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 20); roda.rotateZ(Math.PI / 2);
  return { corpo, cabine, teto, roda };
}
function estacionados(cena) {
  const R = sorteio(90), cores = ['#c9ccd0', '#8b9096', '#e4e4e0', '#3a3d43', '#7d1f22', '#55606b', '#a9b0a4'].map((c) => new THREE.Color(c)), l = [], rodas = [], lant = [];
  for (const s of [-1, 1]) for (let z = -92; z > -300; z -= 5.6) {
    if (R() < 0.22 || (s > 0 && z < -100 && z > -122)) continue; // rampa livre
    const x = s * 5.55, y = alturaRua(z) + 0.02, r = [0.045, 0, 0]; l.push({ p: [x, y, z], r, c: cores[Math.floor(R() * cores.length)] });
    for (const dx of [-0.78, 0.78]) { for (const dz of [-1.28, 1.28]) rodas.push({ p: [x + dx, y + 0.32 - dz * 0.045, z + dz] }); lant.push({ p: [x + dx * 0.85, y + 0.62, z + 2.12], s: [0.3, 0.14, 0.05] }); }
  }
  const p = pecasCarro(), lata = fosco('#ffffff', 0.35, { metalness: 0.15 });
  cena.add(copias(p.corpo, lata, l), copias(p.teto, lata, l), copias(p.cabine, fosco('#0b0d12', 0.12), l.map(({ p: a, r }) => ({ p: a, r }))), copias(p.roda, fosco('#141416', 0.9), rodas), copias(new THREE.BoxGeometry(1, 1, 1), fosco('#6d1512', 0.3), lant));
}

function matPredio() {
  // Fachada procedural: a grade de janelas sai do tamanho de cada cópia.
  return iluminar(new THREE.MeshStandardMaterial({ roughness: 0.9 }), (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      varying vec3 vL; varying vec3 vNo; varying float vSem;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 esc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vL=position*esc; vL.y+=esc.y*.5; vNo=normal; vSem=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vL; varying vec3 vNo; varying float vSem;
      float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(abs(vNo.y)<.5){
        float u=abs(vNo.x)>.5?vL.z:vL.x; vec2 passo=vec2(2.6+vSem*1.2,3.1); vec2 q=vec2(u,vL.y-1.)/passo; vec2 id=floor(q),f=fract(q);
        vec2 aa=fwidth(q)*.8+.001; vec2 a=smoothstep(vec2(.24,.3)-aa,vec2(.24,.3)+aa,f)*(1.-smoothstep(vec2(.76,.78)-aa,vec2(.76,.78)+aa,f));
        float w=a.x*a.y*step(0.,q.y); float r=hh(vec3(id,vSem*91.+dot(vNo,vec3(1.,2.,3.))));
        float lig=step(r,.17+.16*vSem); vec3 cor=mix(vec3(1.,.62,.3),vec3(.75,.85,1.),step(.8,fract(r*57.)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.035,.05),w*.85);
        totalEmissiveRadiance+=cor*w*lig*(.35+.75*fract(r*131.));
      }`);
  });
}

function cidade(cena, halos) {
  const R = sorteio(2024), cubo = new THREE.BoxGeometry(1, 1, 1), pred = [], casas = [], telh = [], lajes = [], galp = [];
  const tons = ['#b9b0a0', '#9c9488', '#c9c0ae', '#8a8f98', '#a88f78', '#d0c8ba', '#77726c'].map((c) => new THREE.Color(c));
  const tomTelha = ['#8f4a30', '#7a3e2a', '#a05a3a', '#6e4434'].map((c) => new THREE.Color(c));
  const de = (a) => a[Math.floor(R() * a.length)], alt = (z) => alturaChao(z);
  const livre = (x, z, w, d) => {
    if (Math.abs(x) < 11 + w / 2) return false; // avenida
    if (z + d / 2 > 26 && z - d / 2 < 112) return false; // trilhos
    if (x + w / 2 > 9 && x - w / 2 < 86 && z + d / 2 > -150 && z - d / 2 < -60) return false; // condomínio
    if (x > 0 && z > 245 && z < 440) return false; // parque
    if (Math.abs(z - 250) < 14 + d / 2) return false; // av. dos Andradas
    return true;
  };
  const predio = (x, z, w, h, d) => { const y = alt(z); pred.push({ p: [x, y + h / 2 - 0.5, z], s: [w, h, d], c: de(tons) }); lajes.push({ p: [x + w * 0.1, y + h + 0.8, z], s: [w * 0.35, 3, d * 0.35], c: de(tons) }); };
  for (let gx = -760; gx <= 760; gx += 17) for (let gz = -700; gz <= 900; gz += 19) {
    const rua = ((Math.round(gx / 17) % 6) + 6) % 6 === 0 || ((Math.round(gz / 19) % 5) + 5) % 5 === 0;
    if (rua) {
      if (R() < 0.8 && livre(gx, gz, 2, 2)) halos.push({ p: [gx + R() * 5, alt(gz) + 7.5, gz + R() * 5], c: R() < 0.7 ? RUA : [0.85, 0.9, 1], t: 2.6, f: 0.34, chao: 1 });
      continue;
    }
    const x = gx + (R() - 0.5) * 3, z = gz + (R() - 0.5) * 3, w = 11 + R() * 4.5, d = 12 + R() * 5;
    if (!livre(x, z, w, d)) continue;
    const centro = suave(270, 460, z) * (x < 330 ? 1 : 0.6), y = alt(z);
    if (R() < 0.1 + centro * 0.8) { predio(x, z, w + 1, centro > 0.3 ? 22 + R() * R() * 85 : z > 110 ? 10 + R() * 14 : 12 + R() * R() * 44, d + 1); continue; }
    if (R() < 0.12) continue;
    if (z > 112 && z < 236 && x > 0) { if (R() < 0.35) galp.push({ p: [x, y + 3.5, z], s: [w + 4, 7, d + 5] }); continue; }
    const h = 3.4 + (R() < 0.4 ? 3 : 0); casas.push({ p: [x, y + h / 2 - 0.2, z], s: [w * 0.85, h, d * 0.85], c: de(tons) });
    telh.push({ p: [x, y + h + 0.75, z], s: [w * 0.95 * 0.7071, 1.9, d * 0.95 * 0.7071], c: de(tomTelha) });
  }
  // Vizinhos reconhecíveis na foto: prédio de esquina à esquerda e o bloco baixo à direita.
  predio(-24, -26, 22, 21, 26); predio(-52, -20, 26, 26, 20); predio(-30, -190, 14, 52, 14); predio(26, -24, 26, 12, 24); predio(27, -48, 22, 8, 18);
  const piram = new THREE.CylinderGeometry(0.12, 1, 1, 4); piram.rotateY(Math.PI / 4);
  const mat = matPredio();
  cena.add(copias(cubo, mat, pred), copias(cubo, mat, casas), copias(cubo, fosco('#ffffff', 0.95), lajes), copias(piram, fosco('#ffffff', 0.95), telh), copias(cubo, fosco('#6f6a66', 0.9), galp));
}

function folhagem() {
  return textura(256, 256, (c) => {
    const R = sorteio(9);
    for (let i = 0; i < 70; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * 100, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, v = 95 + R() * 110;
      c.save(); c.translate(x, y); c.rotate(R() * 6.28); c.fillStyle = `rgb(${v * 0.8},${v},${v * 0.66})`;
      c.beginPath(); c.ellipse(0, 0, 21, 8.5, 0, 0, 6.3); c.fill(); c.restore();
    }
  });
}
function arvores(cena) {
  const R = sorteio(31), copa = [], tronco = [], dirs = [], verde = new THREE.Color();
  const arv = (x, z, h, r, n) => {
    const y = alturaChao(z) + (z < 0 ? 0.1 : 0);
    tronco.push({ p: [x, y + h * 0.36, z], s: [0.14 + r * 0.035, h * 0.72, 0.14 + r * 0.035], r: [(R() - 0.5) * 0.12, 0, (R() - 0.5) * 0.12] });
    const lob = Array.from({ length: 6 }, () => [(R() - 0.5) * r * 1.1, (R() - 0.3) * r * 0.55, (R() - 0.5) * r * 1.1, r * (0.42 + R() * 0.22)]);
    const tom = 0.7 + R() * 0.5;
    for (let i = 0; i < n; i++) {
      const l = lob[i % 6], u = R() * 2 - 1, a = R() * 6.283, q = Math.sqrt(1 - u * u), k = l[3] * (0.8 + R() * 0.28);
      const d = [Math.cos(a) * q, u, Math.sin(a) * q], s = (n > 200 ? 0.6 : 1.5) * (0.8 + R() * 0.7) * (r / 3.6);
      copa.push({ p: [x + l[0] + d[0] * k, y + h + l[1] + d[1] * k * 0.8, z + l[2] + d[2] * k], s: [s, s, s], r: [R() * 6, R() * 6, R() * 6], c: verde.clone().setRGB(0.34 * tom, 0.38 * tom, 0.27 * tom) });
      dirs.push(d[0], d[1] * 0.8 + 0.25, d[2]);
    }
  };
  for (let z = -16; z > -300; z -= 11.5) for (const l of [-1, 1]) {
    if (l > 0 && z < -62 && z > -122) continue;
    arv(l * (9.1 + R() * 0.3), z + (R() - 0.5) * 3, 6.4 + R() * 1.8, 3.2 + R() * 0.9, 900);
  }
  const N = NIVEL;
  for (let i = 0; i < 130; i++) { // jardim do condomínio e fundos
    const x = 17 + R() * 64, z = -146 + R() * 66;
    if (TORRES.some((t) => Math.abs(x - t.x) < 17 && Math.abs(z - t.z) < 17) || (x < 25 && z > -124 && z < -101)) continue;
    arv(x, z, N + 4 + R() * 3.5, 2.6 + R() * 1.5, 240);
  }
  arv(12.6, -100.2, 5.4, 2.6, 700); arv(12.6, -122.5, 7, 4.2, 900); arv(12.2, -131, 7.4, 4.4, 900); arv(11.4, -82.5, 7.2, 3.9, 900); // copas grandes da calçada
  arv(12.9, -115.6, 2.7, 1.0, 220);
  for (let i = 0; i < 34; i++) { const z = -115.4 - R() * 6.5, x = 10.3 + R() * 4; arv(x, z, 0.5 + subidaRampa(x), 0.6 + R() * 0.35, 110); }
  for (let z = -85; z > -103; z -= 0.8) arv(14.5, z, 1.55, 0.95 + R() * 0.3, 90); // cerca viva no pé do muro
  for (let i = 0; i < 330; i++) { const x = 14 + R() * 300, z = 266 + R() * 160; arv(x, z, 7 + R() * 6, 4.5 + R() * 2.5, 70); } // parque
  for (let i = 0; i < 420; i++) { const x = (R() - 0.5) * 900, z = -420 + R() * 660; if (Math.abs(x) < 16 || (z > 34 && z < 108) || (x > 6 && x < 86 && z > -150 && z < -10)) continue; arv(x, z, 5 + R() * 3, 3 + R() * 1.6, 46); }
  const geo = new THREE.PlaneGeometry(1, 1);
  const m = iluminar(new THREE.MeshStandardMaterial({ map: folhagem(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }), (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aDir;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal=normalize((viewMatrix*vec4(aDir,0.)).xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  });
  const folhas = copias(geo, m, copa); folhas.geometry.setAttribute('aDir', new THREE.InstancedBufferAttribute(new Float32Array(dirs), 3));
  folhas.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: m.map, alphaTest: 0.45 });
  cena.add(folhas, copias(new THREE.CylinderGeometry(0.7, 1, 1, 9), fosco('#4d3b2e', 1), tronco));
}

function criarCarros(cena) {
  const cores = ['#3d4450', '#5a1a1e', '#2c3340'];
  return cores.map((cor) => {
    const g = new THREE.Group(), lata = fosco(cor, 0.35, { metalness: 0.2 }), vid = fosco('#0b0d12', 0.15), pneu = fosco('#101012', 0.9);
    const pc = pecasCarro(); for (const [q, m] of [[pc.corpo, lata], [pc.teto, lata], [pc.cabine, vid]]) { const o = new THREE.Mesh(q, m); o.castShadow = true; g.add(o); }
    for (const x of [-0.8, 0.8]) {
      for (const z of [-1.3, 1.3]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 20), pneu); p.rotation.z = Math.PI / 2; p.position.set(x, 0.33, z); g.add(p); }
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.25, 0.15) })); l.position.set(x * 0.8, 0.66, 2.12); g.add(l);
    }
    const i = novaLuz(0, -999, 0, 0, [1, 0.12, 0.07]); g.userData.luz = i; cena.add(g); return g;
  });
}

function brilhos(lista) {
  const g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position;
  const p = [], c = [], t = []; let n = 0;
  for (const h of lista) { p.push(...h.p); c.push(...h.c.map((v) => v * h.f)); t.push(h.t, 0); n++; if (h.chao) { p.push(h.p[0], h.p[1] - 7.2, h.p[2]); c.push(...h.c.map((v) => v * 0.2)); t.push(30, 1); n++; } }
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(p), 3)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(c), 3)); g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(t), 2)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: `attribute vec3 iP,iC; attribute vec2 iT; varying vec2 u; varying vec3 c; varying float ch;
      void main(){ u=position.xy*2.; ch=iT.y; vec4 v;
        if(iT.y>.5) v=viewMatrix*vec4(iP+vec3(position.x,0.,position.y)*iT.x,1.);
        else { v=viewMatrix*vec4(iP,1.); float d=-v.z; v.xy+=position.xy*iT.x*max(1.,d/160.); v.z+=.35; }
        c=iC*exp(-length(v.xyz)*.0011); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `varying vec2 u; varying vec3 c; varying float ch; void main(){ float r=length(u); if(r>1.) discard;
      float a=ch>.5?pow(1.-r,2.):(.22*pow(1.-r,2.5)+1.3*exp(-r*r*70.)); gl_FragColor=vec4(c*a*1.6,1.); }`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; return o;
}
