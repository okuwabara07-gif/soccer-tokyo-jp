import {intro,V,fade,ss,lerp,mix,look,at,us,them,gkp,pose,makeBall,placeBall,line,stands,flat,setFlat,rect,frame,WHITE,YEL,RED,CY,GRASS,PI,cl,ringAt,setOp,dmat,mesh,THREE,dash} from './kit.js';
// 攻撃は +z のゴールへ
const half=()=>{stands(24);line(0,13,18,.14);line(-9,-2,.14,30);line(9,-2,.14,30);rect(WHITE,.12,.012)(0,10.4,10,5.2);frame(WHITE,.08,1)(5,2.15,13);};
const mv=(p,x0,z0,x1,z1,k,t,i,rest)=>{const m=k>0&&k<1;at(p,lerp(x0,x1,k),lerp(z0,z1,k),m?Math.atan2(x1-x0,z1-z0):rest);pose(p,{run:m?.8:.1,phase:t*12+i,crouch:.25});};
const DF=[[-4.5,1],[0,.4],[4.5,1]],FW=[[-2.4,-.6],[2.4,-.6]];
// 全体図用の丸
const dot=(c,s=1.7)=>{const d=mesh(new THREE.CircleGeometry(s,32),dmat(c,1));d.rotation.x=-PI/2;d.position.y=.12;d.renderOrder=120;const e=mesh(new THREE.RingGeometry(s,s*1.25,32),dmat(c===0x1f5fbf?0xffffff:RED,1));e.rotation.x=-PI/2;e.position.y=.12;e.renderOrder=121;return(x,z)=>{d.position.x=e.position.x=x;d.position.z=e.position.z=z;};};
const board=()=>{setFlat(flat(GRASS,.02,.9),0,0,50,68);rect(WHITE,.8,.05)(0,0,50,68);setFlat(flat(WHITE,.05),0,0,50,.6);rect(WHITE,.6,.05)(0,28,29,12);rect(WHITE,.6,.05)(0,-28,29,12);
 return{u:Array.from({length:8},()=>dot(0x1f5fbf)),t:Array.from({length:8},()=>dot(0xf2f2f2))};};
