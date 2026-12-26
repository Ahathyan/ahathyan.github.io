import * as THREE from 'three';
import '@fontsource-variable/archivo/standard.css';
import './style.css';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createFx } from './fx.js';
import { LAND } from './land.js';
import { story } from './story.js';
import { systems } from './systems.js';

const $=s=>document.querySelector(s), still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t);
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

$('#copy').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText('ahathiahathyan@gmail.com');b.textContent='Copied'}catch{b.textContent='Select the address above'}setTimeout(()=>b.textContent='Copy email',2000)};

story();
systems();

/* phone menu */
const menu=open=>{$('#bar').classList.toggle('open',open);$('#burger').setAttribute('aria-expanded',open);$('#burger').textContent=open?'Close':'Menu'};
$('#burger').onclick=()=>menu(!$('#bar').classList.contains('open'));
addEventListener('click',e=>{if(!e.target.closest('#burger'))menu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#bar').classList.contains('open')){menu(false);$('#burger').focus()}});

/* no WebGL: drop what only works with the 3D scene, keep the text readable */
function flat(){
  for(const s of['#gl','#count','#play'])$(s).remove();
  $('#shade').style.opacity=1;say('The playable game needs 3D graphics, which this browser has turned off.');
  const bar=()=>$('#bar').classList.toggle('solid',scrollY>$('#about').offsetTop-80);
  addEventListener('scroll',bar,{passive:true});addEventListener('resize',bar);bar();
}

/* ---------- Arcade game: one over of cricket, drawn to a canvas ---------- */
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const gameC=mk(300,360), g=gameC.getContext('2d');
const game={on:false,ball:0,runs:0,t:0,wait:0,swing:0,hit:null,msg:'',best:0};
const say=t=>$('#score').textContent=t;
const PACE=[1.25,1.05,1.4,.95,1.15,.85];
function startGame(){Object.assign(game,{on:true,ball:0,runs:0,t:0,wait:.9,swing:0,hit:null,msg:'Ready'});$('#play').textContent='Swing';say('Tap Swing, or press Space.')}
function swing(){
  if(!game.on)return startGame();
  if(game.wait>0||game.hit||game.swing>0)return;
  game.swing=.3;
  const d=Math.abs(game.t-1);
  if(d<.17){const r=d<.045?6:d<.09?4:d<.13?2:1;game.runs+=r;game.hit={r,t:0,dir:game.t<1?-1:1};game.msg=r===6?'SIX':r===4?'FOUR':r+(r>1?' RUNS':' RUN');say(game.msg.toLowerCase()+'. '+game.runs+' so far.')}
}
function nextBall(msg){game.ball++;game.t=0;game.hit=null;
  if(game.ball>=6){game.on=false;game.best=Math.max(game.best,game.runs);game.msg='';$('#play').textContent='Play again';say('You scored '+game.runs+' off six balls. Best so far: '+game.best+'.')}
  else{game.wait=.8;game.msg=msg}}
function stepGame(dt){
  game.swing=Math.max(0,game.swing-dt);
  if(!game.on){game.t=(game.t+dt*.55)%1.5;return}
  if(game.wait>0){game.wait-=dt;if(game.wait<=0)game.msg='';return}
  if(game.hit){game.hit.t+=dt;if(game.hit.t>1)nextBall('');return}
  game.t+=dt/PACE[game.ball];
  if(game.t>1.3){say('Missed. '+game.runs+' so far.');nextBall('MISSED')}
}
function drawGame(){
  const sky=g.createLinearGradient(0,0,0,130);sky.addColorStop(0,'#0b3f59');sky.addColorStop(1,'#f0805a');
  g.fillStyle=sky;g.fillRect(0,0,300,130);
  g.fillStyle='#0a2b35';g.fillRect(0,92,300,38);g.fillStyle='#ffe2b0';for(let i=0;i<46;i++)g.fillRect((i*37)%300,96+(i*13)%26,3,3);
  g.fillStyle='#2f8a4b';g.fillRect(0,128,300,232);g.fillStyle='#37994f';for(let i=0;i<4;i++)g.fillRect(0,140+i*60,300,26);
  g.fillStyle='#d9b27a';g.beginPath();g.moveTo(134,130);g.lineTo(166,130);g.lineTo(224,360);g.lineTo(76,360);g.fill();
  g.fillStyle='#fff';g.fillRect(96,306,108,4);
  g.fillStyle='#fff';g.beginPath();g.arc(150,112,6,0,7);g.fill();g.fillRect(144,118,12,18);
  g.fillStyle='#f6e7c4';for(const x of[136,149,162])g.fillRect(x,312,5,40);
  const a=game.swing>0?mix(1.5,-.7,1-game.swing/.3):-.75+Math.sin(performance.now()/300)*.05;
  g.save();g.translate(196,268);g.fillStyle='#143a8c';g.fillRect(-4,-14,26,44);g.fillStyle='#f4f4f4';g.fillRect(-2,30,9,34);g.fillRect(12,30,9,34);g.fillStyle='#143a8c';g.beginPath();g.arc(9,-26,12,0,7);g.fill();g.fillStyle='#c98a5e';g.fillRect(-4,-26,9,9);
  g.translate(0,4);g.rotate(a);g.fillStyle='#5a2d16';g.fillRect(-26,-3,26,6);g.fillStyle='#eec07c';g.fillRect(-72,-8,48,16);g.restore();
  let x=150,y,r;
  if(game.hit){const k=game.hit.t;x=140+game.hit.dir*-150*k;y=300-300*k*(game.hit.r/6*.7+.45);r=mix(11,3,clamp(k))}
  else{const k=game.on&&game.wait>0?0:game.t;y=mix(126,300,k*k*.75+k*.25);r=mix(4,11,k)}
  g.fillStyle='#00000055';g.beginPath();g.ellipse(x,Math.max(y,136)+r+3,r,r*.4,0,0,7);g.fill();
  g.fillStyle='#e0301e';g.beginPath();g.arc(x,y,r,0,7);g.fill();
  g.fillStyle='#050d1f';g.fillRect(0,0,300,34);g.fillStyle='#fff';g.font='800 20px "Archivo Variable",Arial';g.textAlign='left';g.fillText('Runs '+game.runs,12,24);g.textAlign='right';g.fillText('Ball '+Math.min(6,game.ball+(game.on?1:0))+'/6',288,24);
  g.textAlign='center';g.font='900 42px "Archivo Variable",Arial';g.fillStyle='#ffd04a';
  if(!game.on&&!still&&performance.now()%1400>500||!game.on&&still)g.fillText('PLAY',150,84);
  if(game.on&&game.msg)g.fillText(game.msg,150,84);
}
$('#play').onclick=swing;
let here=0;
addEventListener('keydown',e=>{if(e.code==='Space'&&game.on&&here===10&&e.target!==$('#play')){e.preventDefault();if(!e.repeat)swing()}});

/* ---------- 3D ---------- */
const boot=()=>{
const cv=$('#gl');let R;
try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch{flat();return}
const T=THREE;R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
const S=new T.Scene(),cam=new T.PerspectiveCamera(42,1,.1,700);S.fog=new T.FogExp2(0x081a3a,.0085);
const col=c=>new T.Color(c).convertSRGBToLinear();
/* soft studio reflections, only on surfaces smooth enough to show them */
const pmrem=new T.PMREMGenerator(R),env=pmrem.fromScene(new RoomEnvironment(),.04).texture;pmrem.dispose();
const shine=(rough,metal)=>rough>.6?{}:{envMap:env,envMapIntensity:metal>.5?.4:.2};
const mat=(c,rough=.7,metal=0,o={})=>new T.MeshStandardMaterial({color:col(c),roughness:rough,metalness:metal,...shine(rough,metal),...o});
const lacquer=(c,rough=.4)=>new T.MeshPhysicalMaterial({color:col(c),roughness:rough,envMap:env,envMapIntensity:.4,clearcoat:.8,clearcoatRoughness:.12});
const glow=(c,k=1)=>new T.MeshBasicMaterial({color:col(c).multiplyScalar(k)});
const tex=c=>{const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};
const add=(geo,m,x=0,y=0,z=0,p=S,sh=1)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);if(sh)o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d);
const rbox=(w,h,d,r=.04)=>new RoundedBoxGeometry(w,h,d,r<.015?1:r<.03?2:4,r);
const cyl=(a,b,h,n=56)=>new T.CylinderGeometry(a,b,h,n);

/* sky and city */
{const c=mk(8,512),x=c.getContext('2d'),q=x.createLinearGradient(0,0,0,512);[[0,'#02050f'],[.42,'#071a3c'],[.6,'#17396e'],[.72,'#4a4a7a'],[.76,'#0a1430'],[1,'#050b1c']].forEach(a=>q.addColorStop(...a));x.fillStyle=q;x.fillRect(0,0,8,512);S.background=tex(c)}
const cars=[];
{const wt=()=>{const c=mk(128,256),x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,128,256);for(let i=0;i<6;i++)for(let j=0;j<14;j++)if(rnd()<.42){x.fillStyle=rnd()<.72?'#ffbf6b':'#9cc7ff';x.globalAlpha=.3+rnd()*.7;x.fillRect(9+i*20,8+j*18,10,10)}return tex(c)};
 const L=[[],[],[],[]];for(let i=-10;i<=10;i++)for(let j=-10;j<=8;j++){if(Math.abs(i)<=1&&j>=-1&&j<=4)continue;const x=i*16,z=j*16-8,f=z>0,h=f?9+rnd()*15:14+rnd()*24+(rnd()<.14?24:0),w=8+rnd()*3.4,d=8+rnd()*3.4;L[rnd()*4|0].push([x+(rnd()-.5)*2,z+(rnd()-.5)*2,w,h,d]);if(rnd()<.5)L[rnd()*4|0].push([x+(rnd()-.5)*4,z+(rnd()-.5)*4,4.5,h+4+rnd()*6,4.5])}
 const roof=new T.MeshStandardMaterial({color:col('#34568f'),roughness:.95});
 L.forEach(a=>{const side=new T.MeshStandardMaterial({color:col('#2c4d88'),roughness:.9,emissive:0xffffff,emissiveMap:wt(),emissiveIntensity:1.15}),m=new T.InstancedMesh(box(1,1,1),[side,side,roof,roof,side,side],a.length),o=new T.Object3D();a.forEach(([x,z,w,h,d],i)=>{o.position.set(x,-30+h/2,z);o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;S.add(m)});
 /* streets, lit from above */
 const c=mk(256,256),x=c.getContext('2d');x.fillStyle='#0d1b3a';x.fillRect(0,0,256,256);const gl=(a,b,w,h,v)=>{const q=v?x.createLinearGradient(a,0,a+w,0):x.createLinearGradient(0,b,0,b+h);q.addColorStop(0,'#ff9a3c00');q.addColorStop(.5,'#ffa24acc');q.addColorStop(1,'#ff9a3c00');x.fillStyle=q;x.fillRect(a,b,w,h)};gl(0,-34,256,68);gl(0,222,256,68);gl(-34,0,68,256,1);gl(222,0,68,256,1);
 const g=tex(c);g.wrapS=g.wrapT=T.RepeatWrapping;g.repeat.set(26,26);const m=add(new T.PlaneGeometry(416,416),new T.MeshBasicMaterial({map:g}),0,-30,0,S,0);m.rotation.x=-Math.PI/2}
const CN=700,cp=new Float32Array(CN*3),cc2=new Float32Array(CN*3);for(let i=0;i<CN;i++){const ax=rnd()<.5,ln=(Math.floor(rnd()*22)-11)*16+8,dir=rnd()<.5?1:-1;cars.push([ax,ln+dir*.8+(ax?0:0),rnd()*340,dir*(5+rnd()*7)]);cc2.set(dir>0?[1,.93,.75]:[1,.22,.12],i*3)}
const cg=new T.BufferGeometry();cg.setAttribute('position',new T.BufferAttribute(cp,3));cg.setAttribute('color',new T.BufferAttribute(cc2,3));const carP=new T.Points(cg,new T.PointsMaterial({size:1,vertexColors:true,transparent:true,opacity:.95,fog:false}));carP.frustumCulled=false;S.add(carP);
function cityTick(t){if(cam.position.z<8)return;cars.forEach(([ax,l,s,v],i)=>{const u=((s+(still?0:t)*v)%340+340)%340-170;cp[i*3]=ax?u:l;cp[i*3+1]=-29.6;cp[i*3+2]=ax?l-8+0:u});cg.attributes.position.needsUpdate=true}
const wall=mat('#1c4687',.92),W={w:5.4,h:3.5,y:2.75,z:4.3};
/* our building: facade with one open window */
{const f=mat('#25518f',.95),L=-15,Rr=15,B=-30,Tp=21,x0=-W.w/2,x1=W.w/2,y0=W.y-W.h/2,y1=W.y+W.h/2;
 const pl=(a,b,c,d)=>add(box(b-a,d-c,.3),f,(a+b)/2,(c+d)/2,W.z,S,0);
 pl(L,x0,B,Tp);pl(x1,Rr,B,Tp);pl(x0,x1,B,y0);pl(x0,x1,y1,Tp);
 add(box(30,.7,2),mat('#e9dcc3',.9),0,Tp,W.z-.6,S,0);add(box(30,51,14),mat('#0c2146',.95),0,-4.5,-12.2,S,0);
 const o=new T.Object3D(),spots=[];for(let i=-2;i<=2;i++)for(let j=-5;j<=2;j++)if(i||j)spots.push([i*6,W.y+j*6]);
 const fr=new T.InstancedMesh(box(3.1,3.1,.2),mat('#e9dcc3',.9),spots.length),gl=new T.InstancedMesh(box(2.7,2.7,.1),new T.MeshBasicMaterial(),spots.length),sl=new T.InstancedMesh(box(4.4,.22,1.5),mat('#c4553c',.9),spots.length);
 spots.forEach(([x,y],i)=>{o.position.set(x,y,W.z+.18);o.updateMatrix();fr.setMatrixAt(i,o.matrix);o.position.z+=.09;o.updateMatrix();gl.setMatrixAt(i,o.matrix);gl.setColorAt(i,col(rnd()<.3?['#d98a45','#e6a860','#3f9a98'][i%3]:'#05191c').multiplyScalar(.8));o.position.set(x,y+2.1,W.z+.8);o.updateMatrix();sl.setMatrixAt(i,o.matrix)});S.add(fr,gl,sl);
 const e=mat('#f3e6cc',.8);add(box(W.w+.6,.28,.8),e,0,y0-.1,W.z+.15,S,0);add(box(W.w+.6,.28,.6),e,0,y1+.14,W.z+.1,S,0);for(const s of[-1,1])add(box(.28,W.h+.3,.6),e,s*(W.w/2+.14),W.y,W.z+.1,S,0);
 add(box(6.6,.25,2),mat('#c4553c',.9),0,y1+.55,W.z+1,S,0)}

/* room shell */
const H=5.3;
add(box(10.4,.2,8.4),mat('#7a4a2c',.42),0,-.1,0);add(box(10.4,.2,8.4),mat('#102c5a',1),0,H+.1,0);
add(box(10.4,H,.2),wall,0,H/2,-4.1);add(box(.2,H,8.4),wall,-5.2,H/2,0);add(box(.2,H,8.4),wall,5.2,H/2,0);
{const k=mat('#f1e4ca',.8);add(box(10,.3,.06),k,0,.15,-3.97);add(box(.06,.3,8),k,-5.07,.15,0);add(box(.06,.3,8),k,5.07,.15,0)}
/* rug */
for(const[a,c,y]of[[1.95,'#0f2a5c',.006],[1.8,'#ffb52e',.01],[1.72,'#1b4fae',.014],[.95,'#0f2a5c',.018]]){const m=add(new T.CircleGeometry(a,64),mat(c,.98),0,y,-.15);m.rotation.x=-Math.PI/2;m.castShadow=false}
/* ceiling fan */
const fan=new T.Group();fan.position.set(0,4.75,-.4);S.add(fan);{const m=mat('#efe3cb',.5);add(cyl(.03,.03,.5),m,0,.3,0,fan,0);add(cyl(.24,.2,.16),m,0,0,0,fan,0);for(let i=0;i<3;i++){const p=new T.Group();p.rotation.y=i*2.094;fan.add(p);add(box(1.5,.02,.3),m,.95,0,0,p,0).rotation.x=.16}}

/* desk */
const wood=mat('#8a4a26',.55),steel=mat('#c9d2d2',.25,.9),dark=mat('#10262a',.5),cream=mat('#f1e4ca',.7);
add(rbox(4.4,.12,1.55,.03),wood,0,1.5,-2.95);add(rbox(1.1,1.3,1.3,.03),wood,1.5,.74,-2.98);
for(let i=0;i<3;i++){add(rbox(.98,.36,.06,.02),mat('#9c5a30',.55),1.5,.32+i*.42,-2.31);add(cyl(.03,.03,.05,12),steel,1.5,.32+i*.42,-2.26).rotation.x=Math.PI/2}
for(const z of[-3.55,-2.35])add(cyl(.05,.04,1.45,14),steel,-2,.72,z);
/* monitor */
const monC=mk(640,400),mx=monC.getContext('2d'),monT=tex(monC);
add(rbox(2.04,1.32,.09,.03),dark,-.2,2.46,-3.3);add(new T.PlaneGeometry(1.92,1.2),new T.MeshBasicMaterial({map:monT,toneMapped:false}),-.2,2.46,-3.248,S,0);
add(cyl(.05,.05,.4),steel,-.2,1.72,-3.38);add(rbox(.7,.04,.42,.015),steel,-.2,1.58,-3.3);
add(rbox(1.15,.05,.4,.02),cream,-.2,1.59,-2.62);{const m=new T.InstancedMesh(rbox(.068,.03,.068,.01),mat('#0f4a4f',.6),52),o=new T.Object3D();for(let i=0;i<52;i++){o.position.set(-.69+(i%13)*.082,1.63,-2.745+Math.floor(i/13)*.083);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,col(i===12||i===38?'#ffb52e':'#1b6b70'))}S.add(m)}
add(rbox(.15,.05,.24,.02),cream,.62,1.59,-2.62);
/* lamp */
{const m=mat('#ffb52e',.45);add(cyl(.2,.22,.05),m,-1.75,1.59,-3.2);const a=add(cyl(.025,.025,1),steel,-1.75,2.06,-3.2);a.rotation.z=.12;const b=add(cyl(.025,.025,.62),steel,-1.62,2.75,-3.1);b.rotation.z=-1;add(cyl(.09,.25,.28,30),m,-1.34,2.82,-3.02).rotation.z=.25;add(new T.SphereGeometry(.09,16,12),glow('#fff0cf',2.4),-1.32,2.7,-3.02,S,0)}
/* filter coffee: davara and tumbler */
{const x=-1.22,z=-2.5,lathe=p=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),80),m=mat('#d8dedd',.2,.95,{side:T.DoubleSide});add(lathe([[0,0],[.15,0],[.16,.1],[.2,.11]]),m,x,1.57,z);add(lathe([[0,.02],[.075,.02],[.09,.25],[.115,.26]]),m,x,1.57,z);add(cyl(.088,.088,.01),mat('#a8683c',.8),x,1.8,z)}
const steam=[];{const c=mk(64,64),x=c.getContext('2d'),q=x.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');x.fillStyle=q;x.fillRect(0,0,64,64);var puff=tex(c);for(let i=0;i<5;i++){const s=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,opacity:.1,depthWrite:false}));S.add(s);steam.push(s)}}
const halo=(c,x,y,z,s,o)=>{const p=new T.Sprite(new T.SpriteMaterial({map:puff,color:col(c),transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false,fog:false}));p.position.set(x,y,z);p.scale.set(s,s,1);S.add(p);return p};
halo('#ffc270',-1.32,2.7,-2.95,1.7,.4);
/* potted plant between the rack and the desk */
{const p=new T.Group();p.position.set(-2.5,0,-3.45);S.add(p);
 const pot=new T.LatheGeometry([[0,0],[.2,0],[.23,.03],[.29,.46],[.32,.47],[.32,.54],[.28,.54],[.27,.45],[0,.45]].map(q=>new T.Vector2(...q)),72);add(pot,mat('#e98a5b',.55),0,0,0,p);add(cyl(.27,.27,.02),mat('#2a1a12',1),0,.46,0,p);
 const leaf=new T.PlaneGeometry(1,1,10,28),a=leaf.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i)*2,k=a.getY(i)+.5,w=.13*Math.pow(Math.sin(Math.PI*Math.pow(k,.75)),.8);a.setXYZ(i,u*w,k*(1-.32*k*k),.5*k*k+Math.abs(u)*w*.45)}leaf.computeVertexNormals();
 const lv=new T.InstancedMesh(leaf,mat('#ffffff',.5,0,{side:T.DoubleSide}),17),o=new T.Object3D();o.rotation.order='YXZ';for(let i=0;i<17;i++){const k=i/16;o.position.set(0,.45,0);o.rotation.set(mix(.5,-.12,k),i*2.4,0);o.scale.setScalar(mix(.6,1.25,k));o.updateMatrix();lv.setMatrixAt(i,o.matrix);lv.setColorAt(i,col(['#2f8a5b','#3fa06a','#23704c'][i%3]))}lv.castShadow=lv.receiveShadow=true;lv.frustumCulled=false;p.add(lv)}
