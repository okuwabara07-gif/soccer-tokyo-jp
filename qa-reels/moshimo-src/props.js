import {THREE,scene,mesh,PI,player} from './kit2.js';
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,...o});
export const sub=fn=>{const n=scene.children.length;const r=fn();const g=new THREE.Group();scene.children.slice(n).forEach(c=>g.add(c));scene.add(g);g.r=r;return g;};
export const box=(w,h,d,c,x=0,y=0,z=0)=>{const m=mesh(new THREE.BoxGeometry(w,h,d),M(c));m.position.set(x,y,z);m.castShadow=true;return m;};
export const cyl=(r,h,c,x=0,y=0,z=0,n=28)=>{const m=mesh(new THREE.CylinderGeometry(r,r,h,n),M(c));m.position.set(x,y,z);m.castShadow=true;return m;};
const wheel=(x,z,r,w)=>{const a=cyl(r,w,0x15181c,x,r,z);a.rotation.z=PI/2;const b=cyl(r*.5,w+.02,0xb9c0c8,x,r,z);b.rotation.z=PI/2;return a;};
// 前は +z
export const racer=(c=0xe23b3b)=>sub(()=>{box(.9,.34,3.1,c,0,.42,-.3);box(.5,.26,1.7,c,0,.38,1.9);box(1.9,.08,.45,0xf4f4f4,0,.2,2.65);box(1.5,.3,1.5,c,0,.42,-.5);box(1.7,.1,.45,0xf4f4f4,0,1.12,-2.1);box(.1,.6,.4,c,.78,.85,-2.1);box(.1,.6,.4,c,-.78,.85,-2.1);box(.34,.5,.9,c,0,.8,-1.1);
  const h=mesh(new THREE.SphereGeometry(.24,24,18),M(0xffd34d));h.position.set(0,.86,-.25);h.castShadow=true;for(const s of[-1,1]){wheel(s*.95,1.65,.4,.36);wheel(s*.95,-1.6,.44,.44);}});
export const wagon=(c=0xf0f0ea)=>sub(()=>{box(1.95,.95,4.7,c,0,.95,0);box(1.8,.85,3.9,c,0,1.8,-.3);box(1.84,.55,3.3,0x22303c,0,1.85,-.3);box(1.6,.55,3.96,0x22303c,0,1.85,-.3);box(1.7,.16,.06,0xffe9a0,0,1.0,2.36);box(1.7,.16,.06,0xd43030,0,1.1,-2.36);for(const s of[-1,1]){wheel(s*.92,1.5,.4,.26);wheel(s*.92,-1.5,.4,.26);}});
export const adult=(c,p=0x33383f)=>{const q=player(c,p,p);q.scale.setScalar(.8);return q;};
export const booth=()=>sub(()=>{box(1.7,2.7,1.7,0x3b8fd0,0,1.35,0);box(1.1,2.1,.06,0xf4f4f4,0,1.1,-.87);box(1.8,.16,1.8,0xf4f4f4,0,2.75,0);});
