// Moteur : caméra, bandeau, compteur, sous-titres mot à mot, transitions.
const SCENES={};let EP,TL,L={};
function boot(ep,tl){EP=ep;TL=tl;L={};tl.lines.forEach(l=>L[l.id]=l);
 EP.cut=EP.scenes.map(s=>({...s,start:startOf(s.at)}));
 EP.cut.forEach((s,i)=>s.end=i+1<EP.cut.length?EP.cut[i+1].start:tl.duration)}
// Repères : '0', 'ligne', 'ligne:3' (4e mot), 'ligne:end'
const startOf=a=>{if(a==='0')return 0;const[id,i]=a.split(':');if(!L[id])throw Error('ligne inconnue '+a);if(i==='end')return L[id].end;const w=L[id].words[+(i||0)];if(!w)throw Error('mot inconnu '+a);return w.t-.04};
const word=(id,i=0)=>L[id].words[i].t,since=(T,id,i=0)=>T-word(id,i),talking=(T,id)=>T>L[id].start&&T<L[id].end-.08;
const val=(T,v)=>{let r=v[0][1];for(const[k,x]of v){if(k==='0'||T>=word(...k.split(':').map((q,i)=>i?+q:q)))r=x}return r};
const PAL={r:C.coral,g:C.mint,y:C.amber};
function rich(parts,y,size){font(size);const p=parts.map(s=>{const m=s.match(/^(.*)\*([rgy])$/);return m?[m[1],PAL[m[2]]]:[s,'#fff']}),w=p.reduce((a,q)=>a+g.measureText(q[0]).width,0);let k=Math.min(1,940/w);at(540,y,k,0,()=>{let x=-w/2;for(const q of p){txt(q[0],x,0,size,q[1],{align:'left',sw:15});font(size);x+=g.measureText(q[0]).width}})}
function hud(T){if(EP.partie)pill(EP.partie,540,306,32,C.violet);EP.header.forEach((h,i)=>rich(h,150+i*66,56));
 const[a,b]=val(T,EP.hud);txt(a,56,292,40,'#fff',{align:'left',sw:10,w:800});txt(b,56,334,27,'#d7d3f0',{align:'left',sw:8,w:800});
 if(EP.counter){const c=EP.counter,v=typeof c.fn==='function'?c.fn(T):val(T,c.values),ch=EP._c;let p=1;const ts=c.values?.map(q=>q[0]==='0'?0:word(...q[0].split(':').map((z,i)=>i?+z:z))).filter(z=>z<=T);if(ts?.length){const d=T-ts[ts.length-1];p=1+.55*(1-eo(d/.3))*(ts.length>1)}
  at(1024,292,p,0,()=>txt(String(v),0,0,50,c.color||C.amber,{align:'right',sw:11}));txt(c.label,1024,334,27,'#d7d3f0',{align:'right',sw:8,w:800})}}
function chunks(){if(TL._ch)return TL._ch;const o=[];for(const l of TL.lines){let c=[],n=0;l.words.forEach((w,i)=>{c.push({...w,end:l.words[i+1]?.t??l.end});n+=w.w.length+1;if(c.length>=3||n>14||/[.?!:,]$/.test(w.w)||i===l.words.length-1){o.push({w:c,a:c[0].t,b:c[c.length-1].end,v:l.voice});c=[];n=0}})}return TL._ch=o}
function captions(T,y=1385){const ch=chunks(),i=ch.findIndex((c,k)=>T>=c.a-.03&&T<Math.min(c.b+.22,ch[k+1]?ch[k+1].a-.03:1e9));if(i<0)return;const c=ch[i],size=78;font(size);
 const ws=c.w.map(w=>w.w.toUpperCase().replace(/[.,:]+$/,'')),sp=32,wd=ws.map(s=>g.measureText(s).width),tot=wd.reduce((a,b)=>a+b,0)+sp*(ws.length-1),k=Math.min(1,900/tot);
 at(540,y,k*lerp(.82,1,back((T-c.a)/.14)),0,()=>{let x=-tot/2;ws.forEach((s,j)=>{const on=T>=c.w[j].t-.03&&(j===ws.length-1||T<c.w[j+1].t-.03);at(x+wd[j]/2,0,on?1.07:1,0,()=>txt(s,0,0,size,on?C.amber:'#fff',{sw:20}));x+=wd[j]+sp})})}
function render(T,ui=true){const s=EP.cut.findLast(q=>T>=q.start)||EP.cut[0],t=T-s.start,d=s.end-s.start;g.save();g.clearRect(0,0,W,H);
 const z=s.zoom||[1,1.06],k=lerp(z[0],z[1],eio(t/d))+.05*(1-eo(t/.22)),sh=s.shake?s.shake*Math.max(0,1-t/(s.shakeFor||.4)):0;
 g.translate(540+(s.pan?lerp(s.pan[0],s.pan[1],eio(t/d)):0)+wob(T,13,sh),960+wob(T,17,sh,1));g.rotate((s.tilt||0)*(1-eo(t/.5)));g.scale(k,k);g.translate(-540,-960);
 SCENES[s.name](t,T,d);g.restore();
 const v=g.createRadialGradient(540,900,500,540,960,1250);v.addColorStop(0,'rgba(8,4,24,0)');v.addColorStop(1,'rgba(8,4,24,.72)');g.fillStyle=v;g.fillRect(0,0,W,H);
 if(t<.09&&s.start>0&&s.flash!==0){g.globalAlpha=.28*(1-t/.09);g.fillStyle=s.flash||'#fff';g.fillRect(0,0,W,H);g.globalAlpha=1}
 if(ui){g.fillStyle=lg(0,420,'rgba(8,4,24,.75)','rgba(8,4,24,0)');g.fillRect(0,0,W,420);hud(T);captions(T,s.cap||1385);
  const f=since(T,'cta',EP.followWord??5);if(f>0)pill(TL.variant==='youtube'?'SUBSCRIBE':'FOLLOW',540,1560,60,C.red,f/.3)}}
