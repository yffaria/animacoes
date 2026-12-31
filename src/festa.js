// Virada de ano: fogos, enfeites, gente de branco no viaduto e moças que passam andando. Só a versão interativa usa.
import * as THREE from 'three';
import { PARQUE, VIADUTO as V, sorteio, limitar, suave, mix, alturaRua, alturaChao, fosco, copias, textura, obstaculos, luzesExtras } from './base.js';
import { criarPessoa, PASSADA } from './personagem.js';
import { copiarGente, BARES, FIM } from './ruas.js';

const cubo = new THREE.BoxGeometry(1, 1, 1), cil = new THREE.CylinderGeometry(1, 1, 1, 12), esf = new THREE.SphereGeometry(1, 8, 6);
const luzM = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
export const VENDEDOR = { x: 6.75, z: 24 }; // ambulante com isopor, no fim do viaduto
export const ALTURA_FOGOS = [85, 165];

// ---- Fogos: cada estouro é um punhado de pontos que a placa de vídeo move sozinha.
const NF = 12, NP = 160, RASTRO = 4;
function criarFogos(cena, luz, calmo) {
  const R = sorteio(2027), dir = [], dado = [];
  for (let f = 0; f < NF; f++) for (let i = 0; i < NP; i++) { const z = R() * 2 - 1, a = R() * 6.2832, s = Math.sqrt(1 - z * z), r = R(); for (let k = 0; k < RASTRO; k++) { dir.push(Math.cos(a) * s, z, Math.sin(a) * s); dado.push(f, r, k / RASTRO, i / NP); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(dir, 3)); g.setAttribute('dado', new THREE.Float32BufferAttribute(dado, 4));
  const v4 = () => Array.from({ length: NF }, () => new THREE.Vector4(0, -999, 0, -99)), u = { t: { value: 0 }, H: { value: 500 }, O: { value: v4() }, C: { value: v4() }, D: { value: v4() } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 dado; uniform float t,H; uniform vec4 O[${NF}],C[${NF}],D[${NF}]; varying vec3 c;
      void main(){ int f=int(dado.x+.5); vec4 o=O[f],k=C[f],d=D[f]; float a=t-o.w-dado.z*.16, r=d.x, du=d.y; vec3 p=o.xyz; float b=0.;
        if(a<0.){ float s=1.+a/1.3; if(s>0.&&dado.y<.05){ p.y=o.y*(1.-pow(1.-s,1.7)); p.x+=sin(s*20.+dado.w*9.)*.4; b=.55*(1.-dado.z); } }
        else if(a<du){ vec3 q=position; if(k.w>1.5&&k.w<2.5) q=normalize(vec3(q.x,q.y*.12,q.z)+vec3(0.,q.x*.4,0.)); float e=1.-exp(-a*(k.w>2.5?1.5:2.4));
          p+=q*r*(.82+.18*dado.y)*e; p.y-=(k.w>2.5?5.:3.)*a*a; float s=a/du; b=pow(1.-s,1.4)*(1.-dado.z*.8)*(.75+.5*sin(t*37.*(.5+dado.y)+dado.w*80.)*smoothstep(.35,.8,s)); }
        c=mix(k.rgb,k.w>.5&&k.w<1.5&&dado.y>.5?vec3(1.,.95,.85):k.rgb,1.)*b*3.2; c+=vec3(2.)*exp(-max(a,0.)*9.)*step(0.,a)*b;
        vec4 w=viewMatrix*vec4(p,1.); gl_Position=b>0.?projectionMatrix*w:vec4(2.,2.,2.,1.); gl_PointSize=clamp(2.1*H/-w.z,2.,11.); }`,
    fragmentShader: 'varying vec3 c; void main(){ vec2 q=gl_PointCoord-.5; gl_FragColor=vec4(c*smoothstep(.25,.02,dot(q,q)),1.); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 6; cena.add(pts);
  const TONS = [[1, 0.62, 0.2], [1, 0.22, 0.2], [0.3, 1, 0.45], [0.35, 0.55, 1], [1, 0.4, 0.85], [0.95, 0.9, 0.8], [0.6, 0.35, 1]], base = { cor: luz.color.clone(), f: luz.intensity }; let vez = 0, prox = 1.2, salva = 14, fr = new THREE.Vector3(), clarao = 0; const corC = new THREE.Color(), soa = [];
  return {
    passo(dt, t, cam, som, H, ativo = true) {
      u.t.value = t; u.H.value = H; prox -= dt; salva -= dt;
      if (ativo && prox <= 0) {
        prox = (salva < 0 ? 0.28 : 0.75 + Math.random() * 1.5) * (calmo ? 1.8 : 1); if (salva < -3.5) salva = 22 + Math.random() * 14;
        // Dois em cada três estouram à frente de quem olha; o resto, em qualquer lado.
        cam.getWorldDirection(fr); const a = Math.random() < 0.68 ? Math.atan2(fr.x, fr.z) + (Math.random() - 0.5) * 1.1 : Math.random() * 6.283, d = 230 + Math.random() * 230, f = vez++ % NF, tom = TONS[Math.floor(Math.random() * TONS.length)], tipo = Math.floor(Math.random() * 4);
        const y = mix(...ALTURA_FOGOS, Math.random()) + Math.max(0, cam.position.y - 30) * 0.6; u.O.value[f].set(cam.position.x + Math.sin(a) * d, y, cam.position.z + Math.cos(a) * d, t + 1.3); u.C.value[f].set(...(tipo === 3 ? [1, 0.66, 0.28] : tom), tipo); u.D.value[f].set(38 + Math.random() * 34, tipo === 3 ? 3.6 : 2.5, 0, 0); soa.push({ t: t + 1.3 + d / 340, d, luz: t + 1.3, cor: tom });
      }
      for (let i = soa.length - 1; i >= 0; i--) { const s = soa[i]; if (s.luz && t >= s.luz) { s.luz = 0; clarao = Math.min(1.4, clarao + 0.8); corC.setRGB(...s.cor); } if (t >= s.t) { som.estouro(s.d); soa.splice(i, 1); } }
      clarao *= Math.exp(-dt * 3.4); luz.intensity = base.f * (1 + (calmo ? 0.12 : 0.55) * clarao); luz.color.copy(base.cor).lerp(corC, 0.35 * Math.min(1, clarao));
    },
    get no() { return u.O.value.filter((o) => u.t.value > o.w && u.t.value < o.w + 2.5).length; },
  };
}

function enfeites(cena) {
  const quente = [], ouro = [], band = [], fios = [], R = sorteio(31);
  // Varal de lâmpadas entre dois pontos, com barriga; bandeirinhas opcionais.
  const varal = (a, b, q, comB) => { const L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), n = Math.round(L / 0.62), P = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t) - 4 * t * (1 - t) * q, mix(a[2], b[2], t)]; for (let i = 1; i < n; i++) { (i % 2 ? quente : ouro).push({ p: P(i / n), s: [0.05, 0.065, 0.05] }); if (comB && i % 2) { const p = P((i + 0.5) / n); band.push({ p: [p[0], p[1] - 0.14, p[2]], s: [0.2, 0.26, 1], r: [0, Math.atan2(a[0] - b[0], a[2] - b[2]) + Math.PI / 2, 0], c: new THREE.Color(['#f4efe2', '#e3b94a', '#cfd4da', '#f4efe2', '#d9a62e'][Math.floor(R() * 5)]) }); } } for (let i = 0; i < 8; i++) { const p = P(i / 8), w = P((i + 1) / 8), v = new THREE.Vector3(w[0] - p[0], w[1] - p[1], w[2] - p[2]), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); fios.push({ p: [(p[0] + w[0]) / 2, (p[1] + w[1]) / 2, (p[2] + w[2]) / 2], s: [0.008, v.length(), 0.008], r: [e.x, e.y, e.z] }); } };
  const P = V.meia - 0.45, h = 6.55; for (let i = 0; i < 11; i++) { const a = 8 + i * 21, l = i % 2 ? 1 : -1; varal([l * P, h, a], [-l * P, h, a + 21], 0.7, true); if (i < 10) for (const s of [-1, 1]) varal([s * P, h - 0.1, a], [s * P, h - 0.1, a + 21], 0.55, false); }
  for (let i = 0; i < 8; i++) { const z = -8 - i * 15, l = i % 2 ? -1 : 1; varal([l * 7.1, alturaRua(z) + 7.2, z], [-l * 7.1, alturaRua(z - 15) + 7.2, z - 15], 0.7, true); }
  // Pisca-pisca nas copas do Parque Municipal, do lado direito de quem sobe, no sentido Centro.
  PARQUE.forEach(([x, z, h, r, luz]) => { if (!luz) return; for (let i = 0; i < 26; i++) { const a = R() * 6.283, e = R() * 1.5 - 0.35, q = Math.cos(e) * r * 1.02; (i % 2 ? quente : ouro).push({ p: [x + Math.cos(a) * q, alturaChao(z) + h + Math.sin(e) * r * 0.75, z + Math.sin(a) * q], s: [0.09, 0.09, 0.09] }); } });
  // Contorno dos arcos.
  const c = (V.arcoA + V.arcoB) / 2, s = (V.arcoA - V.arcoB) / 2 + 0.6; for (const x of [-1, 1]) for (const d of [-0.5, 0.5]) for (let z = c - s + 0.5; z < c + s - 0.3; z += 0.52) ouro.push({ p: [x * (V.meia + 0.1) + d, V.alturaArco * (1 - ((z - c) / s) ** 2) + 0.3, z], s: [0.055, 0.055, 0.055] });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0.5, 0, 0, -0.5, 0, 0.5, 0.5, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0.5, 0, 1, 1], 2)); tri.setIndex([0, 1, 2]); tri.computeVertexNormals();
  const mQ = luzM(3.4, 2.3, 1.1), mO = luzM(3.2, 2.7, 1.7), nada = (o) => { o.castShadow = o.receiveShadow = false; return o; };
  cena.add(copias(esf, mQ, quente, false), copias(esf, mO, ouro, false), nada(copias(tri, fosco('#ffffff', 0.7, { side: THREE.DoubleSide }), band)), nada(copias(cil, fosco('#17171a', 0.9), fios)));
  // Faixa luminosa atravessada no viaduto: uma para cada sentido.
  const t = textura(1536, 230, (k, W, H) => { k.fillStyle = '#10204a'; k.fillRect(0, 0, W, H); k.strokeStyle = '#ffd36b'; k.lineWidth = 8; k.strokeRect(12, 12, W - 24, H - 24); k.fillStyle = '#ffe3a0'; k.font = '800 150px "Avenir Next","Segoe UI",sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('FELIZ ANO NOVO  2027', W / 2, H / 2 + 8, W - 110); });
  const mf = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.5, 1.5, 1.5) }), verso = fosco('#10204a', 0.8); for (const [z, giro] of [[113, 0], [29, Math.PI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 1.4), mf), v = new THREE.Mesh(m.geometry, mf); m.position.set(0, 5.75, z + 0.03); v.position.set(0, 5.75, z - 0.03); v.rotation.y = Math.PI; cena.add(m, v); const q = []; for (const y of [5.15, 6.35]) for (const l of [-1, 1]) q.push({ p: [l * 5.9, y, z], s: [2.5, 0.018, 0.018] }); cena.add(copias(cubo, verso, q)); }
  return (tt) => { const k = 0.72 + 0.28 * Math.sin(tt * 2.6); mQ.color.setRGB(3.4 * k, 2.3 * k, 1.1 * k); const w = 0.72 - 0.28 * Math.sin(tt * 2.6); mO.color.setRGB(3.2 * w, 2.7 * w, 1.7 * w); };
}

// Papel picado: uma caixa de papéis que acompanha a câmera e nunca acaba.
function confete(cena) {
  const N = 420, R = sorteio(8), p = [], d = [], cs = [['#f2d27a'], ['#ffffff'], ['#d24b4b'], ['#4f86d6'], ['#59b06a']].map(([c]) => new THREE.Color(c)); for (let i = 0; i < N; i++) { p.push(R() * 26, R() * 11, R() * 26); const c = cs[Math.floor(R() * 5)]; d.push(c.r, c.g, c.b, R()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(d, 4)); const u = { t: { value: 0 }, H: { value: 500 }, k: { value: 1 }, o: { value: new THREE.Vector3() } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec4 d; uniform float t,H,k; uniform vec3 o; varying vec4 c; void main(){ vec3 q=position; q.y-=t*(.55+.5*d.w); q.x+=sin(t*(1.+d.w)+d.w*40.)*.5; vec3 b=o-vec3(13.,2.,13.); q=mod(q-b,vec3(26.,11.,26.))+b; vec4 w=viewMatrix*vec4(q,1.); float gira=abs(sin(t*(3.+4.*d.w)+d.w*50.)); c=vec4(d.rgb*(.25+.5*gira),k*step(abs(q.x),7.4)*step(.1,q.y)*smoothstep(.8,2.2,-w.z)); gl_Position=projectionMatrix*w; gl_PointSize=clamp(.05*H/-w.z,1.,9.)*(.4+.6*gira); }`, fragmentShader: 'varying vec4 c; void main(){ if(c.a<.02) discard; gl_FragColor=c; }' })); m.frustumCulled = false; m.renderOrder = 5; m.layers.set(2); cena.add(m);
  return (t, cam, H, k) => { m.visible = k > 0.01; u.t.value = t; u.H.value = H; u.k.value = k; u.o.value.copy(cam.position); };
}