/* stool */
add(cyl(.42,.42,.12,36),mat('#ffb52e',.8),-.75,.98,-1.45);for(let i=0;i<4;i++){const a=i*Math.PI/2+.78;const l=add(cyl(.03,.03,.95,12),steel,-.75+Math.cos(a)*.3,.47,-1.45+Math.sin(a)*.3);l.rotation.z=-Math.cos(a)*.12;l.rotation.x=Math.sin(a)*.12}
/* card terminal */
const term=new T.Group();term.position.set(1.42,1.57,-2.62);term.rotation.y=-.3;S.add(term);
{const b=add(rbox(.42,.72,.12,.04),mat('#17353a',.4),0,.12,0,term);b.rotation.x=-1.15;const c=mk(256,200),x=c.getContext('2d');x.fillStyle='#d6fff4';x.fillRect(0,0,256,200);x.fillStyle='#062a2d';x.font='800 38px "Archivo Variable",Arial';x.textAlign='center';x.fillText('Paid once',128,72);x.font='600 24px "Archivo Variable",Arial';x.fillText('retry ignored',128,112);x.fillRect(48,140,160,8);x.fillRect(48,158,110,8);
 const s=new T.Group();s.rotation.x=-1.15;s.position.y=.12;term.add(s);add(new T.PlaneGeometry(.33,.25),new T.MeshBasicMaterial({map:tex(c),toneMapped:false}),0,.17,.064,s,0);
 for(let i=0;i<12;i++)add(rbox(.075,.045,.03,.01),i===11?mat('#36b58b',.6):i===9?mat('#d8432f',.6):cream,-.1+(i%3)*.1,-.03-Math.floor(i/3)*.07,.07,s);
 const card=add(rbox(.5,.32,.014,.006),mat('#ffb52e',.35),.5,.02,.1,term);card.rotation.set(-1.52,0,.35);const chip=add(box(.07,.055,.004),steel,.4,.032,.13,term);chip.rotation.set(-1.52,0,.35);
 const roll=add(new T.PlaneGeometry(.24,.44,1,8),new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:.9}),0,.42,-.4,term);const p=roll.geometry.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)+.22;p.setZ(i,-y*y*.9)}roll.geometry.computeVertexNormals()}
