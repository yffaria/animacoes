// Registro de visitas: um resumo do passeio vai para os formulários do Netlify quando a pessoa sai da página. O IP é anotado pelo próprio Netlify.
// Fora do site publicado, ou com #semregistro no endereço, nada é enviado.
const minutos = (s) => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);
export function criarVisita({ toque, local = location, enviar = (corpo) => navigator.sendBeacon('/', new Blob([corpo], { type: 'application/x-www-form-urlencoded' })) }) {
  const ligado = /^https:$/.test(local.protocol) && local.hostname.endsWith('.netlify.app') && !local.hash.includes('semregistro') && window.top === window; // a miniatura do site no painel do Netlify não é visita
  const id = Math.random().toString(36).slice(2, 8), feitos = [], V = { tempo: 0, metros: 0, parte: 0, mandado: '' }; let ax = 0, az = 0, latas = 0, comecou = false;
  const fez = (t) => { if (!feitos.includes(t)) feitos.push(t); };
  const resumo = () => (comecou ? feitos.join(', ') || 'começou e ficou parado' : 'abriu a página e não começou');
  const mandar = () => {
    const r = resumo(); if (!ligado || r === V.mandado) return; // voltou para a aba e não fez nada de novo
    V.mandado = r; enviar(new URLSearchParams({ 'form-name': 'visitas', resumo: r, visita: id, parte: ++V.parte, aparelho: toque ? 'celular ou tablet' : 'computador', tempo: minutos(V.tempo), distancia: `${Math.round(V.metros)} m` }).toString());
  };
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') mandar(); }); addEventListener('pagehide', mandar);
  return {
    ligado, resumo, mandar, V, fez,
    comecar(onde) { comecou = true; fez(`começou em: ${onde}`); ax = az = NaN; },
    olhar(dt, g, missao, caiu) {
      if (g.modo === 'inicio') return; V.tempo += dt; const d = Math.hypot(g.x - ax, g.z - az); if (d < 1.5) V.metros += d; ax = g.x; az = g.z; if (V.metros > 5) fez('andou');
      if (g.skate) fez('andou de skate'); if (g.sozinho) fez('usou “Andar até o prédio”'); if (g.modo === 'arco') fez('subiu no arco'); if (caiu) fez('caiu do arco'); if (g.modo === 'aerea') fez('abriu a vista aérea');
      if (g.x < -20 && g.modo === 'seguir') fez('entrou na Sapucaí'); if (missao.falou.size) fez('perguntou nos bares'); if (missao.latas > latas) fez(missao.latas > 1 ? `comprou ${missao.latas} cervejas` : 'comprou a cerveja'); latas = missao.latas;
      if (g.modo === 'casa') fez('viu a janela do apartamento');
    },
  };
}
