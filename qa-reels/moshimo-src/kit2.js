import {THREE,scene,cam,renderer,stand,player,pose,makeBall,placeBall,decal,setOp,dmat,cl,ss,lerp,fade,V,ovOp,label,timed,setTri,tri} from './lib.js';
export {player,THREE,scene,cam,pose,makeBall,placeBall,decal,setOp,dmat,cl,ss,lerp,fade,V,setTri,tri};
const fill=new THREE.DirectionalLight(0xeaf2ff,1.25);fill.position.set(-5,9,-20);scene.add(fill);
export const WHITE=0xf4f4f4,YEL=0xffd34d,GRASS=0x4fb350,DARK=0x0b2a18,CY=0x2ec4e6,RED=0xe23b3b,PI=Math.PI;
export const mesh=(g,m)=>{const q=new THREE.Mesh(g,m);scene.add(q);return q;};
export const us=(s=.95)=>{const p=player(0x1f5fbf,0x0d2a4a,0x1f5fbf);p.scale.setScalar(s);return p;};
export const them=(s=.95)=>{const p=player(0xf2f2f2,0xd33b3b,0xf2f2f2);p.scale.setScalar(s);return p;};
export const gkp=(s=.95)=>{const p=player(0xff7a1a,0x111111,0xff7a1a);p.scale.setScalar(s);return p;};
export const at=(p,x,z,ry)=>{p.position.set(x,0,z);if(ry!==undefined)p.rotation.y=ry;return p;};
export const flat=(c,y,o=1)=>{const m=mesh(new THREE.PlaneGeometry(1,1),dmat(c,o));m.rotation.x=-PI/2;m.position.y=y;m.renderOrder=Math.round(y*1000);return m;};
export const setFlat=(m,x,z,w,h)=>{m.position.x=x;m.position.z=z;m.scale.set(w,h,1);return m;};
export function rect(c,w,y){const L=[0,1,2,3].map(()=>flat(c,y));const f=(x,z,W,H)=>{setFlat(L[0],x-W/2,z,w,H+w);setFlat(L[1],x+W/2,z,w,H+w);setFlat(L[2],x,z-H/2,W+w,w);setFlat(L[3],x,z+H/2,W+w,w);};f.op=o=>L.forEach(l=>l.material.opacity=o);return f;}
export function dash(W,H,c,w,y,n,x=0,z=0){for(const s of[-1,1]){const a=Math.round(W/n),b=Math.round(H/n);for(let i=0;i<a;i++)setFlat(flat(c,y),x-W/2+(i+.5)*W/a,z+s*H/2,W/a*.62,w);for(let i=0;i<b;i++)setFlat(flat(c,y),x+s*W/2,z-H/2+(i+.5)*H/b,w,H/b*.62);}}
export const stands=(z,n=3)=>{for(let j=0;j<n;j++){stand(0,z+j*6,0,170);scene.children.at(-1).position.y=3.5+j*7.6;}};
export const look=(p,l)=>{cam.position.copy(p);cam.lookAt(l);};
export const mix=(a,b,k)=>a.clone().lerp(b,k);
export const line=(x,z,w,h,c=WHITE,y=.012)=>setFlat(flat(c,y),x,z,w,h);
export const ringAt=(c,r=.95,R=1.25)=>{const d=decal(new THREE.RingGeometry(r,R,48),c,.08);d.children[0].renderOrder=95;return d;};
export function frame(c,r,o){const m=new THREE.MeshStandardMaterial({color:c,transparent:o<1,opacity:o,roughness:.6,emissive:c,emissiveIntensity:.35});const C=()=>{const q=mesh(new THREE.CylinderGeometry(r,r,1,14),m);q.castShadow=o===1;return q;};const l=C(),rr=C(),t=C();t.rotation.z=PI/2;
  return(w,h,z=0)=>{l.position.set(-w/2,h/2,z);rr.position.set(w/2,h/2,z);l.scale.y=rr.scale.y=h;t.position.set(0,h,z);t.scale.y=w+r*2;};}
export function netOf(){const n=[];for(let i=0;i<=24;i++)n.push(mesh(new THREE.BoxGeometry(.018,1,.018),dmat(0xffffff,.4)));for(let i=0;i<=8;i++)n.push(mesh(new THREE.BoxGeometry(1,.018,.018),dmat(0xffffff,.4)));
  return(w,h,z=.7)=>{for(let i=0;i<=24;i++){n[i].position.set(-w/2+w*i/24,h/2,z);n[i].scale.y=h;}for(let i=0;i<=8;i++){n[25+i].position.set(0,h*i/8,z);n[25+i].scale.x=w;}};}