/* shelf, books, trophy */
add(rbox(3.7,.09,.52,.02),wood,0,3.74,-3.74);
{const cs=['#d9573f','#f1e4ca','#ffb52e','#2b8c8c','#8f2a1e','#f1e4ca','#17353a','#e98a5b'];let x=-1.68;for(let i=0;i<15;i++){const w=.09+rnd()*.075,h=.52+rnd()*.24;const b=add(rbox(w,h,.36,.012),mat(cs[i%8],.75),x+w/2,3.785+h/2,-3.72);add(box(w*.6,.03,.005),cs[i%8]==='#f1e4ca'?mat('#8f2a1e'):cream,x+w/2,3.785+h*.78,-3.535,S,0);if(i===14){b.rotation.z=.2;b.position.x+=.07}x+=w+.012}
 for(let i=0;i<3;i++)add(rbox(.55-i*.05,.09,.36,.012),mat(cs[(i*3+3)%8],.75),.72,3.83+i*.095,-3.72).rotation.y=i*.07;
 const gd=mat('#ffc24a',.22,.85),tr=new T.LatheGeometry([[0,0],[.15,0],[.15,.04],[.04,.1],[.035,.2],[.13,.3],[.18,.44],[.19,.56],[.17,.56],[.12,.34],[0,.28]].map(q=>new T.Vector2(...q)),112);
 add(box(.36,.16,.3),dark,1.42,3.865,-3.7);add(tr,gd,1.42,3.945,-3.7);for(const s of[-1,1]){const h=add(new T.TorusGeometry(.1,.018,20,64),gd,1.42+s*.2,4.37,-3.7);h.scale.y=1.2}
 const c=mk(128,48),q=c.getContext('2d');q.fillStyle='#ffc24a';q.fillRect(0,0,128,48);q.fillStyle='#062a2d';q.font='800 34px "Archivo Variable",Arial';q.textAlign='center';q.fillText('2024',64,36);add(new T.PlaneGeometry(.26,.1),new T.MeshStandardMaterial({map:tex(c),roughness:.5}),1.42,3.865,-3.548,S,0)}