// 間延び / 近い の配置（青は上へ攻める）
const UW=[[0,-32],[-10,-24],[0,-25.5],[10,-24],[-14,-20],[-6,25],[6,26],[13,22]],TW=[[0,32],[-6,28.6],[6,29],[13,25.5],[-13,21],[-8,-21],[1,-22],[11,-20.5]];
const UN=[[0,-27],[-12,-9],[0,-11],[12,-9],[-9,1],[9,1],[-4,9],[6,9]],TN=[[0,28],[-12,11],[0,12],[12,11],[-9,4.5],[9,4.5],[-4,-4],[5,-4.5]];
const c3=()=>{const b=board(),z=flat(YEL,.06,0);setFlat(z,0,0,50,34);return(u,t,D,L)=>{look(V(0,168,-.5),V(0,0,8));const k=ss(.2,1.4,u);b.u.forEach((f,i)=>f(lerp(UN[i][0],UW[i][0],k)+.3*Math.sin(t*3+i),lerp(UN[i][1],UW[i][1],k)));b.t.forEach((f,i)=>f(lerp(TN[i][0],TW[i][0],k)+.3*Math.sin(t*3+i*2),lerp(TN[i][1],TW[i][1],k)));z.material.opacity=.42*ss(1.4,1.9,u);L('a','y','ガラ空き',V(0,0,0),fade(u,1.6,D,.25));};};c3.env='far';
const c4=()=>{const b=board(),l=flat(RED,.09,0);return(u,t,D,L)=>{look(V(0,168,-.5),V(0,0,8));const k=ss(.5,1.8,u);b.u.forEach((f,i)=>f(lerp(UW[i][0],UN[i][0],k)+.3*Math.sin(t*3+i),lerp(UW[i][1],UN[i][1],k)));b.t.forEach((f,i)=>f(lerp(TW[i][0],TN[i][0],k)+.3*Math.sin(t*3+i*2),lerp(TW[i][1],TN[i][1],k)));setFlat(l,0,lerp(29,12,k),50,.9);l.material.opacity=ss(.1,.4,u);L('a','r','オフサイドの線',V(15,0,lerp(29,12,k)+4.8),fade(u,.3,D,.25));};};c4.env='far';
export default {short:'オフサイドがなかったら',title:'もし<br><span>オフサイド</span><br>がなかったら？',
caps:[['ゴール前で<br><em>ずっと待てる</em>'],['守る人も<br>ついて<em>下がる</em>'],['真ん中が<em>スカスカに</em>'],['オフサイドがあると<br><em>全員が近づく</em>'],['だから<br><em>「線」を見て</em>走り出す']],
src:{3:'動きのイメージ図です',4:'動きのイメージ図です'},
cuts:[
 intro({make:()=>{frame(WHITE,.07,1)(5,2.15,9);return[at(us(.67),-1,5.6),at(us(.67),1,5.6),at(gkp(.67),0,8.4,PI)];},cam:[V(0,1.4,-3.5),V(0,3.4,-13),V(0,1.6,7),V(0,3.9,8)]}),
 ()=>{half();const d=DF.map(()=>them(1.1)),f=FW.map(()=>us(1.1)),g=at(gkp(1.1),0,12.2,PI),b=makeBall(),m=us(1.1),r=FW.map(()=>ringAt(CY));b.scale.setScalar(1.5);
  return(u,t,D,L)=>{const k=ss(.9,2.4,u);DF.forEach((p,i)=>mv(d[i],...p,...p,0,t,i,PI));FW.forEach((p,i)=>{mv(f[i],...p,i?1.7:-1.7,10.2,ss(.9+i*.2,2.4+i*.2,u),t,i,PI);r[i].position.copy(f[i].position);setOp(r[i],.9);L('f'+i,'c','青',V(f[i].position.x,3.1,f[i].position.z),0);});pose(g,{crouch:.4,run:.1,phase:t*6,armsUp:.4});at(m,0,-9,0);pose(m,{run:.1,phase:t*5,crouch:.2});placeBall(b,.3,-8.2,.2);look(mix(V(0,20,-24),V(0,20,-22.5),ss(0,D,u)),V(0,0,7));
   L('a','c','待ち伏せ',V(0,4.2,11.2),fade(u,2.5,D,.25));L('b','r','守る人',V(0,3.6,.4),fade(u,.3,2.2,.25));};},
 ()=>{half();const d=DF.map(()=>them(1.1)),f=FW.map((p,i)=>at(us(1.1),i?1.7:-1.7,10.2,PI)),g=at(gkp(1.1),0,12.2,PI),b=makeBall(),m=at(us(1.1),0,-9,0);b.scale.setScalar(1.5);const T2=[[-3.2,9.2],[0,8.9],[3.2,9.2]];const y=flat(YEL,.02,0);setFlat(y,0,0,17.6,14);
  return(u,t,D,L)=>{DF.forEach((p,i)=>mv(d[i],...p,...T2[i],ss(.5+i*.12,1.7+i*.12,u),t,i,PI));f.forEach((p,i)=>pose(p,{run:.1,phase:t*6+i,crouch:.2,armsUp:.3}));pose(g,{crouch:.4,run:.1,phase:t*6,armsUp:.4});pose(m,{run:.1,phase:t*5,crouch:.2});placeBall(b,.3,-8.2,.2);y.material.opacity=.4*ss(2,2.5,u);look(V(0,20,-22.5),V(0,0,7));L('a','y','間が空く',V(0,0,0),fade(u,2.1,D,.25));};},
 c3,c4,
 ()=>{stands(26);const l=flat(RED,.03,.95);setFlat(l,0,5.2,40,.2);const f=us(.9),d1=at(them(.9),2.0,5.2,PI),d2=at(them(.9),-2.1,5.2,PI),b=makeBall();
  // パスが出た瞬間(1.1秒)は線の手前。その後に抜ける
  return(u,t,D,L)=>{const k=u<1.1?0:ss(1.1,2.8,u),z=lerp(3.0,9.5,k),x=lerp(-.2,-.5,k);at(f,x,z,0);pose(f,{run:k>0?.95:.12,phase:t*14,crouch:.3,head:k?0:.8*Math.sin(cl(u,0,1)*2*PI)});for(const p of[d1,d2])pose(p,{run:.15,phase:t*8,crouch:.35});const q=ss(1.1,2.7,u);placeBall(b,lerp(2.4,-1.5,q),lerp(-1,10.6,q),.13+Math.sin(PI*q)*.5);look(mix(V(0,4.8,-7.6),V(0,4.6,-6.4),ss(0,2.6,u)),V(0,1.3,6));L('a','r','相手',V(2.0,2.6,5.2),fade(u,.2,1.6,.2));L('b','r','相手',V(-2.1,2.6,5.2),fade(u,.2,1.6,.2));};},
]};
