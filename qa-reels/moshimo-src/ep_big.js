import {intro,pitch,goalCut,square,P8,P11,V,fade,ss,lerp,mix,look,at,us,them,gkp,pose,makeBall,placeBall,line,stands,flat,setFlat,rect,WHITE,YEL,GRASS,CY,PI,cl} from './kit.js';
const A=Math.sqrt(105*68/22),B=Math.sqrt(68*50/16);
const v=50/9.45;
const c2=()=>{const l1=flat(WHITE,.05),l2=flat(YEL,.05);setFlat(l1,13,-52.5+34,15,68);l1.material.opacity=.28;setFlat(l2,-13,0,15,105);l2.material.opacity=.38;for(const[x,z]of[[13,-52.5],[13,15.5],[-13,-52.5],[-13,52.5]])setFlat(flat(WHITE,.08),x,z,17,1);const a=us(6.5),b=us(6.5);
 return(u,t,D,L)=>{const T=ss(.4,.5,u)*cl((u-.4)/2.7)*20.2,ta=Math.min(T,68/v),tb=Math.min(T,105/v);at(a,13,-52.5+ta*v,0);at(b,-13,-52.5+tb*v,0);pose(a,{run:ta<68/v&&T>0?.9:.05,phase:t*14,crouch:.1});pose(b,{run:tb<105/v&&T>0?.9:.05,phase:t*14+1,crouch:.1});look(V(0,185,-125),V(0,0,3));
  L('a','w',ta>=68/v?'68m 約13秒':'68m '+Math.floor(ta)+'秒',V(18,0,-62),1*ss(.1,.3,u));L('b','y',tb>=105/v?'105m 約20秒':'105m '+Math.floor(tb)+'秒',V(-18,0,-62),ss(.1,.3,u));};};c2.env='far';
export default {short:'小6が大人のピッチで試合したら',title:'もし小6が<br><span>大人のピッチ</span><br>で試合したら？',
caps:[['広さは<em>約2.1倍</em>に'],['端まで走ると<br>約13秒→<em>約20秒</em>'],['ゴールの面積は<br><em>約1.7倍</em>'],['1人分の広さは<br><em>約1.5倍</em>'],['中学で<br><em>この広さ</em>が待っている']],
src:{2:'小5男子の50m走 全国平均9.45秒から計算',3:'小6=8人制の推奨サイズ／大人=11人制',4:'小6=8人制の推奨サイズ／大人=11人制'},
cuts:[
 intro({make:()=>[at(us(.67),0,0)],bx:.55,cam:[V(0,1.0,-4.2),V(0,4.6,-19),V(0,1.5,4),V(0,5.2,8)]}),
 pitch({stat:[50,68],grow:1,max:P11,from:P8,to:P11,labs:(u,D,L)=>{L('b','w','小6 68m×50m',V(0,0,-17),fade(u,.6,D,.3));L('a','y','大人 105m×68m',V(0,0,-60.5),fade(u,2.7,D,.3));}}),
 c2,
 goalCut({stat:[5,2.15],from:[5,2.15],to:[7.32,2.44],grow:1,labs:(u,D,L,e)=>{L('a','w','小6 5m×2.15m',V(0,3.45,0),fade(u,.2,D,.25));L('b','y','大人 7.32m×2.44m',V(0,0,-3.6*e),fade(u,1.9,D,.25));}}),
 square({stat:B,from:B,to:A,grow:1,ops:[[-5.2,5.4,-9.6,8.8]],labs:(u,D,L)=>{L('a','w','小6 約213㎡',V(0,0,-5.4),fade(u,.3,D,.25));L('b','y','大人 約325㎡',V(0,0,-11.4),fade(u,1.6,D,.25));}}),
 ()=>{stands(60);for(const s of[-1,1])line(s*17,20,.16,90);line(0,18,34,.16);line(0,45,34,.16);const m=at(us(.8),0,0,0),b=makeBall();return(u,t,D)=>{const k=ss(0,2.9,u);const z=lerp(0,2.4,ss(1.2,3.2,u));at(m,0,z,0);pose(m,{run:u>1.2?.5:.06,phase:t*9,crouch:.12,head:.6*Math.sin(cl(u,0,1.2)/1.2*2*PI)});placeBall(b,.25,z+.7);look(mix(V(0,2.4,-5.4),V(0,8.2,-15),k),mix(V(0,1.6,6),V(0,2.2,14),k));};},
]};
