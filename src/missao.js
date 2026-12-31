// Missão da cerveja: a voz de um ambulante guia até ele, os dois conversam sobre o preço e a latinha vai sendo bebida gole a gole.
import * as THREE from 'three';
import { limitar, suave, alturaRua, fosco, textura, obstaculos } from './base.js';
import { criarPessoa } from './personagem.js';
import { BARES, VENDEDOR } from './festa.js';

const GOLES = 6, ENTRE = 5.5, UM_GOLE = 2.8, PASSA = 75; // segundos
const cubo = new THREE.BoxGeometry(1, 1, 1);

export function latinha() {
  const g = new THREE.Group(), rotulo = textura(256, 160, (c, W, H) => { c.fillStyle = '#d9a83c'; c.fillRect(0, 0, W, H); c.fillStyle = '#f6efdc'; c.fillRect(0, 46, W, 68); c.fillStyle = '#7a2a1c'; c.font = '800 44px "Avenir Next","Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const x of [64, 192]) c.fillText('GELADA', x, 82, 118); });
  const lata = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.1, 24, 1, true), fosco('#ffffff', 0.3, { map: rotulo, metalness: 0.25 })), metal = fosco('#c9ced3', 0.28, { metalness: 0.5 });
  const cima = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.033, 0.011, 24), metal), baixo = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.027, 0.011, 24), metal); cima.position.y = 0.0555; baixo.position.y = -0.0555;
  g.add(lata, cima, baixo); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.visible = false; return g;
}

// Ambulante de boné, com isopor e uma latinha erguida para mostrar.
function criarAmbulante(cena) {
  const g = new THREE.Group(), p = criarPessoa({ mochila: false, semPose: true, g: 1.3, aberto: true, altura: 1.05, jaqueta: '#e8e2d2', calca: '#3c4658', pele: '#6e4530', tenis: '#d9d5cb' }), u = p.userData;
  const pose = (olha = 0, k = 0) => u.livre({ alt: 0.935, x: 0, z: 0, yaw: 0, tomba: -0.02, gira: 0, pes: [[-0.11, 0, 0], [0.11, 0, 0]], ponta: 0, bracos: [[0.1, 0.12, 0.35], [1.25 + k, 0.5, 1.25]], olha });
  pose(); u.roupa(u.costurar()); const l = latinha(); l.visible = true; l.position.set(0, -0.3, -0.045); l.rotation.x = -1.7; u.maos[1].add(l); g.add(p);
  const bone = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 10, 0, 6.2832, 0, 1.45), fosco('#b3262b', 0.7)), aba = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 20), bone.material); bone.position.set(0, 0.185, 0.008); bone.scale.set(0.92, 1, 1.08); aba.position.set(0, 0.2, -0.1); aba.scale.z = 1.1; u.cabeca.add(bone, aba);
  for (const [cor, pos, s] of [['#eef1f2', [0.62, 0.47, -0.1], [0.66, 0.4, 0.46]], ['#eef1f2', [0.62, 0.7, -0.1], [0.7, 0.06, 0.5]], ['#2c66b0', [0.62, 0.49, -0.1], [0.675, 0.1, 0.475]], ['#33363b', [0.62, 0.22, -0.1], [0.56, 0.1, 0.4]]]) { const m = new THREE.Mesh(cubo, fosco(cor, 0.7)); m.position.set(...pos); m.scale.set(...s); m.castShadow = m.receiveShadow = true; g.add(m); }
  cena.add(g); return { g, pose, x: 0, z: 0 };
}

// Jeito de ambulante do Rio: chama todo mundo de paizão, chefia e padrinho, canta o preço e nunca perde a venda.
const GRITOS = [
  'Ô, paizããão! Cervejinha gelada?', 'Olha a cerveja, olha a gelada! Tá trincando, chefia!', 'Fala, meu patrão! Latinha estupidamente gelada, é só chegar!',
  'Cerveja, cerveja, cerveja! Quem pede uma, pede duas!', 'Chega mais, diretoria! Hoje é virada, ninguém fica de bico seco!', 'Ô, padrinho! Tá quente aí? Aqui tá um gelo!',
];

