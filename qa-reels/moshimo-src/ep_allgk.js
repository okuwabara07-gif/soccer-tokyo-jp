import {intro,pitch,P8,V,fade,ss,lerp,mix,look,at,us,them,gkp,pose,makeBall,placeBall,line,stands,flat,setFlat,rect,dash,WHITE,YEL,GRASS,CY,PI,cl,ringAt,setOp} from './kit.js';
const pos8=[[0,-8],[-4.6,-3.4],[4.6,-3.4],[0,-2.6],[-4.6,2],[4.6,2],[0,2.6],[0,7]];
const top=()=>{const g=flat(GRASS,.02,.9);setFlat(g,0,0,50,68);rect(WHITE,.8,.05)(0,0,50,68);setFlat(flat(WHITE,.05),0,0,50,.6);rect(WHITE,.6,.05)(0,28,29,12);const p=flat(YEL,.06,.9);setFlat(p,0,-28,29,12);rect(YEL,.9,.08)(0,-28,29,12);return p;};
const c2=()=>{const p=top();return(u,t,D,L)=>{const e=ss(0,1,u);look(mix(V(0,95,-110),V(0,168,-.5),e),mix(V(0,0,4),V(0,0,8),e));p.material.opacity=.55+.4*Math.abs(Math.sin(u*3.2));L('a','y','手OK',V(0,0,-28),fade(u,.7,D,.25));L('b','w','ここは手を使えない',V(0,0,6),fade(u,1.5,D,.25));};};c2.env='far';
const c3=()=>{const p=top();const cells=[];for(let i=0;i<10;i++){const r=rect(WHITE,.5,.07);r(0,-34+3.4+i*6.8,50,6.8);r.op(0);cells.push(r);}const f=flat(YEL,.075,0);
 return(u,t,D,L,C)=>{look(V(0,168,-.5),V(0,0,8));const k=ss(.6,1.5,u);p.material.opacity=1-k;setFlat(f,0,lerp(-28,-30.6,k),lerp(29,50,k),lerp(12,6.8,k));f.material.opacity=.95;cells.forEach((r,i)=>r.op(.8*ss(1.2+i*.08,1.4+i*.08,u)));L('a','y','29m×12m',V(0,0,-41.5),fade(u,.2,D,.25));};};c3.env='far';
export default {short:'全員GKだったら',title:'もし<br><span>全員GK</span><br>だったら？',
caps:[['8人全員<br><em>手が使える？</em>'],['手が使えるのは<br><em>自陣のこの中だけ</em>'],['ピッチの<em>約1割</em>'],['残りの約9割は<br><em>足でプレー</em>'],['だからGKも<br><em>足元</em>が武器になる']],
src:{1:'実際の試合でGKは1チーム1人',2:'8人制の推奨サイズで計算',3:'8人制の推奨サイズで計算'},
cuts:[
 intro({make:()=>Array.from({length:9},(_,i)=>at(gkp(.67),(i-4)*1.15,0)),up:.9}),
 ()=>{rect(WHITE,.12,.012)(0,-1,16.5,20);stands(17);const k=pos8.map(([x,z])=>at(gkp(1.05),x,z));return(u,t,D)=>{look(mix(V(0,15,-24.5),V(0,16.5,-22.5),ss(0,D,u)),V(0,0,1.8));k.forEach((p,i)=>pose(p,{run:.12,phase:t*7+i,crouch:.35,armsUp:1.25*ss(.5+i*.17,.8+i*.17,u)}));};},
 c2,c3,
 ()=>{stands(20);rect(WHITE,.12,.012)(0,-1,18,26);const P=[[-3.6,-6],[3.6,-2],[-3.4,3.4],[2.6,8]];const k=P.map(([x,z])=>at(gkp(1.25),x,z));const b=makeBall();b.scale.setScalar(1.7);const r=ringAt(CY);
  return(u,t,D)=>{look(mix(V(0,17,-23),V(0,17.5,-21.5),ss(0,D,u)),V(0,0,2.2));const seg=Math.min(2,Math.floor(u/1.15)),v=u-seg*1.15,q=ss(.35,.95,v);const a=P[seg],c=P[seg+1];const dx=c[0]-a[0],dz=c[1]-a[1],n=Math.hypot(dx,dz);const x=lerp(a[0]+dx/n*.9,c[0]-dx/n*.0,q),z=lerp(a[1]+dz/n*.9,c[1]-.9,q);placeBall(b,x,z,.22);r.position.set(q<.5?a[0]:c[0],0,q<.5?a[1]:c[1]);setOp(r,.9);
   k.forEach((p,i)=>{p.rotation.y=Math.atan2(x-p.position.x,z-p.position.z);pose(p,{run:.12,phase:t*7+i,crouch:.25,kick:i===seg?-1*(v<.35?ss(.1,.35,v):1-ss(.35,.65,v)):0});});};},
 ()=>{stands(24);line(0,11,60,.12);const g=gkp(.9),b=makeBall(),m1=at(us(.9),2.35,7,PI+.35),m2=at(us(.9),-2.35,7,PI-.35);
  return(u,t,D,L)=>{const k=u<1.7?0:ss(1.7,2.5,u);pose(g,{run:.08,phase:t*6,crouch:.2,head:.7*Math.sin(cl(u,0,1.6)/1.6*2*PI),kick:-1.1*(u<1.7?ss(1.4,1.7,u):1-ss(1.7,2,u))});at(g,0,0,-.33*ss(1.2,1.5,u));placeBall(b,lerp(-.3,-2.2,k),lerp(.65,6.3,k));pose(m1,{run:.15,phase:t*8,crouch:.2});pose(m2,{run:.15,phase:t*8,crouch:.2,armsUp:.5*ss(1,1.3,u)});look(mix(V(0,3.5,-8.2),V(0,2.9,-6.6),ss(0,2.6,u)),V(0,1.75,4));L('a','c','仲間',V(2.35,2.7,7),fade(u,.3,D,.2));L('b','c','仲間',V(-2.35,2.7,7),fade(u,.3,D,.2));};},
]};
