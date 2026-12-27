// Boîte à dessin Youdunit : tout est dessiné par le code, aucune image externe.
const W=1080,H=1920,INK='#17132b';
let g;                                   // contexte 2D courant
const C={night:'#141031',plum:'#3a2470',violet:'#6b46c9',coral:'#ff5d5d',amber:'#ffc53d',mint:'#3fe0a5',sky:'#58b7ff',cream:'#fff4dc',teal:'#12474f',red:'#e8324a',steel:'#5b6b86'};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,seg=(t,a,b)=>clamp((t-a)/(b-a));
const eo=t=>1-Math.pow(1-clamp(t),3),eio=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2},back=t=>{t=clamp(t);const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const wob=(t,f=1,a=1,p=0)=>Math.sin(t*f*Math.PI*2+p)*a;
const at=(x,y,s,r,f)=>{g.save();g.translate(x,y);if(r)g.rotate(r);if(Array.isArray(s))g.scale(...s);else g.scale(s,s);f();g.restore()};
const alpha=(a,f)=>{g.save();g.globalAlpha*=clamp(a);f();g.restore()};
const paint=(fill,lw,ink=INK)=>{if(fill){g.fillStyle=fill;g.fill()}if(lw){g.lineWidth=lw;g.strokeStyle=ink;g.lineJoin=g.lineCap='round';g.stroke()}};
const rr=(x,y,w,h,r,fill,lw=0,ink)=>{g.beginPath();g.roundRect(x,y,w,h,r);paint(fill,lw,ink)};
const circ=(x,y,r,fill,lw=0,ink)=>{g.beginPath();g.arc(x,y,r,0,7);paint(fill,lw,ink)};
const ell=(x,y,rx,ry,fill,lw=0,ink,rot=0)=>{g.beginPath();g.ellipse(x,y,rx,ry,rot,0,7);paint(fill,lw,ink)};
const poly=(p,fill,lw=0,ink)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();paint(fill,lw,ink)};
const path=(d,fill,lw=0,ink)=>{const q=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(q)}if(lw){g.lineWidth=lw;g.strokeStyle=ink||INK;g.lineJoin=g.lineCap='round';g.stroke(q)}};
const ln=(p,color=INK,lw=8)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineWidth=lw;g.strokeStyle=color;g.lineCap=g.lineJoin='round';g.stroke()};
const lg=(y0,y1,...c)=>{const k=g.createLinearGradient(0,y0,0,y1);c.forEach((v,i)=>k.addColorStop(i/(c.length-1),v));return k};
const bg=(...c)=>{g.fillStyle=lg(0,H,...c);g.fillRect(-300,-300,W+600,H+600)};
const glow=(x,y,r,color,a=.6)=>{g.save();g.globalCompositeOperation='screen';g.globalAlpha*=clamp(a);const k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,color);k.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=k;g.fillRect(x-r,y-r,2*r,2*r);g.restore()};
const shade=(color,a)=>alpha(a,()=>{g.fillStyle=color;g.fillRect(-300,-300,W+600,H+600)});
const font=(s,w=900)=>{g.font=`${w} ${s}px Poppins`};
const txt=(s,x,y,size,fill='#fff',o={})=>{font(size,o.w||900);g.textAlign=o.align||'center';g.textBaseline='middle';if(o.max){const m=g.measureText(s).width;if(m>o.max)font(size*o.max/m,o.w||900)}if(o.sw){g.lineWidth=o.sw;g.strokeStyle=o.ink||INK;g.lineJoin='round';g.strokeText(s,x,y)}g.fillStyle=fill;g.fillText(s,x,y)};
const limb=(p,w,color,ink=INK)=>{const d=()=>{g.beginPath();g.moveTo(...p[0]);if(p.length===3)g.quadraticCurveTo(...p[1],...p[2]);else g.lineTo(...p[1]);g.lineCap='round';g.stroke()};g.lineWidth=w+18;g.strokeStyle=ink;d();g.lineWidth=w;g.strokeStyle=color;d()};
const hand=(x,y,r,skin,rot=0)=>at(x,y,r/50,rot,()=>{ell(-38,-20,17,30,skin,9,INK,-.7);circ(0,0,50,skin,9);ln([[-8,-34],[-6,-8]],INK,6);ln([[16,-32],[14,-6]],INK,6)});
const stars=(t,n=70,y1=1100,a=.9)=>{for(let i=0;i<n;i++)alpha(a*(.35+.65*Math.abs(wob(t,.2+rnd(i)*.4,1,i))),()=>circ(rnd(i)*W,rnd(i+99)*y1,1.5+rnd(i+7)*3.5,'#fff'))};
const moon=(x,y,r)=>{glow(x,y,r*3,'#8d8be0',.5);circ(x,y,r,'#f3ecc8',9);circ(x-r*.3,y-r*.2,r*.2,'#dcd3a4');circ(x+r*.35,y+r*.3,r*.14,'#dcd3a4')};
const city=(t,y,seed=0,color='#1c1745',win='#ffc53d')=>{rr(-300,y-150,1700,1400,0,color);for(let i=0;i<11;i++){const w=80+rnd(i+seed)*90,h=200+rnd(i*3+seed)*430,x=i*112-60;rr(x,y-h,w,h+900,8,color);for(let a=0;a<h/62-1;a++)for(let b=0;b<w/42-1;b++)if(rnd(i*31+a*7+b+seed)>.62)alpha(.75,()=>rr(x+18+b*42,y-h+26+a*62,20,30,4,win))}};
const confine=(f,clip)=>{g.save();g.clip(clip);f();g.restore()};

