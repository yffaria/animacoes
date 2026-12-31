// Cruzamento do fim do viaduto: Rua Sapucaí à esquerda de quem sobe, aberta para andar, e Rua Itambé à direita, só cenário.
// Referência: Street View de dez/2022 e fotos da Sapucaí depois da reforma. Medidas e letreiros são aproximados.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { sorteio, mix, alturaRua, alturaChao, fosco, copias, textura, MOLHADO, GASTO, molhados, obstaculos, luzesExtras, PARQUE } from './base.js';
import { criarPessoa } from './personagem.js';

// Terreno reservado: a cidade sorteada não põe casa nem árvore aqui.
export const TAB = (x, z) => (x < -8 && x > -172 && z > -40 && z < 32) || (x > 8 && x < 124 && z > -40 && z < 32);
const QUENTE = [1, 0.68, 0.36], RUA = [1, 0.78, 0.52];
const cubo = new THREE.BoxGeometry(1, 1, 1), cil = new THREE.CylinderGeometry(1, 1, 1, 12), esf = new THREE.SphereGeometry(1, 12, 9);
const cor = (c) => new THREE.Color(c), brilho = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });

// Postes baixos nos caminhos do Parque Municipal: globo aceso, brilho e mancha de luz no chão.
export function parque(cena, halos) {
  const ps = [], gl = []; for (let z = 304; z < 440; z += 17) for (const x of [24, 45, 68]) { const y = alturaChao(z); ps.push({ p: [x, y + 2, z], s: [0.07, 4, 0.07] }); gl.push({ p: [x, y + 4.2, z], s: [0.22, 0.26, 0.22] }); halos.push({ p: [x, y + 4.2, z], c: [1, 0.78, 0.45], t: 5, f: 0.5, chao: true, yc: y + 0.12 }); luzesExtras.push({ x, y: y + 4.2, z, f: 34, c: [1, 0.78, 0.45] }); }
  cena.add(copias(new THREE.CylinderGeometry(1, 1, 1, 8), fosco('#23262a', 0.8), ps), copias(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.6, 1.5) }), gl, false));
}
export const BARES = []; // {x, nome}: portas onde dá para pedir alguma coisa
export const FIM = -149; // até onde dá para andar na Sapucaí
export function ruas(cena, halos, k) {
  const poe = (...m) => m.forEach((o) => { if (o.computeBoundingSphere) { o.computeBoundingSphere(); o.frustumCulled = true; } cena.add(o); });
  const luz = (x, y, z, f, c) => luzesExtras.push({ x, y, z, f, c });
  parque(cena, halos); sapucai(poe, halos, luz, k); chagasDoria(poe, luz, k); itambe(poe, halos, luz, k); placas(poe); figurantes(poe);
}

function letreiro(txt, w, h, fundo, letra, fonte = '700 90px "Avenir Next", Arial, sans-serif', aceso = 0) {
  const t = textura(Math.round(128 * (w / h)), 128, (c, W, H) => { c.fillStyle = fundo; c.fillRect(0, 0, W, H); c.fillStyle = letra; c.font = fonte; c.textAlign = 'center'; c.textBaseline = 'middle'; const m = c.measureText(txt).width; c.setTransform(Math.min(1, (W * 0.9) / m), 0, 0, 1, W / 2, H / 2 + 6); c.fillText(txt, 0, 0); });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), aceso ? new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(aceso, aceso, aceso) }) : fosco('#ffffff', 0.6, { map: t }));
}

