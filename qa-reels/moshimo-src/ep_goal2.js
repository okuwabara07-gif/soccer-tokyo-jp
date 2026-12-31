import {intro,goalCut,V,fade,ss,lerp,mix,look,at,us,them,gkp,pose,makeBall,placeBall,line,stands,frame,netOf,dimBar,flat,setFlat,WHITE,YEL,CY,RED,PI,rect,dmat,mesh,THREE,setTri,tri,cl} from './kit.js';
export default {short:'ゴールの幅が2倍だったら',title:'もしゴールの<br><span>幅が2倍</span><br>だったら？',
caps:[['ゴールの幅は<br><em>5m→10m</em>'],['真ん中から端まで<br><em>2.5m→5m</em>'],['端に打たれると<br><em>届きにくい</em>'],['4m前に出ると<br>守る幅は<em>約3分の2</em>'],['だからGKは<br><em>「立つ場所」</em>が効く']],
src:{1:'5m＝8人制（U-12）の推奨サイズ',4:'12m正面からのシュートで計算'},
cuts:[
 intro({make:()=>{frame(YEL,.075,1)(10,2.15,7);netOf()(10,2.15,7.7);return[at(gkp(.67),0,5.6)];},bx:.0,cam:[V(0,1.4,-8),V(0,3.2,-14.5),V(0,1.6,6),V(0,3.9,8)]}),
 goalCut({stat:[5,2.15],from:[5,2.15],to:[10,2.15],grow:1,labs:(u,D,L,e)=>{L('a','w','いま 5m',V(0,3.35,0),fade(u,.2,D,.25));L('b','y','2倍 10m',V(0,0,-3.6*e),fade(u,1.9,D,.25));}}),
 ()=>{line(0,0,60,.12);stands(16,2);frame(YEL,.075,1)(10,2.15);netOf()(10,2.15);const a=dimBar(WHITE,2.75),b=dimBar(YEL,4.0),g=gkp(.67);g.rotation.y=PI;
  return(u,t,D,L)=>{a(0,2.5*ss(.2,.8,u));b(0,5*ss(1.2,2.2,u),ss(1.1,1.3,u));const k=ss(1.2,2.6,u),x=5*k*.92;at(g,x,-.3,k>0&&k<1?PI/2:PI);pose(g,{run:k>0&&k<1?.8:.1,phase:t*13,crouch:.4,armsUp:.3});look(V(0,2.9,-20.5),V(0,2.9,0));
   L('a','w','いま 2.5m',V(1.25,3.2,0),fade(u,.4,D,.25));L('b','y','2倍 5m',V(2.5,4.45,0),fade(u,1.6,D,.25));};},
 ()=>{line(0,0,60,.12);stands(16,2);frame(YEL,.075,1)(10,2.15);netOf()(10,2.15);const g=gkp(.67),s=us(.75),b=makeBall();b.scale.setScalar(1.3);at(s,1.2,-11,0);
  return(u,t,D,L)=>{const v=u%1.95,n=u>=1.95?-1:1,k=ss(.75,1.35,v),kk=v<.75?ss(.5,.75,v):1-ss(.75,1.0,v);const gx=n*2.6*ss(.95,1.6,v);at(g,gx,-.4,PI);g.rotation.z=n*-1*.95*ss(1.05,1.5,v)*-1;g.position.y=.15*Math.sin(PI*ss(1.0,1.6,v));pose(g,{crouch:.6*(1-k),armsUp:1*ss(.95,1.3,v),run:.1,phase:t*7});
   pose(s,{run:.1,phase:t*6,kick:-1.0*kk,crouch:.15});placeBall(b,lerp(1.1,n*4.45,k),lerp(-10.3,.45,k),lerp(.17,.75,k));look(V(0,4.4,-20.5),V(0,1.9,0));L('g','o','GK',V(gx,1.9,-.4),fade(u,.1,D,.2)*(1-ss(1.5,1.8,v)*.0));};},
 ()=>{const Z=9;line(0,Z,60,.12);frame(YEL,.09,1)(10,2.15,Z);netOf()(10,2.15,Z+.7);const c=mesh(new THREE.BufferGeometry(),dmat(YEL,.32));c.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,.02,Z-12,-5,.02,Z,5,.02,Z]),3));const s=them(1.1),g=gkp(1.1),b=makeBall();b.scale.setScalar(1.5);at(s,0,Z-12.9,0);const w=flat(RED,.06);stands(30,2);
  return(u,t,D,L)=>{const k=ss(.9,2.2,u),z=Z-4*k,W=10*(12-4*k)/12;at(g,0,z,PI);pose(g,{run:k>0&&k<1?.6:.1,phase:t*11,crouch:.45,armsUp:.6});pose(s,{run:.08,phase:t*5,crouch:.2});placeBall(b,.15,Z-12,.2);setFlat(w,0,z-.0,W,.42);look(mix(V(0,23,-16),V(0,22,-15),ss(0,D,u)),V(0,0,5.2));
   L('g','r',k<.5?'守る幅 10m':'守る幅 約6.7m',V(0,0,z-1.9),fade(u,.2,D,.25));L('s','w','シュート',V(-3.4,0,Z-12.9),fade(u,.3,D,.25));};},
 ()=>{stands(26);line(0,12,60,.12);line(0,-1.4,60,.12);const g=gkp(.9),s=them(.9),b=makeBall();
  return(u,t,D)=>{const k=ss(.5,1.5,u),z=lerp(-1.2,1.2,k);at(g,0,z,0);pose(g,{run:k>0&&k<1?.6:.08,phase:t*11,crouch:.45*k+.15,armsUp:.7*k});at(s,0,lerp(10.5,8.6,ss(0,2.6,u)),PI);pose(s,{run:.55,phase:t*9,crouch:.2});placeBall(b,.3,lerp(9.7,7.8,ss(0,2.6,u)));look(mix(V(1.6,3.7,-8.4),V(1.6,3.2,-6.6),ss(0,2.6,u)),V(0,1.7,4));};},
]};