// Personnage : tête centrée en (0,0), ~340 px de large ; corps vers le bas.
function person(o){
 const t=o.t||0,k=o.look||[0,0],skin=o.skin||'#d9955f',dark=o.shade||'rgba(40,10,60,.22)',top=o.top||C.violet,br=wob(t,.32,5,o.seed||0);
 const bl=(t+(o.seed||0)*1.7)%3.4,lid=o.closed?1:Math.max(o.lid||0,bl<.13&&!o.stare?1:0);
 at(o.x,o.y+br,(o.s||1)*(o.flip?1:1),o.rot||0,()=>{
  if(o.back)o.back();
  // buste
  const b='M-105 190 C-250 215 -300 300 -318 480 L-350 1300 L350 1300 L318 480 C300 300 250 215 105 190 Z';
  path(b,top,14);
  g.save();g.clip(new Path2D(b));alpha(1,()=>path('M60 180 C250 215 330 300 350 480 L380 1300 L190 1300 L200 500 Z',dark));if(o.outfit)o.outfit();g.restore();path(b,null,14);
  ln([[-205,470],[-222,1300]],INK,9);ln([[205,470],[222,1300]],INK,9);
  // cou
  path('M-62 120 L-66 215 Q0 275 66 215 L62 120 Z',skin,12);path('M-58 150 Q0 215 58 150 L62 185 Q0 235 -62 185Z',dark);
  if(o.collar)o.collar();
  if(o.hairBack)o.hairBack();
  // oreilles + tête
  ell(-172,8,32,44,skin,12);ell(172,8,32,44,skin,12);
  const hd='M-168 -40 C-176 -190 -90 -232 0 -232 C90 -232 176 -190 168 -40 C166 90 98 178 0 178 C-98 178 -166 90 -168 -40 Z';
  path(hd,skin,14);
  g.save();g.clip(new Path2D(hd));path('M70 -260 C200 -120 190 90 40 200 L260 220 L260 -260 Z',dark);alpha(.35,()=>{ell(-104,72,40,24,'#ff6b6b');ell(104,72,40,24,'#ff6b6b')});if(o.face)o.face();g.restore();
  // yeux
  const ex=k[0]*20,ey=k[1]*18,R=o.wide?1.16:1;
  for(const d of[-1,1]){const x=d*70;g.save();g.beginPath();g.ellipse(x,0,45*R,53*R,0,0,7);g.fillStyle='#fff';g.fill();g.clip();
   if(o.void)circ(x,0,70,'#000');else{circ(x+ex,ey+4,(o.pupil||22),INK);circ(x+ex-8,ey-5,7,'#fff')}
   if(o.void)circ(x,0,7,'#ff4d4d');
   if(lid)rr(x-70,-80,140,80+(lid*2-1)*58*R+ (lid>=1?20:0),0,o.lidc||skin,8);g.restore();ell(x,0,45*R,53*R,null,11);if(lid>=1)ln([[x-40,14],[x,26],[x+40,14]],INK,10)}
  // sourcils
  const bc=o.browc||INK,B={flat:[0,0],angry:[-18,20],worry:[16,-16],up:[-26,-26],sad:[20,-10]}[o.brow||'flat'];
  for(const d of[-1,1])ln([[d*114,-80-(-B[0])],[d*70,-94+(B[0]+B[1])/2],[d*30,-80+B[1]]],bc,17);
  path('M-8 34 Q18 62 -10 66',null,9);
  // bouche
  const talk=o.talk?Math.abs(Math.sin(t*17))*.7+Math.abs(Math.sin(t*7.3))*.3:0,m=talk>.25?'talk':(o.mouth||'flat');
  const M={flat:()=>ln([[-34,112],[34,112]],INK,11),smile:()=>path('M-48 98 Q0 146 48 98',null,11),sad:()=>path('M-40 124 Q0 92 40 124',null,11),smirk:()=>path('M-34 112 Q14 122 46 94',null,11),
   grin:()=>{path('M-92 84 Q0 128 92 84 Q70 168 0 168 Q-70 168 -92 84Z','#fff',10);for(let i=-3;i<4;i++)ln([[i*23,104],[i*21,156]],INK,5)},
   o:()=>{ell(0,118,24,31,'#4a1230',10);ell(0,136,13,10,'#ff6b7d')},talk:()=>{ell(0,112,32,8+24*talk,'#4a1230',10);ell(0,116+14*talk,17,7*talk,'#ff6b7d')}};M[m]();
  if(o.hair)o.hair();if(o.front)o.front();
 });
 if(o.arm)for(const a of[].concat(o.arm)){limb(a.p,a.w||74,a.color||top);hand(a.p[a.p.length-1][0],a.p[a.p.length-1][1],a.r||50,skin,a.rot||0);if(a.hold)a.hold()}
}
const hair={
 short:c=>()=>{path('M-176 -40 C-200 -190 -110 -276 10 -270 C130 -268 200 -180 176 -36 C160 -80 150 -110 128 -138 C70 -120 -40 -118 -96 -160 C-130 -130 -160 -90 -176 -40Z',c,13);path('M-60 -236 Q0 -252 70 -230',null,7,'rgba(255,255,255,.25)')},
 curly:c=>()=>{const p=[[-170,-70,58],[-150,-150,66],[-90,-215,70],[0,-240,74],[90,-215,70],[150,-150,66],[170,-70,58],[-50,-170,52],[50,-170,52]];p.forEach(q=>circ(q[0],q[1],q[2],c,13));p.forEach(q=>circ(q[0],q[1],q[2]-5,c));p.slice(1,6).forEach(q=>path(`M${q[0]-22} ${q[1]-18} q20 -22 40 0`,null,7,'rgba(255,255,255,.18)'))},
 bald:c=>()=>{for(const d of[-1,1])path(`M${d*160} -110 C${d*220} -90 ${d*214} 20 ${d*180} 46 C${d*176} 0 ${d*168} -50 ${d*150} -90Z`,c,12)},
 bob:c=>()=>{path('M-182 60 C-210 -190 -110 -282 0 -280 C110 -282 210 -190 182 60 C176 -20 160 -90 120 -140 C40 -90 -70 -90 -128 -132 C-160 -90 -176 -20 -182 60Z',c,13);path('M-80 -232 Q0 -262 90 -226',null,8,'rgba(255,255,255,.25)')},
};
const bobBack=c=>()=>path('M-190 -60 C-240 120 -220 220 -150 236 L150 236 C220 220 240 120 190 -60Z',c,13);

