import * as THREE from 'three';
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource } from 'mediabunny';
import { criarCena } from './cena.js';
import { criarPessoa } from './personagem.js';
import { criarAudio } from './audio.js';
import { criarMotor } from './motor.js';
import { postes, suave, sombraDe } from './base.js';
import { plano, janelaAcesa, carrosEm, DURACAO, FPS, CORTES, T_TITULO } from './roteiro.js';

const W = 1920, H = 1080;
const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
gl.setPixelRatio(1); gl.setSize(W, H, false); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
const { cena, lua, janelaCasa, carros } = criarCena();
const pessoa = criarPessoa(); cena.add(pessoa);

const { cam, focos, comp, fim, limpar, passada } = criarMotor(gl, cena, { W, H });

const tela = document.getElementById('tela'); tela.width = W; tela.height = H; const ctx = tela.getContext('2d', { alpha: false });

// Tudo o que depende do instante, menos a câmera.
function posar(t, tp = t) {
  const p = plano(t), a = p.pessoa;
  pessoa.visible = !a.some; pessoa.position.set(a.x, a.y, a.z); pessoa.rotation.y = a.r; if (!a.some) pessoa.userData.posar(plano(tp).pessoa.d, 1, tp);
  const cs = carrosEm(t);
  carros.forEach((g, i) => { const c = cs[i], L = postes.pos.value[g.userData.luz]; g.visible = !!c; if (!c) { L.set(0, -999, 0, 0); return; } const y = c.z < 0 ? Math.min(-c.z * 0.045, 14) : 0; g.position.set(c.x, y + 0.02, c.z); g.rotation.x = c.z < 0 ? 0.045 : 0; L.set(c.x, y + 0.7, c.z + 3.2, 2); });
  janelaCasa.acender(janelaAcesa(t)); cena.userData.animar?.(t, p.n);
  return p;
}
// Postes que projetam sombra: fixos por plano, senão a sombra trocaria de dono no meio.
const donos = {};
function donosDoPlano(n) {
  if (donos[n]) return donos[n];
  const a = plano((CORTES[n - 1] + Math.min(CORTES[n] ?? DURACAO, CORTES[n - 1] + 5)) / 2).pessoa;
  return (donos[n] = postes.pos.value.slice(0, postes.n.value).map((l, i) => ({ l, i, d: Math.hypot(l.x - a.x, l.z - a.z) })).filter((o) => o.l.w > 6.5 && o.l.y > a.y + 1.5).sort((x, y) => x.d - y.d).slice(0, 4));
}
const halton = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
window.SUB = 16;

