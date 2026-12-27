// node brand.mjs : logo (1080x1080) et bannière YouTube (2560x1440, zone sûre 1546x423)
import {createRequire} from 'module';import {execFileSync} from 'child_process';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright')}catch{pw=require(execFileSync('npm',['root','-g']).toString().trim()+'/playwright')}
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),f=fs.readFileSync(R+'/engine/fonts/poppins-latin-900-normal.woff2').toString('base64');
const b=await pw.chromium.launch(),p=await b.newPage();await p.setContent(`<style>@font-face{font-family:Poppins;font-weight:900;src:url(data:font/woff2;base64,${f})}</style><canvas id=c></canvas><script>${fs.readFileSync(R+'/engine/kit.js','utf8')}
const eyes=(x,y,s)=>at(x,y,s,0,()=>{for(const d of[-1,1]){ell(d*150,0,125,150,'#fff',26);circ(d*150+42,-14,62,INK);circ(d*150+20,-42,20,'#fff')}ln([[-270,-190],[-60,-150]],C.amber,46);ln([[60,-215],[270,-260]],C.amber,46);ln([[-270,-190],[-60,-150]],C.amber,30)});
function logo(){g.fillStyle=C.plum;g.fillRect(0,0,1080,1080);rays(540,500,'rgba(255,255,255,.07)',1,.2);glow(540,480,620,'#8f6bff',.6);eyes(540,430,1.12);txt('YOU',540,800,300,C.amber,{sw:54})}
function banner(){g.fillStyle=lg(0,1440,'#141031','#3a2470','#141031');g.fillRect(0,0,2560,1440);rays(1280,720,'rgba(255,255,255,.045)',1,.2);for(const x of[0,1080,2160])at(x,0,1,0,()=>stars(1+x,70,1440,.7));glow(1280,720,900,'#8f6bff',.45);eyes(790,730,.52);txt('YOUDUNIT',1010,680,190,'#fff',{sw:36,align:'left'});txt('Every story happens to you.',1014,815,62,C.amber,{sw:14,align:'left'})}
</script>`);
fs.mkdirSync(R+'/brand',{recursive:true});
for(const[n,w,h]of[['logo',1080,1080],['banner',2560,1440]]){const s=await p.evaluate(async([n,w,h])=>{await document.fonts.load('900 40px Poppins');const c=document.getElementById('c');c.width=w;c.height=h;g=c.getContext('2d');(n==='logo'?logo:banner)();return c.toDataURL('image/png').slice(22)},[n,w,h]);fs.writeFileSync(`${R}/brand/${n}.png`,Buffer.from(s,'base64'))}
await b.close();
