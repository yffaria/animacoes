// Motor de imagem usado pelo vídeo e pela versão interativa: espelho d'água, sombras dos postes, neblina e acabamento.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { TexturePass } from 'three/addons/postprocessing/TexturePass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { postes, agua, molhados, RUIDO } from './base.js';

export function criarMotor(gl, cena, { W, H, samples = 0, sombra = 2048, vivo = false }) {
// Quatro mapas de sombra, entregues aos postes mais próximos da pessoa em cada plano.
const focos = Array.from({ length: 4 }, () => { const l = new THREE.SpotLight('#ffffff', 0, 60, 1.2, 0, 2); l.castShadow = true; l.shadow.mapSize.set(sombra, sombra); l.shadow.camera.near = 0.55; l.shadow.bias = -0.0006; l.shadow.normalBias = vivo ? 0.09 : 0.03; l.shadow.radius = 2.5; cena.add(l, l.target); return l; });
gl.shadowMap.autoUpdate = false;

const cam = new THREE.PerspectiveCamera(46, W / H, 0.12, 4000);
const RT = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });
const quadroRT = RT(W, H, { samples, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType) }), somaRT = RT(W, H, { type: vivo ? THREE.HalfFloatType : THREE.FloatType, depthBuffer: false }), espelhoRT = RT(W / 2, H / 2, vivo ? { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter } : {}), aoRT = RT(W / 2, H / 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.UnsignedByteType, depthBuffer: false }), nebRT = RT(W / 3, H / 3, { depthBuffer: false });
agua.vivo.value = vivo ? 1 : 0;
agua.t.value = espelhoRT.texture;

// Espelho: a mesma câmera refletida no plano da rua, cortada rente ao chão.
const camE = new THREE.PerspectiveCamera(), refl = new THREE.Matrix4(), VIES = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
function espelhar([nx, ny, nz, d]) {
  refl.set(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * nz, -2 * nx * d, -2 * ny * nx, 1 - 2 * ny * ny, -2 * ny * nz, -2 * ny * d, -2 * nz * nx, -2 * nz * ny, 1 - 2 * nz * nz, -2 * nz * d, 0, 0, 0, 1);
  const pos = cam.position.clone().applyMatrix4(refl), dir = cam.getWorldDirection(new THREE.Vector3()).transformDirection(refl), cima = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion).transformDirection(refl);
  camE.position.copy(pos); camE.up.copy(cima); camE.lookAt(pos.clone().add(dir)); camE.updateMatrixWorld(); camE.far = cam.far;
  camE.projectionMatrix.copy(cam.projectionMatrix); camE.projectionMatrix.elements[8] *= -1; // lookAt espelha o eixo x
  agua.m.value.copy(VIES).multiply(camE.projectionMatrix).multiply(camE.matrixWorldInverse); agua.plano.value.set(nx, ny, nz, d);
  const pl = new THREE.Plane(new THREE.Vector3(nx, ny, nz), d - 0.04).applyMatrix4(camE.matrixWorldInverse), c = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = camE.projectionMatrix.elements;
  const q = new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q));
  e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; camE.projectionMatrixInverse.copy(camE.projectionMatrix).invert();
  molhados.forEach((m) => (m.visible = false)); gl.setRenderTarget(espelhoRT); gl.render(cena, camE); molhados.forEach((m) => (m.visible = true));
}

const NEBLINA = `vec3 o=mM[3].xyz, rd=normalize(mat3(mM)*P); float T=min(dist,420.); vec3 ar=vec3(0.);
      for(int i=0;i<96;i++){ if(i>=uLuzN) break; if(uLuz[i].w<=0.) continue; vec3 L=uLuz[i].xyz-o; float tp=dot(L,rd),h2=dot(L,L)-tp*tp; if(h2>700.||tp>T+60.) continue; float h=sqrt(max(h2,.09));
        ar+=uLuzCor[i]*uLuz[i].w*(atan((T-tp)/h)+atan(tp/h))/h*exp(-length(L)*.006)*smoothstep(700.,200.,h2); }`;