function sapucai(poe, halos, luz, k) {
  const X0 = -9.9, X1 = -170, R = sorteio(71);
  // Piso único, claro, de parede a mureta: placas grandes com uma faixa de bloquete no meio.
  const piso = fosco('#9d968a', 0.7, { map: k.ruido(12, 200, 34, 60) }, `{ vec2 a=vec2(Pw.x/2.4,Pw.z/1.2); vec2 f=abs(fract(a)-.5); float j=max(smoothstep(.488,.497,f.x),smoothstep(.476,.492,f.y));
    float meio=step(-7.2,Pw.z)*step(Pw.z,-4.); vec2 b=vec2(Pw.x/.22+.5*step(.5,fract(Pw.z/.44)),Pw.z/.22); vec2 g=abs(fract(b)-.5); float jb=max(smoothstep(.42,.48,g.x),smoothstep(.42,.48,g.y));
    float perto=smoothstep(60.,20.,length(vViewPosition)); diffuseColor.rgb*=mix(1.-.4*j,(.78+.25*rh(floor(b)))*(1.-.35*jb*perto),meio)*mix(vec3(1.),vec3(1.05,.93,.76),meio); }` + MOLHADO(0.45, 0.5));
  const chao = k.faixa(X1, X0, 1.0, -9.8, 0.16, piso, 2); molhados.push(chao); poe(chao, k.caixa(X0 - X1, 3.4, 0.4, fosco('#7d766b', 0.95, {}, GASTO(0.9)), (X0 + X1) / 2, -1.62, 1.1));
  poe(k.faixa(X0 - 0.02, X0 + 0.16, 1.0, -9.8, 0.175, fosco('#a39d92', 0.8), 2));
  // Mureta com balaústres torneados.
  const pedra = fosco('#a79c88', 0.85, {}, GASTO(0.7)), perfil = [[0.075, 0], [0.075, 0.05], [0.045, 0.08], [0.085, 0.22], [0.08, 0.3], [0.04, 0.46], [0.05, 0.52], [0.07, 0.54], [0.07, 0.58]].map((p) => new THREE.Vector2(...p));
  const bal = [], ped = [], top = [];
  for (let x = X0 - 0.4; x > X1; x -= 4.2) { ped.push({ p: [x, 0.66, 0.75], s: [0.42, 1.0, 0.42] }, { p: [x, 1.18, 0.75], s: [0.5, 0.08, 0.5] }); if (x > -128) for (let i = 1; i < 13; i++) bal.push({ p: [x - i * 0.323, 0.32, 0.75] }); else ped.push({ p: [x - 2.1, 0.6, 0.75], s: [3.6, 0.55, 0.12] }); }
  const L = X0 - X1; top.push({ p: [(X0 + X1) / 2, 0.98, 0.75], s: [L, 0.15, 0.36] }, { p: [(X0 + X1) / 2, 0.24, 0.75], s: [L, 0.16, 0.34] });
  const torno = copias(new THREE.LatheGeometry(perfil, 7), pedra, bal); torno.castShadow = false; torno.layers.set(2); poe(torno, copias(cubo, pedra, [...ped, ...top]));
  // Postes de um globo só, claros, junto à mureta; do outro lado, hastes modernas.
  const ferro = fosco('#a9a596', 0.5), P = [], globo = [], fino = [], cabeca = [];
  for (let x = -16; x > X1; x -= 15) {
    P.push({ p: [x, 0.6, 0.15], s: [0.16, 0.9, 0.16] }, { p: [x, 2.3, 0.15], s: [0.065, 3.4, 0.065] }, { p: [x, 1.1, 0.15], s: [0.13, 0.12, 0.13] }, { p: [x, 3.95, 0.15], s: [0.12, 0.14, 0.12] }, { p: [x, 4.72, 0.15], s: [0.1, 0.1, 0.1] });
    obstaculos.push({ x, z: 0.15, r: 0.12 }); globo.push({ p: [x, 4.32, 0.15], s: [0.19, 0.34, 0.19] }); halos.push({ p: [x, 4.32, 0.1], c: QUENTE, t: 2.0, f: 0.32 }); luz(x, 4.3, 0.1, 26, QUENTE);
  }
  for (let x = -26; x > X1; x -= 30) { obstaculos.push({ x, z: -3.6, r: 0.08 }); fino.push({ p: [x, 3.4, -3.6], s: [0.06, 6.6, 0.06] }); cabeca.push({ p: [x, 6.66, -3.6], s: [0.5, 0.06, 0.18] }); halos.push({ p: [x, 6.58, -3.6], c: [0.95, 0.93, 0.9], t: 1.8, f: 0.35 }); luz(x, 6.5, -3.6, 34, [1, 0.9, 0.74]); }
  poe(copias(cil, ferro, P), copias(esf, brilho(3.3, 2.4, 1.45), globo, false), copias(cil, fosco('#5d6066', 0.5), fino), copias(cubo, fosco('#5d6066', 0.5), cabeca));
  // Bancos de concreto e balizadores que fecham a rua para carros.
  const banco = [], bal2 = [], bola = [];
  for (let x = -21; x > -165; x -= 11.5) { banco.push({ p: [x, 0.42, -2.1], s: [3.0, 0.46, 0.75] }); for (let d = -1.2; d < 1.3; d += 0.4) obstaculos.push({ x: x + d, z: -2.1, r: 0.36 }); }
  for (let z = -0.7; z > -9; z -= 1.45) { const y = alturaRua(z) + 0.16; obstaculos.push({ x: X0 - 0.45, z, r: 0.12 }); bal2.push({ p: [X0 - 0.45, y + 0.42, z], s: [0.09, 0.84, 0.09] }); bola.push({ p: [X0 - 0.45, y + 0.88, z], s: [0.12, 0.12, 0.12] }); }
  poe(copias(cubo, fosco('#aaa59b', 0.85, {}, GASTO(0.5)), banco), copias(cil, fosco('#3a3c40', 0.5), bal2), copias(esf, fosco('#3a3c40', 0.5), bola));
  // Casario com bares no térreo.
  const tons = ['#c9a56a', '#a9b7a4', '#c98f76', '#d6c9a8', '#8fa3ad', '#b98a8a', '#cdbf9b', '#9aa58c'], nomes = ['BOTEQUIM', 'PETISCOS', 'CAFÉ', 'BAR DO MIRANTE', 'PIZZARIA', 'CHOPERIA', 'EMPÓRIO', 'BAR E COZINHA'];
  const y = alturaRua(-10), casa = [], frisos = [], porta = [], vidro = [], dentro = [], toldos = [], cimalha = [];
  let x = -38.5, i = 0;
  while (x > -160) {
    const w = 9.5 + R() * 4, h = i % 3 === 1 ? 5.4 : 8.6 + R() * 1.4, c = cor(tons[i % tons.length]), cx = x - w / 2, zf = -10;
    casa.push({ p: [cx, y + h / 2 - 0.3, zf - 7], s: [w - 0.06, h, 14], c });
    cimalha.push({ p: [cx, y + h - 0.2, zf + 0.12], s: [w, 0.3, 0.4], c }, { p: [cx, y + 4.05, zf + 0.06], s: [w, 0.16, 0.2], c });
    const n = Math.round(w / 3.1); for (let j = 0; j < n; j++) {
      const px = x - (j + 0.5) * (w / n), aberta = (i + j) % 4 !== 3;
      porta.push({ p: [px, y + 1.5, zf + 0.02], s: [w / n - 0.75, 3.05, 0.1], c: cor(aberta ? '#2a221c' : '#6d7277') });
      if (aberta) dentro.push({ p: [px, y + 1.42, zf + 0.09], s: [w / n - 1.0, 2.8, 1], c: cor(['#ffb765', '#ffd08a', '#ff9d5c', '#ffe0b0'][Math.floor(R() * 4)]) });
      if (h > 7) { const ac = R() < 0.35; frisos.push({ p: [px, y + 5.85, zf + 0.03], s: [1.35, 2.15, 0.12], c: cor('#e2dccb') }); vidro.push({ p: [px, y + 5.85, zf + 0.1], s: [1.05, 1.85, 1], c: cor(ac ? '#ffc27a' : '#141a26').multiplyScalar(ac ? 1.1 : 1) }); }
    }
    if (i % 3 !== 2) { toldos.push({ p: [cx, y + 3.45, zf + 0.75], s: [w * 0.9, 0.06, 1.6], r: [0.32, 0, 0], c: cor(['#7a1f1c', '#1f4a3a', '#c79a2a'][i % 3]) }); }
    const l = letreiro(nomes[i % nomes.length], Math.min(4.6, w * 0.5), 0.7, i % 2 ? '#20150f' : '#f0e3c4', i % 2 ? '#ffcf7a' : '#5a1a16', undefined, 0.95); l.position.set(cx, y + (h > 7 ? 4.55 : 4.7), zf + 0.2); poe(l);
    if (cx > FIM + 2) BARES.push({ x: cx, nome: nomes[i % nomes.length] }); luz(cx, y + 2.9, zf + 2.2, 17, QUENTE); x -= w; i++;
  }
  const dentroM = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u; varying vec3 c; varying float s; void main(){ u=uv; c=instanceColor; s=fract(instanceMatrix[3].x*.371); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; varying vec3 c; varying float s; float b(vec2 p,vec2 q,vec2 h){ vec2 d=abs(p-q)-h; return smoothstep(.012,-.012,max(d.x,d.y)); }
      void main(){ vec3 k=c*(.35+.75*u.y); k=mix(k,c*.12,b(u,vec2(.5,.16),vec2(.42,.16))); float p=step(.5,fract(u.x*9.+s*5.))*step(.6,u.y)*step(u.y,.82); k=mix(k,vec3(fract(s*7.),.5,.25)*.6,p*.7);
        for(int i=0;i<3;i++){ float f=fract(s*(3.1+float(i)*1.7))*.8+.1; k=mix(k,vec3(.06,.04,.035),max(b(u,vec2(f,.2),vec2(.07,.2)),smoothstep(.055,.04,length((u-vec2(f,.47))*vec2(.8,1.))))*.5); }
        k+=vec3(1.,.8,.5)*1.4*exp(-dot(u-vec2(.3+.4*s,.93),u-vec2(.3+.4*s,.93))*240.); gl_FragColor=vec4(k*1.05,1.); }` });
  const plano = new THREE.PlaneGeometry(1, 1), par = fosco('#ffffff', 0.9, {}, GASTO(0.6));
  poe(copias(cubo, par, casa), copias(cubo, par, cimalha), copias(cubo, par, frisos), copias(cubo, fosco('#ffffff', 0.6), porta), copias(plano, dentroM, dentro, false), copias(plano, new THREE.MeshBasicMaterial({ color: '#ffffff' }), vidro, false), copias(cubo, fosco('#ffffff', 0.8, { side: THREE.DoubleSide }), toldos));
  // Guarda-sóis, mesas e cadeiras na rua.
  const sol = [], cabo = [], mesa = [], cad = [], enc = [];
  for (let q = 0, mx = -40; mx > -158; q++, mx -= 3.35) {
    if (q % 9 === 8) continue; const z = -7.9 + (q % 2) * 1.5, yy = alturaRua(z) + 0.16, tom = cor(Math.floor(q / 9) % 2 ? '#b3261f' : '#e0b021');
    obstaculos.push({ x: mx, z, r: 0.42 }); sol.push({ p: [mx, yy + 2.45, z], s: [1.55, 0.55, 1.55], r: [0, 0.4 * q, 0], c: tom }); cabo.push({ p: [mx, yy + 1.25, z], s: [0.025, 2.5, 0.025] }, { p: [mx, yy + 0.37, z], s: [0.03, 0.74, 0.03] }); mesa.push({ p: [mx, yy + 0.74, z], s: [0.42, 0.03, 0.42], c: cor(q % 3 ? '#d8d2c4' : '#b3261f') });
    for (const a of [0, Math.PI]) { const cx = mx + Math.cos(a) * 0.82; obstaculos.push({ x: cx, z, r: 0.26 }); cad.push({ p: [cx, yy + 0.44, z], s: [0.42, 0.04, 0.42] }); enc.push({ p: [cx + Math.cos(a) * 0.2, yy + 0.66, z], s: [0.04, 0.46, 0.42] }); }
  }
  poe(copias(new THREE.ConeGeometry(1, 1, 8, 1, true), fosco('#ffffff', 0.85, { side: THREE.DoubleSide, flatShading: true }), sol), copias(cil, fosco('#8d8a84', 0.5), cabo), copias(cil, fosco('#ffffff', 0.5), mesa), copias(cubo, fosco('#2a2c30', 0.6), [...cad, ...enc]));
  // Cordões de lâmpadas entre os postes e as fachadas.
  const lamp = []; for (let a = -46; a > -150; a -= 15) for (let j = 0; j <= 16; j++) { const t = j / 16; lamp.push({ p: [a + t * 7, mix(4.1, y + 4.3, t) - Math.sin(t * Math.PI) * 0.7, mix(-0.1, -9.9, t)], s: [0.045, 0.06, 0.045] }); }
  poe(copias(esf, brilho(3.4, 2.3, 1.1), lamp, false));
}

// Edifício Chagas Dória, art déco: faixas claras de concreto, esquina arredondada e a coroa de lâminas verticais.
function chagasDoria(poe, luz, k) {
  const X = -10.4, Z = -10.4, LX = 25, LZ = 25, y0 = alturaRua(-11), pedra = fosco('#a89f8b', 0.9, {}, GASTO(0.85)), escura = fosco('#6e6758', 0.92, {}, GASTO(0.8));
  const planta = (rec, raio) => { const s = new THREE.Shape(), a = rec, r = raio; // (x,y) da planta = (-x, -z) a partir da esquina
    s.moveTo(a + r, a); s.lineTo(LX - a, a); s.lineTo(LX - a, LZ - a); s.lineTo(a, LZ - a); s.lineTo(a, a + r); s.absarc(a + r, a + r, r, Math.PI, Math.PI * 1.5, false); return s; };
  const andar = (rec, raio, y, h, mat) => { const g = new THREE.ExtrudeGeometry(planta(rec, raio), { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.scale(-1, 1, 1); const ix = g.index; if (ix) ix.array.reverse(); else { for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n], c = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let q = 0; q < c; q++) { const t = a.array[i * c + q]; a.array[i * c + q] = a.array[(i + 2) * c + q]; a.array[(i + 2) * c + q] = t; } } } g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.position.set(X, y, Z); m.castShadow = m.receiveShadow = true; return m; };
  const vidro = fosco('#181c22', 0.25, {}, `{ float hz=abs(nPw.x)>abs(nPw.z)?Pw.z:Pw.x; float a=hz/.95; float m=smoothstep(.40,.46,abs(fract(a)-.5)); float v=smoothstep(.02,.05,abs(fract(Pw.y/1.55+.32)-.5));
    diffuseColor.rgb=mix(vec3(.30,.28,.25),diffuseColor.rgb,(1.-m)*v); float s=rh(vec2(floor(a/3.),floor(Pw.y/3.1)+floor(nPw.x+.5)*7.)); totalEmissiveRadiance+=(1.-m)*v*step(.86,s)*vec3(1.,.62,.30)*(.10+.28*fract(s*37.)); }`);
  poe(andar(1.7, 3.4, y0 - 0.5, 4.6, escura), andar(0, 5, y0 + 3.9, 0.7, pedra)); // térreo recuado e marquise
  for (let i = 0; i < 5; i++) { const y = y0 + 4.6 + i * 3.1; poe(andar(1.1, 4, y, 3.1, vidro), andar(0.75, 4.3, y, 1.5, pedra), andar(0.55, 4.5, y + 1.42, 0.12, pedra)); }
  const topo = y0 + 4.6 + 15.5; poe(andar(0.75, 4.3, topo, 1.3, pedra));
  // Lâminas: três conjuntos, o maior na esquina.
  const lam = [], bloco = [], n = 9;
  const leque = (cx, cz, r, h, a0, a1) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), a = mix(a0, a1, t), alt = h * (0.72 + 0.28 * Math.sin(t * Math.PI)); lam.push({ p: [cx + Math.cos(a) * r, topo + alt / 2 - 1.5, cz + Math.sin(a) * r], s: [0.62, alt + 3, 0.34], r: [0, -a, 0] }); } bloco.push({ p: [cx, topo + h * 0.3, cz], s: [r * 1.5, h * 0.75, r * 1.5] }); };
  leque(X - 5, Z - 5, 3.6, 5, -0.2, Math.PI / 2 + 0.2);
  for (const [px, pz, giro] of [[X - 0.9, Z - 14.5, 0], [X - 0.9, Z - 23.4, 0], [X - 14.5, Z - 0.9, 1], [X - 23.4, Z - 0.9, 1]]) { for (let i = -2; i <= 2; i++) { const h = 23 + 3.2 - Math.abs(i) * 0.8; lam.push({ p: giro ? [px + i * 0.55, y0 + h / 2, pz] : [px, y0 + h / 2, pz + i * 0.55], s: giro ? [0.3, h, 0.7] : [0.7, h, 0.3] }); } bloco.push({ p: giro ? [px, y0 + 12.5, pz - 0.6] : [px - 0.6, y0 + 12.5, pz], s: giro ? [2.9, 25, 1.4] : [1.4, 25, 2.9] }); }
  const col = []; for (const [a, b] of [[2.2, 1], [6, 0.6], [0.6, 6], [1, 2.2], [11, 0.6], [0.6, 11], [18, 0.6], [0.6, 18]]) col.push({ p: [X - a, y0 + 1.8, Z - b], s: [0.6, 4.4, 0.6] });
  poe(copias(cubo, pedra, [...lam, ...bloco]), copias(cubo, pedra, col));
  const n1 = letreiro('EDIFÍCIO CHAGAS DÓRIA', 7.4, 0.55, '#a89f8b', '#3b352a', '600 84px "Avenir Next Condensed", Arial Narrow, sans-serif'); n1.position.set(X - 9.6, y0 + 4.25, Z + 0.03); const n2 = n1.clone(); n2.position.set(X + 0.03, y0 + 4.25, Z - 9.6); n2.rotation.y = Math.PI / 2; poe(n1, n2);
  luz(X - 1, y0 + 3.4, Z - 1, 12, QUENTE); luz(X + 2.6, y0 + 5.2, Z - 13, 20, RUA);
}

function itambe(poe, halos, luz, k) {
  const conc = fosco('#a7a59e', 0.8, {}, `{ float hz=abs(nPw.x)>abs(nPw.z)?Pw.z:Pw.x; vec2 a=vec2(hz/1.25,(Pw.y+.2)/1.25); vec2 f=abs(fract(a)-.5); float j=max(smoothstep(.478,.49,f.x),smoothstep(.478,.49,f.y)); diffuseColor.rgb*=(.93+.1*rh(floor(a)))*(1.-.45*j*step(abs(nPw.y),.5)); }` + GASTO(0.35));
  // Calçadas e canteiro. A rua em si já é a faixa do cruzamento.
  poe(k.faixa(8.6, 122, 3.4, 0.05, 0.17, k.calcada, 3), k.faixa(9.7, 122, -9, -11.4, 0.17, k.calcada, 3), k.caixa(113, 2.4, 0.4, fosco('#7d766b', 0.95, {}, GASTO(0.9)), 65, -1.1, 3.5));
  const grama = k.faixa(11.2, 35.5, 3.0, 1.35, 0.26, fosco('#33432a', 1)); poe(grama, k.caixa(24.6, 0.24, 0.14, fosco('#a39d92', 0.85), 23.3, 0.24, 1.3));
  // Prédio de placas de concreto com empena inclinada, na esquina do viaduto.
  const f = new THREE.Shape([[0, -8.5], [0, 13.2], [13.5, 13.2], [22.5, 7.2], [22.5, -8.5]].map((p) => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(f, { depth: 17, bevelEnabled: false });
  const pr = new THREE.Mesh(g, conc); pr.position.set(12.4, 0, 3.6); pr.castShadow = pr.receiveShadow = true;
  const envid = fosco('#1b2a2c', 0.15, {}, '{ float m=max(smoothstep(.45,.48,abs(fract(Pw.x/1.3)-.5)),smoothstep(.45,.48,abs(fract(Pw.y/1.6)-.5))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25),m); totalEmissiveRadiance+=(1.-m)*vec3(.30,.26,.17)*(.3+.7*rh(floor(vec2(Pw.x/1.3,Pw.y/1.6)))); }');
  poe(pr, k.caixa(9.4, 9.2, 0.5, envid, 30.3, 4.7, 3.4), k.caixa(11.5, 0.35, 3.2, conc, 29.6, 3.3, 2.2)); luz(29.5, 3, 1.6, 16, [1, 0.88, 0.68]);
  // Do outro lado: pátio coberto com pórtico vermelho e gradil claro.
  const y = alturaRua(-11.5), grade = []; for (let x = 10.2; x < 46; x += 0.16) grade.push({ p: [x, y + 1.15, -11.5], s: [0.035, 1.9, 0.035] }); for (let z = -11.5; z > -38; z -= 0.16) grade.push({ p: [10.2, alturaRua(z) + 1.15, z], s: [0.035, 1.9, 0.035] });
  for (const h of [0.35, 1.95]) grade.push({ p: [28.1, y + h, -11.5], s: [35.8, 0.06, 0.05] }); for (let z = -13; z > -38; z -= 3) for (const h of [0.35, 1.95]) grade.push({ p: [10.2, alturaRua(z) + h, z], s: [0.05, 0.06, 3], r: [0.045, 0, 0] });
  poe(copias(cubo, fosco('#b9bcbc', 0.5), grade), k.caixa(36, 1.6, 26.5, fosco('#77736b', 0.9, {}, GASTO(0.6)), 28.3, y - 0.75, -25));
  poe(k.caixa(20, 0.75, 14, fosco('#cfd0cc', 0.6), 21.5, y + 5.2, -21), k.caixa(17, 4.2, 9, fosco('#c9c1ae', 0.9, {}, GASTO(0.6)), 34, y + 2.4, -30)); for (const x of [13, 21, 30]) poe(k.caixa(0.4, 5, 0.4, fosco('#cfd0cc', 0.6), x, y + 2.5, -16), k.caixa(0.4, 5, 0.4, fosco('#cfd0cc', 0.6), x, y + 2.5, -26));
  const verm = fosco('#b3201d', 0.5); poe(k.caixa(0.8, 6.6, 0.8, verm, 39.5, y + 3.2, -13), k.caixa(0.8, 6.6, 0.8, verm, 43.5, y + 3.2, -13), k.caixa(7, 0.8, 0.8, verm, 41.5, y + 6.2, -13));
  luz(20, y + 4.6, -20, 30, [0.9, 0.95, 1]); luz(34, y + 4.4, -14, 16, [1, 0.9, 0.75]);
  // Prédios dos dois lados mais adiante.
  const predios = [[82, -23, 16, 13, 20], [100, -23, 18, 11, 20], [118, -22, 14, 16, 20], [48, 14, 20, 11, 19], [70, 14, 20, 15, 19], [92, 14, 20, 9, 19], [113, 14, 18, 14, 19]], tons = ['#c9c1a4', '#b9b0a0', '#a8a89c', '#bdb7ab', '#c4b196'];
  poe(copias(cubo, k.matPredio(), predios.map(([x, z, w, h, d], i) => ({ p: [x, z > 0 ? (h - 8) / 2 : alturaRua(z) + h / 2 - 0.5, z], s: [w, z > 0 ? h + 8 : h, d], c: cor(tons[i % 5]) }))));
  // Carros parados, faixas de pedestre.
  const R = sorteio(33), cores = ['#8f2622', '#a9adb0', '#d8d8d4', '#2b2e33', '#33507a', '#8b9096'], l = [], rodas = [], lant = [];
  for (const [z, gira] of [[-1.35, 1], [-7.75, -1]]) for (let x = 19 + (gira > 0 ? 0 : 2); x < 118; x += 5.7) { if (R() < 0.18) continue; const yy = alturaRua(z) + 0.02, r = [0, (gira * Math.PI) / 2, 0]; l.push({ p: [x, yy, z], r, c: cor(cores[Math.floor(R() * 6)]) }); for (const a of [-0.78, 0.78]) { for (const b of [-1.28, 1.28]) rodas.push({ p: [x + gira * b, yy + 0.32, z - gira * a], r }); lant.push({ p: [x + gira * 2.12, yy + 0.62, z - gira * a * 0.85], s: [0.05, 0.14, 0.3] }); } }
  const p = k.pecasCarro(), lata = fosco('#ffffff', 0.35, { metalness: 0.15 }); poe(copias(p.corpo, lata, l), copias(p.teto, lata, l), copias(p.cabine, fosco('#0b0d12', 0.12), l.map((o) => ({ p: o.p, r: o.r }))), copias(p.roda, fosco('#141416', 0.9), rodas), copias(cubo, fosco('#6d1512', 0.3), lant));
  const tinta = fosco('#d9d6cc', 0.6); for (let z = -0.7; z > -8.6; z -= 0.95) poe(k.faixa(10, 13, z, z - 0.5, 0.035, tinta, 0.6));
  for (let x = 17; x < 118; x += 6) poe(k.faixa(x, x + 2.6, -4.45, -4.58, 0.035, tinta, 1));
  // Postes de concreto com fiação, como na foto.
  const pc = [], hz = [], fios = [], luzes = []; const fio = (a, b, q) => fios.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map((t) => new THREE.Vector3(mix(a[0], b[0], t), mix(a[1], b[1], t) - 4 * t * (1 - t) * q, mix(a[2], b[2], t)))), 10, 0.016, 3));
  const px = [14.5, 42, 70, 98]; px.forEach((x, i) => { const yy = alturaRua(-9.6); pc.push({ p: [x, yy + 4.6, -9.6], s: [0.15, 9.4, 0.15] }); hz.push({ p: [x, yy + 8.7, -9.6], s: [0.1, 0.12, 1.9] }, { p: [x, yy + 7.6, -8.6], s: [0.07, 0.07, 2.1] }); luzes.push({ p: [x, yy + 7.55, -7.5], s: [0.24, 0.1, 0.5] }); halos.push({ p: [x, yy + 7.45, -7.5], c: RUA, t: 2.2, f: 0.42 }); luz(x, yy + 7.4, -7.5, 48, RUA);
    if (i) for (const d of [-0.8, 0, 0.8]) fio([px[i - 1], yy + 8.8, -9.6 + d], [x, yy + 8.8, -9.6 + d], 0.7); if (i) for (const h of [6.6, 6.9]) fio([px[i - 1], yy + h, -9.6], [x, yy + h, -9.6], 0.9); });
  for (const d of [-0.8, 0, 0.8]) fio([14.5, 9.2, -9.6 + d], [-9.4, 9, -9.9 + d], 0.8); pc.push({ p: [-9.35, 4.9, -9.9], s: [0.15, 9.4, 0.15] }); obstaculos.push({ x: -9.35, z: -9.9, r: 0.2 });
  poe(copias(cil, fosco('#85817a', 0.9), pc), copias(cubo, fosco('#5f5a52', 0.9), hz), copias(cubo, brilho(2.6, 2, 1.3), luzes, false), new THREE.Mesh(mergeGeometries(fios), fosco('#0c0c0e', 0.8)));
}

// Placas azuis de esquina, como as de BH, e os semáforos.
function placas(poe) {
  const haste = fosco('#8b8f94', 0.5), sem = (x, z, giro, verde) => { const g = new THREE.Group(); const c = (w, h, d, m, a, b, e) => { const o = new THREE.Mesh(cubo, m); o.scale.set(w, h, d); o.position.set(a, b, e); o.castShadow = true; g.add(o); };
    c(0.12, 3.6, 0.12, haste, 0, 1.8, 0); c(0.32, 0.95, 0.28, fosco('#0f1012', 0.6), 0, 3.5, 0.1); [[3.8, verde ? [0.12, 0.02, 0.02] : [5, 0.25, 0.15]], [3.5, [0.12, 0.08, 0.02]], [3.2, verde ? [0.3, 4.2, 1.6] : [0.02, 0.1, 0.05]]].forEach(([h, k]) => { const o = new THREE.Mesh(esf, brilho(...k)); o.scale.setScalar(0.1); o.position.set(0, h, 0.2); g.add(o); }); g.position.set(x, alturaRua(z) + 0.17, z); g.rotation.y = giro; obstaculos.push({ x, z, r: 0.12 }); poe(g); };
  sem(7.0, -9.4, 0, true); sem(-9.0, -9.5, Math.PI / 2, false);
  for (const [txt, x, z] of [['R. SAPUCAÍ', -8.7, -11.8], ['R. ITAMBÉ', 8.9, -12.2]]) { const y = alturaRua(z) + 0.17, p = new THREE.Mesh(cil, haste); p.scale.set(0.035, 2.9, 0.035); p.position.set(x, y + 1.45, z); poe(p); obstaculos.push({ x, z, r: 0.08 });
    const a = letreiro(txt, 1.15, 0.3, '#1b4a96', '#ffffff'), b = letreiro('AV. ASSIS CHATEAUBRIAND', 1.15, 0.3, '#1b4a96', '#ffffff'); for (const m of [a, b]) m.material.side = THREE.DoubleSide; a.position.set(x, y + 2.72, z + 0.05); b.position.set(x + 0.05, y + 2.4, z); b.rotation.y = Math.PI / 2; poe(a, b); }
}

// Gente parada: um corpo só por pose, copiado com roupas de cores diferentes.
function figurantes(poe) {
  const R = sorteio(57), camisas = ['#b8433a', '#e0ded6', '#2f5d7c', '#3a3a40', '#c9a13a', '#5f7f5a', '#7a4a78', '#d98a5a', '#8fa9bd'];
  const poses = { sentado: [], empe: [] }, y = 1.06;
  for (let x = -13; x > -140; x -= 1.0 + R() * R() * 6) poses.sentado.push([x, y + 0.09, 0.72, R() < 0.4 ? Math.PI : (R() - 0.5) * 0.7, 1]); // na mureta
  for (let q = 0, mx = -40; mx > -158; q++, mx -= 3.35) { if (q % 9 === 8) continue; const z = -7.9 + (q % 2) * 1.5; for (const l of [-1, 1]) if (R() < 0.72) poses.sentado.push([mx + l * 0.8, alturaRua(z) + 0.16 + 0.56, z, l * (Math.PI / 2) + (R() - 0.5) * 0.4, 1]); }
  for (let i = 0; i < 26; i++) { const x = -14 - R() * 120, z = -1.6 - R() * 1.7; const a = R() * 6.28, d = 0.42; poses.empe.push([x, alturaRua(z) + 0.16, z, a, 0.94 + R() * 0.12], [x - Math.sin(a) * 2 * d, alturaRua(z) + 0.16, z - Math.cos(a) * 2 * d, a + Math.PI + (R() - 0.5) * 0.5, 0.94 + R() * 0.12]); }
  for (const [x, , z] of poses.empe) obstaculos.push({ x, z, r: 0.2 });
  for (const [x, z, a] of [[16, 1, 1.4], [27, 0.9, -1.5], [27.8, 1.0, 1.6], [52, 0.9, 1.5], [31, -10.2, -1.6]]) poses.empe.push([x, alturaRua(z) + 0.17, z, a, 1]);
  for (const [nome, lista] of Object.entries(poses)) copiarGente(poe, lista, camisas, (u) => (nome === 'sentado' ? u.sentar() : u.posar(0, 0.18, 0)), {}, nome === 'sentado');
}
export function copiarGente(poe, lista, camisas, posar, op = {}, costura = false, apaga = 0.35) {
  const calcas = op.calcas || ['#27324a', '#1f2024', '#5b5348', '#39424f'], peles = ['#8d5b3f', '#c58f6d', '#5a3827', '#e0b08f', '#a56f4c'], cabelos = ['#17100d', '#2b1a10', '#4a2f1c', '#0e0b0a'];
  {
    const b = criarPessoa({ g: 3.4, mochila: false, semPose: true, ...op }), u = b.userData; posar(u); if (costura) u.roupa(u.costurar()); b.updateMatrixWorld(true);
    const por = new Map(); b.traverse((o) => { if (!o.isMesh) return; let g = o.geometry; const n = g.drawRange.count; const c = new THREE.BufferGeometry(), ix = Array.from(g.index.array.subarray(0, Math.min(g.index.count, n))), nv = ix.reduce((a, v) => Math.max(a, v), 0) + 1; c.setAttribute('position', new THREE.BufferAttribute(g.attributes.position.array.slice(0, nv * 3), 3)); c.setAttribute('normal', new THREE.BufferAttribute(g.attributes.normal.array.slice(0, nv * 3), 3)); c.setIndex(ix); c.applyMatrix4(o.matrixWorld); const l = por.get(o.material) || []; l.push(c); por.set(o.material, l); });
    [...por.entries()].forEach(([m, l], j) => {
      const paleta = [camisas, calcas, peles, cabelos], q = [u.materiais.jaqueta, u.materiais.calca, u.materiais.pele, u.materiais.cabelo].indexOf(m), R2 = sorteio(200 + q);
      if (q >= 0) m.color.set('#ffffff'); const o = copias(mergeGeometries(l), m, lista.map(([x, yy, z, r, s]) => ({ p: [x, yy, z], r: [0, r, 0], s: [s, s, s], ...(q >= 0 ? { c: cor(paleta[q][Math.floor(R2() * paleta[q].length)]).lerp(cor('#8a857c'), q === 0 ? apaga : 0) } : {}) }))); o.castShadow = false; o.layers.set(2); poe(o); // camada 2: fora do espelho e das sombras
    });
  }
}