function desenhar(t) {
  const p0 = plano(t), n0 = p0.n, N = Math.round(window.SUB * (p0.subs || 1)), ini = CORTES[n0 - 1], fimP = CORTES[n0] ?? DURACAO;
  limpar();
  for (let s = 0; s < N; s++) {
    // Obturador de 180 graus: cada subquadro é um instante, e a média vira borrão de movimento.
    const em = (q) => Math.min(fimP - 1e-4, Math.max(ini, t + (q / N - 0.5) * (0.5 / FPS))), G = Math.max(1, N / 4), ts = em(s + 0.5), p = posar(ts, em((Math.floor(s / G) + 0.5) * G)); // a roupa é refeita 4 vezes por quadro
    cam.position.copy(p.cam); cam.position.x += Math.sin(ts * 1.1) * 0.012; cam.position.y += Math.sin(ts * 1.7 + 1) * 0.01;
    cam.fov = p.fov; cam.updateProjectionMatrix(); cam.lookAt(p.olho); cam.updateMatrixWorld();
    // Lente: a câmera se desloca dentro da abertura e tudo que não está no foco embaça.
    const r = Math.sqrt((s + 0.5) / N) * (p.abertura || 0), f = s * 2.39996, dx = Math.cos(f) * r, dy = Math.sin(f) * r, e = cam.projectionMatrix.elements;
    cam.translateX(dx); cam.translateY(dy); cam.updateMatrixWorld();
    e[8] += (-e[0] * dx) / (p.foco || 10) + (halton(s + 1, 5) - 0.5) * 2.4 / W; e[9] += (-e[5] * dy) / (p.foco || 10) + (halton(s + 1, 7) - 0.5) * 2.4 / H;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cena.userData.ceu.position.copy(cam.position);
    if (s % G < 1) {
      // Área da lua fixa por plano: se andasse com a câmera, a borda das sombras tremeria.
      const [amplo, fx, fz] = p.lua, foco = new THREE.Vector3(fx, 0, fz);
      lua.target.position.copy(foco); lua.position.copy(foco).add(new THREE.Vector3(-120, 210, 90));
      Object.assign(lua.shadow.camera, { left: -amplo, right: amplo, top: amplo, bottom: -amplo, near: 10, far: 480 }); lua.shadow.camera.updateProjectionMatrix();
      donosDoPlano(p.n).forEach(({ l, i }, k) => { const j = s / G, dj = 0.16; focos[k].position.set(l.x + Math.cos(j * 2.4) * dj, l.y, l.z + Math.sin(j * 2.4) * dj); focos[k].target.position.set(focos[k].position.x + 0.001, l.y - 5, focos[k].position.z); sombraDe.value[k] = i; });
      gl.shadowMap.needsUpdate = true;
    }
    passada(p.espelho, 1 / N, s, p.bruma ?? 1);
  }
  // Entrada, saída e cortes com um mergulho curto no escuro.
  let esc = suave(0, 1.1, t) * (1 - suave(DURACAO - 1.1, DURACAO - 0.1, t));
  for (const c of CORTES.slice(1)) esc *= 1 - 0.85 * Math.max(0, 1 - Math.abs(t - c) / 0.2);
  fim.uniforms.esc.value = esc; gl.toneMappingExposure = 1.15 * (p0.expo || 1); fim.uniforms.q.value = Math.round(t * FPS) % 97;
  comp.render(); ctx.drawImage(gl.domElement, 0, 0);
  const k = suave(T_TITULO, T_TITULO + 1.2, t) * (1 - suave(DURACAO - 1.1, DURACAO - 0.2, t));
  if (k > 0) {
    ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = '#fff6e6'; ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 28; ctx.textBaseline = 'alphabetic';
    ctx.font = '500 104px "Avenir Next", sans-serif'; ctx.letterSpacing = '2px'; ctx.fillText('Monjolo', 118, 912);
    ctx.font = '400 34px "Avenir Next", sans-serif'; ctx.letterSpacing = '1px'; ctx.globalAlpha = k * 0.85; ctx.fillText('Floresta, Belo Horizonte', 124, 968); ctx.restore();
  }
}
window.desenhar = desenhar; window.DURACAO = DURACAO;

window.exportar = async (taxa = 14e6) => {
  const som = await criarAudio();
  let pico = 0; for (let k = 0; k < 2; k++) for (const v of som.getChannelData(k)) pico = Math.max(pico, Math.abs(v));
  for (let k = 0; k < 2; k++) { const d = som.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] *= 0.8 / pico; } // volume final
  // Uma passada só gera os dois arquivos: o completo e o leve.
  const copias = [];
  for (const [nome, bitrate] of [['', taxa], ['-leve', 4e6]]) {
    const saida = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
    const vs = new CanvasSource(tela, { codec: 'avc', bitrate, keyFrameInterval: 2 }), as = new AudioBufferSource({ codec: 'aac', bitrate: 192e3 });
    saida.addVideoTrack(vs, { frameRate: FPS }); saida.addAudioTrack(as); await saida.start();
    copias.push({ nome, saida, vs, audio: as.add(som).then(() => as.close()) });
  }
  const n = Math.round(DURACAO * FPS);
  for (let i = 0; i < n; i++) { desenhar(i / FPS); for (const c of copias) await c.vs.add(i / FPS, 1 / FPS); if (i % 60 === 0) console.log(`quadro ${i}/${n}`); }
  for (const c of copias) { c.vs.close(); await c.audio; await c.saida.finalize(); await fetch(`/salvar${c.nome}`, { method: 'POST', body: c.saida.target.buffer }); }
  return { mb: copias.map((c) => c.saida.target.buffer.byteLength / 1e6), pico };
};
if (location.hash === '#ver') {
  const ini = performance.now(); window.SUB = 2; const laco = () => { desenhar(((performance.now() - ini) / 1000) % DURACAO); requestAnimationFrame(laco); }; laco();
}
window.pronto = true;
