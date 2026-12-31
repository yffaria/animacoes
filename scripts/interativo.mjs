// Gera saida/monjolo-interativo.html, um arquivo só, e saida/site, em que cada música é um arquivo à parte, baixado quando toca.
import fs from 'node:fs'; import path from 'node:path'; import esbuild from 'esbuild';
const raiz = path.resolve(import.meta.dirname, '..'), modelo = fs.readFileSync(path.join(raiz, 'src/jogo.html'), 'utf8'), site = path.join(raiz, 'saida/site');
const montar = async (op) => { const { outputFiles: l } = await esbuild.build({ entryPoints: [path.join(raiz, 'src/jogo.js')], bundle: true, format: 'esm', write: false, minify: true, charset: 'utf8', outdir: site, ...op }); const js = l.find((f) => f.path.endsWith('.js')); return { html: modelo.replace('/*APP*/', () => js.text.replace(/<\/script/gi, '<\\/script')), resto: l.filter((f) => f !== js) }; };
const um = await montar({ loader: { '.m4a': 'dataurl' } }), varios = await montar({ loader: { '.m4a': 'file' }, assetNames: '[name]-[hash]' });
fs.writeFileSync(path.join(raiz, 'saida/monjolo-interativo.html'), um.html); fs.mkdirSync(site, { recursive: true });
for (const f of fs.readdirSync(site)) if (f.endsWith('.m4a')) fs.unlinkSync(path.join(site, f));
fs.writeFileSync(path.join(site, 'index.html'), varios.html); for (const f of varios.resto) fs.writeFileSync(f.path, f.contents);
console.log(`arquivo único ${(um.html.length / 1e6).toFixed(2)} MB; página do site ${(varios.html.length / 1e6).toFixed(2)} MB e ${varios.resto.length} músicas`);