// Ao vivo só há um quadro para tirar a média: a oclusão sai em meia resolução e é borrada em blocos de 4x4.
const AOVIVO = `{ float ao=0.,pw=0.; for(int y=0;y<4;y++) for(int x=0;x<4;x++){ vec2 q=u+(vec2(float(x),float(y))-1.5)*px*2.; vec4 v=texture2D(tA,q); float zz=(v.g+v.b/255.)*300.,w=1./(.02+abs(zz-min(dist,299.))/dist); ao+=v.r*w; pw+=w; } ao/=pw; c*=mix(ao,1.,smoothstep(.45,1.3,max(c.r,c.g))); }`;
const cantos = vivo && new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
  uniforms: { tD: { value: quadroRT.depthTexture }, iP: { value: new THREE.Matrix4() }, mP: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tD; uniform mat4 iP,mP; uniform vec2 px; const float sub=0.; ${RUIDO}
    vec3 vp(vec2 q){ vec4 p=iP*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.); return p.xyz/p.w; }
    void main(){ vec2 c0=(floor(u/px-.25)+.5)*px; /* centro exato de um ponto: na divisa, a normal saía torta e listrava o chão */ vec3 P=vp(c0); float dist=length(P),ao=1.;
      if(dist<900.){  vec3 a=vp(c0+vec2(px.x,0.))-P,b=P-vp(c0-vec2(px.x,0.)),d=vp(c0+vec2(0.,px.y))-P,e=P-vp(c0-vec2(0.,px.y));
        vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(d.z)<abs(e.z)?d:e)); float R=clamp(dist*.045,.35,7.),oc=0.;
        for(int i=0;i<7;i++){ float r1=rh(mod(floor(gl_FragCoord.xy),4.)+sub*13.7+float(i)*31.),r2=rh(mod(floor(gl_FragCoord.yx),4.)+sub*7.3+float(i)*11.),r3=rh(mod(floor(gl_FragCoord.xy),4.)*1.3+7.+sub*3.9+float(i)*5.);
          float z=r1*2.-1.,f=r2*6.2832; vec3 s=vec3(sqrt(1.-z*z)*vec2(cos(f),sin(f)),z); s=normalize(s+N*1.02); vec3 Q=P+N*(.012+dist*.005)+s*R*r3*r3; vec4 q=mP*vec4(Q,1.); vec2 w=q.xy/q.w*.5+.5;
          if(w.x<0.||w.y<0.||w.x>1.||w.y>1.) continue; float dz=vp(w).z-Q.z; oc+=step(.004*dist*.1,dz)*smoothstep(2.5*R,.6*R,dz); }
                ao=1.-oc/7.*.85; }
      float z=min(dist,299.)/300.*255.; gl_FragColor=vec4(ao,floor(z)/255.,fract(z),1.); }` }));
const neblina = vivo && new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
  uniforms: { tD: { value: quadroRT.depthTexture }, iP: { value: new THREE.Matrix4() }, mM: { value: new THREE.Matrix4() }, uLuz: postes.pos, uLuzCor: postes.cor, uLuzN: postes.n }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tD; uniform mat4 iP,mM; uniform vec4 uLuz[96]; uniform vec3 uLuzCor[96]; uniform int uLuzN;
    void main(){ vec4 p=iP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.); vec3 P=p.xyz/p.w; float dist=length(P); ${NEBLINA} gl_FragColor=vec4(ar,1.); }` }));
// Junta cada subquadro à média: oclusão nos cantos e luz dos postes espalhada na neblina.
const junta = new FullScreenQuad(new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
  uniforms: { tC: { value: quadroRT.texture }, tD: { value: quadroRT.depthTexture }, peso: { value: 1 }, sub: { value: 0 }, iP: { value: new THREE.Matrix4() }, mP: { value: new THREE.Matrix4() }, mM: { value: new THREE.Matrix4() }, uLuz: postes.pos, uLuzCor: postes.cor, uLuzN: postes.n, bruma: { value: 1 }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, tA: { value: aoRT.texture }, tN: { value: nebRT.texture } },
  vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tC,tD,tA,tN; uniform vec2 px; uniform float peso,sub,bruma; uniform mat4 iP,mP,mM; uniform vec4 uLuz[96]; uniform vec3 uLuzCor[96]; uniform int uLuzN; ${RUIDO}
    vec3 vp(vec2 q){ vec4 p=iP*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.); return p.xyz/p.w; }
    void main(){ vec3 c=min(texture2D(tC,u).rgb,vec3(14.)); vec3 P=vp(u); float dist=length(P);
      ${vivo ? AOVIVO : `      if(dist<900.){  vec3 a=vp(u+vec2(px.x,0.))-P,b=P-vp(u-vec2(px.x,0.)),d=vp(u+vec2(0.,px.y))-P,e=P-vp(u-vec2(0.,px.y));
        vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(d.z)<abs(e.z)?d:e)); float R=clamp(dist*.045,.35,7.),oc=0.;
        for(int i=0;i<6;i++){ float r1=rh(gl_FragCoord.xy+sub*13.7+float(i)*31.),r2=rh(gl_FragCoord.yx+sub*7.3+float(i)*11.),r3=rh(gl_FragCoord.xy*1.3+sub*3.9+float(i)*5.);
          float z=r1*2.-1.,f=r2*6.2832; vec3 s=vec3(sqrt(1.-z*z)*vec2(cos(f),sin(f)),z); s=normalize(s+N*1.02); vec3 Q=P+N*dist*.0015+s*R*r3*r3; vec4 q=mP*vec4(Q,1.); vec2 w=q.xy/q.w*.5+.5;
          if(w.x<0.||w.y<0.||w.x>1.||w.y>1.) continue; float dz=vp(w).z-Q.z; oc+=step(.004*dist*.1,dz)*smoothstep(2.5*R,.6*R,dz); }
        float ao=1.-oc/6.*.85; c*=mix(ao,1.,smoothstep(.45,1.3,max(c.r,c.g))); }`}
      ${vivo ? 'vec3 ar=texture2D(tN,u).rgb;' : NEBLINA}
      c+=ar*.0006*bruma; gl_FragColor=vec4(c*peso,1.); }`,
}));

const comp = new EffectComposer(gl, RT(W, H));
comp.addPass(new TexturePass(somaRT.texture));
comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.34, 0.75, 1.0));
comp.addPass(new OutputPass());
const fim = new ShaderPass({ uniforms: { tDiffuse: { value: null }, q: { value: 0 }, esc: { value: 1 }, beb: { value: 0 }, tb: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float q,esc,beb,tb; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+q*3.7)*43758.5453); }
  void main(){ vec3 c=texture2D(tDiffuse,u).rgb; vec2 p=u-.5;
    if(beb>.001){ vec2 o=vec2(sin(u.y*7.+tb*1.3),cos(u.x*6.+tb*1.1))*.0035*beb, d=vec2(.009*sin(tb*.8),.004*cos(tb*1.1))*beb; c=mix(texture2D(tDiffuse,u+o).rgb,texture2D(tDiffuse,u+o+d).rgb,.42*beb); c=mix(c,c*vec3(1.08,1.,.88),beb*.6); } c*=1.-smoothstep(.35,.95,length(p*vec2(1.1,1.)))*.45; c+=(h(gl_FragCoord.xy)-.5)*.022; gl_FragColor=vec4(c*esc,1.); }` });
