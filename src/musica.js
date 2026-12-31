// Toca as músicas já gravadas em src/musicas. Um laço só por vez: tocar nota a nota ao vivo pesava no computador.
import virada from './musicas/virada.m4a'; import alegria from './musicas/alegria.m4a'; import epica from './musicas/epica.m4a'; import arcade from './musicas/arcade.m4a'; import samba from './musicas/samba.m4a'; import bossa from './musicas/bossa.m4a'; import festa from './musicas/festa.m4a';
import LACOS from './musicas/lacos.json';
const ARQ = { virada, alegria, epica, arcade, samba, bossa, festa };
export const FAIXAS = LACOS; // [{ nome, arquivo, de, ate }]: "de" e "ate" marcam, em segundos, o trecho que se repete
export function criarMusica(c, saida) {
  const geral = c.createGain(); geral.connect(saida); let pedido = 0, som = null, ambiente = null;
  return {
    async escolher(k) {
      const p = ++pedido; if (som) { const { s, a, el } = som; a.gain.setTargetAtTime(0, c.currentTime, 0.12); if (el) setTimeout(() => { el.pause(); s.disconnect(); }, 800); else s.stop(c.currentTime + 1); som = null; } if (k < 0) return true;
      if (k instanceof Blob) { // arquivo da pessoa: toca enquanto lê, sem abrir a música inteira na memória
        const url = URL.createObjectURL(k), el = new Audio(url), s = c.createMediaElementSource(el), a = c.createGain(); el.loop = true; a.gain.value = 0.75; s.connect(a).connect(geral); som = { s, a, el };
        try { await el.play(); return true; } catch (e) { return p !== pedido || e.name === 'AbortError'; }
      }
      const F = FAIXAS[k], b = await fetch(ARQ[F.arquivo]).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((x) => c.decodeAudioData(x)).catch(() => null); if (!b || p !== pedido) return; // sem rede, ou trocaram de música durante a leitura
      const s = c.createBufferSource(), a = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = F.de; s.loopEnd = F.ate; a.gain.value = 0.75; s.connect(a).connect(geral); s.start(c.currentTime + 0.08, F.de); som = { s, a };
    },
    volume(k) { if (k !== ambiente) { ambiente = k; geral.gain.setTargetAtTime(k, c.currentTime, 0.5); } },
  };
}
