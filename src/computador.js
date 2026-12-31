// Tela do computador do quarto: lista de músicas e campo de link, com o player oficial do YouTube.
// Nada do YouTube é carregado antes de a pessoa escolher uma música, e o player deixa de existir quando ela se levanta.
const $ = (i) => document.getElementById(i);
// Para trocar a lista, basta o código que vem depois de "v=" no endereço do vídeo.
export const LISTA = [
  { id: 'dGghkjpNCQ8', nome: 'Feel So Close', quem: 'Calvin Harris' },
  { id: '2RicaUqd9Hg', nome: 'Twist and Shout', quem: 'The Beatles' },
  { id: 'c56t7upa8Bk', nome: 'Time', quem: 'Hans Zimmer' },
];
const CHAVE = 'monjolo-links', MAX = 6;
// Aceita os formatos de endereço do YouTube e devolve o código do vídeo, ou null.
export function codigoDoLink(texto) {
  const t = texto.trim(); let u; try { u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); } catch { return null; }
  const casa = u.hostname.toLowerCase().replace(/^(www|m|music)\./, ''), partes = u.pathname.split('/').filter(Boolean); let id = null;
  if (casa === 'youtu.be') id = partes[0]; else if (casa === 'youtube.com' || casa === 'youtube-nocookie.com') id = u.searchParams.get('v') || (/^(shorts|embed|live|v)$/.test(partes[0]) ? partes[1] : null);
  return /^[\w-]{11}$/.test(id || '') ? id : null;
}
let api = null; // o código do player vem do YouTube uma vez só
const carregar = () => (api ??= new Promise((ok, erro) => {
  if (window.YT?.Player) return ok(window.YT); const s = document.createElement('script'), fim = setTimeout(() => erro(new Error('tempo')), 15000);
  window.onYouTubeIframeAPIReady = () => { clearTimeout(fim); ok(window.YT); }; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { clearTimeout(fim); s.remove(); erro(new Error('rede')); }; document.head.append(s);
}).catch((e) => { api = null; throw e; }));

export function criarComputador({ aoTocar, aoParar, aoSair, contar }) {
  let player = null, atual = null, pedido = 0, minhas = []; try { minhas = JSON.parse(localStorage.getItem(CHAVE) || '[]').filter((m) => /^[\w-]{11}$/.test(m?.id)).map((m) => ({ id: m.id, nome: String(m.nome || 'Link colado'), quem: 'link seu', meu: true })); } catch { /* sem armazenamento: a lista vale só nesta visita */ }
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(minhas.map(({ id, nome }) => ({ id, nome })))); } catch { /* idem */ } };
  const dizer = (t, id) => { $('pc-recado').textContent = t; if (id) { const a = document.createElement('a'); a.href = `https://www.youtube.com/watch?v=${id}`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Abrir no YouTube'; $('pc-recado').append(' ', a); } };
  const listar = () => $('pc-lista').replaceChildren(...[...LISTA, ...minhas].map((m) => { const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), q = document.createElement('span'); n.textContent = m.nome; q.textContent = m.quem; b.append(n, q); b.dataset.id = m.id; if (m === atual) b.setAttribute('aria-current', 'true'); b.onclick = () => tocar(m); li.append(b); return li; }));
  const desligar = () => { pedido++; try { player?.destroy(); } catch { /* o player nem chegou a abrir */ } player = atual = null; $('pc-video').replaceChildren(); $('pc-vazio').hidden = false; };
  async function tocar(m) {
    desligar(); const p = pedido; atual = m; listar(); $('pc-lista').querySelector('[aria-current]')?.focus({ focusVisible: false }); $('pc-vazio').hidden = true; dizer('Abrindo o YouTube…');
    let YT; try { YT = await carregar(); } catch { if (p === pedido) { desligar(); listar(); dizer('Não consegui abrir o YouTube. Confira a internet ou o bloqueador de anúncios e tente de novo.', m.id); } return; }
    if (p !== pedido) return; const lugar = document.createElement('div'); $('pc-video').append(lugar); let tocou = false;
    const novo = new YT.Player(lugar, {
      host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%', videoId: m.id, playerVars: { autoplay: 1, playsinline: 1, rel: 0, hl: 'pt-BR' },
      events: {
        onReady: () => { if (p === pedido && !tocou) dizer('Se a música não começar sozinha, aperte o play no vídeo.'); },
        onStateChange: ({ data }) => {
          if (p !== pedido) return; if (data !== 1) { if (data === 0 || data === 2) aoParar(); return; } aoTocar(); dizer(''); if (tocou) return; tocou = true; contar(m.meu ? 'tocou um link próprio no computador' : `tocou no computador: ${m.nome}`);
          if (m.meu) { const t = novo.getVideoData?.().title; if (t && t !== m.nome) { m.nome = t; salvar(); listar(); } }
        },
        onError: ({ data }) => { if (p !== pedido) return; aoParar(); dizer(data === 101 || data === 150 ? 'Quem publicou este vídeo não deixa tocar fora do YouTube. Escolha outra.' : data === 100 ? 'Este vídeo não existe mais ou é particular.' : data === 153 ? 'O YouTube só toca aqui quando a página é aberta pelo site.' : 'O YouTube não conseguiu tocar este vídeo.', m.id); },
      },
    }); player = novo;
  }
  $('pc-form').onsubmit = (e) => {
    e.preventDefault(); const id = codigoDoLink($('pc-link').value); if (!id) { dizer('Não reconheci esse link. Copie o endereço de um vídeo do YouTube e cole aqui.'); return; }
    $('pc-link').value = ''; let m = [...LISTA, ...minhas].find((x) => x.id === id); if (!m) { m = { id, nome: 'Link colado', quem: 'link seu', meu: true }; minhas = [m, ...minhas].slice(0, MAX); salvar(); } tocar(m);
  };
  $('pc-sair').onclick = () => aoSair();
  return {
    abrir() { listar(); dizer(''); $('pc').hidden = false; $('pc-lista').querySelector('button').focus({ focusVisible: false }); },
    fechar() { if (document.activeElement && $('pc').contains(document.activeElement)) document.activeElement.blur(); desligar(); aoParar(); $('pc').hidden = true; },
    get aberto() { return !$('pc').hidden; },
  };
}
