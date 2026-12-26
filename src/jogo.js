// Versão interativa: a mesma cena do vídeo, com a pessoa e a câmera nas mãos de quem abre a página.
import * as THREE from 'three';
import { criarCena, PORTAO, TORRES, subidaRampa } from './cena.js';
import { criarPessoa, PASSADA } from './personagem.js';
import { criarMotor } from './motor.js';
import { criarSom } from './som.js';
import { criarVida } from './vida.js';
import { postes, sombraDe, obstaculos, blocos, luzesExtras, alturaRua, limitar, suave, mix } from './base.js';
import { subida, alvo, PLANO_VIADUTO, PLANO_SUBIDA } from './roteiro.js';

const $ = (id) => document.getElementById(id), tela = $('tela'), espera = () => new Promise((r) => setTimeout(r, 30));
const toque = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('toque', toque);

async function iniciar() {
  $('carga').textContent = 'Montando a cidade…'; await espera();
  const gl = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' });
  gl.setPixelRatio(1); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping;
  blocos.lado = 90;
  const { cena, lua, janelaCasa, carros } = criarCena({ ruas: true }), pessoa = criarPessoa(); cena.add(pessoa);
  const motor = criarMotor(gl, cena, { W: 960, H: 540, samples: 4, sombra: 1024, vivo: true }), { cam, focos, fim } = motor; cam.layers.enable(2);
  await espera(); await pessoa.userData.gravar((k) => { $('carga').textContent = `Costurando a roupa… ${Math.round(k * 100)}%`; });
  const vida = await criarVida(cena, (k) => { $('carga').textContent = `Chamando os skatistas… ${Math.round(k * 100)}%`; });
  $('carga').textContent = 'Acendendo os postes…'; await espera();

  // ---- Luzes: a cada quadro vão para a placa só as que importam para o que está na tela.
  const todas = postes.pos.value.slice(0, postes.n.value).map((l) => l.clone()), cores = postes.cor.value.slice(0, todas.length).map((c) => c.clone());
  for (const l of luzesExtras) { todas.push(new THREE.Vector4(l.x, l.y, l.z, l.f)); cores.push(new THREE.Vector3(...l.c)); }
  function escolherLuzes(centro, frente, n) {
    const l = todas.map((p, i) => { const x = p.x - centro.x, z = p.z - centro.z; return { i, s: p.w > 0 ? Math.hypot(x, z) - (x * frente.x + z * frente.z) * 0.45 : 1e9 }; }).sort((a, b) => a.s - b.s), corte = l[Math.min(n, l.length - 1)].s;
    let k = 0; for (const { i, s } of l.slice(0, n)) { if (s > 1e8) break; postes.pos.value[k].copy(todas[i]); postes.pos.value[k].w *= corte > 1e8 ? 1 : suave(corte, corte * 0.8, s); postes.cor.value[k].copy(cores[i]); donos.forEach((d, j) => { if (d === i) sombraDe.value[j] = k; }); k++; }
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
  const chao = (x, z) => { const a = Math.abs(x); return z >= 0 ? mix(0.02, 0.17, suave(5.1, 5.25, a)) : z > -9 ? 0.02 : alturaRua(z) + mix(0.02, 0.17, suave(6.5, 6.7, a)) + (x > 9.6 ? subidaRampa(x) + 0.03 : 0); };
  const naPorta = (z) => Math.abs(z - PORTAO.z) < 0.5;
  function livre(x, z) {
    if (z > 398 || z < -318) return false;
    if (z >= 0) return Math.abs(x) < 7.25;
    if (z > -8.6) return Math.abs(x) < 9.2; // a Sapucaí e a Itambé são só cenário
    if (x > 9.3) { if (z > -104.3 || z < -113.8) return false; return naPorta(z) ? x < 18 : x < 14.4; }
    return Math.abs(x) < 9.35;
  }
  function mover(p, dx, dz) {
    if (livre(p.x + dx, p.z)) p.x += dx; if (livre(p.x, p.z + dz)) p.z += dz;
    for (const o of [...obstaculos, ...vida.turma.map((q) => ({ x: q.x, z: q.z, r: 0.3 })), ...carros.flatMap((c) => [-1.3, 0, 1.3].map((d) => ({ x: c.position.x, z: c.position.z + d, r: 0.95 })))]) {
      const x = p.x - o.x, z = p.z - o.z, d = Math.hypot(x, z), m = o.r + 0.26;
      if (d < m && d > 1e-4) { const nx = o.x + (x / d) * m, nz = o.z + (z / d) * m; if (livre(nx, nz)) { p.x = nx; p.z = nz; } }
    }
  }

  // ---- Estado
  const INICIOS = { viaduto: [6.0, 131], avenida: [8.1, -46], portaria: [8.1, -98] };
  const g = { x: 6, z: 131, r: 0, dist: 0, vel: 0, anda: 0, modo: 'inicio', sozinho: false, janela: 0, chegou: 0, t: 0 };
  const orb = { yaw: 0, pitch: 0.1, dist: 5.2, solta: 0 }, aer = { yaw: 2.6, pitch: 0.5, dist: 150 };
  const camP = new THREE.Vector3(), camO = new THREE.Vector3(), teclas = new Set(), vara = { x: 0, y: 0 }; let firme = false;
  const som = criarSom();
  const comecarEm = (onde) => { [g.x, g.z] = INICIOS[onde]; Object.assign(g, { r: 0, vel: 0, anda: 0, janela: 0, chegou: 0, sozinho: false, modo: 'seguir' }); orb.yaw = 0; orb.pitch = 0.1; orb.dist = 5.2; firme = false; pessoa.visible = true; document.body.dataset.modo = 'seguir'; botoes(); };
  const modoCam = (m) => { g.modo = m; document.body.dataset.modo = m; firme = m === 'aerea' && g.chegou ? firme : false; botoes(); };
  function botoes() { $('b-camera').textContent = g.modo === 'aerea' ? 'Ver de perto' : 'Vista aérea'; $('b-camera').hidden = !!g.chegou; $('b-sozinho').textContent = g.sozinho ? 'Assumir o controle' : 'Andar até o prédio'; $('b-sozinho').setAttribute('aria-pressed', g.sozinho); $('b-sozinho').hidden = !!g.chegou; $('fim').hidden = g.modo !== 'aerea' || !g.chegou; }

  // ---- Controles
  const MAPA = { KeyW: 'f', ArrowUp: 'f', KeyS: 't', ArrowDown: 't', KeyA: 'e', ArrowLeft: 'e', KeyD: 'd', ArrowRight: 'd', ShiftLeft: 'r', ShiftRight: 'r' };
  addEventListener('keydown', (e) => {
    if (g.modo === 'inicio' || e.metaKey || e.ctrlKey) return;
    const k = MAPA[e.code]; if (k) { teclas.add(k); if (k !== 'r') { g.sozinho = false; botoes(); $('dica').classList.add('some'); } e.preventDefault(); return; }
    if (e.repeat) return; if (e.code === 'KeyC') $('b-camera').click(); if (e.code === 'KeyP') $('b-sozinho').click(); if (e.code === 'KeyM') $('b-som').click();
  });
  addEventListener('keyup', (e) => teclas.delete(MAPA[e.code])); addEventListener('blur', () => teclas.clear());
  const dedos = new Map(); let pinca = 0;
  tela.addEventListener('pointerdown', (e) => { tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); pinca = 0; });
  tela.addEventListener('pointermove', (e) => {
    const a = dedos.get(e.pointerId); if (!a || g.modo === 'inicio') return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size > 1) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinca) zoom(pinca / d); pinca = d; return; }
    if (g.modo === 'aerea') { aer.yaw -= dx * 0.005; aer.pitch = limitar(aer.pitch + dy * 0.004, 0.12, 1.35); } else { orb.yaw -= dx * 0.005; orb.pitch = limitar(orb.pitch + dy * 0.004, -0.32, 1.1); orb.solta = 2.5; }
  });
  for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, (e) => { dedos.delete(e.pointerId); pinca = 0; });
  const zoom = (k) => { if (g.modo === 'aerea') aer.dist = limitar(aer.dist * k, 70, 260); else orb.dist = limitar(orb.dist * k, 2.2, 14); };
  tela.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  const base = $('vara'), pino = $('pino'), puxa = (e) => { const r = base.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } vara.x = x; vara.y = y; pino.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`; g.sozinho = false; botoes(); $('dica').classList.add('some'); };
  base.addEventListener('pointerdown', (e) => { base.setPointerCapture(e.pointerId); puxa(e); }); base.addEventListener('pointermove', (e) => { if (base.hasPointerCapture(e.pointerId)) puxa(e); });
  for (const n of ['pointerup', 'pointercancel']) base.addEventListener(n, () => { vara.x = vara.y = 0; pino.style.transform = ''; });
  $('b-camera').onclick = () => modoCam(g.modo === 'aerea' ? 'seguir' : 'aerea');
  $('b-sozinho').onclick = () => { g.sozinho = !g.sozinho; if (g.sozinho) $('dica').classList.add('some'); botoes(); };
  $('b-som').onclick = () => { const on = som.alternar(); $('b-som').textContent = on ? 'Som ligado' : 'Som desligado'; $('b-som').setAttribute('aria-pressed', on); };
  for (const b of document.querySelectorAll('[data-inicio]')) b.onclick = () => { comecarEm(b.dataset.inicio); som.ligar(); $('dica').classList.remove('some'); b.blur(); };
  for (const b of document.querySelectorAll('#barra button')) b.addEventListener('click', () => b.blur());

  // ---- Trajeto automático até a porta
  function rumo() {
    if (g.z > 2) return [6.0, g.z - 4]; if (g.z > -12) return [8.0, g.z - 4]; if (g.x > 9.4 && g.z < -104) return Math.abs(g.z - PORTAO.z) > 0.25 && g.x < 13.6 ? [Math.max(g.x, 11), PORTAO.z] : [19, PORTAO.z];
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

  // ---- Câmera: atrás da pessoa, encurtando quando um muro entra no caminho.
  const caibo = (x, y, z) => { if (z >= -0.5) return y > 0.3 && (y > 1.35 || Math.abs(x) < 7.3 || Math.abs(x) > 8); const h = y - alturaRua(z); if (h < 0.3) return false; if (z > -8.8) return Math.abs(x) < 14; if (h < 4.6 && (x > 9.4 && !(x < 14 && z < -103.5 && z > -114) || x < -9.4)) return false; if (h < 6.6 && x > 9.4 && z < -61 && z > -85) return false; return !TORRES.some((t) => Math.abs(x - t.x) < 15 && Math.abs(z - t.z) < 15 && h < 64); };
  const dirDe = (yaw, pitch) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  let distR = 5.2;
  function camera(dt) {
    let alvoP, alvoO, fov = 50, rapidez = 9;
    if (g.chegou && g.chegou < 13.5) { // chegada: a mesma subida do vídeo
      const k = limitar((g.chegou - 0.4) / 12.6), m = k * k * (3 - 2 * k); alvoP = subida.getPoint(m); alvoO = alvo.getPoint(m); rapidez = mix(1.6, 9, suave(0, 3, g.chegou)); if (g.modo !== 'aerea') modoCam('aerea');
      const v = alvoP.clone().sub(CENTRO); aer.dist = v.length(); aer.yaw = Math.atan2(v.x, v.z); aer.pitch = Math.asin(v.y / aer.dist); aer.centro = alvoO.clone(); aer.volta = 0;
    } else if (g.modo === 'aerea') {
      if (g.chegou && !dedos.size) aer.yaw += dt * 0.02; aer.volta = Math.min(1, (aer.volta ?? 1) + dt / 5); const c = aer.centro ? aer.centro.clone().lerp(CENTRO, suave(0, 1, aer.volta)) : CENTRO;
      alvoP = CENTRO.clone().addScaledVector(dirDe(aer.yaw, aer.pitch), aer.dist); alvoO = c; rapidez = g.chegou ? 8 : 2.6;
    } else {
      orb.solta -= dt; if (g.vel > 0.3 && orb.solta < 0 && !dedos.size) orb.yaw += giro(orb.yaw, g.r) * Math.min(1, dt * 1.1) * (Math.abs(giro(orb.yaw, g.r)) < 2.2 ? 1 : 0);
      const o = new THREE.Vector3(g.x, chao(g.x, g.z) + 1.55, g.z), lado = new THREE.Vector3(Math.cos(orb.yaw), 0, -Math.sin(orb.yaw)), d = dirDe(orb.yaw, orb.pitch); o.addScaledVector(lado, -0.55 * limitar(orb.dist / 5));
      let L = 0.8; for (; L < orb.dist; L += 0.2) { const q = o.clone().addScaledVector(d, L + 0.2); if (!caibo(q.x, q.y, q.z)) break; } L = Math.min(L, orb.dist); distR += (L - distR) * Math.min(1, dt * (L < distR ? 14 : 2.5));
      alvoP = o.clone().addScaledVector(d, distR); alvoO = o.clone().addScaledVector(d, -4); alvoO.y += 0.35; rapidez = 12;
    }
    const k = firme ? 1 - Math.exp(-dt * rapidez) : 1; camP.lerp(alvoP, k); camO.lerp(alvoO, k); firme = true;
    cam.position.copy(camP); cam.fov = innerWidth < innerHeight ? fov * 1.35 : fov; cam.updateProjectionMatrix(); cam.lookAt(camO); cam.updateMatrixWorld();
  }
  const CENTRO = new THREE.Vector3(38, 40, -108);

  let ultFase = 0;
  function passo(dt) {
    g.t += dt;
    if (g.modo !== 'inicio' && !g.chegou) {
      let fx = 0, fz = 0, forca = 0; const corre = teclas.has('r');
      if (g.sozinho) { const [x, z] = rumo(); fx = x - g.x; fz = z - g.z; const m = Math.hypot(fx, fz); fx /= m; fz /= m; forca = 1; }
      else {
        let a = (teclas.has('d') ? 1 : 0) - (teclas.has('e') ? 1 : 0) + vara.x, b = (teclas.has('f') ? 1 : 0) - (teclas.has('t') ? 1 : 0) - vara.y; const m = Math.hypot(a, b);
        if (m > 0.12) { a /= m; b /= m; forca = Math.min(1, m); const y = g.modo === 'aerea' ? aer.yaw : orb.yaw; fx = a * Math.cos(y) - b * Math.sin(y); fz = -a * Math.sin(y) - b * Math.cos(y); }
      }
      const alvoV = forca * (corre || vara.y ** 2 + vara.x ** 2 > 0.95 ? 2.7 : 1.45); g.vel += (alvoV - g.vel) * Math.min(1, dt * 7); if (forca) g.r += giro(g.r, Math.atan2(-fx, -fz)) * Math.min(1, dt * 9);
      const ax = g.x, az = g.z; if (g.vel > 0.02) mover(g, -Math.sin(g.r) * g.vel * dt, -Math.cos(g.r) * g.vel * dt);
      const real = Math.hypot(g.x - ax, g.z - az); g.dist += real; g.anda += (limitar(real / dt / 1.2) - g.anda) * Math.min(1, dt * 9);
      if (g.x > 17.2) { g.chegou = 0.001; pessoa.visible = false; g.sozinho = false; som.sinos(); botoes(); }
    } else if (g.chegou) { g.chegou += dt; const antes = g.janela; g.janela = suave(9.6, 10.1, g.chegou); if (!antes && g.janela) som.sinos(); }
    const fase = Math.floor((g.dist / PASSADA) * 2); if (fase !== ultFase) { ultFase = fase; if (g.anda > 0.2 && !g.chegou) som.passo(g.vel); }
    pessoa.position.set(g.x, chao(g.x, g.z), g.z); pessoa.rotation.y = g.r; if (pessoa.visible) pessoa.userData.posar(g.dist, g.anda, g.t);
    som.skate(vida.passo(dt, g.t, g, camP, camP.y > 45)); transito(dt); const tr = (g.t % 48) * 13 - 260; cena.userData.composicao.position.x = tr; som.trem(Math.hypot(tr + 33 - camP.x, 62 - camP.z, camP.y + 6));
    const alto = camP.y > 28; cena.userData.fluxo.visible = alto; cena.userData.fluxo.material.uniforms.tempo.value = g.t; som.altura(limitar((camP.y - 10) / 80));
    janelaCasa.acender(g.janela);
  }

  // ---- Resolução: sobe e desce sozinha para manter o movimento fluido.
  let escala = toque ? 0.6 : 0.75, soma = 0, quadros = 0;
  const ajustar = () => { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2), max = toque ? 1000 : 1920, f = Math.min(dpr, max / Math.max(w, h)) * escala; motor.tamanho(Math.max(2, Math.round((w * f) / 2) * 2), Math.max(2, Math.round((h * f) / 2) * 2)); };
  addEventListener('resize', ajustar); ajustar();
  let antes = performance.now();
  function desenhar(dt) {
    passo(dt); camera(dt); sombras(pessoa.position); const frente = cam.getWorldDirection(new THREE.Vector3()), alto = suave(15, 60, cam.position.y);
    escolherLuzes(alto > 0.5 ? new THREE.Vector3(20, 0, -70) : pessoa.position, frente, alto > 0.5 ? 44 : 24);
    cena.userData.ceu.position.copy(cam.position); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const perto = g.chegou ? 1 : 0; gl.toneMappingExposure = 1.2 * mix(1 - 0.18 * suave(-85, -105, g.z) * (1 - alto), 1.3, alto);
    motor.limpar(); motor.passada(cam.position.z < 0 || (g.modo === 'aerea') ? PLANO_SUBIDA : PLANO_VIADUTO, 1, 0, mix(1 - 0.35 * suave(-85, -105, g.z), 0.55, Math.max(alto, perto * 0.5))); fim.uniforms.q.value = Math.floor(g.t * 30) % 97; motor.comp.render();
  }
  function laco(agora) {
    requestAnimationFrame(laco); const bruto = (agora - antes) / 1000; antes = agora; if (document.hidden || bruto <= 0) return;
    desenhar(Math.min(bruto, 0.05));
    if (bruto < 0.25) { soma += bruto; quadros++; } if (quadros >= 40) {
      // Baixa a nitidez só abaixo de uns 33 quadros por segundo; depois de baixar, espera antes de tentar subir de novo.
      const ms = (soma / quadros) * 1000, e = escala; calma--;
      if (ms > 38 && lento < 0) lento = 0; if (baixou && ms > baixou * 0.93 && ms < 38) { escala = Math.min(1, escala / 0.86); baixou = 0; calma = 60; lento = -60; } // baixar não ajudou (navegador limitado a 30 por economia de bateria): devolve a nitidez
      else if (baixou = 0, ms > 30) { if (++lento > 1) { baixou = ms; escala = Math.max(0.5, escala * 0.86); calma = 12; lento = 0; } } else { lento = 0; if (ms < 19 && calma < 0) escala = Math.min(1, escala * 1.1); }
      if (e !== escala) ajustar(); soma = quadros = 0; $('painel').textContent = `${ms.toFixed(0)} ms · ${gl.domElement.width}×${gl.domElement.height}`; }
  }
  let lento = 0, calma = 0, baixou = 0;
  gl.setRenderTarget(motor.rts.quadroRT); await gl.compileAsync(cena, cam); gl.setRenderTarget(null);
  g.x = 6; g.z = 131; orb.yaw = -0.12; botoes(); if (location.hash === '#painel') $('painel').hidden = false;
  desenhar(0.016); window.jogo = { gl, motor, cena, focos, postes, ajustar, por: (e) => { escala = e; ajustar(); },  g, orb, aer, desenhar, comecarEm, modoCam, teclas, livre, frota, vida, cam }; $('carga').hidden = true; $('inicios').hidden = false; $('inicio').classList.add('pronto'); requestAnimationFrame(laco);
}
iniciar().catch((e) => { console.error(e); $('carga').textContent = 'Este navegador não conseguiu abrir a cena 3D. Tente no Chrome, Edge ou Safari atualizado, com aceleração gráfica ligada.'; });
