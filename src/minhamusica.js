// Guarda, só neste navegador, o arquivo de áudio que a pessoa escolheu. Nada é enviado pela internet.
const abrir = () => new Promise((ok, erro) => { const r = indexedDB.open('monjolo', 1); r.onupgradeneeded = () => r.result.createObjectStore('musica'); r.onsuccess = () => ok(r.result); r.onerror = () => erro(r.error); });
const fazer = async (modo, f) => { const b = await abrir(); try { return await new Promise((ok, erro) => { const t = b.transaction('musica', modo), r = f(t.objectStore('musica')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => erro(t.error); }); } finally { b.close(); } };
// Navegação anônima e falta de espaço podem barrar a gravação: a música toca do mesmo jeito, só não fica para a próxima visita.
export const guardar = (arquivo) => fazer('readwrite', (l) => l.put(arquivo, 'minha')).then(() => true, () => false);
export const lembrar = () => fazer('readonly', (l) => l.get('minha')).catch(() => null);
