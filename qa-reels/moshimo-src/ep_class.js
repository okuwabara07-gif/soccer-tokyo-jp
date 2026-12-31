import {intro,V,fade,ss,lerp,mix,look,at,us,pose,makeBall,placeBall,line,stands,flat,setFlat,rect,WHITE,YEL,CY,GRASS,PI,cl,ringAt,setOp,decal,THREE} from './kit2.js';
const G=i=>[(3.5-i%8)*1.45,4.6-Math.floor(i/8)*2.15];
const A=i=>[1.5+(i%4)*1.3,5.2-Math.floor(i/4)*1.85],B=i=>[-1.5-(i%4)*1.3,5.2-Math.floor(i/4)*1.85],C=[-3.4,-5.6];
const field=()=>{stands(20);rect(WHITE,.12,.012)(0,.2,13.6,14.6);};
const forty=()=>{const k=Array.from({length:40},(_,i)=>us(.72)),r=k.map((_,i)=>i<23?ringAt(YEL,.42,.6):i<39?ringAt(CY,.42,.6):ringAt(0xff7a1a,.42,.6));return{k,r};};
const put=(o,i,p,q,m,t,op)=>{const x=lerp(p[0],q[0],m),z=lerp(p[1],q[1],m),mv=m>0&&m<1;at(o.k[i],x,z,mv?Math.atan2(q[0]-p[0],q[1]-p[1]):0);pose(o.k[i],{run:mv?.7:.08,phase:t*11+i,crouch:.1});o.r[i].position.set(x,0,z);setOp(o.r[i],op);};
const cam=(u,D)=>look(mix(V(0,17.5,-20.5),V(0,17,-19.2),ss(0,D,u)),V(0,0,2.6));
export default {short:'中学サッカーが40人クラスだったら',title:'もし中学サッカーが<br><span>40人クラス</span><br>だったら？',
caps:[['全国約21万人を<br><em>40人に縮めると</em>'],['<em>23人</em>は<br>学校の部活'],['<em>16人</em>は<br>クラブチーム'],['残り1人は<br><em>そのほかのチーム</em>'],['中学の進路は<br><em>1つじゃない</em>']],
src:{1:'JFA 2024年度 中学生年代の登録選手 212,846人',2:'JFA 2024年度 中学生年代の登録内訳から計算',3:'JFA 2024年度 中学生年代の登録内訳から計算',4:'JFA 2024年度 中学生年代の登録内訳から計算'},
cuts:[
 intro({make:()=>Array.from({length:40},(_,i)=>at(us(.67),(3.5-i%8)*1.0,Math.floor(i/8)*1.35)),cam:[V(0,1.6,-7.5),V(0,5.4,-15.5),V(0,2.0,4),V(0,4.6,8)]}),
 ()=>{field();const o=forty();return(u,t,D,L,N)=>{let n=0;o.k.forEach((p,i)=>{const q=ss(.3+i*.055,.5+i*.055,u);if(q>.5)n++;put(o,i,G(i),G(i),0,t,0);p.visible=q>.02;p.scale.setScalar(.72*q*(1+.35*Math.sin(PI*q)));});cam(u,D);L('a','y',n+'人',V(0,0,-6.2),ss(.3,.5,u)*(1-ss(D-.2,D,u)));};},
 ()=>{field();const o=forty();return(u,t,D,L)=>{o.k.forEach((p,i)=>i<23?put(o,i,G(i),A(i),ss(.5+i*.02,1.7+i*.02,u),t,.95*ss(.2,.5,u)):put(o,i,G(i),B(i-23),i<39?ss(.5+(i-23)*.02,1.7+(i-23)*.02,u):0,t,0));if(1)put(o,39,G(39),C,ss(.6,1.8,u),t,0);cam(u,D);L('a','y','部活 23人',V(3.0,0,-6.6),fade(u,1.6,D,.25));};},
 ()=>{field();const o=forty();return(u,t,D,L)=>{const h=i=>Math.max(0,Math.sin(t*8+i*.7))*.35*ss(.3,.6,u)*(1-ss(2.2,2.6,u));for(let i=0;i<23;i++)put(o,i,A(i),A(i),0,t,.35);for(let i=23;i<39;i++){put(o,i,B(i-23),B(i-23),0,t,.95*ss(.1,.4,u));o.k[i].position.y=h(i);}put(o,39,C,C,0,t,0);cam(u,D);L('a','y','部活 23人',V(3.0,0,-6.6),1-ss(D-.2,D,u));L('b','c','クラブ 16人',V(-3.4,0,-2.6),fade(u,.6,D,.25));};},
 ()=>{field();const o=forty();return(u,t,D,L)=>{for(let i=0;i<23;i++)put(o,i,A(i),A(i),0,t,.6);for(let i=23;i<39;i++)put(o,i,B(i-23),B(i-23),0,t,.6);put(o,39,C,C,0,t,.95*ss(.1,.4,u));const j=Math.max(0,Math.sin(t*8))*.5*ss(.3,.6,u);o.k[39].position.y=j;cam(u,D);L('a','y','部活 23人',V(3.0,0,-6.6),1-ss(D-.2,D,u));L('b','c','クラブ 16人',V(-3.4,0,-2.6),1-ss(D-.2,D,u));L('c','o','そのほか 1人',V(-3.2,0,-7.4),fade(u,.5,D,.25));};},
 ()=>{stands(30);const m=us(.9),b=makeBall();const mk=(c,s)=>{const p=new THREE.Shape();p.moveTo(-.55,0);p.lineTo(.55,0);p.lineTo(.4,7);p.lineTo(.95,7);p.lineTo(0,8.6);p.lineTo(-.95,7);p.lineTo(-.4,7);p.closePath();const d=decal(new THREE.ShapeGeometry(p),c,.03);d.userData.m.rotation.z=PI+s*.36;d.position.set(s*.5,0,.9);return d;};const l=mk(YEL,1),r=mk(CY,-1);
  return(u,t,D,L)=>{const h=u<2.3?.75*Math.sin(u/2.3*2*PI):0;at(m,0,0,0);pose(m,{run:.08,phase:t*6,crouch:.1,head:h});placeBall(b,.45,.35);setOp(l,.85*ss(.2,.7,u));setOp(r,.85*ss(.5,1,u));look(mix(V(0,4.8,-8.6),V(0,4.2,-7.2),ss(0,2.8,u)),V(0,1.3,4));L('a','y','部活',V(3.1,1.0,8.6),fade(u,.5,3.4,.2));L('b','c','クラブ',V(-3.1,1.0,8.6),fade(u,.8,3.4,.2));};},
]};
