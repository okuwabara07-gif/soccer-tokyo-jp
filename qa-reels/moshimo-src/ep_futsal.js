import {intro,pitch,square,P11,PF,V,fade,ss,lerp,mix,look,at,us,them,gkp,pose,makeBall,placeBall,line,stands,flat,setFlat,rect,WHITE,YEL,GRASS,DARK,CY,PI,cl,ringAt,setOp} from './kit.js';
const A=Math.sqrt(105*68/22),F=Math.sqrt(800/22);
const H=(i,k)=>{const s=Math.sin(i*127.1+k*311.7)*43758.5453;return s-Math.floor(s);};
const sq=(u,D,L)=>{L('a','w','11人制 約325㎡',V(0,0,-11.2),fade(u,.3,D,.25));L('b','y','約36㎡',V(0,0,-5.7),fade(u,1.7,D,.25));};
export default {short:'W杯がフットサルの広さだったら',title:'もしW杯が<br><span>フットサルの広さ</span><br>だったら？',
caps:[['広さは<em>約9分の1</em>に'],['そこに<em>22人</em>'],['1人分の広さは<br><em>約6m四方</em>'],['四方から<br><em>すぐ来る</em>'],['だから<br><em>「最初のタッチ」</em>が命']],
src:{2:'11人制の22人が40m×20mに入った場合',3:'11人制 105×68m／フットサル 40×20m',4:'動きのイメージ図です'},
cuts:[
 intro({make:()=>{const k=[];for(let r=0;r<2;r++)for(let i=0;i<11;i++)k.push(at(r?them(.67):us(.67),(i-5)*.72+(r?.36:0),r*.95));return k;}}),
 pitch({stat:[68,105],max:P11,from:P11,to:PF,labs:(u,D,L)=>{L('a','w','11人制 105m×68m',V(0,0,-60.5),fade(u,.9,D,.3));L('b','y','40m×20m',V(0,0,-28),fade(u,2.7,D,.3));}}),
 (()=>{const f=()=>{setFlat(flat(GRASS,.012,.55),0,0,20,40);rect(YEL,.22,.03)(0,0,20,40);line(0,0,20,.14,YEL,.03);const k=[];for(let i=0;i<22;i++){const c=i%4,r=Math.floor(i/4);const x=-7.4+c*4.9+(H(i,1)-.5)*2.2+(r===5?2.4:0),z=-16.5+r*6.4+(H(i,2)-.5)*2.6;k.push(at((i*7+r)%2?them(1.15):us(1.15),x,z,H(i,3)*6.28));}
  return(u,t,D,L,C)=>{look(mix(V(0,56,-38),V(0,53,-36),ss(0,D,u)),V(0,0,-.6));let n=0;k.forEach((p,i)=>{const q=ss(.25+i*.07,.45+i*.07,u);if(q>.5)n++;p.visible=q>.02;p.scale.setScalar(1.15*q*(1+.3*Math.sin(PI*q)));pose(p,{run:.45,phase:t*9+i,crouch:.2});});};};f.env='mid';return f;})(),
 square({stat:A,from:A,to:F,ops:[[-9.6,9.0,-4.2,4.0]],labs:sq}),
 ()=>{setFlat(flat(GRASS,.035,.9),0,0,F,F);rect(YEL,.2,.05)(0,0,F,F);const me=us(1.15),o=[[-9,7,-1.5,1.4],[9,6,1.6,1.2],[-8,-6.5,-1.8,-.9],[8,-7,1.8,-.9]],p=o.map(()=>them(1.15)),b=makeBall();b.scale.setScalar(1.5);const r=ringAt(CY);
  return(u,t,D,L)=>{look(mix(V(0,20,-17),V(0,17,-14.5),ss(0,D,u)),V(0,0,1.4));pose(me,{run:.1,phase:t*6,crouch:.4,head:.8*Math.sin(u*4)});placeBall(b,.35,.75,.2);setOp(r,.9);o.forEach((q,i)=>{const k=ss(.5+i*.35,1.6+i*.35,u),x=lerp(q[0],q[2],k),z=lerp(q[1],q[3],k);at(p[i],x,z,Math.atan2(-x,-z));pose(p[i],{run:k<1?.9:.12,phase:t*14+i,crouch:.35});});L('me','c','キミ',V(0,0,-2.3),fade(u,.2,D,.25));};},
 ()=>{stands(24);line(0,11,60,.12);const m=us(.9),d=them(.9),b=makeBall();
  // ボールが届く→相手と逆（画面右）へ最初のタッチ
  return(u,t,D,L)=>{const a=ss(.1,1.1,u),k=ss(1.1,2.3,u);const x=lerp(0,-1.9,ss(1.25,2.6,u)),z=lerp(0,1.9,ss(1.25,2.6,u));at(m,x,z,-.75*ss(1.1,1.5,u));pose(m,{run:u>1.3?.75:.08,phase:t*12,crouch:.3,kick:-.5*(u<1.1?ss(.9,1.1,u):1-ss(1.1,1.4,u)),head:u<.8?.6*Math.sin(u/.8*2*PI):0});placeBall(b,u<1.1?lerp(-.6,-.2,a):lerp(-.2,-2.7,k),u<1.1?lerp(9,.65,a):lerp(.65,3.0,k));const q=ss(.3,1.7,u);at(d,lerp(3.0,1.2,q),lerp(7.5,2.3,q),PI+.4);pose(d,{run:q<1?.85:.2,phase:t*13,crouch:.35});look(mix(V(0,3.7,-8.4),V(-.4,3.2,-7),ss(0,2.6,u)),V(-.3,1.6,4));L('a','r','相手',V(d.position.x,2.6,d.position.z),fade(u,.2,D,.2));};},
]};
