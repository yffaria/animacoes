import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource } from 'mediabunny';
import { criarCena } from './cena.js';
import { criarPessoa } from './personagem.js';
import { criarAudio } from './audio.js';
import { postes, suave } from './base.js';
import { plano, janelaAcesa, carrosEm, DURACAO, FPS, CORTES, T_TITULO } from './roteiro.js';

const W = 1920, H = 1080;
const gl = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
gl.setPixelRatio(1); gl.setSize(W, H, false); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
const { cena, lua, janelaCasa, carros } = criarCena();
const pessoa = criarPessoa(); cena.add(pessoa);

// Sombras projetadas pelos postes: manchas alongadas que giram conforme a pessoa passa.
const sombraTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.5, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const sombras = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 2; cena.add(m); return m; });

const cam = new THREE.PerspectiveCamera(46, W / H, 0.2, 4000);
const alvoRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const comp = new EffectComposer(gl, alvoRT);
comp.addPass(new RenderPass(cena, cam));
comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.3, 0.6, 1.0));
comp.addPass(new OutputPass());
const fim = new ShaderPass({ uniforms: { tDiffuse: { value: null }, q: { value: 0 }, esc: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float q,esc; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+q*3.7)*43758.5453); }
  void main(){ vec3 c=texture2D(tDiffuse,u).rgb; vec2 p=u-.5; c*=1.-smoothstep(.35,.95,length(p*vec2(1.1,1.)))*.45; c+=(h(gl_FragCoord.xy)-.5)*.022; gl_FragColor=vec4(c*esc,1.); }` });
comp.addPass(fim);

const tela = document.getElementById('tela'); tela.width = W; tela.height = H; const ctx = tela.getContext('2d', { alpha: false });

function desenhar(t) {
  const p = plano(t), a = p.pessoa;
  pessoa.visible = !a.some; pessoa.position.set(a.x, a.y, a.z); pessoa.rotation.y = a.r; pessoa.userData.posar(a.d, 1, t);
  cam.position.copy(p.cam); cam.position.x += Math.sin(t * 1.1) * 0.012; cam.position.y += Math.sin(t * 1.7 + 1) * 0.01;
  cam.fov = p.fov; cam.updateProjectionMatrix(); cam.lookAt(p.olho); cena.userData.ceu.position.copy(cam.position);
  // A lua acompanha a área visível para a sombra ter resolução.
  // Área fixa por plano: se ela andasse com a câmera, a borda das sombras tremeria.
  const [amplo, fx, fz] = { 1: [95, 10, 75], 2: [32, 6, 76], 3: [85, 15, -90], 4: [130, 28, -110] }[p.n], foco = new THREE.Vector3(fx, 0, fz);
  lua.target.position.copy(foco); lua.position.copy(foco).add(new THREE.Vector3(-120, 210, 90));
  Object.assign(lua.shadow.camera, { left: -amplo, right: amplo, top: amplo, bottom: -amplo, near: 10, far: 480 }); lua.shadow.camera.updateProjectionMatrix();
  // Carros
  const cs = carrosEm(t);
  carros.forEach((g, i) => { const c = cs[i], L = postes.pos.value[g.userData.luz]; g.visible = !!c; if (!c) { L.set(0, -999, 0, 0); return; } const y = c.z < 0 ? Math.min(-c.z * 0.045, 14) : 0; g.position.set(c.x, y + 0.02, c.z); g.rotation.x = c.z < 0 ? 0.045 : 0; L.set(c.x, y + 0.7, c.z + 3.2, 2); });
  // Sombras dos postes mais próximos
  const perto = postes.pos.value.slice(0, postes.n.value).map((l) => ({ l, d: Math.hypot(l.x - a.x, l.z - a.z) })).filter((o) => o.l.w > 10 && o.l.y - a.y < 9 && o.l.y > a.y).sort((x, y) => x.d - y.d).slice(0, 3);
  sombras.forEach((m, i) => {
    m.visible = !a.some && (i === 3 || !!perto[i]); if (!m.visible) return;
    if (i === 3) { m.position.set(a.x, a.y + 0.02, a.z); m.scale.set(0.75, 1, 0.85); m.rotation.y = a.r; m.material.opacity = 0.75; return; }
    const { l, d } = perto[i], dx = (a.x - l.x) / (d || 1), dz = (a.z - l.z) / (d || 1), c = Math.min((d * 1.7) / Math.max(l.y - a.y - 1.7, 1), 7);
    m.position.set(a.x + (dx * c) / 2, a.y + 0.012 + i * 0.002, a.z + (dz * c) / 2); m.rotation.y = Math.atan2(dx, dz); m.scale.set(0.6, 1, c + 0.5); m.material.opacity = 0.75 * suave(16, 2, d) * (1 - suave(3, 7, c) * 0.6);
  });
  janelaCasa.acender(janelaAcesa(t));
  // Entrada, saída e cortes com um mergulho curto no escuro.
  let esc = suave(0, 1.1, t) * (1 - suave(DURACAO - 1.1, DURACAO - 0.1, t));
  for (const c of CORTES.slice(1)) esc *= 1 - 0.85 * Math.max(0, 1 - Math.abs(t - c) / 0.2);
  fim.uniforms.esc.value = esc; fim.uniforms.q.value = Math.round(t * FPS) % 97;
  comp.render(); ctx.drawImage(gl.domElement, 0, 0);
  const k = suave(T_TITULO, T_TITULO + 1.2, t) * (1 - suave(DURACAO - 1.1, DURACAO - 0.2, t));
  if (k > 0) {
    ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = '#fff6e6'; ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 28; ctx.textBaseline = 'alphabetic';
    ctx.font = '500 104px "Avenir Next", sans-serif'; ctx.letterSpacing = '2px'; ctx.fillText('Monjolo', 118, 912);
    ctx.font = '400 34px "Avenir Next", sans-serif'; ctx.letterSpacing = '1px'; ctx.globalAlpha = k * 0.85; ctx.fillText('Floresta, Belo Horizonte', 124, 968); ctx.restore();
  }
}
window.desenhar = desenhar; window.DURACAO = DURACAO;

window.exportar = async (taxa = 9e6) => {
  const som = await criarAudio();
  let pico = 0; for (let k = 0; k < 2; k++) for (const v of som.getChannelData(k)) pico = Math.max(pico, Math.abs(v));
  for (let k = 0; k < 2; k++) { const d = som.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] *= 0.8 / pico; } // volume final
  const saida = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const vs = new CanvasSource(tela, { codec: 'avc', bitrate: taxa, keyFrameInterval: 2 }), as = new AudioBufferSource({ codec: 'aac', bitrate: 192e3 });
  saida.addVideoTrack(vs, { frameRate: FPS }); saida.addAudioTrack(as); await saida.start();
  const audio = as.add(som).then(() => as.close()), n = DURACAO * FPS;
  for (let i = 0; i < n; i++) { desenhar(i / FPS); await vs.add(i / FPS, 1 / FPS); if (i % 60 === 0) console.log(`quadro ${i}/${n}`); }
  vs.close(); await audio; await saida.finalize();
  await fetch('/salvar', { method: 'POST', body: saida.target.buffer });
  return { mb: saida.target.buffer.byteLength / 1e6, pico };
};
if (location.hash === '#ver') {
  const ini = performance.now(); const laco = () => { desenhar(((performance.now() - ini) / 1000) % DURACAO); requestAnimationFrame(laco); }; laco();
}
window.pronto = true;