/* server rack */
const rack=new T.Group();rack.position.set(-3.65,0,-2.95);rack.rotation.y=.42;S.add(rack);
const leds=[],msC=mk(400,120),ms=msC.getContext('2d'),msT=tex(msC);let ledM;
{for(const s of[-1,1])add(rbox(.1,3.7,1.2,.03),mat('#0c2125',.4,.4),s*.78,1.9,0,rack);add(rbox(1.66,.1,1.2,.03),mat('#0c2125',.4,.4),0,3.75,0,rack);add(rbox(1.66,.12,1.2,.03),mat('#0c2125',.4,.4),0,.1,0,rack);add(box(1.5,3.6,.9),mat('#06171a',.8),0,1.9,-.1,rack);
 const u=mat('#1d4a50',.45,.5),v=mat('#07191c',.9);
 [.42,.72,1.02,1.32,2.98,3.28].forEach((y,i)=>{add(rbox(1.44,.26,.1,.02),u,0,y,.42,rack);for(let k=0;k<9;k++)add(box(.03,.15,.02),v,-.1+k*.075,y,.478,rack,0);for(let k=0;k<5;k++)leds.push([-.62+k*.075,y+.05,.485],[-.62+k*.075,y-.05,.485])});
 add(rbox(1.44,.42,.1,.02),dark,0,3.0-.38,.42,rack);add(new T.PlaneGeometry(1.3,.36),new T.MeshBasicMaterial({map:msT,toneMapped:false}),0,2.62,.476,rack,0);
 /* patch panel with exactly 27 cables */
 add(rbox(1.44,.62,.1,.02),cream,0,2.02,.42,rack);const cc=['#ffb52e','#e0503a','#39b6ad','#fff3dc'];
 for(let i=0;i<27;i++){const x=-.6+(i%9)*.15,y=2.2-Math.floor(i/9)*.18;add(box(.085,.08,.02),v,x,y,.475,rack,0);const dx=(rnd()-.5)*.25,c=new T.CatmullRomCurve3([new T.Vector3(x,y,.47),new T.Vector3(x,y-.01,.62),new T.Vector3(x+dx*.5,y-.3,.68+rnd()*.08),new T.Vector3(x*.7+dx,1.42,.64),new T.Vector3(x*.45+dx*.4,.6,.62),new T.Vector3(x*.4,.05,.72)]);const m=mat(cc[(i*5+Math.floor(i/9))%4],.5);add(new T.TubeGeometry(c,48,.016,10),m,0,0,0,rack);add(rbox(.07,.06,.09,.012),m,x,y,.52,rack,0)}
 ledM=new T.InstancedMesh(new T.SphereGeometry(.014,8,6),new T.MeshBasicMaterial({toneMapped:false}),leds.length);const o=new T.Object3D();leds.forEach((p,i)=>{o.position.set(...p);o.updateMatrix();ledM.setMatrixAt(i,o.matrix);ledM.setColorAt(i,col('#7dffe6'))});rack.add(ledM)}

/* arcade cabinet and VR headset */
const cab=new T.Group();cab.position.set(3.6,0,-3.5);cab.rotation.y=-.42;S.add(cab);const gameT=tex(gameC);
{const prof=k=>{const s=new T.Shape();[[0,0],[1.2,0],[1.2,1.3],[1.5,1.42],[1.48,1.6],[.92,1.84],[.62,3],[1.02,3.12],[1.02,3.66],[0,3.66]].forEach(([x,y],i)=>i?s.lineTo(x-k,y):s.moveTo(x,y));return s};
 const sidey=(w,x,k,m,b)=>{const e=new T.ExtrudeGeometry(prof(k),{depth:w,bevelEnabled:!!b,bevelSize:.02,bevelThickness:.02,bevelSegments:2});e.rotateY(-Math.PI/2);e.translate(w/2,0,0);return add(e,m,x,0,0,cab)};
 const red=lacquer('#d8452f');sidey(.07,-.8,0,red,1);sidey(.07,.8,0,red,1);sidey(1.52,0,.07,mat('#0c2a2f',.6));
 for(const s of[-1,1]){const st=add(box(.012,.16,1.0),mat('#ffb52e',.5),s*.858,.6,.6,cab,0);st.rotation.x=.3;const s2=add(box(.012,.08,1.0),cream,s*.858,.8,.6,cab,0);s2.rotation.x=.3}
 const tilt=-Math.atan2(.3,1.16);const scr=add(new T.PlaneGeometry(.94,1.12),new T.MeshBasicMaterial({map:gameT,toneMapped:false}),0,2.42,.74,cab,0);scr.rotation.x=tilt;const bz=add(box(1.5,1.2,.02),mat('#06171a',.3),0,2.42,.722,cab,0);bz.rotation.x=tilt;
 const c=mk(512,170),x=c.getContext('2d');x.fillStyle='#ffb52e';x.fillRect(0,0,512,170);x.fillStyle='#8f2a1e';x.fillRect(0,132,512,38);x.fillStyle='#062a2d';x.font='900 100px "Archivo Variable",Arial';x.textAlign='center';x.fillText('ONE OVER',256,108,480);add(new T.PlaneGeometry(1.5,.5),new T.MeshBasicMaterial({map:tex(c)}),0,3.39,.965,cab,0);
 const deck=new T.Group();deck.position.set(0,1.735,1.13);deck.rotation.x=.4;cab.add(deck);add(cyl(.02,.02,.2,10),steel,-.4,.1,0,deck);add(new T.SphereGeometry(.065,40,28),red,-.4,.22,0,deck);[['#ffb52e',.05],['#39b6ad',.25],['#f1e4ca',.45]].forEach(([k,p])=>add(cyl(.065,.07,.05,22),mat(k,.35),p,.03,p===.25?-.06:0,deck));
 add(box(.5,.6,.02),mat('#06171a',.5),0,.65,1.14,cab,0);for(const s of[-1,1])add(box(.03,.16,.02),glow('#ffb52e',1.2),s*.1,.72,1.155,cab,0)}
{const p=new T.Group();p.position.set(2.05,0,-1.95);p.rotation.y=.15;S.add(p);add(rbox(.72,1.1,.6,.03),cream,0,.55,0,p);const m=lacquer('#eef2f0',.35),h=add(rbox(.6,.32,.3,.09),m,0,1.29,.08,p);add(rbox(.5,.22,.05,.05),mat('#07191c',.12,.3),0,1.29,.235,p);const st=add(new T.TorusGeometry(.27,.03,18,72),dark,0,1.29,-.14,p);st.rotation.x=Math.PI/2;for(const s of[-1,1])add(new T.SphereGeometry(.022,10,8),glow('#39e0d0',1.4),s*.17,1.31,.262,p,0)}

/* laptop and phone with the same live chat */
const chC=mk(640,400),chX=chC.getContext('2d'),chT=tex(chC),phC=mk(240,480),phX=phC.getContext('2d'),phT=tex(phC);
const lt=new T.Group();lt.position.set(-3.75,0,.45);lt.rotation.y=1.02;S.add(lt);
{const al=mat('#aeb9c9',.3,.75);add(rbox(2.5,.1,1.2,.03),wood,0,1.12,0,lt);for(const x of[-1.1,1.1])for(const z of[-.45,.45])add(cyl(.04,.03,1.1,14),steel,x,.55,z,lt);
 add(rbox(1.3,.045,.86,.02),al,-.35,1.2,.06,lt);add(box(1.16,.004,.4),mat('#0b1226',.7),-.35,1.225,-.06,lt,0);const o=new T.Object3D(),k=new T.InstancedMesh(rbox(.068,.014,.066,.006),mat('#22304f',.6),60);for(let i=0;i<60;i++){o.position.set(-.35-.525+(i%14)*.081,1.234,-.215+Math.floor(i/14)*.079);o.updateMatrix();k.setMatrixAt(i,o.matrix)}lt.add(k);add(rbox(.42,.006,.24,.002),mat('#93a0b4',.3,.6),-.35,1.225,.32,lt,0);
 const l=new T.Group();l.position.set(-.35,1.22,-.36);l.rotation.x=-.24;lt.add(l);add(rbox(1.3,.86,.035,.015),al,0,.43,0,l);add(new T.PlaneGeometry(1.22,.76),new T.MeshBasicMaterial({map:chT,toneMapped:false}),0,.44,.021,l,0);
 const p=new T.Group();p.position.set(.78,1.2,.12);p.rotation.set(-.2,-.32,0);lt.add(p);add(rbox(.4,.8,.05,.024),mat('#0b1226',.25,.4),0,.44,0,p);add(new T.PlaneGeometry(.36,.74),new T.MeshBasicMaterial({map:phT,toneMapped:false}),0,.44,.028,p,0);add(rbox(.3,.05,.3,.02),al,0,0,-.03,p);
 /* router with antennas on the wall */
 add(rbox(.9,.05,.36,.02),wood,0,2.95,-1.05,lt);add(rbox(.62,.12,.26,.03),mat('#eef2f7',.4),0,3.04,-1.05,lt);for(const x of[-.24,0,.24]){const a=add(cyl(.014,.014,.42,8),mat('#eef2f7',.4),x*1.1,3.28,-1.12,lt);a.rotation.z=-x*.6;add(new T.SphereGeometry(.013,8,6),glow('#7dffe6',1.6),x*.7,3.05,-.915,lt,0)}}