comp.addPass(fim);


  function tamanho(w, h) {
    gl.setSize(w, h, false); cam.aspect = w / h; quadroRT.setSize(w, h); somaRT.setSize(w, h); espelhoRT.setSize(Math.round(w * 0.42), Math.round(h * 0.42)); comp.setSize(w, h); aoRT.setSize(w >> 1, h >> 1); nebRT.setSize(Math.ceil(w / 3), Math.ceil(h / 3)); junta.material.uniforms.px.value.set(1 / w, 1 / h);
  }
  // Desenha a cena uma vez e soma o resultado ao quadro com o peso dado.
  // Ao vivo, quem está fora da imagem (ou longe, no reflexo) não é desenhado. Quem está a menos de 14 m fica, por causa da sombra.
  let gente = null, passo = 0, planoAntes = null; const tela = new THREE.Frustum(), mat = new THREE.Matrix4(), bola = new THREE.Sphere(new THREE.Vector3(), 1.6), posAntes = new THREE.Vector3(1e9, 0, 0);
  function soQuemAparece(camera, alcance, desenha) {
    if (!vivo) return desenha(); if (!gente) { gente = []; cena.traverse((o) => { if (o.userData.posar) gente.push(o); }); }
    camera.updateMatrixWorld(); tela.setFromProjectionMatrix(mat.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const fora = [];
    for (const o of gente) { if (!o.visible) continue; o.getWorldPosition(bola.center); bola.center.y += 0.9; const d = bola.center.distanceTo(cam.position); if (d > 14 && (d > alcance || !tela.intersectsSphere(bola))) { o.visible = false; fora.push(o); } }
    desenha(); for (const o of fora) o.visible = true;
  }
  // O reflexo é refeito quadro sim, quadro não; ele guarda a própria câmera, então continua no lugar certo.
  const refletir = (espelho) => { passo++; if (vivo && passo % 2 && planoAntes === espelho && posAntes.distanceTo(cam.position) < 1.5) return; planoAntes = espelho; posAntes.copy(cam.position); soQuemAparece(cam, 32, () => espelhar(espelho)); };
  function passada(espelho, peso, sub, bruma) {
    agua.sub.value = sub; const nl = postes.n.value; if (vivo) postes.n.value = Math.min(nl, 12); if (vivo && cam.position.y > 48) { gl.setRenderTarget(espelhoRT); gl.setClearColor(0x05060c, 1); gl.clear(); planoAntes = null; } else refletir(espelho); /* do alto, o reflexo do asfalto não aparece */ postes.n.value = nl;
    gl.setRenderTarget(quadroRT); soQuemAparece(cam, 260, () => gl.render(cena, cam));
    if (vivo) { const v = cantos.material.uniforms; v.iP.value.copy(cam.projectionMatrixInverse); v.mP.value.copy(cam.projectionMatrix); v.px.value.copy(junta.material.uniforms.px.value); gl.setRenderTarget(aoRT); cantos.render(gl); const w = neblina.material.uniforms; w.iP.value.copy(cam.projectionMatrixInverse); w.mM.value.copy(cam.matrixWorld); gl.setRenderTarget(nebRT); neblina.render(gl); }
    const u = junta.material.uniforms; u.peso.value = peso; u.sub.value = sub; u.iP.value.copy(cam.projectionMatrixInverse); u.mP.value.copy(cam.projectionMatrix); u.mM.value.copy(cam.matrixWorld); u.bruma.value = bruma;
    gl.setRenderTarget(somaRT); gl.autoClear = false; junta.render(gl); gl.autoClear = true;
  }
  const limpar = () => { gl.setRenderTarget(somaRT); gl.setClearColor(0, 1); gl.clear(); };
  return { cam, focos, comp, fim, limpar, passada, tamanho, espelhar, rts: { quadroRT, espelhoRT, junta } };
}
