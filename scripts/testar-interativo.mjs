// Joga a versão interativa sozinho e salva telas na pasta indicada.
import path from 'node:path'; import puppeteer from 'puppeteer-core';
const nav=await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
const pg=await nav.newPage(); await pg.setViewport({width:1440,height:810,deviceScaleFactor:2});
let n=0; pg.on('console',m=>{if(n++<8)console.log(m.text().slice(0,400))}); pg.on('pageerror',e=>console.log('ERRO',e.message));
const S=process.argv[2], foto=(x)=>pg.screenshot({path:`${S}/j-${x}.jpg`,type:'jpeg',quality:85}), dorme=(ms)=>new Promise(r=>setTimeout(r,ms)), est=()=>pg.evaluate(()=>{const j=window.jogo,g=j.g;return JSON.stringify({x:+g.x.toFixed(2),z:+g.z.toFixed(2),vel:+g.vel.toFixed(2),modo:g.modo,ch:+g.chegou.toFixed(1),p:document.getElementById('painel').textContent})});
const t0=Date.now(); await pg.goto('file://'+path.resolve(import.meta.dirname,'../saida/monjolo-interativo.html')+'#painel'); await pg.waitForFunction('window.jogo',{timeout:90000}); console.log('carga',Date.now()-t0);
await dorme(2500); await foto('0inicio'); await pg.click('[data-inicio=viaduto]'); await dorme(600);
await pg.keyboard.down('KeyW'); await dorme(6000); await foto('1anda'); console.log(await est()); await pg.keyboard.down('KeyD'); await dorme(4000); console.log('parede',await est()); await pg.keyboard.up('KeyD'); await pg.keyboard.up('KeyW');
await pg.mouse.move(700,400); await pg.mouse.down(); await pg.mouse.move(1000,330,{steps:8}); await pg.mouse.up(); await dorme(1200); await foto('2gira'); console.log('parado',await est());
await pg.click('#b-camera'); await dorme(5000); await foto('3aerea'); console.log(await est()); await pg.click('#b-camera');
await pg.evaluate(()=>jogo.comecarEm('avenida')); await pg.click('#b-sozinho'); await dorme(7000); await foto('4avenida'); console.log(await est());
for(let i=0;i<60;i++){await dorme(1000); const e=JSON.parse(await est()); if(i===32)await foto('5porta'); if(e.ch>0){console.log('chegou',i,JSON.stringify(e));break;} if(i%10===0)console.log(JSON.stringify(e));}
await dorme(1500); await foto('6entra'); await dorme(11500); await foto('7fim'); console.log(await est());
await nav.close();