const CH=[[0,'Hi, is my course live?'],[1,'Yes, it opened a minute ago'],[0,'The page updated by itself!'],[1,'That is the live connection'],[0,'No refresh needed?'],[1,'None at all']];
let chN=-1;function chat(t){const n=still?6:Math.floor(t/1.5)%9,ty=!still&&n<6&&t%1.5>.55;const key=n*2+(ty?1:0);if(key===chN)return;chN=key;const show=Math.min(6,n+(n>=6?0:0));
 const put=(x,W,H,me,fs,top)=>{x.fillStyle='#0d1c3f';x.fillRect(0,0,W,H);x.fillStyle='#1244c4';x.fillRect(0,0,W,top);x.fillStyle='#fff';x.font=`800 ${fs*1.1}px "Archivo Variable",Arial`;x.textAlign='left';x.fillText(me?'Support':'Customer',fs,top*.68);x.fillStyle='#5dffb0';x.beginPath();x.arc(W-fs*1.4,top/2,fs*.32,0,7);x.fill();
  x.font=`600 ${fs}px "Archivo Variable",Arial`;const rows=CH.slice(0,show).map(([w,m])=>({mine:w===me,m}));if(ty&&show<6)rows.push({mine:CH[show][0]===me,m:'...'});const lh=fs*2.5,vis=Math.floor((H-top-fs)/lh);rows.slice(-vis).forEach((q,i)=>{const w=Math.min(W-fs*2,x.measureText(q.m).width+fs*1.5),y=top+fs*.8+i*lh,a=q.mine?W-w-fs:fs;x.fillStyle=q.mine?'#ffb52e':'#2a3f74';x.fillRect(a,y,w,fs*1.95);x.fillStyle=q.mine?'#0a1733':'#fff';x.fillText(q.m,a+fs*.75,y+fs*1.32,w-fs*1.4)})};
 put(chX,640,400,1,24,54);put(phX,240,480,0,15,46);chT.needsUpdate=phT.needsUpdate=true}
{const l=new T.PointLight(col('#ffd3a0'),1.7,5,2);l.position.set(-2.3,2.9,1.7);S.add(l)}
const winH=halo('#ffc06a',0,2.75,6,16,.9);
/* desk robot for the AI work */
const bot=new T.Group();bot.position.set(.98,1.57,-3.22);S.add(bot);{const w=lacquer('#eef2f7',.35),d=mat('#0b1226',.2,.3);add(rbox(.3,.26,.22,.05),w,0,.19,0,bot);add(cyl(.05,.06,.07),steel,0,.35,0,bot);const h=new T.Group();h.position.y=.52;bot.add(h);bot.userData.h=h;add(rbox(.42,.3,.28,.07),w,0,0,0,h);add(rbox(.34,.2,.03,.012),d,0,0,.14,h);for(const s of[-1,1]){add(new T.SphereGeometry(.03,28,20),glow('#57e6ff',1.8),s*.08,.01,.158,h,0);add(cyl(.045,.045,.05,18),mat('#1b4fae',.4),s*.225,0,0,h).rotation.z=Math.PI/2;add(rbox(.07,.2,.08,.03),w,s*.2,.18,.02,bot);add(rbox(.1,.06,.16,.02),d,s*.08,.03,.03,bot)}add(cyl(.008,.008,.13,8),steel,0,.21,0,h);add(new T.SphereGeometry(.028,12,8),glow('#ffb52e',1.8),0,.29,0,h,0)}
/* clouds the camera falls through */
{const c=mk(256,256),x=c.getContext('2d');for(let i=0;i<46;i++){const a=rnd()*6.3,q=rnd()*66,X=128+Math.cos(a)*q*1.1,Y=128+Math.sin(a)*q*.7,r=22+rnd()*34,g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,'#ffffff30');g.addColorStop(1,'#ffffff00');x.fillStyle=g;x.fillRect(0,0,256,256)}const ct=tex(c);
 for(let i=0;i<60;i++){const s=new T.Sprite(new T.SpriteMaterial({map:ct,color:col(i%3?'#8fa9dc':'#c6d5f5'),transparent:true,opacity:.75,depthWrite:false,fog:false})),u=rnd();s.position.set(mix(34,14,u)+(rnd()-.5)*130,mix(196,92,u),mix(150,60,u)+(rnd()-.5)*120-20);const z=36+rnd()*46;s.scale.set(z*1.5,z,1);S.add(s)}}

/* light */
const sky=new T.HemisphereLight(col('#7fa8ff'),col('#6a3a1c'),.34),key=new T.SpotLight(col('#ffb46a'),11,14,1.05,.7,2);S.add(sky);
{const moon=new T.DirectionalLight(col('#9dbcff'),.95);moon.position.set(20,40,40);S.add(moon);
 key.position.set(-.6,5.05,1.6);key.target.position.set(0,1.2,-3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.radius=5;key.shadow.camera.near=.4;S.add(key,key.target);
 const p=(c,i,d,x,y,z)=>{const l=new T.PointLight(col(c),i,d,2);l.position.set(x,y,z);S.add(l)};
 p('#ffb35c',1.9,5,-1.3,2.5,-2.8);p('#6ff0e2',1.1,4,-.2,2.4,-2.6);p('#5fe8dc',1.2,5,-3,2.4,-1.9);p('#ff7a52',1.9,5,3,2.5,-1.7);p('#ffcf95',1.1,5,0,4.6,-2.7)}
halo('#5fe8dc',-3.35,2.62,-2.3,2.2,.13);halo('#ff8a5c',3.3,2.6,-2.5,2.8,.13);halo('#ffd9a0',0,W.y,W.z+.6,17,.28);

/* name particles, laid exactly over the headline */
const N=innerWidth<760?5200:11000,pg=new T.BufferGeometry(),aT=new Float32Array(N*3),aR=new Float32Array(N*4);for(let i=0;i<N*4;i++)aR[i]=Math.random();
pg.setAttribute('position',new T.BufferAttribute(aT,3));pg.setAttribute('r',new T.BufferAttribute(aR,4));
const pm=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{f:{value:0},fly:{value:0},t:{value:0},asp:{value:1},px:{value:1},ring:{value:0},op:{value:1}},
vertexShader:`attribute vec4 r;uniform float f,fly,t,asp,px,ring;varying float a;varying float w;
void main(){float ang=r.x*6.2831;float on=step(r.x,ring);vec2 c=vec2(sin(ang),cos(ang))*(.22+.004*(r.y-.5));c.x/=asp;
float k=clamp(f*1.7-r.z*.7,0.,1.);k=1.-pow(1.-k,3.);vec2 sw=vec2(sin(r.w*40.+t),cos(r.y*40.+t*1.2));
vec2 burst=c*(1.+r.w*7.)+sw*.12;vec2 p=mix(c,burst,smoothstep(0.,.25,f));p=mix(p,position.xy+sw*.0016,k);
float z=fly*(.35+r.w*1.5);float d=max(1.-z,.02);p=p/d+sw*fly*.12;
gl_Position=vec4(p,0.,1.);gl_PointSize=px*(1.1+r.y*1.5)/max(d,.16);a=(f>0.?1.:on)*(1.-smoothstep(.72,1.,z))*(.55+.45*r.w);w=r.z;}`,
fragmentShader:`uniform float op;varying float a;varying float w;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;vec3 c=w>.86?vec3(1.,.71,.18):vec3(1.);gl_FragColor=vec4(c,a*op*smoothstep(.5,.2,d));}`});
const pts=new T.Points(pg,pm);pts.frustumCulled=false;pts.renderOrder=9;/* ---------- Earth: real coastlines as dots, cities, network arcs ---------- */
const E=new T.Scene(),ec=new T.PerspectiveCamera(42,1,.01,400),ER=10;E.background=new T.Color(0x01030a);E.add(pts);
const ll=(a,b,q=ER)=>{const p=(90-a)*Math.PI/180,h=(b+180)*Math.PI/180;return new T.Vector3(-q*Math.sin(p)*Math.cos(h),q*Math.cos(p),q*Math.sin(p)*Math.sin(h))};
const LW=540,LH=270,LB=atob(LAND),land=(x,y)=>{const i=((y|0)*LW+((x|0)+LW)%LW);return LB.charCodeAt(i>>3)>>(i&7)&1};
{const c=mk(LW*2,LH*2),x=c.getContext('2d');x.fillStyle='#04102b';x.fillRect(0,0,LW*2,LH*2);x.fillStyle='#0f2f6b';for(let j=0;j<LH;j++)for(let i=0;i<LW;i++)if(land(i,j))x.fillRect(i*2,j*2,2,2);const m=add(new T.SphereGeometry(ER,96,64),new T.MeshBasicMaterial({map:tex(c),toneMapped:false}),0,0,0,E,0);
 E.add(new T.Mesh(new T.SphereGeometry(ER*1.035,80,50),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,vertexShader:'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v;void main(){float f=max(0.,-dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(.2,.5,1.)*pow(min(1.,f*3.4),1.7)*.95,1.);}'})));
 E.add(new T.Mesh(new T.SphereGeometry(ER*1.002,80,50),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'varying vec3 n,v;void main(){float f=1.-max(0.,dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(.16,.42,1.)*pow(f,3.2)*.9,1.);}'})))}
