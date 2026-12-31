// O 18º andar: elevador, corredor, sala e quarto com as janelas para o viaduto. Só a versão interativa usa.
// O interior é inventado; o que segue a fachada real é a posição e o tamanho das janelas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fosco, copias, textura, sorteio, luzesExtras } from './base.js';
import { ANDAR } from './cena.js';
import { skate } from './vida.js';

const PE = 2.6, PORTA = -6.55; // pé-direito e eixo x que alinha elevador, porta e janela
const S = { x0: -12.72, x1: -4.2, z0: 4.9, z1: 12.72 }, H = { x0: -7.9, x1: -5.2, z0: 2.3, z1: 4.75 }, E = { x0: -7.45, x1: -5.65, z0: 0.5, z1: 2.1 };
// Quarto: à esquerda de quem olha para as janelas da sala, no trecho recuado da fachada. PQ é a porta, no eixo z.
const Q = { x0: -4.05, x1: 0.85, z0: 5.3, z1: 9.6 }, PQ = 8.4, LQ = 0.95, MESA = -0.35;
export function criarCasa(cena) {
  const g = new THREE.Group(); g.position.set(ANDAR.x, ANDAR.y, ANDAR.z); cena.add(g);
  const cubo = new THREE.BoxGeometry(1, 1, 1), macio = new RoundedBoxGeometry(1, 1, 1, 3, 0.09), listas = new Map();
  // Caixa dada pelos limites: x0..x1, y0..y1, z0..z1.
  const cx = (mat, x0, x1, y0, y1, z0, z1, geo = cubo) => { const k = mat.uuid + geo.uuid; if (!listas.has(k)) listas.set(k, [geo, mat, []]); listas.get(k)[2].push({ p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], s: [x1 - x0, y1 - y0, z1 - z0] }); };
  const taco = textura(1024, 1024, (c) => { const r = sorteio(12), n = 8, q = 1024 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < 4; k++) { const v = 0.78 + r() * 0.34; c.fillStyle = `rgb(${142 * v},${92 * v},${54 * v})`; const e = (k * q) / 4; (i + j) % 2 ? c.fillRect(i * q, j * q + e, q - 1.5, q / 4 - 1.5) : c.fillRect(i * q + e, j * q, q / 4 - 1.5, q - 1.5); } });
  taco.wrapS = taco.wrapT = THREE.RepeatWrapping; taco.repeat.set(5, 4.6);
  const parede = fosco('#d9cfbb', 0.95), teto = fosco('#e6e0d2', 1), branco = fosco('#e8e4da', 0.6), madeira = fosco('#6d4527', 0.55), escura = fosco('#3a271b', 0.6), aco = fosco('#8b9196', 0.32), acoE = fosco('#5d6368', 0.4), piso = fosco('#8f8a80', 0.45), pano = fosco('#3f5a5e', 1), almof = fosco('#c98a45', 1), cort = fosco('#cfc4ac', 1, { side: THREE.DoubleSide }), verde = fosco('#3f6b3a', 0.8, { side: THREE.DoubleSide }), barro = fosco('#a55d3c', 0.9), tela = fosco('#15171b', 0.45);
  const plano = (w, d, mat, x, y, z, cima = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = (-Math.PI / 2) * cima; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };

  // Paredes com vãos: cada vão é [centro, largura, base, topo].
  const comVaos = (emX, fixo0, fixo1, a, b, vaos) => {
    const p = (a0, a1, y0, y1) => (emX ? cx(parede, a0, a1, y0, y1, fixo0, fixo1) : cx(parede, fixo0, fixo1, y0, y1, a0, a1)); let u = a;
    for (const [c, w, y0, y1] of vaos) { p(u, c - w / 2, 0, PE); if (y0 > 0) p(c - w / 2, c + w / 2, 0, y0); p(c - w / 2, c + w / 2, y1, PE); u = c + w / 2; } p(u, b, 0, PE);
  };
  const [p0, p1] = [ANDAR.peitoril, ANDAR.peitoril + 1.4];
  comVaos(true, S.z1, 12.98, S.x0 - 0.2, S.x1 + 0.2, [[-10.2, 1.55, p0, p1], [-6.4, 1.55, p0, p1]]);
  comVaos(false, -12.98, S.x0, S.z0, S.z1, [[8.25, 1.75, p0, p1], [11.8, 0.8, p0 + 0.75, p0 + 1.35]]);
  comVaos(true, H.z1, S.z0, S.x0, S.x1, [[PORTA, 1.0, 0, 2.12]]);
  comVaos(false, S.x1, Q.x0, S.z0, S.z1, [[PQ, LQ, 0, 2.12]]);
  comVaos(true, Q.z1, 9.8, Q.x0, Q.x1 + 0.1, [[-2.6, 1.0, p0 + 0.275, p0 + 1.125], [0, 1.3, p0 + 0.275, p0 + 1.125]]); cx(parede, Q.x0, Q.x1 + 0.1, 0, PE, Q.z0 - 0.1, Q.z0); cx(parede, Q.x1, Q.x1 + 0.1, 0, PE, Q.z0, Q.z1);
  for (const [x0, x1] of [[H.x0 - 0.1, H.x0], [H.x1, H.x1 + 0.1]]) cx(parede, x0, x1, 0, PE, H.z0, H.z1);
  comVaos(true, 2.2, H.z0, H.x0, H.x1, [[PORTA, 1.0, 0, 2.1]]);
  plano(S.x1 - S.x0, S.z1 - S.z0, fosco('#ffffff', 0.5, { map: taco }), (S.x0 + S.x1) / 2, 0, (S.z0 + S.z1) / 2); plano(S.x1 - S.x0, S.z1 - S.z0, teto, (S.x0 + S.x1) / 2, PE, (S.z0 + S.z1) / 2, -1);
  { const m = taco.clone(); m.repeat.set(2.9, 2.6); m.needsUpdate = true; plano(Q.x1 - Q.x0 + 0.15, Q.z1 - Q.z0, fosco('#ffffff', 0.5, { map: m }), (Q.x0 + Q.x1 - 0.15) / 2, 0.001, (Q.z0 + Q.z1) / 2); plano(Q.x1 - Q.x0, Q.z1 - Q.z0, teto, (Q.x0 + Q.x1) / 2, PE, (Q.z0 + Q.z1) / 2, -1); }
  plano(2.8, 2.75, piso, PORTA, -0.002, 3.55); plano(2.8, 2.6, teto, PORTA, PE, 3.5, -1);
  // Rodapé, peitoris e batentes.
  cx(branco, S.x0, S.x1, 0, 0.09, S.z1 - 0.02, S.z1); cx(branco, S.x0, S.x0 + 0.02, 0, 0.09, S.z0, S.z1); for (const [a, b] of [[S.z0, PQ - 0.52], [PQ + 0.52, S.z1]]) cx(branco, S.x1 - 0.02, S.x1, 0, 0.09, a, b); cx(branco, S.x0, PORTA - 0.58, 0, 0.09, S.z0, S.z0 + 0.02); cx(branco, PORTA + 0.58, S.x1, 0, 0.09, S.z0, S.z0 + 0.02);
  for (const x of [-10.2, -6.4]) cx(branco, x - 0.88, x + 0.88, p0 - 0.04, p0, S.z1 - 0.06, 12.99); cx(branco, -12.99, S.x0 + 0.06, p0 - 0.04, p0, 8.25 - 0.98, 8.25 + 0.98);
  for (const s of [-1, 1]) cx(madeira, PORTA + s * 0.54 - 0.04, PORTA + s * 0.54 + 0.04, 0, 2.16, H.z1 - 0.03, S.z0 + 0.03); cx(madeira, PORTA - 0.58, PORTA + 0.58, 2.12, 2.2, H.z1 - 0.03, S.z0 + 0.03);
  cx(madeira, PORTA + 0.5, PORTA + 0.54, 0.01, 2.1, S.z0 + 0.04, S.z0 + 0.94); cx(aco, PORTA + 0.42, PORTA + 0.5, 1.0, 1.03, S.z0 + 0.82, S.z0 + 0.9); // porta aberta
  // Cortinas abertas, em ondas.
  const cortina = (x, z, rot, w, h) => { const q = new THREE.PlaneGeometry(w, h, 40, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w) * 34) * 0.035); q.computeVertexNormals(); const m = new THREE.Mesh(q, cort); m.position.set(x, 0.1 + h / 2, z); m.rotation.y = rot; m.receiveShadow = true; g.add(m); };
  for (const x of [-11.32, -9.08, -7.52, -5.28]) cortina(x, S.z1 - 0.1, 0, 0.55, 2.35);
  cx(escura, -11.65, -4.95, 2.45, 2.475, S.z1 - 0.115, S.z1 - 0.09);
  // Sofá de costas para a parede interna, virado para as janelas.
  const mv = (mat, ...l) => cx(mat, ...l, macio);
  mv(pano, -11.9, -9.5, 0.12, 0.45, 5.5, 6.4); mv(pano, -11.9, -9.5, 0.3, 0.88, 5.2, 5.5); mv(pano, -12.1, -11.86, 0.1, 0.64, 5.2, 6.42); mv(pano, -9.54, -9.3, 0.1, 0.64, 5.2, 6.42); mv(pano, -11.84, -10.72, 0.42, 0.56, 5.52, 6.38); mv(pano, -10.68, -9.56, 0.42, 0.56, 5.52, 6.38); mv(almof, -11.75, -11.3, 0.55, 0.95, 5.5, 5.68);
  // Tapete e mesa de centro.
  const tap = textura(512, 512, (c) => { c.fillStyle = '#7b3f33'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#d3b27d'; for (const [m, l] of [[20, 10], [48, 4], [70, 4]]) { c.lineWidth = l; c.strokeRect(m, m, 512 - 2 * m, 512 - 2 * m); } c.fillStyle = '#c59c68'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { c.save(); c.translate(116 + i * 70, 116 + j * 70); c.rotate(Math.PI / 4); c.fillRect(-12, -12, 24, 24); c.restore(); } });
  plano(2.7, 1.9, fosco('#ffffff', 1, { map: tap }), -10.7, 0.012, 7.5);
  cx(madeira, -11.3, -10.1, 0.36, 0.4, 7.2, 7.8); for (const x of [-11.24, -10.2]) for (const z of [7.25, 7.7]) cx(madeira, x, x + 0.05, 0, 0.36, z, z + 0.05); cx(almof, -10.95, -10.7, 0.4, 0.43, 7.35, 7.55); cx(pano, -10.94, -10.72, 0.43, 0.455, 7.36, 7.53);
  // Estante na parede lateral, ao lado da porta do quarto.
  const X = S.x1, R = sorteio(31); for (const z of [10.0, 12.0]) cx(madeira, X - 0.32, X, 0, 1.95, z, z + 0.03); for (const y of [0.06, 0.5, 0.95, 1.4, 1.92]) cx(madeira, X - 0.32, X, y, y + 0.03, 10.0, 12.03);
  const lomb = ['#8a3b32', '#345a6b', '#c0a25a', '#4d6b45', '#d6cdb8', '#5b4560'].map((c) => fosco(c, 0.8)); for (const y of [0.53, 0.98, 1.43]) for (let z = 10.06; z < (y > 1 ? 11.2 : 11.8);) { const e = 0.025 + R() * 0.035; cx(lomb[Math.floor(R() * 6)], X - 0.26, X - 0.05, y, y + 0.24 + R() * 0.13, z, z + e - 0.003); z += e; }
  // Quadro com os arcos do viaduto.
  const arte = textura(640, 420, (c) => { const s = c.createLinearGradient(0, 0, 0, 420); s.addColorStop(0, '#e9b872'); s.addColorStop(1, '#c4694a'); c.fillStyle = s; c.fillRect(0, 0, 640, 420); c.fillStyle = '#f6e2b5'; c.beginPath(); c.arc(470, 130, 44, 0, 7); c.fill(); c.strokeStyle = '#2f2a33'; c.lineWidth = 16; c.beginPath(); c.ellipse(320, 290, 235, 150, 0, Math.PI, 0); c.stroke(); c.lineWidth = 6; for (let i = -4; i <= 4; i++) { const x = i * 48; c.beginPath(); c.moveTo(320 + x, 290 - 150 * Math.sqrt(1 - (x / 235) ** 2)); c.lineTo(320 + x, 290); c.stroke(); } c.fillStyle = '#2f2a33'; c.fillRect(0, 288, 640, 26); c.fillRect(70, 314, 30, 106); c.fillRect(540, 314, 30, 106); });
  cx(escura, -11.35, -10.05, 1.28, 2.14, S.z0, S.z0 + 0.03); { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.78), fosco('#ffffff', 0.8, { map: arte })); m.position.set(-10.7, 1.71, S.z0 + 0.035); g.add(m); }
  // Vaso com planta entre as janelas e abajur de pé.
  { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.34, 20), barro); v.position.set(-8.3, 0.17, 12.3); g.add(v); const f = new THREE.PlaneGeometry(0.13, 0.75, 2, 6); f.translate(0, 0.375, 0); const p = f.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / 0.75; p.setX(i, p.getX(i) * Math.sin(0.35 + k * 2.75)); p.setZ(i, k * k * 0.3); } f.computeVertexNormals(); const l = []; for (let i = 0; i < 15; i++) l.push({ p: [-8.3, 0.32, 12.3], s: [1, 0.75 + R() * 0.6, 1], r: [0, i * 2.4, 0] }); g.add(copias(f, verde, l)); }
  const lampada = new THREE.MeshBasicMaterial({ color: '#000' }), cil = (r0, r1, h, x, y, z, m) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 24, 1, m === lampada), m); o.position.set(x, y, z); g.add(o); return o; };
  lampada.side = THREE.DoubleSide; cil(0.13, 0.2, 0.26, -8.85, 1.5, 5.6, lampada); cil(0.012, 0.012, 1.4, -8.85, 0.7, 5.6, escura); cil(0.14, 0.15, 0.03, -8.85, 0.015, 5.6, escura); cil(0.17, 0.17, 0.06, -8.4, PE - 0.03, 8.8, lampada); cil(0.15, 0.15, 0.06, -1.6, PE - 0.03, 7.4, lampada);
  // Mesa redonda com duas cadeiras perto da janela.
  { const mx = -11.2, mz = 10.7; cil(0.52, 0.52, 0.035, mx, 0.74, mz, madeira); cil(0.04, 0.04, 0.72, mx, 0.36, mz, madeira); cil(0.24, 0.27, 0.03, mx, 0.015, mz, madeira); cil(0.1, 0.06, 0.07, mx + 0.1, 0.79, mz - 0.08, barro);
    for (const s of [-1, 1]) { const c = mz + s * 0.72; mv(madeira, mx - 0.21, mx + 0.21, 0.43, 0.47, c - 0.21, c + 0.21); mv(madeira, mx - 0.2, mx + 0.2, 0.62, 0.9, c + s * 0.18 - 0.015, c + s * 0.18 + 0.015); for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) cx(madeira, mx + a - 0.017, mx + a + 0.017, 0, b * s > 0 ? 0.88 : 0.44, c + b - 0.017, c + b + 0.017); } }
  // Basculante de vidro fosco.
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.055, 0.085) })); m.rotation.y = Math.PI / 2; m.position.set(-12.9, p0 + 1.05, 11.8); g.add(m); for (const y of [0.76, 0.95, 1.15, 1.34]) cx(branco, -12.9, -12.86, p0 + y - 0.015, p0 + y + 0.015, 11.4, 12.2); }
  // Quarto: batente, porta aberta para dentro, peitoris e rodapé.
  for (const s of [-1, 1]) cx(madeira, S.x1 - 0.03, Q.x0 + 0.03, 0, 2.16, PQ + s * (LQ / 2 + 0.02) - 0.03, PQ + s * (LQ / 2 + 0.02) + 0.03); cx(madeira, S.x1 - 0.03, Q.x0 + 0.03, 2.12, 2.2, PQ - LQ / 2 - 0.05, PQ + LQ / 2 + 0.05);
  cx(madeira, Q.x0 + 0.02, Q.x0 + 0.92, 0.01, 2.1, PQ - LQ / 2 - 0.02, PQ - LQ / 2 + 0.02); cx(aco, Q.x0 + 0.78, Q.x0 + 0.87, 1.0, 1.03, PQ - LQ / 2 + 0.02, PQ - LQ / 2 + 0.08);
  for (const [x, l] of [[-2.6, 0.58], [0, 0.73]]) cx(branco, x - l, x + l, p0 + 0.235, p0 + 0.275, Q.z1 - 0.05, 9.81);
  cx(branco, Q.x0, Q.x1, 0, 0.09, Q.z1 - 0.02, Q.z1); cx(branco, Q.x1 - 0.02, Q.x1, 0, 0.09, Q.z0, Q.z1); cx(branco, Q.x0, Q.x1, 0, 0.09, Q.z0, Q.z0 + 0.02); for (const [a, b] of [[Q.z0, PQ - 0.52], [PQ + 0.52, Q.z1]]) cx(branco, Q.x0, Q.x0 + 0.02, 0, 0.09, a, b);
  // Cama de solteiro no canto, com a cabeceira na parede do fundo, e guarda-roupa.
  { const a = Q.x1 - 1.0, b = Q.x1, z = Q.z0; cx(madeira, a, b, 0, 0.85, z, z + 0.05); cx(madeira, a + 0.02, b - 0.02, 0.1, 0.3, z + 0.05, z + 1.95); mv(branco, a + 0.03, b - 0.03, 0.27, 0.5, z + 0.06, z + 1.93); mv(pano, a + 0.01, b - 0.01, 0.3, 0.54, z + 0.62, z + 1.96); mv(branco, a + 0.16, b - 0.14, 0.47, 0.62, z + 0.1, z + 0.49); }
  cx(madeira, -3.65, -2.05, 0.06, 2.1, Q.z0, 5.85); cx(escura, -3.62, -2.08, 0, 0.06, Q.z0, 5.82); for (const x of [-3.64, -2.845]) cx(madeira, x, x + 0.785, 0.08, 2.08, 5.85, 5.87); for (const x of [-2.93, -2.8]) cx(aco, x, x + 0.02, 0.95, 1.15, 5.87, 5.9);
  plano(1.7, 1.5, fosco('#ffffff', 1, { map: tap }), -1.5, 0.012, 7.35);
  // Mesa do computador embaixo da janela maior: a vista fica por cima do monitor.
  cx(madeira, -1.35, 0.8, 0.71, 0.74, 9.02, 9.59); for (const x of [-1.33, 0.75]) cx(escura, x, x + 0.03, 0, 0.71, 9.04, 9.57);
  cx(tela, MESA - 0.36, MESA + 0.36, 0.8, 1.23, 9.36, 9.39); cx(tela, MESA - 0.03, MESA + 0.03, 0.75, 0.95, 9.39, 9.42); cx(tela, MESA - 0.13, MESA + 0.13, 0.74, 0.75, 9.31, 9.48);
  cx(tela, MESA - 0.23, MESA + 0.2, 0.74, 0.757, 9.08, 9.21); cx(branco, MESA - 0.215, MESA + 0.185, 0.757, 0.764, 9.09, 9.2); mv(tela, MESA - 0.36, MESA - 0.3, 0.74, 0.765, 9.1, 9.2); for (const s of [-1, 1]) cx(tela, MESA + s * 0.52 - 0.055, MESA + s * 0.52 + 0.055, 0.74, 0.96, 9.3, 9.44);
  cx(tela, 0.45, 0.68, 0, 0.44, 9.09, 9.54); cx(almof, 0.5, 0.58, 0.74, 0.83, 9.25, 9.33);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.394), new THREE.MeshBasicMaterial({ map: textura(700, 394, (c) => { c.fillStyle = '#101216'; c.fillRect(0, 0, 700, 394); c.fillStyle = '#e9e4da'; c.font = '600 30px "Avenir Next","Segoe UI",sans-serif'; c.fillText('Músicas', 28, 52); c.fillStyle = '#23262d'; c.fillRect(28, 80, 420, 240); c.fillStyle = '#ffc873'; c.beginPath(); c.moveTo(210, 160); c.lineTo(280, 200); c.lineTo(210, 240); c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = i ? '#23262d' : '#4a3d28'; c.fillRect(472, 80 + i * 62, 200, 52); c.fillStyle = '#8d8a84'; c.fillRect(486, 98 + i * 62, 130 - i * 14, 9); } }) })); m.position.set(MESA, 1.017, 9.357); m.rotation.y = Math.PI; g.add(m); }
  // Cadeira afastada para o lado, sem atrapalhar quem anda.
  mv(pano, 0.12, 0.58, 0.42, 0.5, 8.5, 8.94); mv(pano, 0.14, 0.56, 0.56, 1.0, 8.44, 8.5); for (const [x, z] of [[0.14, 8.52], [0.52, 8.52], [0.14, 8.88], [0.52, 8.88]]) cx(escura, x, x + 0.035, 0, 0.43, z, z + 0.035); for (const x of [0.18, 0.49]) cx(escura, x, x + 0.03, 0.43, 0.62, 8.45, 8.48);
  // Casca invisível: impede que o luar atravesse as paredes.
  { const m = new THREE.Mesh(new THREE.BoxGeometry(9.35, 3.2, 12.6), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide })); m.position.set(-8.32, 1.35, 6.65); m.castShadow = true; g.add(m); const n = new THREE.Mesh(new THREE.BoxGeometry(4.7, 3.2, 4.75), m.material); n.position.set(-1.3, 1.35, 7.45); n.castShadow = true; g.add(n); }
  // O skate, guardado perto da porta.
  { const s = skate('#2b2d33', '#e8d9a0'); s.position.set(-7.75, 0.46, S.z0 + 0.2); s.rotation.set(-1.32, 0, 0, 'YXZ'); g.add(s); }

  // Elevador: cabine de aço, portas de correr e o mostrador do andar.
  cx(aco, E.x0 - 0.05, E.x0, 0, 2.3, E.z0, E.z1); cx(aco, E.x1, E.x1 + 0.05, 0, 2.3, E.z0, E.z1); cx(aco, E.x0, E.x1, 0, 2.3, E.z0 - 0.05, E.z0); plano(1.9, 1.75, fosco('#3a3d40', 0.7), PORTA, 0.002, 1.35); plano(1.9, 1.75, teto, PORTA, 2.3, 1.35, -1);
  for (const s of [-1, 1]) { const a = PORTA + s * 0.5, b = s < 0 ? E.x0 : E.x1; cx(aco, Math.min(a, b), Math.max(a, b), 0, 2.3, E.z1 - 0.06, E.z1); cx(acoE, s < 0 ? E.x0 : E.x1 - 0.05, s < 0 ? E.x0 + 0.05 : E.x1, 0.9, 0.94, E.z0 + 0.1, E.z1 - 0.2); }
  cx(aco, PORTA - 0.5, PORTA + 0.5, 2.1, 2.3, E.z1 - 0.06, E.z1); cx(acoE, PORTA - 0.23, PORTA + 0.23, 2.105, 2.285, E.z1 - 0.075, E.z1 - 0.06);
  const folhas = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.496, 2.1, 0.035), aco); m.position.set(PORTA + s * 0.25, 1.05, E.z1 + 0.03); m.receiveShadow = true; g.add(m); return m; });
  const luzCab = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.45, 1.35) }); plano(0.9, 0.25, luzCab, PORTA, 2.295, 1.3, -1);
  const tq = document.createElement('canvas'); tq.width = 256; tq.height = 96; const tc = tq.getContext('2d'), tt = new THREE.CanvasTexture(tq); tt.colorSpace = THREE.SRGBColorSpace; let escrito = '';
  const escrever = (n) => { const s = String(n); if (s === escrito) return false; escrito = s; tc.fillStyle = '#140806'; tc.fillRect(0, 0, 256, 96); tc.fillStyle = '#ff8a3c'; tc.font = '700 80px "Avenir Next","Segoe UI",sans-serif'; tc.textAlign = 'center'; tc.textBaseline = 'middle'; tc.fillText(s, 128, 53); tt.needsUpdate = true; return true; };
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.158), new THREE.MeshBasicMaterial({ map: tt })); m.position.set(PORTA, 2.195, E.z1 - 0.077); m.rotation.y = Math.PI; g.add(m); escrever('T'); }

  for (const [geo, mat, l] of listas.values()) { const m = copias(geo, mat, l); m.castShadow = false; g.add(m); }
  // Luzes: entram na mesma lista dos postes, e só acendem com alguém aqui dentro.
  const luz = (x, y, z, c) => luzesExtras.push({ x: g.position.x + x, y: g.position.y + y, z: g.position.z + z, f: 0, c, casa: true });
  luz(PORTA, 2.1, 1.3, [1, 0.95, 0.85]); luz(PORTA, 2.35, 3.5, [1, 0.85, 0.65]); luz(-8.4, 2.3, 8.8, [1, 0.76, 0.5]); luz(-8.85, 1.75, 5.75, [1, 0.62, 0.32]); luz(-1.6, 2.3, 7.4, [1, 0.78, 0.54]);

  const moveis = [[-12.2, -9.2, 5, 6.5], [-11.35, -10.05, 7.15, 7.85], [X - 0.36, X, 9.95, 12.1], [-8.5, -8.1, 12.1, 12.7], [-9.0, -8.7, 5.4, 5.8], [PORTA + 0.48, PORTA + 0.56, S.z0, S.z0 + 0.95], [-8.0, -7.5, S.z0, S.z0 + 0.45], [-11.6, -10.8, 9.8, 11.6],
    // Quarto: folha da porta, cama, guarda-roupa e mesa do computador.
    [Q.x0, Q.x0 + 0.92, PQ - LQ / 2 - 0.03, PQ - LQ / 2 + 0.03], [Q.x1 - 1.02, Q.x1, Q.z0, 7.3], [-3.7, -2.0, Q.z0, 5.9], [-1.4, Q.x1, 8.98, Q.z1]], f = 0.22;
  return {
    g, PORTA, escrever, inicio: [PORTA, 0.78], janela: [-6.72, 12.36],
    abrir: (k) => folhas.forEach((m, i) => (m.position.x = PORTA + (i ? 1 : -1) * (0.25 + 0.47 * k))),
    // Quarto: por onde se entra nele direto e onde fica quem senta no computador.
    quarto: [-0.75, 7.9], cadeira: [MESA, 8.68], pertoDoPc: (x, z) => x > Q.x0 && z < Q.z1 && Math.hypot(x - MESA, z - 8.95) < 1.5,
    // Forças das luzes: cabine, corredor, teto e abajur da sala, teto do quarto.
    forcas: (on, dentro) => [dentro ? 5.5 : 0, dentro ? 3.4 : 0, on * 6.2, on * 3, on * 4],
    acender: (on) => lampada.color.setRGB(0.02 + on * 2.4, 0.018 + on * 1.65, 0.015 + on * 0.85),
    livre(x, z) {
      const em = (a, m = f) => x > a.x0 + m && x < a.x1 - m && z > a.z0 + m && z < a.z1 - m, vao = Math.abs(x - PORTA) < 0.5 - 0.17, vaoQ = Math.abs(z - PQ) < LQ / 2 - 0.17;
      if (!(em(E) || em(H) || (x > S.x0 + f && x < S.x1 - f && z > S.z0 + f && z < S.z1 - 0.33) || (vao && z > 1 && z < 5.4) || em(Q) || (vaoQ && x > S.x1 - 0.5 && x < Q.x0 + 0.5))) return false;
      return !moveis.some(([a, b, c, d]) => x > a - f * 0.8 && x < b + f * 0.8 && z > c - f * 0.8 && z < d + f * 0.8) || (vao && z < 6);
    },
  };
}
