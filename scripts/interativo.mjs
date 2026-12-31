// Gera saida/monjolo-interativo.html, um arquivo só. Com --testar, abre no Chrome e salva telas.
import fs from 'node:fs'; import path from 'node:path'; import esbuild from 'esbuild';
const raiz = path.resolve(import.meta.dirname, '..');
const { outputFiles } = await esbuild.build({ entryPoints: [path.join(raiz, 'src/jogo.js')], bundle: true, format: 'esm', write: false, minify: true, charset: 'utf8', loader: { '.m4a': 'base64' } });
const js = outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), html = fs.readFileSync(path.join(raiz, 'src/jogo.html'), 'utf8').replace('/*APP*/', () => js);
fs.writeFileSync(path.join(raiz, 'saida/monjolo-interativo.html'), html); console.log((html.length / 1e6).toFixed(2) + ' MB');