// Accessoires
function phone(x,y,s,rot,screen,skin='#d9955f',thumb=0){at(x,y,s,rot,()=>{path('M-330 760 C-360 520 -330 380 -270 330 L-200 800Z',skin,14);path('M330 760 C360 520 330 380 270 330 L200 800Z',skin,14);rr(-285,-560,570,1120,70,'#221d3d',14);confine(screen,(()=>{const p=new Path2D();p.roundRect(-258,-532,516,1064,48);return p})());rr(-70,-515,140,30,15,'#0b0918');limb([[330,520],[300,420],[215,300+thumb]],62,skin);limb([[-330,520],[-310,440],[-262,330]],62,skin)})}
function bubble(s,x,y,w,me,p=1,size=44){const lines=[];font(size,800);let c='';for(const q of s.split(' ')){if(g.measureText(c+q).width>w-60&&c){lines.push(c.trim());c=''}c+=q+' '}lines.push(c.trim());const h=lines.length*size*1.25+44,mw=Math.max(...lines.map(l=>g.measureText(l).width))+60;
 at(me?x+w:x,y+h,back(p),0,()=>{const X=me?-mw:0;rr(X,-h,mw,h,34,me?C.sky:'#fff',7);lines.forEach((l,i)=>txt(l,X+mw/2,-h+22+size*.62+i*size*1.25,size,me?'#fff':INK,{w:800}))});return h}