const px=(pos,size,colr,op)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{h:{value:900},s:{value:size},c:{value:new T.Color(colr)},o:{value:op}},vertexShader:'uniform float h,s;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(s*h/-p.z,1.,60.);}',fragmentShader:'uniform vec3 c;uniform float o;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(c,o*pow(1.-d,1.4));}'});const q=new T.Points(g,m);q.frustumCulled=false;E.add(q);return q};
const sized=[];
{const a=[],st0=[];for(let y=6;y<LH-22;y++){const la=90-(y+.5)*180/LH,n=Math.max(6,Math.round(LW*Math.cos(la*Math.PI/180)));for(let i=0;i<n;i++){const x=(i+(y%2)*.5)/n*LW;if(land(x,y))a.push(...ll(la,x/LW*360-180,ER*1.003).toArray())}}sized.push(px(a,.062,'#3f7dff',.85));
 for(let i=0;i<1600;i++){const v=new T.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(150);st0.push(v.x,v.y,v.z)}sized.push(px(st0,.55,'#cfe0ff',.9))}
const HOME=[13.08,80.27],IN=[HOME,[12.97,77.59],[17.39,78.49],[19.08,72.88],[18.52,73.86],[28.61,77.21],[22.57,88.36],[23.03,72.57],[26.91,75.79],[26.85,80.95],[21.15,79.09],[9.93,76.27],[11.02,76.96],[9.93,78.12],[17.69,83.22],[20.3,85.82],[25.59,85.14],[22.72,75.86],[30.73,76.78],[21.17,72.83],[8.52,76.94],[15.36,75.12],[16.51,80.65],[26.14,91.74],[6.93,79.85],[23.81,90.41],[27.72,85.32],[24.86,67.01],[31.55,74.34],[33.68,73.05],[23.26,77.41],[25.32,82.97],[34.08,74.8],[21.25,81.63]],
 WD=[[1.35,103.82],[25.2,55.27],[51.51,-.13],[13.76,100.5],[3.14,101.69],[-6.2,106.85],[22.32,114.17],[31.23,121.47],[35.68,139.69],[37.57,126.98],[39.9,116.4],[24.71,46.68],[30.04,31.24],[-1.29,36.82],[48.86,2.35],[52.52,13.4],[41.01,28.98],[55.76,37.62],[35.69,51.39],[14.6,120.98],[21.03,105.85],[-33.87,151.21],[-31.95,115.86],[40.71,-74],[37.77,-122.42],[-26.2,28.05],[25.03,121.57],[43.24,76.89],[41.3,69.24],[34.53,69.17]];
{const f=a=>a.flatMap(c=>ll(...c,ER*1.008).toArray());sized.push(px(f(IN),.34,'#ffd08a',.95),px(f(IN),.12,'#ffffff',1),px(f(WD),.42,'#ffc070',.85),px(f(WD),.13,'#ffffff',1))}
const homeP=px(ll(...HOME,ER*1.01).toArray(),.9,'#ffb52e',.9);sized.push(homeP);
/* links: near neighbours inside the region, long arcs from Chennai */
const arcs=[];{const pos=[],u=[],ph=[],arc=(a,b,h,n)=>{const p=ll(...a),q=ll(...b),r0=rnd(),path=[];for(let i=0;i<=n;i++){const t=i/n;path.push(p.clone().lerp(q,t).normalize().multiplyScalar(ER*1.006+Math.sin(Math.PI*t)*h))}for(let i=0;i<n;i++){pos.push(...path[i].toArray(),...path[i+1].toArray());u.push(i/n,(i+1)/n);ph.push(r0,r0)}};
 const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);IN.forEach((c,i)=>IN.map((d,j)=>[D(c,d),j]).sort((a,b)=>a[0]-b[0]).slice(1,4).forEach(([,j])=>{if(j>i||rnd()<.3)arc(c,IN[j],.05,8)}));WD.forEach((c,i)=>{arc(HOME,c,Math.min(2.6,D(HOME,c)*.028),44);arc(c,WD[(i*7+3)%WD.length],Math.min(2.2,D(c,WD[(i*7+3)%WD.length])*.02),36)});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('u',new T.Float32BufferAttribute(u,1));g.setAttribute('q',new T.Float32BufferAttribute(ph,1));const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0}},vertexShader:'attribute float u,q;varying float a,b;void main(){a=u;b=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying float a,b;void main(){float d=fract(a-t*.22-b);float p=pow(d,9.);gl_FragColor=vec4(mix(vec3(.3,.6,1.),vec3(1.,.85,.55),p),.42+p*.9);}'});const L=new T.LineSegments(g,m);L.frustumCulled=false;E.add(L);arcs.push(m)}
/* career constellation */
const NODES=[['2018 to 2022','Computer science degree, Chennai'],['2023','Three.js, React and Unity for VR arcades'],['2024','Laravel, Node.js and AWS at FlexiFunnels'],['2024 award','Best Employee of the Year'],['Now','AI products with Claude and OpenAI']];
const nodeEl=NODES.map(([a,b])=>{const e=document.createElement('span'),h=document.createElement('b');h.textContent=a;e.append(h,b);$('#nodes').append(e);return{e,p:new T.Vector3()}});
const ng=new T.BufferGeometry();ng.setAttribute('position',new T.BufferAttribute(new Float32Array(NODES.length*2*3*2),3));const nl=new T.LineSegments(ng,new T.LineBasicMaterial({color:0xffd27a,transparent:true}));nl.frustumCulled=false;E.add(nl);const nodeS=nodeEl.map(()=>{const s=new T.Sprite(new T.SpriteMaterial({map:puff,color:0xffd9a0,transparent:true,blending:T.AdditiveBlending,depthTest:false}));E.add(s);const d=new T.Sprite(new T.SpriteMaterial({map:puff,color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthTest:false}));E.add(d);return[s,d]});
const dirC=ll(4,84,1),EC0=dirC.clone().multiplyScalar(19.5),EC1=ll(-3,81,21),UPN=new T.Vector3(0,1,0),EL0=new T.Vector3(0,4.4,0),EL1=new T.Vector3(0,15.5,0),EH=ll(...HOME),EC2=ll(HOME[0]-.6,HOME[1]+.2,ER+.55);
function layNodes(){const f=EL1.clone().sub(EC1).normalize(),rt=new T.Vector3().crossVectors(f,UPN).normalize(),up=new T.Vector3().crossVectors(rt,f),h=12*Math.tan((port?28:21)*Math.PI/180),w=h*vw/vh;const G=port?[[-.72,.26],[.02,.1],[-.66,-.1],[.06,-.3],[-.5,-.52]]:[[-.82,-.02],[-.42,.24],[-.04,-.02],[.24,.2],[.6,.6]];nodeEl.forEach((n,i)=>n.p.copy(EC1).addScaledVector(f,12).addScaledVector(rt,G[i][0]*w).addScaledVector(up,G[i][1]*h))}
const ev=new T.Vector3();function earthTick(t,o){arcs[0].uniforms.t.value=still?.3:t;const hh=vh*dpr*1.3;sized.forEach(q=>q.material.uniforms.h.value=hh);homeP.material.uniforms.s.value=.8+(still?0:Math.sin(t*3)*.2);
 const g=o.g,vis=1-clamp((o.x-1.02)*5),n=NODES.length-1,at=ng.attributes.position;for(let i=0;i<n;i++){const u=clamp(g*n*1.15-i),a=nodeEl[i].p,b=nodeEl[i+1].p;at.setXYZ(i*2,a.x,a.y,a.z);at.setXYZ(i*2+1,mix(a.x,b.x,u),mix(a.y,b.y,u),mix(a.z,b.z,u))}at.needsUpdate=true;nl.material.opacity=vis;ng.setDrawRange(0,n*2);
 nodeEl.forEach((q,i)=>{const v=ease(clamp(g*n*1.15-i+.9))*vis*(g>0?1:0);nodeS[i][0].position.copy(q.p);nodeS[i][1].position.copy(q.p);nodeS[i][0].scale.setScalar(1.15*v+.001);nodeS[i][1].scale.setScalar(.34*v+.001);nodeS[i][0].material.opacity=v*.8;ev.copy(q.p).project(ec);q.e.style.opacity=v;const w=q.e.offsetWidth;q.e.style.transform=`translate(${clamp((ev.x*.5+.5)*vw+(port?16:-8),8,vw-w-8)}px,${(-ev.y*.5+.5)*vh+(port?-12:20)}px)`})}