function multidao(cena) {
  const poe = (...m) => m.forEach((o) => { if (o.computeBoundingSphere) { o.computeBoundingSphere(); o.frustumCulled = true; } cena.add(o); }), R = sorteio(90), bracos = [], papo = [], brancas = ['#f3f0e8', '#ece7da', '#f7f5ef', '#e9d9a8', '#f3f0e8', '#dfe3e8'];
  const c = (V.arcoA + V.arcoB) / 2, longe = (z) => Math.abs(Math.abs(z - c) - 30.6) > 4.5 && Math.abs(((z - 8 + 10.5) % 21) - 10.5) > 0.7;
  for (const l of [-1, 1]) for (let z = 16; z < 210; z += (l < 0 ? 2.2 : 3.6) + R() * 5) { if (!longe(z) || (l > 0 && (Math.abs(z - 131) < 6 || Math.abs(z - VENDEDOR.z) < 3))) continue; const x = l * 6.92, a = R() < 0.4 ? l * -Math.PI / 2 : l * Math.PI / 2 + (R() - 0.5); (R() < 0.38 ? bracos : papo).push([x, 0.17, z, a, 0.92 + R() * 0.12]); obstaculos.push({ x, z, r: 0.2 }); }
  papo.push([VENDEDOR.x + 0.15, 0.17, VENDEDOR.z + 0.75, Math.PI / 2, 1]); obstaculos.push({ x: VENDEDOR.x + 0.15, z: VENDEDOR.z + 0.75, r: 0.2 }, { x: VENDEDOR.x, z: VENDEDOR.z, r: 0.36 });
  // Palco pequeno que fecha o trecho aberto da Sapucaí.
  const x0 = FIM - 3.4, y = alturaRua(-5) + 0.16; for (const [z, a] of [[-2.6, -1.4], [-4.2, -1.6], [-5.8, -1.7], [-7.2, -1.5]]) papo.push([x0, y + 0.75, z, a, 1]);
  const pintar = { calcas: ['#f0ece2', '#e4dfd2', '#8f97a3', '#c9bfa8'] }; copiarGente(poe, bracos, brancas, (u) => u.livre({ alt: 0.93, x: 0, z: 0, yaw: 0, tomba: -0.06, gira: 0, pes: [[-0.1, 0, 0], [0.1, 0, 0]], ponta: 0, bracos: [[0.25, 2.75, 0.2], [0.3, 2.6, 0.35]], olha: 0 }), { ...pintar, aberto: true, altura: 1.12 }, true, 0.06);
  copiarGente(poe, papo, brancas, (u) => u.posar(0, 0.18, 0), pintar, false, 0.06);
  const pl = [{ p: [x0 - 0.4, y + 0.35, -4.7], s: [4.4, 0.75, 9.4] }], mt = []; for (const z of [-0.2, -9.2]) mt.push({ p: [x0 + 1.6, y + 2.4, z], s: [0.18, 4.8, 0.18] }); mt.push({ p: [x0 + 1.6, y + 4.8, -4.7], s: [0.22, 0.22, 9.2] });
  poe(copias(cubo, fosco('#2a2320', 0.8), pl), copias(cubo, fosco('#8b9096', 0.4), mt)); const lm = []; for (let i = 0; i < 9; i++) lm.push({ p: [x0 + 1.72, y + 4.62, -0.9 - i * 0.95], s: [0.1, 0.13, 0.13] }); poe(copias(esf, luzM(4, 2.6, 1.6), lm, false)); luzesExtras.push({ x: x0 + 1.4, y: y + 4.2, z: -4.7, f: 40, c: [1, 0.6, 0.45] });
  // Isopor do ambulante.
  poe(copias(cubo, fosco('#eef1f2', 0.75), [{ p: [VENDEDOR.x, 0.47, VENDEDOR.z], s: [0.46, 0.4, 0.66] }, { p: [VENDEDOR.x, 0.7, VENDEDOR.z], s: [0.5, 0.06, 0.7] }]), copias(cubo, fosco('#2c66b0', 0.7), [{ p: [VENDEDOR.x, 0.49, VENDEDOR.z], s: [0.475, 0.1, 0.675] }]), copias(cubo, fosco('#33363b', 0.6), [{ p: [VENDEDOR.x, 0.22, VENDEDOR.z], s: [0.4, 0.1, 0.56] }]));
}

