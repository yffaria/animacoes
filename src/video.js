// Música pelo player oficial do YouTube: o vídeo fica visível, como pedem as regras do serviço, e só é carregado quando a faixa é escolhida.
const CLIPE = 'dGghkjpNCQ8'; // Calvin Harris, "Feel So Close", canal CalvinHarrisVEVO
export const NOME_VIDEO = 'Calvin Harris';
export function criarVideo(caixa, { avisar, falhou }) {
  let api = null, player = null, pronto = false, quer = false, volume = 60, espera = 0, tocou = false;
  const carregar = () => (api ??= new Promise((ok, erro) => {
    const s = document.createElement('script'), t = setTimeout(() => erro(new Error('demorou')), 12000); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = erro; window.onYouTubeIframeAPIReady = () => { clearTimeout(t); ok(); }; document.head.append(s);
  }).catch((e) => { api = null; throw e; }));
  const desistir = () => { if (quer) falhou(); };
  function aplicar() {
    if (!pronto) return; clearTimeout(espera); if (!quer) return player.pauseVideo(); player.setVolume(volume); player.playVideo();
    espera = setTimeout(() => { if (quer && player.getPlayerState() !== 1 && !tocou) avisar('Toque no vídeo para começar a música.', 6); }, 5000);
  }
  // Clicar no vídeo levava o teclado junto, e o personagem parava de obedecer.
  addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (a?.tagName === 'IFRAME' && caixa.contains(a)) { a.blur(); window.focus(); } }, 250));
  return {
    // aberto: a faixa escolhida é a do vídeo; tocar: o som do passeio está ligado
    async mostrar(aberto, tocar) {
      quer = aberto && tocar; caixa.hidden = !aberto; if (!aberto || player) { aplicar(); return; } if (!tocar) return;
      try { await carregar(); } catch { return desistir(); } if (player) return aplicar();
      player = new YT.Player(caixa.querySelector('div'), { host: 'https://www.youtube-nocookie.com', videoId: CLIPE, width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, loop: 1, playlist: CLIPE },
        events: { onReady: () => { pronto = true; aplicar(); }, onStateChange: (e) => { if (e.data === 1) { tocou = true; if (!quer) player.pauseVideo(); } }, onError: desistir } });
    },
    volume(k) { const v = Math.round(60 * k); if (v !== volume) { volume = v; if (pronto) player.setVolume(v); } },
    get estado() { return pronto ? player.getPlayerState() : null; },
  };
}