function sample(){const el=$('#name'),b=el.getBoundingClientRect(),W=innerWidth,H=innerHeight,cs=getComputedStyle(el),c=mk(Math.ceil(b.width)+4,Math.ceil(b.height*1.3)),x=c.getContext('2d',{willReadFrequently:true}),nar=W<=760;
 x.font=`900 ${nar?'condensed':'expanded'} ${cs.fontSize} "Archivo Variable",Arial`;x.textBaseline='alphabetic';x.textAlign='center';const m=x.measureText('AHATHYAN'),sx=b.width/m.width,base=b.height*.5+parseFloat(cs.fontSize)*.345;x.setTransform(sx,0,0,1,c.width/2,base);x.fillText('AHATHYAN',0,0);
 const d=x.getImageData(0,0,c.width,c.height).data,hit=[];for(let i=3;i<d.length;i+=4)if(d[i]>130)hit.push(i>>2);if(!hit.length)return;
 const top=$('#home>div').getBoundingClientRect().top,oy=b.top-top;for(let i=0;i<N;i++){const h=hit[Math.random()*hit.length|0];aT[i*3]=(b.left-2+h%c.width+Math.random())/W*2-1;aT[i*3+1]=1-(oy+(h/c.width|0)+Math.random())/H*2}pg.attributes.position.needsUpdate=true}

/* lamp cord: night and day */
let dayGoal=0,dayNow=0;const NC=[col('#7fa8ff'),col('#ffb46a')],DC=[col('#e6f1ff'),col('#fff1d8')];
$('#cord').onclick=e=>{dayGoal=1-dayGoal;e.currentTarget.setAttribute('aria-pressed',!!dayGoal);document.documentElement.dataset.light=dayGoal?'day':'night'};
const light=(dt,inside)=>{const goal=inside?dayGoal:0;dayNow=still?goal:mix(dayNow,goal,1-Math.exp(-dt*4));const d=dayNow;sky.intensity=mix(.34,2.3,d);sky.color.copy(NC[0]).lerp(DC[0],d);key.color.copy(NC[1]).lerp(DC[1],d);key.intensity=mix(11,15,d);R.toneMappingExposure=mix(1.02,1.2,d)};
const links=[...document.querySelectorAll('nav a')];

/* camera stops: position, target, how far the subject sits from the text */
const stops=[
 ['#home',[0,0,0],[0,0,0],0],['#path',[0,0,0],[0,0,0],0],['#dive',[17,66,96],[0,-6,-6],0],['#room',[0,2.75,3.7],[0,2.35,-3],0],['#builder',[.45,2.65,-.35],[.05,2.38,-3.3],1],['#realtime',[-1.35,2.2,1.95],[-3.72,1.62,.42],1],
 ['#speed',[-1.95,2.75,.2],[-3.5,2.45,-2.7],1],['#integrations',[-2.35,2.0,-.75],[-3.42,1.85,-2.45],1],['#payments',[1.75,2.75,-1.15],[1.5,1.68,-2.65],1],
 ['#courses',[.5,4.1,.35],[.15,4.0,-3.74],1],['#arcade',[1.75,2.75,1.25],[3.2,2.2,-2.8],1]
].map(([id,p,l,s])=>({el:$(id),p:new T.Vector3(...p),l:new T.Vector3(...l),s,a:0,b:0}));
const names=[['Site builder',4,[-.2,3.02,-3.2]],['Live chat',5,[-3.6,2.2,.5]],['Server rack',6,[-3.45,3.35,-2.5]],['Card terminal',8,[1.45,1.95,-2.5]],['Courses',9,[-.55,3.62,-3.45]],['Arcade',10,[3.3,3.55,-2.6]]];
const tags=names.map(([n,i,p])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>scrollTo({top:stops[i].a+innerHeight*.25,behavior:still?'auto':'smooth'});$('#tags').append(b);return{b,p:new T.Vector3(...p)}});
/* post effects; ?fx=on keeps them on at any speed, ?fx=off never starts them */
const want=new URLSearchParams(location.search).get('fx');let fx=want==='off'?null:createFx(R,{blur:!still});
const mark=()=>document.documentElement.dataset.fx=fx?'on':'off';mark();
let vw,vh,port,end,dpr=Math.min(devicePixelRatio||1,1.5);
function size(){vw=document.documentElement.clientWidth;vh=innerHeight;port=vw/vh<.95;R.setPixelRatio(dpr);R.setSize(vw,vh,false);if(fx)fx.resize();cam.aspect=vw/vh;pm.uniforms.asp.value=vw/vh;pm.uniforms.px.value=dpr*(vw<760?1:1.25);
 for(const s of stops){const t=s.el.offsetTop,h=s.el.offsetHeight;s.a=t;s.b=t+h-vh}stops[0].b=vh*.12;layNodes();end=$('#about').offsetTop;sample()}
const P=new T.Vector3(),L=new T.Vector3(),v=new T.Vector3(),SKY=new T.Vector3(34,200,150),SKYL=new T.Vector3(4,-30,20);let y=scrollY,intro=still?9:-.8,last=performance.now(),slow=0,frames=[],tick=0,run=true;
/* the camera never parks: it keeps drifting around its subject while the text is read, then flies on */
function pose(sy,t){let i=0;while(i<stops.length-1&&sy>=stops[i+1].a)i++;const A=stops[i],B=stops[Math.min(i+1,stops.length-1)];let k=B===A?0:clamp((sy-A.b)/Math.max(1,B.a-A.b));if(still)k=k<.5?0:1;here=k>.5?i+1:i;
 const hold=clamp((sy-A.a)/Math.max(1,A.b-A.a)),drift=still?0:k>0?mix(1,-1,ease(k)):hold*2-1,x=i+(k||0),fly=clamp(sy/(vh*.85)),earth=i===0||i===1&&k<.55,veil=i===1?clamp(1-Math.abs(k-.55)/.17):0;
 if(earth){const w=still?0:Math.sin(t*.12)*.5;ec.up.copy(UPN);ec.aspect=vw/vh;ec.fov=port?56:42;if(i===0){const e=ease(k);P.copy(EC0).lerp(EC1,e);L.copy(EL0).lerp(EL1,e);P.x+=(k?0:0)+w*.5;P.y+=fly*.4;if(port)P.multiplyScalar(1.1)}
  else{const q=k/.55,e=q*q*(3-2*q),z=1-Math.pow(1-e,2.2);P.copy(EC1);const d0=P.length()*(port?1.1:1),d1=EC2.length();P.normalize().lerp(v.copy(EC2).normalize(),z).normalize().multiplyScalar(mix(d0,d1,z));L.copy(EL1).lerp(EH,Math.min(1,z*1.15));P.y+=drift*0}
  ec.position.copy(P);ec.lookAt(L);ec.updateProjectionMatrix();ec.updateMatrixWorld();nodeEl.forEach(n=>n.e.style.visibility='');return{i,k,x,s:0,fly,earth,veil,g:i===0?clamp((k-.6)/.4)*.45:.45+hold*.55}}
 nodeEl.forEach(n=>n.e.style.visibility='hidden');
 const far=q=>port?(q===stops[3]?1.15:q===stops[5]?1.8:q.s?1.38:1):1,q=(S0,o)=>o.copy(S0.p).sub(S0.l).multiplyScalar(far(S0)).add(S0.l);let s;
 if(i===1){const e=(k-.55)/.45,u=1-Math.pow(1-e,2);q(B,v);P.copy(SKY).lerp(v,u);L.copy(SKYL).lerp(B.l,u);s=0}
 else{const e=i===2?ease(k):ease(k);q(A,P);q(B,v);if(i===2){const f=1-Math.pow(1-e,2.1);P.x=mix(P.x,v.x,Math.min(1,f*1.12));P.y=mix(P.y,v.y,Math.min(1,f*1.1));P.z=mix(P.z,v.z,f);L.copy(A.l).lerp(B.l,Math.min(1,f*1.3))}else{P.lerp(v,e);L.copy(A.l).lerp(B.l,e)}s=mix(A.s,B.s,e)}
 if(i>=3){v.copy(P).sub(L);v.applyAxisAngle(UPN,drift*.1*(i===3?.35:1)).multiplyScalar(1-drift*.05);P.copy(L).add(v)}else if(i===2&&!still){P.y-=hold*14*(1-ease(k));P.z-=hold*10*(1-ease(k))}
 if(!still&&i>1){P.x+=Math.sin(t*.5)*.02;P.y+=Math.cos(t*.4)*.012}
 S.fog.density=mix(.0075,.0026,clamp((P.y-20)/90));carP.visible=P.z>8;{const w=clamp((P.z-14)/40);winH.material.opacity=w*.95;winH.scale.setScalar(10+w*16);winH.visible=w>0}carP.material.size=.9;
 cam.position.copy(P);cam.fov=port?mix(56,52,s):42;const r0=i===2?ease(k):i>2?1:0,sx=port?0:-.05*s,syy=port?.11*Math.max(s,r0*.6):0;cam.aspect=vw/vh;cam.setViewOffset(vw,vh,sx*vw,syy*vh,vw,vh);cam.lookAt(L);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 return{i,k,x,s,fly,earth,veil}}