// ---- Moças: seis andando pelas calçadas perto de quem joga. Olham quando ele chega perto e soltam um coração.
const LOOKS = [
  { jaqueta: '#f1ece0', calca: '#b98463', pele: '#b98463', cabelo: '#24150d', tenis: '#d8b45a', saia: true },
  { jaqueta: '#c99a35', calca: '#6b4530', pele: '#6b4530', cabelo: '#100b09', tenis: '#e9dcc0', saia: true },
  { jaqueta: '#f4f1ea', calca: '#2c3f63', pele: '#d9a886', cabelo: '#5b3920', tenis: '#efece4' },
  { jaqueta: '#a8262f', calca: '#d3a07d', pele: '#d3a07d', cabelo: '#17100d', tenis: '#1d1b1c', saia: true },
  { jaqueta: '#1f6d56', calca: '#8d5b3f', pele: '#8d5b3f', cabelo: '#1c120d', tenis: '#d8c9a8', saia: true },
  { jaqueta: '#cfd4da', calca: '#3f5f8a', pele: '#e2b494', cabelo: '#7a4a24', tenis: '#d8b45a' },
];
const CAMINHOS = [
  { x: 6.0, a: 4, b: 390 }, { x: -6.0, a: 4, b: 390 }, { x: 8.15, a: -300, b: -13 }, { x: -8.1, a: -300, b: -13 }, // viaduto e avenida (o x é fixo)
  { z: -5.3, a: FIM + 6, b: -13 }, { z: -1.05, a: FIM + 6, b: -13 }, // Sapucaí (o z é fixo)
];
export const zonaDe = (x, z) => (x < -10 ? [4, 5] : z >= -4 ? [0, 1] : [2, 3]);
async function criarMocas(cena, aviso) {
  const lista = LOOKS.map((c) => ({ p: criarPessoa({ ...c, mulher: true, mochila: false, g: 1.5, semPose: true }), i: 0, u: 0, s: 1, d: 0, desvio: 0, olho: 0, viva: false, visto: false, t: -1, par: null }));
  await lista[0].p.userData.gravar(aviso, [[1, 0], [24, 1]]); for (const o of lista) { if (o !== lista[0]) o.p.userData.vestirDe(lista[0].p); o.p.scale.setScalar(0.945); o.p.visible = false; cena.add(o.p); }
  const tx = textura(128, 128, (c) => { c.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('\u2764\ufe0f', 64, 70); });
  for (const o of lista) { o.cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, color: new THREE.Color(1.7, 1.7, 1.7) })); o.cor.visible = false; o.cor.renderOrder = 7; o.cor.layers.set(2); cena.add(o.cor); }
  const pos = (o) => { const k = CAMINHOS[o.i]; return k.x !== undefined ? [k.x + o.desvio, o.u] : [o.u, k.z + o.desvio]; };
  const chaoDe = (x, z) => (x < -9.9 ? alturaRua(z) + 0.16 : z >= 0 ? 0.17 : alturaRua(z) + 0.17);
  return {
    lista, vistos: 0,
    passo(dt, t, g, som, sumir) {
      if (sumir) { for (const o of lista) { o.p.visible = o.cor.visible = false; } return; }
      const z = zonaDe(g.x, g.z);
      lista.forEach((o, n) => {
        const k = CAMINHOS[o.i], eu = k.x !== undefined ? g.z : g.x; let [x, zz] = pos(o), d = Math.hypot(x - g.x, zz - g.z);
        if (!o.viva || d > 62 || (!z.includes(o.i) && d > 25)) { // reaparece longe, nos dois sentidos, vindo ao encontro
          o.i = z[n % 3 ? 0 : 1]; if (z[0] !== 4) { const lado = g.x > 0 ? 0 : 1; o.i = z[n % 3 ? lado : 1 - lado]; } const q = CAMINHOS[o.i], me = q.x !== undefined ? g.z : g.x, s = n % 2 ? 1 : -1, dist = (o.viva ? 40 : 11) + n * 5 + Math.random() * 6; let u = me + s * dist; if (u < q.a || u > q.b) u = me - s * dist; u = limitar(u, q.a, q.b); if (Math.abs(u - me) < 9) { o.p.visible = false; o.cor.visible = false; o.viva = false; return; }
          Object.assign(o, { u, s: Math.sign(me - u) || 1, viva: true, visto: false, t: -1, desvio: 0 }); [x, zz] = pos(o); d = Math.hypot(x - g.x, zz - g.z);
        }
        const c = CAMINHOS[o.i], me = c.x !== undefined ? g.z : g.x, ml = c.x !== undefined ? g.x - c.x : g.z - c.z, frente = (me - o.u) * o.s; if (o.u < c.a) o.s = 1; if (o.u > c.b) o.s = -1;
        // Abre espaço para não trombar com ele nem com as outras.
        let quer = 0; if (frente > -0.6 && frente < 3.2 && Math.abs(ml - o.desvio) < 0.75) quer = ml > 0 ? ml - 0.8 : ml + 0.8; quer = limitar(quer, -0.62, 0.62); o.desvio += (quer - o.desvio) * Math.min(1, dt * 2.6);
        let v = 1.12 + (n % 3) * 0.07; if (frente > 0 && frente < 0.75 && Math.abs(ml - o.desvio) < 0.5) v = 0; o.v = (o.v ?? v) + (v - (o.v ?? v)) * Math.min(1, dt * 5); o.u += o.s * o.v * dt; o.d += o.v * dt; [x, zz] = pos(o);
        const y = chaoDe(x, zz), h = c.x !== undefined ? (o.s > 0 ? Math.PI : 0) : o.s > 0 ? -Math.PI / 2 : Math.PI / 2, u = o.p.userData; o.p.visible = true; o.p.position.set(x, y, zz); o.p.rotation.y = h; u.posar(o.d, limitar(o.v / 0.9), t + n); if (u.saia) u.saia.rotation.set(0.05 * Math.sin((o.d / PASSADA) * 12.566), 0.12 * Math.sin((o.d / PASSADA) * 6.283), 0.05 * Math.cos((o.d / PASSADA) * 6.283));
        let a = Math.atan2(-(g.x - x), -(g.z - zz)) - h; a = Math.atan2(Math.sin(a), Math.cos(a)); const quero = d < 8 ? limitar(a, -1.25, 1.25) * suave(8, 6, d) * suave(2.6, 1.9, Math.abs(a)) : 0; o.olho += (quero - o.olho) * Math.min(1, dt * 4.5); u.olhar(o.olho);
        if (d > 16) o.visto = false; if (!o.visto && d < 3.4 && frente < 2.2) { o.visto = true; o.t = 0; this.vistos++; som.coracao(); }
        if (o.t >= 0) { o.t += dt; const s = 0.34 * (suave(0, 0.22, o.t) + 0.25 * Math.sin(Math.min(1, o.t / 0.4) * Math.PI)) * (1 + 0.07 * Math.sin(o.t * 9)); o.cor.visible = o.t < 3.2; o.cor.position.set(x, y + 1.95 + o.t * 0.09, zz); o.cor.scale.setScalar(s); o.cor.material.opacity = 1 - suave(2.5, 3.2, o.t); if (o.t > 3.2) o.t = -1; } else o.cor.visible = false;
      });
    },
  };
}

export async function criarFesta(cena, aviso) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, hemi = cena.children.find((o) => o.isHemisphereLight);
  const fogos = criarFogos(cena, hemi, calmo), pisca = enfeites(cena), papel = confete(cena); multidao(cena); const mocas = await criarMocas(cena, aviso);
  return { fogos, mocas, passo(dt, t, g, cam, som, H, dentro) { fogos.passo(dt, t, cam, som, H); pisca(t); papel(t, cam, H, dentro || cam.position.y > 20 ? 0 : suave(-8, 3, cam.position.z) * suave(225, 200, cam.position.z) * suave(-12, -8, cam.position.x)); mocas.passo(dt, t, g, som, dentro || cam.position.y > 45); } };
}
export { BARES };
