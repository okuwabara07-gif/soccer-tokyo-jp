import {intro,V,fade,ss,lerp,mix,look,at,us,pose,line,stands,flat,setFlat,WHITE,YEL,CY,PI,cl,THREE,mesh} from './kit2.js';
import {box,cyl,adult} from './props.js';
const N=[19,50,57,19,5],LB=['〜8千','〜1.2万','〜1.6万','〜2万','2万〜'],X=i=>(2-i)*2.05;
const coin=(c=0xf2b92e,r=.5)=>{const m=cyl(r,.13,c);m.material.metalness=.25;m.material.roughness=.35;return m;};
const bars=()=>{stands(24);return N.map((n,i)=>box(1.55,1,1.2,i===2?0xffd34d:0x3b8fd0,X(i),0,3));};
export default {short:'月謝の差を3年分積んだら',title:'もし月謝の差を<br><span>3年分</span><br>積んだら？',
caps:[['150クラブの<br><em>月会費を並べた</em>'],['真ん中は<br><em>月12,000円</em>'],['差が<br><em>月5,000円</em>なら'],['3年で<br><em>18万円</em>の差',1.7],['比べるなら<br><em>年間の総額</em>で']],
src:{1:'soccer-selection.jp調べ・中学生年代の男子街クラブ',2:'公式サイトで月会費を確認できた150クラブ',3:'コイン1枚＝1,000円',4:'5,000円×12か月×3年'},
cuts:[
 intro({make:()=>{for(let i=0;i<5;i++)for(let j=0;j<4+i*5;j++){const c=coin(0xf2b92e,.62);c.position.set((2-i)*1.5,.07+j*.14,4);}return[at(adult(0x2f8f4a),.75,0),at(us(.67),-.75,0)];},bx:-1.9}),
 ()=>{const b=bars();return(u,t,D,L)=>{b.forEach((m,i)=>{const h=Math.max(.02,N[i]*.09*ss(.4+i*.25,1.3+i*.25,u));m.scale.y=h;m.position.y=h/2;L('n'+i,'w',Math.round(N[i]*ss(.4+i*.25,1.3+i*.25,u))+'',V(X(i),h+.75,3),fade(u,.5+i*.25,D,.2));L('l'+i,i===2?'y s':'c s',LB[i],V(X(i),0,1.2),fade(u,.2,D,.2));});look(mix(V(0,6.2,-19.5),V(0,5.8,-18.4),ss(0,D,u)),V(0,3.1,3));};},
 ()=>{const b=bars();b.forEach((m,i)=>{const h=N[i]*.09;m.scale.y=h;m.position.y=h/2;});const f=box(.14,5.7,.14,0xff7a1a,X(1.5),2.85,2.2);f.material.emissive.set(0xff7a1a);f.material.emissiveIntensity=.5;return(u,t,D,L)=>{const k=ss(.3,.9,u);f.scale.y=Math.max(.01,k);f.position.y=2.85*k;for(let i=0;i<5;i++)L('l'+i,i===2?'y s':'c s',LB[i],V(X(i),0,1.2),1-ss(D-.2,D,u));L('m','o','ここが真ん中',V(X(1.5),6.2,2.2),fade(u,.9,D,.2));look(mix(V(0,5.8,-18.4),V(0,5.6,-17.8),ss(0,D,u)),V(0,3.1,3));};},
 ()=>{stands(20);const A=Array.from({length:10},(_,i)=>coin(0xf2b92e,1.15)),B=Array.from({length:15},(_,i)=>coin(i<10?0xf2b92e:0xe23b3b,1.15));const k=at(us(.67),0,1.6,PI*0);
  return(u,t,D,L)=>{const d=(m,x,i,a)=>{const q=cl((u-a)/.3);m.visible=q>0;m.scale.y=2;m.position.set(x,lerp(7,.13+i*.27,q*q),0);};A.forEach((m,i)=>d(m,2.2,i,.15+i*.08));B.forEach((m,i)=>d(m,-2.2,i,.15+i*.08+(i>9?.5:0)));k.position.set(0,0,2.6);pose(k,{run:.05,phase:t*5});look(mix(V(0,5.4,-16),V(0,5.1,-15),ss(0,D,u)),V(0,2.2,0));L('a','w','月10,000円',V(2.2,0,-2.3),fade(u,.3,D,.2));L('b','w','月15,000円',V(-2.2,0,-2.3),fade(u,.3,D,.2));L('c','r','＋5,000円',V(0,3.5,0),fade(u,2.1,D,.2));};},
 ()=>{stands(24);const S=[];for(let m=0;m<36;m++)for(let j=0;j<5;j++)S.push([m,j,coin(0xe23b3b,.62)]);const k=us(.67);
  return(u,t,D,L,C)=>{let n=0;S.forEach(([m,j,c])=>{const a=.2+m*.052+j*.012,q=cl((u-a)/.22);c.visible=q>0;if(q>=1&&j===4)n++;c.scale.y=1.9;c.position.set((2.5-m%6)*1.5,lerp(6,.13+j*.25,q*q),5.2-Math.floor(m/6)*1.6);});at(k,3.1,-5.2,0);pose(k,{run:.05,phase:t*5,head:.5*Math.sin(t*2)});look(mix(V(0,13,-17),V(0,12.5,-16),ss(0,D,u)),V(0,.4,.8));L('n','r',n+'か月 '+(n*5000).toLocaleString('en-US')+'円',V(-.5,0,-5.4),fade(u,.2,D,.2));};},
 ()=>{stands(24);const T=[['月会費',0xf2b92e,1.7],['遠征費',0x3b8fd0,1.3],['合宿費',0x2f8f4a,1.1],['用具・ウエア',0xff7a1a,.9]];let y=0;const b=T.map(([n,c,h])=>{const m=box(3.6,h-.06,1.8,c,0,0,3);const o={n,m,y:y+h/2};y+=h;return o;});const a=at(adult(0x2f8f4a),1.1,-.4,0),k=at(us(.67),-1.1,-.4,0);
  return(u,t,D,L)=>{b.forEach((o,i)=>{const q=cl((u-(.05+i*.32))/.28);o.m.visible=q>0;o.m.position.y=lerp(o.y+5,o.y,q*q);L('b'+i,i?'w':'y',o.n,V(0,o.y,2),q>=1?1-ss(3.2,3.4,u):0);});pose(a,{run:.04,phase:t*5});pose(k,{run:.04,phase:t*5,armsUp:0});look(mix(V(0,3.8,-12.4),V(0,3.5,-11.4),ss(0,2.8,u)),V(0,2.6,2));};},
]};
