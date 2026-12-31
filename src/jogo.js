// Versão interativa: a mesma cena do vídeo, com a pessoa e a câmera nas mãos de quem abre a página.
import * as THREE from 'three';
import { criarCena, PORTAO, TORRES, subidaRampa } from './cena.js';
import { criarPessoa, PASSADA } from './personagem.js';
import { criarMotor } from './motor.js';
import { criarSom } from './som.js';
import { criarComputador } from './computador.js';
import { criarVisita } from './visita.js';
import { guardar, lembrar } from './minhamusica.js';
import { criarVida } from './vida.js';
import { criarCasa } from './casa.js';
import { criarFesta, BARES } from './festa.js';
import { criarMissao } from './missao.js';
import { FIM } from './ruas.js';
import { postes, sombraDe, obstaculos, blocos, luzesExtras, alturaRua, limitar, suave, mix } from './base.js';
import { PLANO_VIADUTO, PLANO_SUBIDA } from './roteiro.js';

const $ = (id) => document.getElementById(id), tela = $('tela'), espera = () => new Promise((r) => setTimeout(r, 30));
const toque = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('toque', toque);

async function iniciar() {
  $('carga').textContent = 'Montando a cidade…'; await espera();
  const gl = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' });
  gl.setPixelRatio(1); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping;
  blocos.lado = 90;
  const { cena, lua, janelaCasa, carros } = criarCena({ ruas: true }), pessoa = criarPessoa({ altura: 0.76 }); cena.add(pessoa);
  const motor = criarMotor(gl, cena, { W: 960, H: 540, samples: 4, sombra: 1024, vivo: true }), { cam, focos, fim } = motor; cam.layers.enable(2);
  await espera(); await pessoa.userData.gravar((k) => { $('carga').textContent = `Costurando a roupa… ${Math.round(k * 100)}%`; });
  const vida = await criarVida(cena, (k) => { $('carga').textContent = `Chamando os skatistas… ${Math.round(k * 100)}%`; }, pessoa); const { piloto, arco } = vida;
  const casa = criarCasa(cena), festa = await criarFesta(cena, (k) => { $('carga').textContent = `Arrumando a festa… ${Math.round(k * 100)}%`; }), missao = criarMissao(cena, [pessoa, piloto.p]); pessoa.userData.gravarGoles();
  // Dois carros descem a avenida no sentido contrário e viram na Itambé.
  const descem = [0, 1].map((i) => { const c = carros[i].clone(); cena.add(c); return { c, u: i * 190, v: 9 }; });
  $('carga').textContent = 'Acendendo os postes…'; await espera();

  // ---- Luzes: a cada quadro vão para a placa só as que importam para o que está na tela.
  const todas = postes.pos.value.slice(0, postes.n.value).map((l) => l.clone()), cores = postes.cor.value.slice(0, todas.length).map((c) => c.clone());
  const daCasa = []; luzesExtras.forEach((l, i) => { if (l.casa) daCasa.push(todas.length + i); });
  for (const l of luzesExtras) { todas.push(new THREE.Vector4(l.x, l.y, l.z, l.f)); cores.push(new THREE.Vector3(...l.c)); }
  // Números seguidos em vez de listas de vetores: eram copiados de novo a cada objeto desenhado e tomavam um terço do quadro.
  const LUZES = 46, posL = (postes.pos.value = new Float32Array(LUZES * 4)), corL = (postes.cor.value = new Float32Array(LUZES * 3));
  function escolherLuzes(centro, frente, n) {
    const l = todas.map((p, i) => { const x = p.x - centro.x, z = p.z - centro.z; return { i, s: daCasa.includes(i) && p.w > 0 ? -999 : p.w > 0 ? Math.hypot(x, z) - (x * frente.x + z * frente.z) * 0.45 : 1e9 }; }).sort((a, b) => a.s - b.s), corte = l[Math.min(n, l.length - 1)].s;
    let k = 0; for (const { i, s } of l.slice(0, n)) { if (s > 1e8) break; todas[i].toArray(posL, k * 4); posL[k * 4 + 3] *= corte > 1e8 ? 1 : suave(corte, corte * 0.8, s); cores[i].toArray(corL, k * 3); donos.forEach((d, j) => { if (d === i) sombraDe.value[j] = k; }); k++; }
    postes.n.value = k;
  }
  // ---- Sombras: os quatro postes mais próximos, um mapa refeito por quadro.
  const donos = [-1, -1, -1, -1]; let vez = 0, luaEm = null;
  gl.shadowMap.autoUpdate = true; lua.shadow.autoUpdate = false; focos.forEach((f) => (f.shadow.autoUpdate = false));
  function sombras(a) {
    const perto = todas.map((l, i) => ({ l, i, d: Math.hypot(l.x - a.x, l.z - a.z) })).filter((o) => o.l.w > 6.5 && o.l.y > a.y + 1.5).sort((x, y) => x.d - y.d).slice(0, 4);
    sombraDe.value.fill(-1);
    for (const o of perto) if (!donos.includes(o.i)) {
      const k = donos.findIndex((d) => !perto.some((p) => p.i === d)), f = focos[k]; donos[k] = o.i;
      f.position.set(o.l.x, o.l.y, o.l.z); f.target.position.set(o.l.x + 0.001, o.l.y - 5, o.l.z); f.shadow.needsUpdate = true;
    }
    // Quem está mais perto da pessoa é refeito mais vezes.
    vez++; const alvoS = vez % 2 ? perto[0] : perto[1 + ((vez >> 1) % 3)]; focos[donos.indexOf(alvoS.i)].shadow.needsUpdate = true;
    if (!luaEm || Math.hypot(luaEm.x - a.x, luaEm.z - a.z) > 22) {
      luaEm = new THREE.Vector3(a.x + 12, 0, a.z - 12); lua.target.position.copy(luaEm); lua.position.copy(luaEm).add(new THREE.Vector3(-120, 210, 90));
      Object.assign(lua.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 480 }); lua.shadow.camera.updateProjectionMatrix(); lua.shadow.needsUpdate = true;
    }
  }

  // ---- Onde dá para pisar.
  const chao = (x, z) => { const a = Math.abs(x); if (x < -9.9) return z > -9.8 && z < 1 ? alturaRua(z) + 0.16 : 0.17; return z >= 0 ? mix(0.02, 0.17, suave(5.1, 5.25, a)) : z > -9 ? 0.02 : alturaRua(z) + mix(0.02, 0.17, suave(6.5, 6.7, a)) + (x > 9.6 ? subidaRampa(x) + 0.03 : 0); };
  const naPorta = (z) => Math.abs(z - PORTAO.z) < 0.5;
  function livre(x, z) {
    if (z > 398 || z < -318) return false;
    if (x < -9.1 && z > -9.6 && z < 1) return x > FIM && z < 0.3 && z > (x > -10 ? -8.6 : -9.5) && (x < -9.9 || z < -0.25);
    if (z >= 0) return Math.abs(x) < 7.25;
    if (z > -8.6) return x < 9.2; // a Itambé é só cenário
    if (x > 9.3) { if (z > -104.3 || z < -113.8) return false; return naPorta(z) ? x < 18 : x < 14.4; }
    return Math.abs(x) < 9.35;
  }
  function mover(p, dx, dz) {
    if (livre(p.x + dx, p.z)) p.x += dx; if (livre(p.x, p.z + dz)) p.z += dz;
    for (const o of [...obstaculos, ...vida.turma.map((q) => ({ x: q.x, z: q.z, r: 0.3 })), ...descem.map((o) => ({ x: o.c.position.x, z: o.c.position.z, r: 1.3 })), ...carros.flatMap((c) => [-1.3, 0, 1.3].map((d) => ({ x: c.position.x, z: c.position.z + d, r: 0.95 })))]) {
      const x = p.x - o.x, z = p.z - o.z, d = Math.hypot(x, z), m = o.r + 0.26;
      if (d < m && d > 1e-4) { const nx = o.x + (x / d) * m, nz = o.z + (z / d) * m; if (livre(nx, nz)) { p.x = nx; p.z = nz; } }
    }
  }

  // ---- Estado
  const INICIOS = { viaduto: [6.0, 131], avenida: [8.1, -46], sapucai: [-14, -4.32], portaria: [8.1, -98], janela: [8.1, -98], quarto: [8.1, -98] };
  const g = { x: 6, z: 131, r: 0, dist: 0, vel: 0, anda: 0, modo: 'inicio', sozinho: false, janela: 0, chegou: 0, t: 0, skate: false };
  const orb = { yaw: 0, pitch: 0.1, dist: 5.2, solta: 0 }, aer = { yaw: 2.6, pitch: 0.5, dist: 150 };
  const camP = new THREE.Vector3(), camO = new THREE.Vector3(), teclas = new Set(), vara = { x: 0, y: 0 }; let firme = false;
  const som = criarSom(), visita = criarVisita({ toque });
  // ---- Skate: sai da mochila e volta para ela.
  function alternarSkate(liga = !g.skate) {
    if (liga === g.skate || (liga && (A.fase || g.modo === 'inicio' || g.modo === 'arco' || g.chegou || g.x > 9.3))) return;
    g.skate = liga; if (liga) { piloto.montar(chao(g.x, g.z), g.r); $('dica').classList.add('some'); teclas.delete('e'); teclas.delete('d'); impulso = 0; avisar(toque ? 'O círculo dá a direção. Remar ganha velocidade por pouco tempo.' : 'Setas dão a direção, A rema e ganha velocidade, Espaço pula, S guarda o skate.'); } else g.vel = Math.min(g.vel, 1.45); botoes();
  }
  // A remada dá um impulso curto, que o atrito vai comendo; o pulo não muda a velocidade.
  let impulso = 0; const remar = () => { if (!g.skate || impulso > 0 || piloto.ar >= 0) return; impulso = 0.95; g.sozinho = false; piloto.remar(); }, pular = () => { if (g.skate && piloto.pular()) { som.passo(3); $('aviso').classList.remove('ver'); } };
  // ---- Em casa: porta, elevador e a sala do 18º andar, em primeira pessoa.
  const C = { fase: '', t: 0, x: 0, z: 0, yaw: 0, pitch: 0, v: 0, d: 0, luz: 1, on: 1, abre: 0, auto: false, passos: 0, pc: '', senta: 0 };
  const MIRA = -0.13; // da janela, o viaduto fica um pouco à direita
  const SOBE = 8.5; // segundos dentro do elevador
  function entrarEmCasa(direto = false) {
    alternarSkate(false); g.sozinho = false; teclas.clear(); Object.assign(C, { fase: 'porta', t: 0, x: casa.inicio[0], z: casa.inicio[1], yaw: Math.PI, pitch: 0.17, v: 0, d: 0, zoom: 1, luz: 1, on: 1, abre: 0, auto: true, passos: 0, direto, pc: '', senta: 0 }); casa.escrever('T'); casa.abrir(0); escurecer(''); som.passo(1); botoes();
  }
  function fimDaCasa() { C.fase = ''; casa.g.visible = false; luaEm = null; daCasa.forEach((i) => (todas[i].w = 0)); }
  function sairDeCasa() { if (C.fase !== 'livre') return; C.fase = 'sai'; C.t = 0; C.on = 1; escurecer(''); $('aviso').classList.remove('ver'); }
  // Computador do quarto: a pessoa senta, a tela toma a visão, e levantar desliga o player.
  const pc = criarComputador({ aoTocar: () => { som.calarMusica(); som.abafar(true); escreverMusica(); }, aoParar: () => som.abafar(false), aoSair: () => levantar(), contar: (t) => visita.fez(t) });
  const perPc = () => C.fase === 'livre' && !C.pc && casa.pertoDoPc(C.x, C.z);
  function sentar() { if (C.fase !== 'livre' || C.pc) return; Object.assign(C, { pc: 'senta', auto: false, zoom: 1, v: 0, de: [C.x, C.z, C.yaw, C.pitch] }); teclas.clear(); vara.x = vara.y = 0; $('aviso').classList.remove('ver'); visita.fez('sentou no computador'); botoes(); }
  function levantar() { if (C.pc !== 'tela') return; pc.fechar(); C.pc = 'levanta'; C.de = [casa.quarto[0], casa.quarto[1], C.yaw, 0]; antes = performance.now(); }
  function passoPc(dt) { // vai e volta entre o lugar em pé e a cadeira
    C.senta = limitar(C.senta + (C.pc === 'senta' ? dt : -dt) / 0.9); const k = suave(0, 1, C.senta), [x, z, y, p] = C.de; C.x = mix(x, casa.cadeira[0], k); C.z = mix(z, casa.cadeira[1], k); C.yaw = y + giro(y, Math.PI) * k; C.pitch = mix(p, -0.12, k);
    if (C.pc === 'senta' && C.senta === 1) { C.pc = 'tela'; pc.abrir(); botoes(); } else if (C.pc === 'levanta' && C.senta === 0) { C.pc = ''; botoes(); }
  }
  const apagar = () => { if (C.fase !== 'livre' && C.fase !== 'abre') return; C.on = C.on ? 0 : 1; som.clique(); botoes(); };
  function passoCasa(dt) {
    C.t += dt;
    if (C.fase === 'porta') {
      if (C.t < 0.5) return; casa.g.visible = true; luaEm = null; g.x = 17; g.z = PORTAO.z; pessoa.visible = false; modoCam('casa');
      if (C.direto) { [C.x, C.z] = casa.janela; C.z -= 0.04; C.pitch = -0.24; C.yaw += MIRA; C.fase = 'livre'; C.auto = false; casa.abrir(1); if (C.direto === 'quarto') { [C.x, C.z] = casa.quarto; C.yaw = Math.PI; sentar(); } else dicaCasa(); } else { C.fase = 'sobe'; som.elevador(SOBE - 1.4); } C.t = 0; clarear(); botoes();
    } else if (C.fase === 'sobe') {
      const k = limitar((C.t - 0.9) / (SOBE - 1.9)), n = Math.round(suave(0, 1, k) * 18); casa.escrever(n || 'T'); if (C.t > SOBE) { C.fase = 'abre'; C.t = 0; som.sinos(); }
    } else if (C.fase === 'abre') { C.abre = suave(0.2, 1.5, C.t); casa.abrir(C.abre); if (C.t > 1.5) { C.fase = 'livre'; dicaCasa(); botoes(); } }
    else if (C.fase === 'sai') { if (C.t > 0.5) { fimDaCasa(); g.chegou = 0.001; g.janela = 0.12; firme = false; clarear(); modoCam('aerea'); } return; }
    if (C.pc) passoPc(dt); else if (C.fase === 'livre') {
      const m = (k) => (teclas.has(k) ? 1 : 0); let a = m('d') - m('e') + vara.x, b = m('f') - m('t') - vara.y; const vira = m('ge') - m('gd'); if (vira) { C.yaw += vira * dt * 1.7; C.auto = false; }
      if (Math.hypot(a, b) > 0.12) C.auto = false; else a = b = 0;
      let fx = a * Math.cos(C.yaw) - b * Math.sin(C.yaw), fz = -a * Math.sin(C.yaw) - b * Math.cos(C.yaw), n = Math.hypot(fx, fz); if (n > 1) { fx /= n; fz /= n; n = 1; }
      if (C.auto) { fx = casa.janela[0] - C.x; fz = casa.janela[1] - C.z; const d = Math.hypot(fx, fz); if (d < 0.05) C.auto = false; else { n = limitar(d * 1.2, 0.15, 0.75); fx *= n / d; fz *= n / d; if (!dedos.size) C.yaw += (Math.PI + MIRA * suave(2.5, 0.3, d) - C.yaw) * Math.min(1, dt * 1.6); if (!dedos.size) C.pitch += (-0.24 * suave(3.5, 0.4, d) - C.pitch) * Math.min(1, dt * 1.6); } }
      const vel = 1.35, ax = C.x, az = C.z; C.v += (n - C.v) * Math.min(1, dt * 7); const dx = fx * vel * dt, dz = fz * vel * dt; if (casa.livre(C.x + dx, C.z)) C.x += dx; if (casa.livre(C.x, C.z + dz)) C.z += dz;
      C.d += Math.hypot(C.x - ax, C.z - az); const p = Math.floor(C.d / 0.68); if (p !== C.passos) { C.passos = p; som.passo(0.5); }
    }
    C.luz += (C.on - C.luz) * Math.min(1, dt * 9); g.janela = C.luz;
    casa.forcas(C.luz, true).forEach((f, i) => (todas[daCasa[i]].w = f)); casa.acender(C.luz);
  }
  const dicaCasa = () => avisar(toque ? 'Use o círculo para andar e arraste a tela para olhar. O quarto com o computador é a porta à esquerda, ao lado da estante.' : 'W, A, S e D andam e o mouse olha em volta. O quarto com o computador é a porta à esquerda, ao lado da estante.', 8);
  // ---- Em cima do arco: primeira pessoa, e quem sai da linha cai e recomeça.
  const A = { l: 1, d: -1, z: 0, x: 0, v: 0, lado: 0, yaw: 0, pitch: 0, t: 0, queda: 0, y: 0, fase: '', espera: 0 }, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pePerto = () => { if (g.modo !== 'seguir' || g.chegou || Math.abs(g.x) < 4.9) return 0; for (const d of [1, -1]) if (Math.abs(g.z - (arco.c + d * (arco.ponta + 1.4))) < 3.4) return d; return 0; };
  let relogioAviso; const avisar = (t, s = 7) => { $('aviso').textContent = t; $('aviso').classList.add('ver'); clearTimeout(relogioAviso); relogioAviso = setTimeout(() => $('aviso').classList.remove('ver'), s * 1000); };
  const escurecer = (texto) => { $('recado').textContent = texto; $('escuro').classList.add('ver'); }, clarear = () => $('escuro').classList.remove('ver');
  // Na primeira pessoa o tronco não aparece, mas continua fazendo sombra.
  const corpo = (v) => pessoa.userData.tronco.traverse((o) => { if (o.isMesh) o.material.colorWrite = o.material.depthWrite = v; });
  const noPe = () => { Object.assign(A, { z: arco.c - A.d * arco.ponta, x: 0, v: 0, lado: 0, yaw: 0, pitch: 0, t: 0, queda: 0, y: 0, fase: 'anda' }); g.dist = 0; g.vel = g.anda = 0; firme = false; };
  function subirNoArco() { const p = pePerto(); if (!p || A.fase) return; alternarSkate(false); g.sozinho = false; Object.assign(A, { l: Math.sign(g.x), d: -p, fase: 'sobe', espera: 0.45 }); escurecer(''); botoes(); }
  function sairDoArco(texto = '') { if (A.fase !== 'anda') return; A.fase = 'desce'; A.espera = texto ? 1.3 : 0.45; escurecer(texto); }
  function fimDoArco() { Object.assign(A, { fase: '' }); arco.ocupado = 0; pessoa.matrixAutoUpdate = true; corpo(true); $('aviso').classList.remove('ver'); }
  function passoArco(dt) {
    A.espera -= dt; const a = arco;
    if (A.fase === 'sobe' && A.espera <= 0) { noPe(); a.ocupado = A.l; modoCam('arco'); pessoa.matrixAutoUpdate = false; corpo(false); clarear(); avisar(toque ? 'Empurre o círculo para a frente e corrija de lado. Se sair da linha, você cai.' : 'W anda, A e D corrigem o equilíbrio. Se sair da linha, você cai.'); return; }
    if (A.fase === 'desce' && A.espera <= 0) { const f = A.z > a.c ? 1 : -1; fimDoArco(); Object.assign(g, { x: A.l * 6.4, z: a.c + f * (a.ponta + 5.4), r: f > 0 ? 0 : 0, vel: 0, anda: 0 }); orb.yaw = 0; orb.pitch = 0.1; modoCam('seguir'); firme = false; clarear(); return; }
    if (A.fase === 'caiu' && A.espera <= 0) { noPe(); clarear(); return; }
    if (g.modo !== 'arco') return;
    if (A.fase === 'anda') {
      const m = (k) => (teclas.has(k) ? 1 : 0), corre = teclas.has('r'), quer = limitar(m('f') - m('t') - vara.y, -1, 1), lat = limitar(m('d') - m('e') + vara.x, -1, 1); A.t += dt;
      A.v += ((quer > 0 ? quer * (corre ? 1.7 : 1.05) : quer * 0.6) - A.v) * Math.min(1, dt * 5); const r = Math.abs(A.v);
      // O corpo balança sozinho, e quanto mais longe do meio, mais puxa para fora.
      const vento = (Math.sin(A.t * 1.13 + 0.6) + 0.7 * Math.sin(A.t * 2.07 + 2) + 0.5 * Math.sin(A.t * 0.61)) * 0.062 * limitar(A.t / 2.5), alvoL = lat * 0.42 + (vento * (1 + missao.beb * 0.6) + A.x * 0.42) * limitar(0.12 + r * 0.95, 0, 1.5);
      A.lado += (alvoL - A.lado) * Math.min(1, dt * 6); A.x += A.lado * dt; A.z += A.d * A.v * dt; g.dist += A.v * dt; g.vel = r; g.anda = limitar(r / 0.9);
      if (Math.abs(A.x) > a.meia) { Object.assign(A, { fase: 'cai', queda: 0, y: 0 }); $('aviso').classList.remove('ver'); som.queda(); }
      else if (Math.abs(A.z - a.c) > a.ponta + 0.05) { const passou = (A.z - a.c) * A.d > 0; A.z = a.c + Math.sign(A.z - a.c) * (a.ponta + 0.04); if (passou || A.v < 0) sairDoArco(passou ? 'Você atravessou o arco.' : ''); }
    } else if (A.fase === 'cai') { // a tela apaga antes do chão
      A.queda += dt; A.y = -4.9 * A.queda ** 2; A.x += Math.sign(A.x) * 1.1 * dt; if (A.queda > 0.5) escurecer('Você caiu do arco. Começando de novo…'); if (A.queda > 0.95) { A.fase = 'caiu'; A.espera = 1.5; }
    }
    const h = A.d < 0 ? 0 : Math.PI, incl = a.rampa(A.z) * A.d; g.x = A.l * a.x - A.d * A.x; g.z = A.z; g.r = h;
    pessoa.position.set(g.x, a.y(A.z) + A.y, g.z); pessoa.userData.posar(g.dist, g.anda, g.t); INCL.identity(); INCL.elements[9] = -incl; pessoa.matrix.makeRotationY(h).setPosition(pessoa.position).multiply(INCL); pessoa.matrixWorldNeedsUpdate = true;
  }
  const INCL = new THREE.Matrix4();
  const comecarEm = (onde) => { fimDoArco(); fimDaCasa(); clarear(); orb.vira = 0; if (missao.fase !== 'procura' || g.modo === 'inicio') { missao.reiniciar(); } missao.conversa = null; mostrarFala(null); escreverMissao(); g.skate = false; [g.x, g.z] = INICIOS[onde]; Object.assign(g, { r: 0, vel: 0, anda: 0, janela: 0, chegou: 0, sozinho: false, modo: 'seguir' }); g.r = orb.yaw = onde === 'sapucai' ? Math.PI / 2 : 0; orb.pitch = 0.1; orb.dist = 5.2; firme = false; pessoa.visible = true; document.body.dataset.modo = 'seguir'; botoes(); if (onde === 'janela' || onde === 'quarto') entrarEmCasa(onde); };
  const modoCam = (m) => { g.modo = m; document.body.dataset.modo = m; firme = m === 'aerea' && g.chegou ? firme : false; botoes(); };
  const virar = () => { if (g.modo === 'seguir') { orb.vira = Math.PI; orb.solta = 1.2; } else if (g.modo === 'aerea') aer.yaw += Math.PI; };
  // Caixa de fala: serve para a conversa, com respostas, e para a voz do vendedor ao longe, sem respostas.
  let sumeFala = 0; const mostrarFala = (f) => {
    $('fala').hidden = !f; if (!f) return; sumeFala = f.opcoes ? 1e9 : g.t + 4.5; $('aviso').classList.remove('ver'); $('dica').classList.add('some'); $('fala').classList.toggle('grito', !f.opcoes); $('quem').textContent = f.quem; $('diz').textContent = f.texto;
    $('respostas').replaceChildren(...(f.opcoes || []).map(([t], i) => { const b = document.createElement('button'); b.textContent = t; if (!toque) { const k = document.createElement('kbd'); k.textContent = ` ${i + 1}`; b.append(k); } b.onclick = () => responder(i); return b; }));
  };
  const responder = (i) => { if (!missao.conversa?.opcoes[i]) return; const r = missao.responder(i); mostrarFala(missao.conversa); if (r === 'comprou') { som.latinha(); avisar(`Você pagou R$ ${missao.pago}. Saúde e feliz ano novo!`, 5); } else som.clique(); escreverMissao(); };
  const pedir = () => { const p = missao.perto(g); if (!p || g.modo !== 'seguir' || missao.conversa) return; if (!g.skate) g.r = Math.atan2(g.x - p.x, g.z - p.z); mostrarFala(missao.falar(p)); som.clique(); escreverMissao(); };
  const lado = (x, z) => { let a = Math.atan2(g.x - x, g.z - z) - orb.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < 0.6 ? 'à frente' : Math.abs(a) > 2.4 ? 'atrás de você' : a > 0 ? 'à esquerda' : 'à direita'; };
  const acontecer = (l) => { for (const e of l) { if (e === 'fechou') mostrarFala(null); else if (e === 'gole') som.gole(); else if (e === 'acabou') avisar('Acabou a latinha. Tente andar em linha reta agora.', 6); else mostrarFala({ quem: `Voz ${lado(e.x, e.z)}, a uns ${Math.max(5, Math.round(e.d / 5) * 5)} m`, texto: `“${e.grito}”` }); } if (g.t > sumeFala) { sumeFala = 1e9; mostrarFala(null); } };
  let escrito = ''; const escreverMissao = () => { const t = missao.texto(); if (t !== escrito) $('objetivo').innerHTML = escrito = t; };
  // Seta e distância da missão, em relação a para onde a câmera olha.
  let rumoEm = 0; const olhar = new THREE.Vector3(), mostrarRumo = () => {
    if (g.t < rumoEm) return; rumoEm = g.t + 0.15; const some = g.modo !== 'seguir' && g.modo !== 'aerea' || g.chegou; $('rumo').hidden = !!some; if (some) return;
    const r = missao.rumo(g); cam.getWorldDirection(olhar); let a = Math.atan2(g.x - r.p.x, g.z - r.p.z) - Math.atan2(-olhar.x, -olhar.z); a = Math.atan2(Math.sin(a), Math.cos(a));
    const onde = Math.abs(a) < 0.5 ? 'em frente' : Math.abs(a) > 2.5 ? 'atrás de você' : a > 0 ? 'à esquerda' : 'à direita', t = `${r.nome}: ${Math.max(5, Math.round(r.d / 5) * 5)} m, ${onde}`;
    $('rumo').firstElementChild.style.transform = `rotate(${-a}rad)`; if ($('rumo').lastElementChild.textContent !== t) $('rumo').lastElementChild.textContent = t;
  };
  function botoes() { $('b-virar').hidden = !!g.chegou || !!C.fase || g.modo === 'arco'; $('b-virar').innerHTML = toque ? 'Virar' : 'Olhar para trás <kbd>Q</kbd>'; document.body.classList.toggle('no-pc', !!C.pc); $('b-luz').hidden = $('b-fora').hidden = C.fase !== 'livre'; const cl = C.on ? 'Apagar a luz' : 'Acender a luz'; $('b-luz').innerHTML = toque ? cl : `${cl} <kbd>L</kbd>`; $('b-skate').textContent = g.skate ? 'Guardar o skate' : 'Pegar o skate'; $('b-skate').setAttribute('aria-pressed', g.skate); $('b-skate').hidden = !!g.chegou || !!C.fase; $('manobras').hidden = !g.skate || !!g.chegou; const conv = g.modo === 'arco' ? 'Descer do arco' : 'Andar por cima do arco'; $('b-arco').innerHTML = toque ? conv : `${conv} <kbd>E</kbd>`; $('b-camera').textContent = g.modo === 'aerea' ? 'Ver de perto' : 'Vista aérea'; $('b-camera').hidden = !!g.chegou || !!C.fase; $('b-sozinho').textContent = g.sozinho ? 'Assumir o controle' : 'Andar até o prédio'; $('b-sozinho').setAttribute('aria-pressed', g.sozinho); $('b-sozinho').hidden = !!g.chegou || !!C.fase; $('fim').hidden = g.modo !== 'aerea' || !g.chegou; }

  // ---- Controles
  const MAPA = { KeyW: 'f', ArrowUp: 'f', ArrowDown: 't', KeyA: 'e', ArrowLeft: 'e', KeyD: 'd', ArrowRight: 'd', ShiftLeft: 'r', ShiftRight: 'r' };
  const CASA = { KeyW: 'f', ArrowUp: 'f', KeyS: 't', ArrowDown: 't', KeyA: 'e', KeyD: 'd', ArrowLeft: 'ge', ArrowRight: 'gd' }; // em casa S volta a ser andar para trás e as setas dos lados viram a cabeça
  addEventListener('keydown', (e) => {
    if (pc.aberto) { if (e.code === 'Escape') levantar(); return; } // digitando o link, letra não é comando
    if (g.modo === 'inicio' || e.metaKey || e.ctrlKey) return;
    if (C.fase) { const k = CASA[e.code]; if (k) { teclas.add(k); e.preventDefault(); } else if (e.code === 'KeyE' && !e.repeat) { if (perPc()) sentar(); } else if (e.code === 'KeyL' && !e.repeat) apagar(); else if (e.code === 'KeyM' && !e.repeat) $('b-som').click(); else if (e.code === 'KeyN' && !e.repeat) $('b-musica').click(); return; }
    if (g.skate) { if (e.code === 'KeyA') { if (!e.repeat) remar(); return; } if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) pular(); return; } if (e.code === 'KeyD') return; } // no skate a direção fica nas setas
    const k = MAPA[e.code]; if (k) { teclas.add(k); if (k !== 'r') { g.sozinho = false; botoes(); $('dica').classList.add('some'); } e.preventDefault(); return; }
    if (e.repeat) return; if (e.code === 'KeyS') alternarSkate(); if (/^(Digit|Numpad)[1-3]$/.test(e.code)) responder(+e.code.slice(-1) - 1); if (e.code === 'Escape' && missao.conversa) { missao.conversa = null; mostrarFala(null); } if (e.code === 'KeyE') { if (!$('b-arco').hidden) $('b-arco').click(); else if (!$('b-pedir').hidden) pedir(); } if (e.code === 'KeyQ') virar(); if (e.code === 'KeyN') $('b-musica').click(); if (e.code === 'KeyC' && g.modo !== 'arco') $('b-camera').click(); if (e.code === 'KeyP' && g.modo !== 'arco') $('b-sozinho').click(); if (e.code === 'KeyM') $('b-som').click();
  });
  addEventListener('keyup', (e) => { teclas.delete(MAPA[e.code]); teclas.delete(CASA[e.code]); }); addEventListener('blur', () => teclas.clear());
  const dedos = new Map(); let pinca = 0;
  tela.addEventListener('pointerdown', (e) => { tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); pinca = 0; });
  tela.addEventListener('pointermove', (e) => {
    const a = dedos.get(e.pointerId); if (!a || g.modo === 'inicio') return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size > 1) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinca) zoom(pinca / d); pinca = d; return; }
    if (g.modo === 'casa') { if (C.pc) return; C.yaw += dx * 0.0035 * C.zoom; C.pitch = limitar(C.pitch + dy * 0.0035 * C.zoom, -1.2, 1.0); return; }
    if (g.modo === 'arco') { A.yaw = limitar(A.yaw - dx * 0.004, -1.5, 1.5); A.pitch = limitar(A.pitch - dy * 0.004, -0.35, 1.15); return; }
    if (g.modo === 'aerea') { aer.yaw -= dx * 0.005; aer.pitch = limitar(aer.pitch + dy * 0.004, 0.12, 1.35); } else { orb.yaw -= dx * 0.005; orb.pitch = limitar(orb.pitch + dy * 0.004, -0.32, 1.1); orb.solta = 2.5; }
  });
  for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, (e) => { dedos.delete(e.pointerId); pinca = 0; });
  const zoom = (k) => { if (g.modo === 'casa') { if (C.fase === 'livre' && !C.pc) C.zoom = limitar(C.zoom * k, 0.3, 1); } else if (g.modo === 'aerea') aer.dist = limitar(aer.dist * k, 70, 260); else orb.dist = limitar(orb.dist * k, 2.2, 14); };
  tela.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  const base = $('vara'), pino = $('pino'), puxa = (e) => { const r = base.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } vara.x = x; vara.y = y; pino.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; g.sozinho = false; botoes(); $('dica').classList.add('some'); };
  base.addEventListener('pointerdown', (e) => { base.setPointerCapture(e.pointerId); puxa(e); }); base.addEventListener('pointermove', (e) => { if (base.hasPointerCapture(e.pointerId)) puxa(e); });
  for (const n of ['pointerup', 'pointercancel']) base.addEventListener(n, () => { vara.x = vara.y = 0; pino.style.transform = ''; });
  $('b-camera').onclick = () => { abrirMenu(false); modoCam(g.modo === 'aerea' ? 'seguir' : 'aerea'); };
  $('b-sozinho').onclick = () => { g.sozinho = !g.sozinho; if (g.sozinho) $('dica').classList.add('some'); botoes(); };
  $('b-remar').addEventListener('pointerdown', remar); $('b-pular').addEventListener('pointerdown', pular);
  $('b-skate').onclick = () => alternarSkate(); $('b-arco').onclick = () => (g.modo === 'arco' ? sairDoArco() : subirNoArco()); $('b-arco').addEventListener('click', () => $('b-arco').blur());
  $('b-virar').onclick = virar; $('b-pedir').onclick = () => { if (C.fase) { if (perPc()) sentar(); } else pedir(); $('b-pedir').blur(); };
  $('b-luz').onclick = apagar; $('b-fora').onclick = sairDeCasa;
  const escreverMusica = () => { $('b-musica').innerHTML = `Música: ${som.musica}${toque ? '' : ' <kbd>N</kbd>'}`; }; escreverMusica();
  // ---- Música da própria pessoa: o arquivo não sai do aparelho.
  $('b-minha').onclick = () => $('arquivo').click();
  $('arquivo').onchange = async () => { const f = $('arquivo').files[0]; $('arquivo').value = ''; if (!f) return; if ($('b-som').getAttribute('aria-pressed') === 'false') $('b-som').click(); som.ligar(); const ok = await som.minhaMusica(f); escreverMusica(); abrirMenu(false); if (!ok) return avisar('Este navegador não conseguiu tocar esse arquivo. Tente um MP3 ou M4A.', 6); avisar(await guardar(f) ? 'Tocando a sua música. Ela fica guardada só neste aparelho.' : 'Tocando a sua música só nesta visita.', 6); };
  lembrar().then((f) => { if (f && g.modo === 'inicio') { som.minhaMusica(f); escreverMusica(); } });
  // ---- Menu e ajuda
  const abrirMenu = (on) => { const tinha = $('menu').contains(document.activeElement); $('menu').hidden = !on; $('b-menu').setAttribute('aria-expanded', on); if (on) $('b-musica').focus({ focusVisible: false }); else if (tinha) $('b-menu').focus({ focusVisible: false }); };
  const abrirAjuda = (on) => { $('ajuda').hidden = !on; if (on) { abrirMenu(false); teclas.clear(); $('b-entendi').focus(); } else $('b-entendi').blur(); };
  $('b-menu').onclick = () => abrirMenu($('menu').hidden); $('b-ajuda').onclick = () => abrirAjuda(true); $('b-entendi').onclick = () => abrirAjuda(false); tela.addEventListener('pointerdown', () => abrirMenu(false));
  $('b-inicio').onclick = () => { abrirMenu(false); comecarEm('viaduto'); modoCam('inicio'); document.querySelector('[data-inicio]').focus({ focusVisible: false }); };
  addEventListener('keydown', (e) => { if (e.code === 'Escape') { if (!$('ajuda').hidden) abrirAjuda(false); else if (!$('menu').hidden) abrirMenu(false); } });
  $('b-musica').onclick = () => { som.trocarMusica(); if ($('b-som').getAttribute('aria-pressed') === 'false') $('b-som').click(); som.ligar(); escreverMusica(); $('b-musica').blur(); };
  $('b-som').onclick = () => { const on = som.alternar(); $('b-som').textContent = on ? 'Som ligado' : 'Som desligado'; $('b-som').setAttribute('aria-pressed', on); };
  for (const b of document.querySelectorAll('[data-inicio]')) b.onclick = () => { comecarEm(b.dataset.inicio); visita.comecar(b.textContent.replace(/^Começar n[ao] /, '')); if ($('b-som').getAttribute('aria-pressed') === 'true') som.ligar(); $('dica').classList.remove('some'); b.blur(); };
  for (const b of document.querySelectorAll('#barra button')) b.addEventListener('click', () => b.blur());

  // ---- Trajeto automático até a porta
  function rumo() {
    if (g.x < -7.4 && g.z > -9.7) return [g.x + 3, -4.32]; if (g.z > 2) return [6.0, g.z - 4]; if (g.z > -12) return [8.0, g.z - 4]; if (g.x > 9.4 && g.z < -104) return Math.abs(g.z - PORTAO.z) > 0.25 && g.x < 13.6 ? [Math.max(g.x, 11), PORTAO.z] : [19, PORTAO.z];
    if (g.z > -109.5) return [8.1, g.z - 4]; if (g.z < -116) return [8.1, g.z + 4]; return [11, PORTAO.z];
  }
  const giro = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  // ---- Carros: seguem pela faixa da direita e freiam para a pessoa e para o carro da frente.
  const frota = carros.map((c, i) => ({ z: [104, 330, -70][i], v: 10 }));
  function transito(dt) {
    frota.forEach((f, i) => {
      let folga = 1e9; if (Math.abs(g.x - 2.6) < 1.9 && !g.chegou && g.z < f.z) folga = f.z - g.z - 4; for (const o of frota) if (o !== f && o.z < f.z) folga = Math.min(folga, f.z - o.z - 7);
      f.v += limitar((folga < 22 ? Math.max(0, folga - 1.5) * 0.5 : 10) - f.v, -14 * dt, 3 * dt); f.z -= f.v * dt; if (f.z < -318) { f.z = 436; }
      const y = alturaRua(Math.min(f.z, 0)), c = carros[i]; c.visible = true; c.position.set(2.6, y + 0.02, f.z); c.rotation.x = f.z < 0 ? 0.045 : 0; todas[c.userData.luz].set(2.6, y + 0.7, f.z + 3.2, 2 + (10 - f.v) * 0.35);
    });
  }

  const RD = 8.4, ATE = 306, CURVA = (Math.PI / 2) * RD; // desce de z=-318 até -12 e vira à esquerda, para a Itambé
  const lugarDesce = (u) => { if (u < ATE) return [-2.6, -318 + u, Math.PI]; if (u < ATE + CURVA) { const a = (u - ATE) / RD; return [-2.6 + RD * (1 - Math.cos(a)), -12.4 + RD * Math.sin(a), Math.PI + a]; } return [-2.6 + RD + u - ATE - CURVA, -4, Math.PI * 1.5]; };
  function descida(dt) {
    descem.forEach((o, i) => { const [x, z, r] = lugarDesce(o.u), fx = -Math.sin(r), fz = -Math.cos(r); let folga = 1e9; for (const q of [g, ...festa.mocas.lista.filter((m) => m.p.visible).map((m) => m.p.position), ...carros.map((c) => c.position), descem[1 - i].c.position]) { const dx = q.x - x, dz = q.z - z, a = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (a > 0 && l < 2) folga = Math.min(folga, a - 4); }
      const max = o.u > ATE - 25 ? 5 : 10; o.v += limitar((folga < 22 ? Math.max(0, folga - 1.5) * 0.5 : max) - o.v, -14 * dt, 3 * dt); o.u += Math.max(0, o.v) * dt; if (o.u > ATE + CURVA + 105) o.u = 0; const y = alturaRua(z); o.c.visible = true; o.c.position.set(x, y + 0.02, z); o.c.rotation.set(Math.cos(r) * (z < -9 ? 0.045 : 0), r, 0, 'YXZ'); });
  }
  // ---- Câmera: atrás da pessoa, encurtando quando um muro entra no caminho.
  const troncos = obstaculos.filter((o) => o.r === 0.3);
  const caibo = (x, y, z) => { if (z < 0 && y - alturaRua(z) < 4.5 && troncos.some((o) => Math.hypot(o.x - x, o.z - z) < 0.6)) return false; if (z >= -0.5) return y > 0.3 && (y > 1.35 || Math.abs(x) < 7.3 || Math.abs(x) > 8); const h = y - alturaRua(z); if (h < 0.3) return false; if (z > -9.4 && x < -9) return x > FIM - 0.6; if (z > -8.8) return x < 14; if (x < -9.4 && x > -166 && z > -26 && h < 24) return false; if (h < 4.6 && (x > 9.4 && !(x < 14 && z < -103.5 && z > -114) || x < -9.4)) return false; if (h < 6.6 && x > 9.4 && z < -61 && z > -85) return false; return !TORRES.some((t) => Math.abs(x - t.x) < 15 && Math.abs(z - t.z) < 15 && h < 64); };
  const dirDe = (yaw, pitch) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  let distR = 5.2;
  function camera(dt) {
    let alvoP, alvoO, fov = 50, rapidez = 9;
    if (g.modo === 'arco') { // olhos da pessoa, voltados para os próprios pés
      if (!dedos.size) A.yaw *= Math.exp(-dt * 0.8); const h = (A.d < 0 ? 0 : Math.PI) + A.yaw, s = Math.sin(h), c = Math.cos(h), rec = -0.32, bal = calmo ? 0 : Math.cos((g.dist / PASSADA - 0.3) * Math.PI * 4) * 0.018 * g.anda, y = arco.y(A.z) + A.y + 1.62 + bal, q = A.pitch - 1.1 + Math.atan(arco.rampa(A.z) * A.d) * 0.22;
      cam.position.set(g.x + s * rec, y, g.z + c * rec); cam.fov = innerWidth < innerHeight ? 84 : 76; cam.updateProjectionMatrix(); cam.rotation.set(q, h, calmo ? 0 : -(A.x * 0.22 + A.lado * 0.3) - Math.sign(A.x) * A.queda * 0.9, 'YXZ'); cam.updateMatrixWorld(); camP.copy(cam.position); firme = false; return;
    }
    if (g.modo === 'casa') { // olhos de quem está na sala
      const bal = calmo ? 0 : Math.sin((C.d / 0.68) * Math.PI * 2) * 0.012 * C.v, treme = C.fase === 'sobe' && !calmo ? Math.sin(C.t * 41) * 0.0012 : 0; cam.position.set(casa.g.position.x + C.x, casa.g.position.y + 1.62 - 0.45 * suave(0, 1, C.senta) + bal + treme, casa.g.position.z + C.z);
      cam.fov = (innerWidth < innerHeight ? 78 : mix(72, 62, C.fase === 'sobe' ? 0 : C.fase === 'abre' ? C.abre : 1)) * mix(1, 0.8, C.senta) * C.zoom; cam.updateProjectionMatrix(); cam.rotation.set(C.pitch, C.yaw, 0, 'YXZ'); cam.updateMatrixWorld(); camP.copy(cam.position); firme = false; return;
    }
    if (g.chegou && g.chegou < 13.5) { // despedida: sai pela janela e recua até a vista aérea
      const k = limitar((g.chegou - 0.4) / 12.6), m = k * k * (3 - 2 * k); alvoP = recuo.getPoint(m); alvoO = JANELA.clone().lerp(CENTRO, suave(0.25, 1, m)); rapidez = 9; if (g.modo !== 'aerea') modoCam('aerea');
      const v = alvoP.clone().sub(CENTRO); aer.dist = v.length(); aer.yaw = Math.atan2(v.x, v.z); aer.pitch = Math.asin(v.y / aer.dist); aer.centro = alvoO.clone(); aer.volta = 0;
    } else if (g.modo === 'aerea') {
      if (g.chegou && !dedos.size) aer.yaw += dt * 0.02; aer.volta = Math.min(1, (aer.volta ?? 1) + dt / 5); const c = aer.centro ? aer.centro.clone().lerp(CENTRO, suave(0, 1, aer.volta)) : CENTRO;
      alvoP = CENTRO.clone().addScaledVector(dirDe(aer.yaw, aer.pitch), aer.dist); alvoO = c; rapidez = g.chegou ? 8 : 2.6;
    } else {
      if (orb.vira) { const k = Math.min(orb.vira, dt * 6.5); orb.yaw += k; orb.vira -= k; }
      orb.solta -= dt; if (g.vel > 0.3 && orb.solta < 0 && !dedos.size) orb.yaw += giro(orb.yaw, g.r) * Math.min(1, dt * (g.skate ? 1.9 : 1.1)) * (Math.abs(giro(orb.yaw, g.r)) < 2.2 ? 1 : 0);
      const o = new THREE.Vector3(g.x, chao(g.x, g.z) + 1.55, g.z), lado = new THREE.Vector3(Math.cos(orb.yaw), 0, -Math.sin(orb.yaw)), d = dirDe(orb.yaw, orb.pitch); o.addScaledVector(lado, -0.55 * limitar(orb.dist / 5));
      let L = 0.8; for (; L < orb.dist; L += 0.2) { const q = o.clone().addScaledVector(d, L + 0.2); if (!caibo(q.x, q.y, q.z)) break; } L = Math.min(L, orb.dist); distR += (L - distR) * Math.min(1, dt * (L < distR ? 14 : 2.5));
      alvoP = o.clone().addScaledVector(d, distR); alvoO = o.clone().addScaledVector(d, -4); alvoO.y += 0.35; rapidez = 12;
    }
    const k = firme ? 1 - Math.exp(-dt * rapidez) : 1; camP.lerp(alvoP, k); camO.lerp(alvoO, k); firme = true;
    cam.position.copy(camP); cam.fov = innerWidth < innerHeight ? fov * 1.35 : fov; cam.updateProjectionMatrix(); cam.lookAt(camO); if (missao.beb && g.modo === 'seguir' && !calmo) { cam.rotateZ(missao.beb * 0.045 * Math.sin(g.t * 0.83)); cam.rotateY(missao.beb * 0.02 * Math.sin(g.t * 0.61 + 1)); } cam.updateMatrixWorld();
  }
  const CENTRO = new THREE.Vector3(38, 40, -108), JANELA = casa.g.position.clone().add(new THREE.Vector3(-8.3, 1.65, 13)), v3 = (x, y, z) => JANELA.clone().add(new THREE.Vector3(x, y, z));
  const recuo = new THREE.CatmullRomCurve3([v3(0, 0.2, 7), v3(-3, 1.5, 16), v3(-14, 6, 34), v3(-34, 14, 58), v3(-62, 22, 84)], false, 'centripetal');

  let convite = '', ultFase = 0, remando = 0, noAr = false;
  function passo(dt) {
    g.t += dt;
    if (A.fase) passoArco(dt); if (C.fase) passoCasa(dt);
    if (g.modo !== 'inicio' && g.modo !== 'arco' && A.fase !== 'sobe' && !g.chegou && !C.fase) {
      let fx = 0, fz = 0, forca = 0; const corre = teclas.has('r');
      if (g.sozinho) { const [x, z] = rumo(); fx = x - g.x; fz = z - g.z; const m = Math.hypot(fx, fz); fx /= m; fz /= m; forca = 1; }
      else {
        let a = (teclas.has('d') ? 1 : 0) - (teclas.has('e') ? 1 : 0) + vara.x, b = (teclas.has('f') ? 1 : 0) - (teclas.has('t') ? 1 : 0) - vara.y; const m = Math.hypot(a, b);
        if (m > 0.12) { a /= m; b /= m; forca = Math.min(1, m); const y = g.modo === 'aerea' ? aer.yaw : orb.yaw; fx = a * Math.cos(y) - b * Math.sin(y); fz = -a * Math.sin(y) - b * Math.cos(y); }
      }
      if (forca && missao.beb) { const w = missao.beb * (0.46 * Math.sin(g.t * 0.9) + 0.24 * Math.sin(g.t * 2.1 + 1)), c = Math.cos(w), s = Math.sin(w); [fx, fz] = [fx * c - fz * s, fx * s + fz * c]; } // passo torto de quem bebeu
      if (g.skate) { // acelera devagar, desliza sem remar e só vira em curva; pedir para trás freia
        const quer = Math.atan2(-fx, -fz), dif = forca ? giro(g.r, quer) : 0, volta = Math.abs(dif) > 2.3 && g.vel > 0.6; remando = forca && !volta ? 1 : 0;
        g.vel += ((remando ? forca * 3.4 : 0) - g.vel) * Math.min(1, dt * (volta ? 2.6 : remando && g.vel < 3.4 ? 0.9 : 0.35));
        if (impulso > 0) { impulso -= dt; if (impulso < 0.75 && impulso > 0.2) g.vel = Math.min(7.5, g.vel + 5.5 * dt); } if (forca && !volta) g.r += limitar(dif, -1, 1) * Math.min(1, dt * 2.6);
        const ax = g.x, az = g.z, n = Math.ceil((g.vel * dt) / 0.12); for (let i = 0; i < n; i++) mover(g, (-Math.sin(g.r) * g.vel * dt) / n, (-Math.cos(g.r) * g.vel * dt) / n);
        const real = Math.hypot(g.x - ax, g.z - az); if (real < g.vel * dt * 0.8) g.vel = mix(g.vel, real / dt, Math.min(1, dt * 7)); g.anda = 0; if (g.x > 9.3 || (g.sozinho && g.z < -103)) alternarSkate(false);
      } else {
      const alvoV = forca * (corre || vara.y ** 2 + vara.x ** 2 > 0.95 ? 2.7 : 1.45); g.vel += (alvoV - g.vel) * Math.min(1, dt * 7); if (forca) g.r += giro(g.r, Math.atan2(-fx, -fz)) * Math.min(1, dt * 9);
      const ax = g.x, az = g.z; if (g.vel > 0.02) mover(g, -Math.sin(g.r) * g.vel * dt, -Math.cos(g.r) * g.vel * dt);
      const real = Math.hypot(g.x - ax, g.z - az); g.dist += real; g.anda += (limitar(real / dt / 1.2) - g.anda) * Math.min(1, dt * 9);
      }
      if (g.x > 17.2) entrarEmCasa();
    } else if (g.chegou) { g.chegou += dt; g.janela = mix(0.12, 1, suave(1.5, 9, g.chegou)); }
    const fase = Math.floor((g.dist / PASSADA) * 2); if (fase !== ultFase) { ultFase = fase; if (g.anda > 0.2 && !g.chegou && A.fase !== 'cai') som.passo(g.vel); }
    if (g.modo !== 'arco') { const y = chao(g.x, g.z); pessoa.position.set(g.x, y, g.z); pessoa.rotation.y = g.r; pessoa.visible = !g.skate && !g.chegou && !C.fase; if (pessoa.visible) pessoa.userData.posar(g.dist, g.anda, g.t); if (g.skate) piloto.passo(dt, { x: g.x, y: y + 0.01, z: g.z, h: g.r, v: g.vel, forca: remando, incl: g.z < 0 ? Math.cos(g.r) * 0.045 : 0 }); }
    if (g.skate) { const voa = piloto.alto > 0; if (noAr && !voa) som.passo(3); noAr = voa; }
    piloto.g.visible = g.skate && !g.chegou;
    const conv = g.modo === 'arco' ? A.fase === 'anda' : !A.fase && !!pePerto(); if (conv === $('b-arco').hidden) { $('b-arco').hidden = !conv; if (conv) botoes(); }
    som.skate(Math.min(vida.passo(dt, g.t, g, camP, camP.y > 45), g.skate && g.vel > 0.25 && !piloto.alto ? 1 + 9 / g.vel : 1e9)); transito(dt); descida(dt); const tr = (g.t % 48) * 13 - 260; cena.userData.composicao.position.x = tr; som.trem(Math.hypot(tr + 33 - camP.x, 62 - camP.z, camP.y + 6));
    const alto = camP.y > 28; cena.userData.fluxo.visible = alto; cena.userData.fluxo.material.uniforms.tempo.value = g.t; som.altura(g.modo === 'casa' ? 0 : limitar((camP.y - 10) / 80));
    janelaCasa.acender(g.janela);
    acontecer(missao.passo(dt, g.t, g, g.modo === 'seguir' && !A.fase && !C.fase && !g.chegou)); escreverMissao(); const alvoP = g.modo === 'seguir' && !A.fase && !C.fase && !missao.conversa ? missao.perto(g) : null, chave = alvoP ? missao.convite(alvoP) : perPc() ? 'Sentar no computador' : ''; if (chave !== convite) { convite = chave; $('b-pedir').hidden = !chave; if (chave) $('b-pedir').innerHTML = toque ? chave : `${chave} <kbd>E</kbd>`; }
    festa.passo(dt, g.t, g, cam, som, gl.domElement.height, g.modo === 'casa'); const dp = Math.hypot(camP.x - limitar(camP.x, FIM, -34), camP.z + 6, camP.y); mostrarRumo(); visita.olhar(dt, g, missao, A.fase === 'cai'); som.volumeMusica(g.modo === 'casa' ? 0.55 : 1); som.batuque(g.modo === 'casa' ? 0.03 : 0.42 / (1 + (dp / 22) ** 2)); fim.uniforms.beb.value = g.modo === 'seguir' || g.modo === 'arco' ? missao.beb * (calmo ? 0.4 : 1) : 0; fim.uniforms.tb.value = g.t;
  }

  // ---- Resolução: sobe e desce sozinha para manter o movimento fluido.
  let escala = toque ? 0.6 : 0.75, soma = 0, quadros = 0;
  const ajustar = () => { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2), max = toque ? 1000 : 1680, f = Math.min(dpr, max / Math.max(w, h)) * escala; motor.tamanho(Math.max(2, Math.round((w * f) / 2) * 2), Math.max(2, Math.round((h * f) / 2) * 2)); };
  addEventListener('resize', ajustar); ajustar();
  let antes = performance.now();
  function desenhar(dt) {
    passo(dt); camera(dt); sombras(g.modo === 'arco' ? new THREE.Vector3(g.x, 0.2, g.z) : pessoa.position); const frente = cam.getWorldDirection(new THREE.Vector3()), alto = suave(15, 60, cam.position.y);
    escolherLuzes(g.modo === 'casa' ? new THREE.Vector3(5, 0, 0) : alto > 0.5 ? new THREE.Vector3(20, 0, -70) : pessoa.position, frente, g.modo === 'casa' ? 46 : alto > 0.5 ? 44 : 24);
    cena.userData.ceu.position.copy(cam.position); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const perto = g.chegou ? 1 : 0; gl.toneMappingExposure = 1.2 * mix(1 - 0.18 * suave(-85, -105, g.z) * (1 - alto), 1.3, alto) * (g.modo === 'arco' ? 1.7 : g.modo === 'casa' ? mix(1.55, 0.95, C.luz) : 1);
    motor.limpar(); motor.passada(cam.position.z < 0 || (g.modo === 'aerea') ? PLANO_SUBIDA : PLANO_VIADUTO, 1, 0, mix(1 - 0.35 * suave(-85, -105, g.z), 0.55, Math.max(alto, perto * 0.5))); fim.uniforms.q.value = Math.floor(g.t * 30) % 97; motor.comp.render();
  }
  let semMedir = 0;
  function laco(agora) {
    requestAnimationFrame(laco); if (pc.aberto) { if (agora - antes < 125) return; antes = agora; semMedir = 3; if (!document.hidden) desenhar(0.05); return; } /* com a tela do computador aberta a cena quase não aparece: 8 quadros por segundo bastam */ if (agora - antes < 13) return; /* em tela de 120 Hz, desenha 60 vezes por segundo */ const bruto = (agora - antes) / 1000; antes = agora; if (document.hidden || bruto <= 0) return;
    desenhar(Math.min(bruto, 0.05));
    if (semMedir > 0) semMedir--; else if (bruto < 0.25) { soma += bruto; quadros++; } if (quadros >= (soma > 1 ? 15 : 40)) { // máquina lenta: reage em cerca de um segundo
      // Baixa a nitidez só abaixo de uns 33 quadros por segundo; depois de baixar, espera antes de tentar subir de novo.
      const ms = (soma / quadros) * 1000, e = escala; calma--;
      if (ms > 38 && lento < 0) lento = 0; if (baixou && ms > baixou * 0.93 && ms < 38) { escala = Math.min(1, escala / 0.86); baixou = 0; calma = 60; lento = -60; } // baixar não ajudou (navegador limitado a 30 por economia de bateria): devolve a nitidez
      else if (baixou = 0, ms > 30) { if (++lento > (ms > 50 ? 0 : 1)) { baixou = ms; escala = Math.max(0.4, escala * (ms > 50 ? 0.72 : 0.86)); calma = 12; lento = 0; } } else { lento = 0; if (ms < 19 && calma < 0) escala = Math.min(1, escala * 1.1); }
      if (e !== escala) ajustar(); soma = quadros = 0; $('painel').textContent = `${ms.toFixed(0)} ms · ${gl.domElement.width}×${gl.domElement.height}`; }
  }
  let lento = 0, calma = 0, baixou = 0;
  gl.setRenderTarget(motor.rts.quadroRT); await gl.compileAsync(cena, cam); gl.setRenderTarget(null); casa.g.visible = false;
  g.x = 6; g.z = 131; orb.yaw = -0.12; botoes(); if (location.hash === '#painel') $('painel').hidden = false;
  desenhar(0.016); window.jogo = { som, visita, gl, motor, cena, focos, postes, ajustar, por: (e) => { escala = e; ajustar(); },  g, orb, aer, desenhar, comecarEm, modoCam, teclas, livre, frota, vida, cam, A, piloto, alternarSkate, subirNoArco, C, casa, festa, missao, BARES, descem, virar, pedir, responder, entrarEmCasa, sairDeCasa, pc, sentar, levantar, apagar }; $('carga').hidden = true; $('inicios').hidden = false; $('inicio').classList.add('pronto'); requestAnimationFrame(laco);
}
iniciar().catch((e) => { console.error(e); $('carga').textContent = 'Este navegador não conseguiu abrir a cena 3D. Tente no Chrome, Edge ou Safari atualizado, com aceleração gráfica ligada.'; });
