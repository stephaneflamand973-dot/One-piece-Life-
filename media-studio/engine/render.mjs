// node render.mjs <episode> <variante> [--stills t1,t2,…] [--cover]
import {createRequire} from 'module';import {spawn,execFileSync} from 'child_process';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright')}catch{pw=require(execFileSync('npm',['root','-g']).toString().trim()+'/playwright')}
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),[ep,vr='tiktok',...opt]=process.argv.slice(2),B=`${R}/build/${ep}-${vr}`,FPS=30,N=4;
const rd=f=>fs.readFileSync(f,'utf8'),b64=w=>fs.readFileSync(`${R}/engine/fonts/poppins-latin-${w}-normal.woff2`).toString('base64');
const tl=JSON.parse(rd(B+'/timeline.json')),meta=JSON.parse(rd(`${R}/episodes/${ep}/episode.json`));
const html=`<style>${[800,900].map(w=>`@font-face{font-family:Poppins;font-weight:${w};src:url(data:font/woff2;base64,${b64(w)})}`).join('')}</style><canvas id=c width=1080 height=1920></canvas><script>${rd(R+'/engine/kit.js')}\n${rd(R+'/engine/runtime.js')}\nconst META=${JSON.stringify(meta)};\n${meta.commun?rd(`${R}/episodes/${meta.commun}`):''}\n${rd(`${R}/episodes/${ep}/scenes.js`)}</script>`;
const br=await pw.chromium.launch();
async function page(){const p=await br.newPage();p.on('pageerror',e=>{console.error('ERREUR SCÈNE',e.message);process.exit(1)});await p.setContent(html);
 await p.evaluate(async tl=>{await Promise.all([800,900].map(w=>document.fonts.load(w+' 40px Poppins')));g=document.getElementById('c').getContext('2d',{willReadFrequently:true});boot({...META,...EPISODE},tl)},tl);return p}
const shot=(p,t,ui=true,q=.94)=>p.evaluate(([t,ui,q])=>{render(t,ui);return document.getElementById('c').toDataURL('image/jpeg',q).slice(23)},[t,ui,q]).then(s=>Buffer.from(s,'base64'));
if(opt[0]==='--stills'){const p=await page();let ts=opt[1]==='auto'?await p.evaluate(()=>EP.cut.map(s=>s.start+(s.end-s.start)*.72)):opt[1].split(',').map(Number);fs.rmSync(B+'/stills',{recursive:true,force:true});fs.mkdirSync(B+'/stills',{recursive:true});let i=0;for(const t of ts)fs.writeFileSync(`${B}/stills/${String(i++).padStart(2,'0')}.jpg`,await shot(p,t));console.log(ts.map(t=>t.toFixed(1)).join(' '))}
else if(opt[0]==='--cover'){const p=await page();const s=await p.evaluate(()=>{g.save();EPISODE.cover();g.restore();return document.getElementById('c').toDataURL('image/png').slice(22)});fs.writeFileSync(B+'/cover.png',Buffer.from(s,'base64'))}
else{const F=Math.round(tl.duration*FPS),t0=Date.now();await Promise.all([...Array(N)].map(async(_,k)=>{const a=Math.floor(F*k/N),b=Math.floor(F*(k+1)/N),p=await page();
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-r',FPS,'-i','-','-c:v','libx264','-preset','veryfast','-threads','1','-crf','18','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv',`${B}/p${k}.mp4`],{stdio:['pipe','inherit','inherit']});
 for(let i=a;i<b;i++){if(!ff.stdin.write(await shot(p,i/FPS)))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise((r,j)=>ff.on('close',c=>c?j(Error('ffmpeg '+c)):r()))}));
 fs.writeFileSync(B+'/list.txt',[...Array(N)].map((_,k)=>`file 'p${k}.mp4'`).join('\n'));execFileSync('ffmpeg',['-v','error','-y','-f','concat','-i',B+'/list.txt','-c','copy',B+'/video.mp4']);console.log(`${F} images en ${((Date.now()-t0)/1000).toFixed(0)}s`)}
await br.close();