export function dimBar(c,y){const b=[0,1,2].map(()=>mesh(new THREE.BoxGeometry(1,1,.03),dmat(c,1)));return(x0,x1,op=1)=>{b[0].position.set((x0+x1)/2,y,-.05);b[0].scale.set(Math.abs(x1-x0),.06,1);b[1].position.set(x0,y,-.05);b[2].position.set(x1,y,-.05);b[1].scale.set(.06,.34,1);b[2].scale.set(.06,.34,1);b.forEach(q=>q.material.opacity=op);};}
// ---- 共通の場面 ----
// 導入: 後ろ姿の列
export const intro=(o={})=>()=>{stands(34);for(const s of[-1,1])for(let j=0;j<3;j++){stand(s*(34+j*6),0,PI/2,90);scene.children.at(-1).position.y=3.5+j*7.6;}
  line(0,14,60,.12);line(0,1.2,60,.12);const k=(o.make||(()=>Array.from({length:11},(_,i)=>at(us(.67),(i-5)*.95,0))))();const b=makeBall();placeBall(b,o.bx||0,-1.1);
  const a=o.cam||[V(0,1,-9),V(0,3.6,-15.5),V(0,2.2,4),V(0,4.6,8)];
  return(u,t)=>{const q=ss(0,2,u);look(mix(a[0],a[1],q),mix(a[2],a[3],q));k.forEach((p,i)=>pose(p,{run:.08,phase:t*5+i*1.3,crouch:.05,armsUp:o.up?o.up*ss(.3+i*.04,.8+i*.04,u):0}));};};
// 真上からピッチ: from→to、static は点線で残す
export const pitch=o=>{const f=()=>{const m=Math.max(o.max[1],o.max[0]*1.5)/105;const[W,H]=o.stat;if(o.grow){}else{setFlat(flat(DARK,.02,.5),0,0,W,H);}
  if(!o.grow)dash(W,H,WHITE,1.1,.05,5);else dash(W,H,WHITE,1.1,.12,5);
  const g=flat(GRASS,.06,.95),R=rect(YEL,1.3,.09),mid=flat(YEL,.09),A=rect(YEL,.8,.09),B=rect(YEL,.8,.09);const c=mesh(new THREE.RingGeometry(.93,1.03,64),dmat(YEL,1));c.rotation.x=-PI/2;c.position.y=.09;c.renderOrder=90;
  return(u,t,D,L)=>{const k=ss(1,3,u),e=ss(0,1.1,u),n=o.from.map((a,i)=>lerp(a,o.to[i],k));look(mix(V(0,120,-130),V(0,212,-.5),e),mix(V(0,0,0),V(0,0,7),e));
    const[w,h,pw,ph,cr]=n;setFlat(g,0,0,w,h);R(0,0,w,h);setFlat(mid,0,0,w,.8);A(0,-h/2+ph/2,pw,ph);B(0,h/2-ph/2,pw,ph);c.scale.setScalar(cr);
    o.labs(u,D,L);};};f.env='far';return f;};
export const P11=[68,105,40.3,16.5,9.15],P8=[50,68,29,12,7],PF=[20,40,15,6,3];
// 1人分の広さ
export const square=o=>{const f=()=>{const S=o.stat;if(!o.grow)setFlat(flat(DARK,.015,.45),0,0,S,S);dash(S,S,WHITE,.22,o.grow?.06:.03,1.5);const g=flat(GRASS,.035,.9),R=rect(YEL,.32,.05);
  const me=us(1.5),ops=o.ops.map(()=>them(1.5)),b=makeBall();b.scale.setScalar(2);const r=ringAt(CY);
  return(u,t,D,L)=>{const s=lerp(o.from,o.to,ss(.7,1.7,u));setFlat(g,0,0,s,s);R(0,0,s,s);look(mix(V(0,39,-30),V(0,37,-28.5),ss(0,D,u)),V(0,0,1.6));
    const m=ss(1.3,2.7,u);ops.forEach((p,i)=>{const[x0,z0,x1,z1]=o.ops[i];const x=lerp(x0,x1,m),z=lerp(z0,z1,m),mv=m>0&&m<1&&Math.hypot(x1-x0,z1-z0)>1;at(p,x,z,Math.atan2(-x,-z));pose(p,{run:mv?.85:.1,phase:t*13+i,crouch:.3});L('op'+i,'r','相手',V(x,4.5,z),i===0||o.all?fade(u,.2,D,.25):0);});
    at(me,0,0,lerp(0,.5,m));pose(me,{run:.1,phase:t*6,crouch:.25+.2*m});placeBall(b,.6,.95,.26);setOp(r,.9);L('me','c','キミ',V(0,0,-2.3),fade(u,.2,D,.25));o.labs(u,D,L);};};f.env='mid';return f;};