export function criarMissao(cena, corpos) {
  const [a, b] = corpos, naBoca = latinha(), naMao = latinha(); a.userData.tronco.add(naBoca); naMao.position.set(-0.03, -0.31, -0.03); b.userData.maos[1].add(naMao);
  const vende = criarAmbulante(cena), bate = [{ x: 0, z: 0, r: 0.24 }, { x: 0, z: 0, r: 0.42 }]; obstaculos.push(...bate);
  const M = { fase: 'procura', certo: 0, falou: new Set(), beb: 0, bebido: 0, latas: 0, lata: false, gole: -1, t: 0, conversa: null, vende, prox: 2, n: 0 };
  M.reiniciar = () => {
    Object.assign(M, { fase: 'procura', beb: 0, bebido: 0, latas: 0, lata: false, gole: -1, t: 0, conversa: null, prox: 3 }); M.falou.clear(); a.userData.gole = 0;
    let n; do n = 2 + Math.floor(Math.random() * (BARES.length - 2)); while (n === M.certo); M.certo = n;
    // Procura um lugar vago na calçada, na altura do bar sorteado.
    vende.z = -4.0; for (let k = 0; k < 24; k++) { vende.x = BARES[n].x + (k % 2 ? 1 : -1) * k * 0.3; if (!obstaculos.some((o) => !bate.includes(o) && Math.hypot(o.x - vende.x, o.z - vende.z - 0.3) < o.r + 0.85)) break; } vende.g.position.set(vende.x, alturaRua(vende.z) + 0.16, vende.z); vende.g.rotation.y = -Math.PI / 2; // de frente para quem chega da avenida
    Object.assign(bate[0], { x: vende.x, z: vende.z }); Object.assign(bate[1], { x: vende.x + 0.1, z: vende.z + 0.62 });
  };
  const longe = (g, o) => Math.hypot(g.x - o.x, g.z - o.z);
  // Quem está ao alcance: a frente inteira do bar conta, sem precisar passar entre as mesas.
  M.perto = (g) => { if (M.lata) return null; if (longe(g, vende) < 2.6) return { tipo: 'vende', x: vende.x, z: vende.z }; if (longe(g, VENDEDOR) < 2.1) return { tipo: 'agua', ...VENDEDOR }; if (g.x > -38 || g.z > -4.6) return null; let m = null, d = 3.6; BARES.forEach((o, i) => { const k = Math.abs(o.x - g.x); if (i !== M.certo && k < d) { d = k; m = { tipo: 'bar', i, nome: o.nome, x: o.x, z: -9.6 }; } }); return m; };
  const nome = (s) => s.toLowerCase().replace(/(^|\s)(\S)/g, (_, p, q) => p + q.toUpperCase()).replace(' Do ', ' do ').replace(' E ', ' e ');
  M.convite = (p) => (p.tipo === 'vende' ? 'Falar com o vendedor' : p.tipo === 'agua' ? 'Falar com o ambulante' : `Perguntar no ${nome(p.nome)}`);

  // Cada fala tem quem diz, o texto e as respostas possíveis; o valor da resposta é a próxima fala.
  const tchau = ['Agora não', null], FALAS = {
    preco: () => ({ quem: 'Vendedor', texto: M.latas ? 'Olha ele aí, paizão! Voltou, né? Sabia! Pra tu, que já é da casa, sai a oito.' : 'Ô, paizããão! Cervejinha gelada? Vim lá do Rio só pra salvar a tua virada! Latinha trincando, dez reais na minha mão.', opcoes: M.latas ? [['Me vê mais uma', 'compra8'], tchau] : [['Quero uma', 'compra10'], ['R$ 10? Faz por R$ 6?', 'pechincha'], tchau] }),
    pechincha: () => ({ quem: 'Vendedor', texto: 'Seis?! Que isso, meu patrão, aí tu me quebra! Seis não paga nem o gelo! Mas gostei de tu, chefia: faço a oito e tamo junto, fechou?', opcoes: [['Fechado, R$ 8', 'compra8'], tchau] }),
  };
  M.falar = (p) => {
    M.origem = p; if (p.tipo === 'vende') { M.conversa = M.lata ? { quem: 'Vendedor', texto: 'Calma, paizão! Mata essa primeiro, que esquentar cerveja é pecado. Tô aqui a noite toda!', opcoes: [['Combinado', null]] } : FALAS.preco(); return M.conversa; }
    if (p.tipo === 'agua') return (M.conversa = { quem: 'Ambulante', texto: 'Cerveja acabou, só tenho água. Lá na Sapucaí tem um vendedor com o isopor cheio: vá até o fim do viaduto e vire à esquerda.', opcoes: [['Valeu!', null]] });
    M.falou.add(p.i); return (M.conversa = { quem: nome(p.nome), texto: `${['Aqui só sobrou quente.', 'O freezer pifou bem hoje!', 'Vendi a última agora.'][p.i % 3]} Mas tem um vendedor de isopor ${vende.x < p.x ? 'mais para o fundo da rua, do lado do palco.' : 'mais para trás, do lado da avenida.'}`, opcoes: [['Valeu!', null]] });
  };
  // Devolve 'comprou' quando o negócio fecha.
  M.responder = (i) => { const o = M.conversa?.opcoes[i]; if (!o) return ''; const v = o[1]; if (v?.startsWith('compra')) { M.conversa = null; Object.assign(M, { fase: 'bebeu', lata: true, bebido: 0, gole: -1, t: 0, pago: +v.slice(6) }); M.latas++; return 'comprou'; } M.conversa = v ? FALAS[v]() : null; return ''; };

  M.texto = () => {
    if (M.fase === 'procura') return `<b>Missão:</b> achar uma cerveja gelada${M.falou.size ? '. Siga a voz do vendedor' : ' na Sapucaí'}`;
    if (M.lata) return `<b>Missão cumprida!</b> ${GOLES - M.bebido > 1 ? `Restam ${GOLES - M.bebido} goles` : 'Último gole'}`;
    return M.beb > 0.08 ? '<b>Missão cumprida!</b> Você está tonto, ande com calma' : '<b>Missão cumprida!</b> Feliz ano novo!';
  };
  // Próximo ponto do caminho e quanto falta até o destino, contando as curvas.
  const ESQUINA = { x: -11, z: -4.4 }, PORTA = { x: 8.1, z: -113 };
  M.rumo = (g) => {
    const naRua = g.x < -9.5, some = (...l) => l.reduce((s, p, i) => s + (i ? longe(l[i - 1], p) : longe(g, p)), 0);
    if (M.fase === 'procura') return naRua ? { nome: 'Vendedor', p: vende, d: some(vende) } : { nome: 'Sapucaí', p: ESQUINA, d: some(ESQUINA) };
    if (!naRua && g.z < -110 && Math.abs(g.z - PORTA.z) < (g.x < 14 ? 1.5 : 0.6)) { const p = { x: g.x < 13 ? 14 : 17.6, z: PORTA.z }; return { nome: 'Portaria', p, d: some(p) }; } // alinhado com o portão: agora é entrar
    if (g.x > 9.3) { const p = { x: Math.min(g.x, 13.5), z: PORTA.z }; return { nome: 'Portaria', p, d: some(p) }; }
    return naRua ? { nome: 'Prédio', p: { x: -7, z: -4.4 }, d: some({ x: -7, z: -4.4 }, PORTA) } : { nome: 'Prédio', p: PORTA, d: some(PORTA) };
  };
  M.passo = (dt, t, g, livre) => {
    const eventos = []; if (M.conversa && longe(g, M.origem) > (M.origem.tipo === 'bar' ? 9 : 3.6)) { M.conversa = null; eventos.push('fechou'); }
    // Voz do vendedor: mais longe, mais espaçada.
    const d = longe(g, vende); M.prox -= dt; if (livre && !M.conversa && !M.lata && d > 3 && d < 75 && g.x < -11 && M.prox <= 0) { M.prox = d > 30 ? 11 : 8; eventos.push({ grito: GRITOS[M.n++ % GRITOS.length], x: vende.x, z: vende.z, d }); }
    if (d < 90) { let y = Math.atan2(vende.x - g.x, vende.z - g.z) + Math.PI / 2; y = Math.atan2(Math.sin(y), Math.cos(y)); vende.pose(d < 9 ? limitar(y, -1.1, 1.1) : 0.25 * Math.sin(t * 0.7), 0.07 * Math.sin(t * 2.2)); }
    vende.g.visible = d < 170;
    if (M.lata && livre && !g.skate) {
      M.t += dt; if (M.gole < 0 && M.t > (M.bebido ? ENTRE : 1.4)) { M.gole = 0; eventos.push('gole'); }
      if (M.gole >= 0) { M.gole += dt; if (M.gole > UM_GOLE) { M.gole = -1; M.t = 0; M.bebido++; if (M.bebido >= GOLES) { M.lata = false; M.t = 0; eventos.push('acabou'); } } }
    } else if (!M.lata) M.t += dt;
    const r = M.gole < 0 ? 0 : suave(0, 0.9, M.gole) * (1 - suave(UM_GOLE - 0.8, UM_GOLE, M.gole)); a.userData.gole = r;
    naBoca.visible = naMao.visible = M.lata; if (M.lata) a.userData.segurar(naBoca, r, M.bebido / GOLES);
    const alvo = M.lata ? Math.max(M.latas > 1 ? 0.6 : 0, M.bebido / GOLES) : M.latas ? 1 - suave(PASSA * 0.6, PASSA, M.t) : 0; M.beb += limitar(alvo - M.beb, -dt * 0.12, dt * 0.12);
    return eventos;
  };
  M.reiniciar(); return M;
}