function monitor(t){const k=still?1:(t%9)/7,x=mx;x.fillStyle='#062a2d';x.fillRect(0,0,640,400);x.fillStyle='#0b3f43';x.fillRect(0,0,640,30);['#e0503a','#ffb52e','#39b6ad'].forEach((c,i)=>{x.fillStyle=c;x.beginPath();x.arc(20+i*20,15,6,0,7);x.fill()});
 const ln=[60,130,96,150,110,70,140,90,124,52,136,100,80];ln.forEach((w,i)=>{const q=clamp(k*15-i);x.fillStyle=['#7ff0e0','#ffcf7a','#ff9a7d','#d6fff4'][i%4];x.fillRect(22+(i%3)*16,52+i*25,w*q,9)});
 x.fillStyle='#fff';x.fillRect(236,46,384,338);const bl=[[236,46,384,30,'#8f2a1e'],[258,96,190,24,'#062a2d'],[258,130,150,10,'#9fb8b8'],[258,148,170,10,'#9fb8b8'],[258,172,84,26,'#ffb52e'],[470,92,130,110,'#39b6ad'],[258,226,104,92,'#d6ece9'],[374,226,104,92,'#ffe0b0'],[490,226,110,92,'#f7c5b6'],[258,336,342,28,'#062a2d']];
 bl.forEach(([a,b,w,h,c],i)=>{const q=ease(clamp(k*12-i-1.5));if(q){x.globalAlpha=q;x.fillStyle=c;x.fillRect(a,b+(1-q)*14,w,h);x.globalAlpha=1}});monT.needsUpdate=true}
function rackMs(k){const n=Math.round(mix(800,300,k)/10)*10,x=ms;x.fillStyle='#03211f';x.fillRect(0,0,400,120);x.fillStyle='#7dffe6';x.font='800 66px "Archivo Variable",Arial';x.textAlign='left';x.fillText(n+' ms',16,83);x.fillStyle='#1a5a55';x.fillRect(306,30,78,60);x.fillStyle=n>500?'#ff8a5c':'#7dffe6';x.fillRect(306,30,78*n/800,60);msT.needsUpdate=true}
function draw(now,force){const dt=Math.min(.05,(now-last)/1000);const raw=now-last;last=now;const t=now/1000;
 $('#bar').classList.toggle('solid',scrollY>end-80);
 /* past the 3D part: stop drawing, and clear the overlays a jump would leave behind */
 if(scrollY>end+20&&!force){for(const s of['#cord','#tags'])$(s).classList.remove('on');$('#count').style.opacity=0;const sys=$('#systems').getBoundingClientRect(),at=sys.top<vh*.5&&sys.bottom>vh*.5?'#systems':'#about';links.forEach(a=>a.classList.toggle('on',a.hash===at));return}
 y=still||force?scrollY:mix(y,scrollY,1-Math.exp(-dt*5));if(Math.abs(y-scrollY)<.3)y=scrollY;
 const o=pose(y,t);
 intro+=dt;const load=clamp((intro+.8)/1.7);$('#count').textContent=String(Math.round(load*100)).padStart(3,'0');$('#count').style.opacity=(1-clamp((intro-.9)/.35))*(1-clamp(scrollY/(vh*.2)));const inside=here>=3&&scrollY<end-vh*.5;$('#cord').classList.toggle('on',inside);light(dt,here>=3);const at='#'+(scrollY>end-vh*.4?'about':stops[here].el.id);links.forEach(a=>a.classList.toggle('on',a.hash===at));const U=pm.uniforms;U.t.value=still?0:t;U.ring.value=load;U.f.value=clamp((intro-.9)/1.7);U.fly.value=o.fly;pts.visible=o.fly<1&&!(still&&o.fly>.02);
 const solid=clamp((intro-2.35)/.5)*(1-clamp(o.fly*14));$('#name').style.opacity=solid;const rest=clamp((intro-1.9)/.6)*(1-clamp(o.fly*5));$('#home small').style.opacity=rest;$('.foot').style.opacity=rest;$('.foot').style.visibility=rest?'':'hidden';U.op.value=1-solid*.9;
 stops.forEach((s,i)=>{if(!i)return;const c=s.c||(s.c=s.el.firstElementChild),q=clamp((y-s.a+vh*.3)/(vh*.25))*(1-(i===stops.length-1?0:clamp((y-s.b-vh*.04)/(vh*.25))));c.style.opacity=q;c.style.visibility=q?'':'hidden'});
 $('#shade').style.opacity=o.s;$('#low').style.opacity=1-o.s;$('#veil').style.opacity=o.veil;
 const inRoom=y>stops[3].a-vh*.12&&y<stops[3].b+vh*.12;$('#tags').classList.toggle('on',inRoom);
 if(inRoom)for(const q of tags){v.copy(q.p).project(cam);const w=q.b.offsetWidth;q.b.style.transform=`translate(${clamp((v.x*.5+.5)*vw-w/2,6,vw-w-6)}px,${(-v.y*.5+.5)*vh-22}px)`}
 if(o.earth){earthTick(t,o)}else{cityTick(t);chat(t);fan.rotation.y=still?.4:t*2.2;tick++;
  if(tick%3===0||force){monitor(t);if(!still)leds.forEach((_,i)=>ledM.setColorAt(i,col(Math.sin(t*(2+i%7)+i*2.4)>-.2?(i%9===0?'#ffb52e':'#7dffe6'):'#0c3a38')));ledM.instanceColor.needsUpdate=true}
  rackMs(still?1:ease(clamp((y-stops[6].a+vh*.25)/(vh*.6))));
  steam.forEach((s,i)=>{const k=still?i/5:(t*.22+i/5)%1;s.position.set(-1.22+Math.sin(k*6+i)*.05*k,1.86+k*.6,-2.5);const z=.1+k*.26;s.scale.set(z,z,1);s.material.opacity=.16*Math.sin(k*Math.PI)});}
 if(here===10||force||tick%8===0){stepGame(dt);drawGame();gameT.needsUpdate=true}
 if(fx)fx.render(o.earth?E:S,o.earth?ec:cam,raw);else R.render(o.earth?E:S,o.earth?ec:cam);
 if(raw<1000&&!force&&want!=='on'){slow+=raw;frames.push(raw);if(slow>1800){pace(frames.sort((a,b)=>a-b)[frames.length>>1]);slow=0;frames=[]}}}
/* too slow for a while: drop the effects first, then resolution. If a step does not help, the browser is
   capping the frame rate (battery saver, for example), so undo it and accept that speed as normal */
let normal=23.5,trial=null,strikes=0;
const sharp=d=>{dpr=d;R.setPixelRatio(dpr);R.setSize(vw,vh,false);if(fx)fx.resize();pm.uniforms.px.value=dpr*(vw<760?1:1.25)};
const useFx=f=>{fx=f;if(fx)fx.resize();mark()};
function pace(ms){
 if(trial&&ms>trial.ms*.9){trial.undo();trial=null;normal=Math.max(normal,ms);return}
 trial=null;if(ms<=normal*1.15){strikes=0;return}
 if(++strikes<2)return; // one slow reading can be a passing hitch
 strikes=0;
 if(fx){const f=fx;trial={ms,undo:()=>useFx(f)};useFx(null)}
 else if(dpr>.8){const d=dpr;trial={ms,undo:()=>sharp(d)};sharp(Math.max(.8,dpr*.78))}}
const loop=n=>{if(run)draw(n);requestAnimationFrame(loop)};
let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(size,120)});
document.querySelector('.foot .btn').onclick=e=>{if(still)return;e.preventDefault();const a=scrollY,b=stops[3].a+vh*.2,t0=performance.now();let stop=false;const halt=()=>stop=true;for(const n of['wheel','touchstart','keydown'])addEventListener(n,halt,{once:true,passive:true});const go=n=>{const k=clamp((n-t0)/11000);scrollTo(0,mix(a,b,k));if(k<1&&!stop)requestAnimationFrame(go)};requestAnimationFrame(go)};
size();R.shadowMap.needsUpdate=true;y=scrollY;if(scrollY>vh*.3)intro=9;
requestAnimationFrame(loop)};
/* start once the typeface is ready, so the name particles match the headline */
const font=Promise.race([document.fonts.load('900 100px "Archivo Variable"'),new Promise(r=>setTimeout(r,1800))]);
font.catch(()=>{}).then(boot);