// 正面からゴール
export const goalCut=o=>()=>{line(0,0,60,.12);stands(16,2);const sw=o.stat;frame(WHITE,.06,.55)(sw[0],sw[1],o.grow?-.02:0);const yk=frame(YEL,.075,1),net=netOf(),top=dimBar(WHITE,Math.max(sw[1],o.to[1])+.5);top(-sw[0]/2,sw[0]/2);
  const yb=flat(YEL,.03),y1=flat(YEL,.03),y2=flat(YEL,.03),gk=gkp(.67);gk.rotation.y=PI;const mx=Math.max(sw[0],o.to[0],o.from[0]),d=mx*2.27;
  return(u,t,D,L)=>{const k=ss(.9,2.1,u),w=lerp(o.from[0],o.to[0],k),h=lerp(o.from[1],o.to[1],k);yk(w,h);net(w,h);const e=d/16.6;setFlat(yb,0,-1.3*e,w,.24*e);setFlat(y1,-w/2,-1.3*e,.1*e,1.3*e);setFlat(y2,w/2,-1.3*e,.1*e,1.3*e);
    pose(gk,{crouch:.75,run:.12,phase:t*7,armsUp:.35});gk.position.set(Math.sin(t*2.4)*.35,0,-.25);look(mix(V(0,2.6*e,-d*1.11),V(0,2.3*e,-d),ss(0,D,u)),V(0,2.2*e,0));o.labs(u,D,L,e);};};

const $=i=>document.getElementById(i);
export function run(E){
  const T=E.T||[0,2,7,11,15,19,22];window.DURATION=T.at(-1);
  $('short').textContent=E.short;$('tt').innerHTML=E.title;const mxl=Math.max(...E.title.replace(/<span>|<\/span>/g,'').split('<br>').map(s=>s.length));$('tt').style.fontSize=Math.min(138,Math.floor(980/mxl))+'px';
  const G=E.cuts.map(f=>{const n=scene.children.length,upd=f();const g=new THREE.Group();scene.children.slice(n).forEach(c=>g.add(c));scene.add(g);g.visible=false;return{g,upd,env:f.env};});
  const names=new Set();const caps=E.caps.map((c,i)=>[T[i+1]+.1+(c[1]||0),i===4?T[6]+.4:T[i+2],c[0]]);
  window.render=t=>{let c=0;for(let i=0;i<6;i++)if(t>=T[i])c=i;const u=t-T[c],D=T[c+1]-T[c];G.forEach((q,i)=>q.g.visible=i===c);
    const env=G[c].env,far=env==='far';scene.fog.near=far?500:env==='mid'?90:c===0?60:45;scene.fog.far=far?900:env==='mid'?220:c===0?140:110;const nr=far?40:env==='mid'?5:.1;if(cam.near!==nr){cam.near=nr;cam.updateProjectionMatrix();}
    const lab={};let cnt=null;G[c].upd(u,t,D,(n,...a)=>{lab[n]=a;names.add(n);},(s,pop=0,yel=false)=>cnt=[s,pop,yel]);
    scene.updateMatrixWorld();cam.updateMatrixWorld();renderer.render(scene,cam);
    for(const n of names){const l=lab[n];l?label(n,...l):label(n,'c','',V(0,0,0),0);}
    ovOp('title',c===0?1-ss(1.85,2,t):0);ovOp('top',c?ss(2,2.25,t):0);const src=(E.src||{})[c];if(src)$('src').textContent=src;ovOp('src',src?1:0);
    document.querySelectorAll('#bar i').forEach((b,j)=>b.style.width=cl((t-T[j+1])/(T[j+2]-T[j+1]))*100+'%');timed('cap',t,caps,'.box');
    const e=$('count');if(cnt){if(e.dataset.s!==cnt[0]){e.innerHTML=cnt[0];e.dataset.s=cnt[0];}e.style.transform=`scale(${1+.28*cnt[1]})`;e.style.color=cnt[2]?'#ffd34d':'#fff';}ovOp('count',cnt?1:0);};
  window.ready=true;
}
