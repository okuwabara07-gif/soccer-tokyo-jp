import {intro,V,fade,ss,lerp,mix,look,at,us,them,pose,makeBall,placeBall,line,stands,flat,setFlat,rect,WHITE,YEL,CY,PI,cl,ringAt,setOp} from './kit2.js';
import {adult} from './props.js';
const COL=[0x2f8f4a,0xc94b7b,0xe0a030,0x7a5fc0,0x3b8fd0,0xc05a3a];
const W=['戻れー！','シュート！','寄せろ！','走れー！','右！右！','左だ！','はやく！','上がれ！','下がれ！','打て！','持つな！','運べ！','声だせ！','切りかえ！','前！前！','つめろ！','クリア！','見てる？'];
const cls=['w','y','o','c','r','g'];
const H=(i,k)=>{const s=Math.sin(i*127.1+k*311.7)*43758.5453;return s-Math.floor(s);};
const kids=()=>[[-3,-2],[0,-3.4],[3.2,-1.6],[-1.4,.8],[2,1.6]].map(([x,z],i)=>at(i%2?them(.8):us(.8),x,z,i*1.3));
const me3=()=>{stands(26);line(0,11,60,.12);const m=us(.9),b=makeBall(),f=us(.9),o=them(.9);at(f,-2.3,8,PI);at(o,2.2,6.5,PI);return{m,b,f,o,r:ringAt(CY)};};
export default {short:'親の声援が字幕で見えたら',title:'もし親の声援が<br><span>ぜんぶ字幕</span><br>で見えたら？',
caps:[['叫ぶたびに<br><em>字幕が出る</em>'],['ピッチが<br><em>見えない</em>'],['右？ 左？<br><em>どれを見る？</em>'],['字幕が消えると<br><em>仲間が見える</em>'],['届いてほしいのは<br><em>「ナイス！」</em>']],
src:{1:'※セリフはイメージです'},
cuts:[
 intro({make:()=>COL.map((c,i)=>at(adult(c),(i-2.5)*1.15,0)),up:1.2}),
 ()=>{line(0,3.4,60,.12);stands(20);const p=COL.slice(0,5).map((c,i)=>at(adult(c),(i-2)*1.9,5,PI)),k=kids(),b=makeBall();
  return(u,t,D,L)=>{p.forEach((q,i)=>{let s=0;for(let j=0;j<3;j++){const a=.35+i*.27+j*1.45;const v=u-a;if(v>0&&v<1.4){s=1-cl(v/1.4)*.4;L('s'+i+j,cls[(i+j*2)%6],W[(i*3+j*5)%18],V((i-2)*1.75,2.55+(i%2)*.85+v*.2,5),fade(v,0,1.4,.12));}}pose(q,{armsUp:1.3*s,run:.1,phase:t*8+i});});k.forEach((q,i)=>{pose(q,{run:.6,phase:t*10+i,crouch:.2});q.position.x+=0;});placeBall(b,1.6*Math.sin(t*2),-1.2);look(mix(V(0,9,-15.5),V(0,8.4,-14.2),ss(0,D,u)),V(0,1.6,2.6));};},
 ()=>{rect(WHITE,.12,.012)(0,0,12.5,17);const k=[...kids(),...[[-4,5],[0,5.6],[4,4.6],[-4,-6],[3.6,-6]].map(([x,z],i)=>at(i%2?us(.8):them(.8),x,z,i))],b=makeBall();
  return(u,t,D,L)=>{k.forEach((q,i)=>pose(q,{run:.6,phase:t*10+i,crouch:.2}));placeBall(b,1.6*Math.sin(t*2),-1.2);for(let i=0;i<34;i++){const a=.15+i*.075;L('f'+i,cls[(i*5)%6],W[(i*7)%18],V((H(i,1)-.5)*10.5,0,-8+((i*.618)%1)*15.5),u>a?ss(a,a+.1,u)*(1-ss(D-.15,D,u)):0);}look(mix(V(0,22,-15),V(0,21,-14),ss(0,D,u)),V(0,0,1.2));};},
 ()=>{const o=me3();const S=[['右！',-2.3,3.6],['左！',2.3,3.9],['打て！',-.85,3.4],['運べ！',.8,3.5],['戻れー！',0,2.7],['持つな！',-2.3,2.0],['はやく！',2.3,2.1]];
  return(u,t,D,L)=>{at(o.m,0,0,0);pose(o.m,{run:.15,phase:t*9,crouch:.35,head:1.0*Math.sin(u*6.5)});placeBall(o.b,.35,.7);pose(o.f,{run:.1,phase:t*6,armsUp:1});pose(o.o,{run:.4,phase:t*8,crouch:.3});setOp(o.r,0);S.forEach(([w,x,y],i)=>{const a=.15+i*.22;L('v'+i,cls[i%6],w,V(x*1.05+Math.sin(t*14+i)*.05,y*.98,6),u>a?ss(a,a+.08,u)*(1-ss(D-.12,D,u)):0);});look(mix(V(0,3.5,-8.2),V(0,3.1,-7.2),ss(0,D,u)),V(0,1.75,4));};},
 ()=>{const o=me3();const S=[['右！',-2.3,3.6],['左！',2.3,3.9],['打て！',-.85,3.4],['運べ！',.8,3.5],['戻れー！',0,2.7],['持つな！',-2.3,2.0],['はやく！',2.3,2.1]];
  return(u,t,D,L)=>{const q=ss(2.3,3.1,u);at(o.m,0,0,-.28*ss(1.7,2.1,u));pose(o.m,{run:.06,phase:t*6,crouch:.2,head:-.3*ss(1.2,1.6,u)*(1-ss(1.8,2.1,u)),kick:-1*(u<2.3?ss(2.05,2.3,u):1-ss(2.3,2.6,u))});placeBall(o.b,lerp(.3,-2.1,q),lerp(.7,7.3,q));pose(o.f,{run:.1,phase:t*6,armsUp:1.2*ss(1.1,1.5,u)});pose(o.o,{run:.1,phase:t*8,crouch:.3});o.r.position.set(-2.3,0,8);setOp(o.r,.95*ss(1.1,1.5,u));S.forEach(([w,x,y],i)=>L('v'+i,cls[i%6],w,V(x*1.05,y*.98+ss(.2+i*.1,.7+i*.1,u)*.6,6),1-ss(.2+i*.1,.6+i*.1,u)));L('k','c','仲間',V(-2.3,2.7,8),fade(u,1.3,D,.2));look(mix(V(0,3.3,-7.6),V(0,3.0,-6.8),ss(0,D,u)),V(0,1.75,4));};},
 ()=>{stands(26);line(0,5,60,.12);const m=at(us(.72),-1.15,0,PI/2),a=at(adult(COL[0]),1.35,0,-PI/2),b=makeBall();
  return(u,t,D,L)=>{const j=Math.max(0,Math.sin((t-19)*8))*.3*ss(.9,1.2,u);m.position.y=j;m.position.x=lerp(-2.4,-1.0,ss(0,.8,u));pose(m,{run:u<.8?.6:.05,phase:t*11,armsUp:1.6*ss(.9,1.2,u)});pose(a,{armsUp:1.5*ss(.6,.95,u),run:.04,phase:t*5});placeBall(b,-1.7,-.9);look(mix(V(0,2.6,-9.6),V(0,2.3,-8.2),ss(0,2.8,u)),V(0,1.75,0));L('n','y','ナイス！',V(.55,2.75,0),fade(u,.7,3.4,.12));};},
]};