function door(x,y,w,h,color='#8a4b32',light=0){rr(x-34,y-34,w+68,h+60,14,'#4a2a3e',14);if(light)glow(x+w/2,y+h,w*1.1,'#ffd27a',light);rr(x,y,w,h,8,color,12);for(const[a,b]of[[.12,.07],[.56,.07],[.12,.56],[.56,.56]])rr(x+w*a,y+h*b,w*.32,h*.37,10,'rgba(20,8,40,.25)',8);circ(x+w*.5,y+h*.3,20,'#e9c46a',8);circ(x+w*.5,y+h*.3,8,INK);circ(x+w*.88,y+h*.53,30,'#e9c46a',10)}
function monitor(x,y,w,h,f,frame='#2a2547'){rr(x-26,y-26,w+52,h+52,34,frame,14);g.save();const p=new Path2D();p.roundRect(x,y,w,h,16);g.clip(p);f();alpha(.05,()=>{for(let i=0;i<h;i+=12)rr(x,y+i,w,5,0,'#000')});alpha(.08,()=>poly([[x,y],[x+w*.45,y],[x+w*.2,y+h],[x,y+h]],'#fff'));g.restore();g.lineWidth=8;g.strokeStyle=INK;g.stroke(p)}
function pill(s,x,y,size,fill=C.red,p=1,color='#fff'){font(size);const w=g.measureText(s).width+size*1.5;at(x,y,back(p),0,()=>{rr(-w/2,-size*.95,w,size*1.9,size*.6,fill,10);txt(s,0,size*.06,size,color)})}
function rays(x,y,color,a,t){alpha(a,()=>{for(let i=0;i<14;i++){const q=i/14*Math.PI*2+t*.12;poly([[x,y],[x+Math.cos(q)*1700,y+Math.sin(q)*1700],[x+Math.cos(q+.2)*1700,y+Math.sin(q+.2)*1700]],color)}})}
function burst(t,color='#fff'){if(t<0||t>.35)return;alpha(1-t/.35,()=>{for(let i=0;i<12;i++){const q=i/12*Math.PI*2+.2,a=600+t*700;poly([[540+Math.cos(q)*a,960+Math.sin(q)*a*1.5],[540+Math.cos(q-.025)*1500,960+Math.sin(q-.025)*2000],[540+Math.cos(q+.025)*1500,960+Math.sin(q+.025)*2000]],color)}})}
