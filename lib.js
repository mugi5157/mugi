import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export {THREE};
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ss=(a,b,t)=>{const x=cl((t-a)/(b-a));return x*x*(3-2*x)};
export const mix=(a,b,k)=>a+(b-a)*k;
export const back=(a,d,t)=>{const x=cl((t-a)/d);if(x<=0)return 0;const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const mc={};
export function M(c,o={}){const k=c+JSON.stringify(o);return mc[k]??=new THREE.MeshStandardMaterial({color:c,roughness:.42,metalness:0,envMapIntensity:.55,...o})}
export function mesh(g,m,x=0,y=0,z=0,p){const a=new THREE.Mesh(g,typeof m==='string'?M(m):m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;p&&p.add(a);return a}
export const box=(w,h,d,m,x,y,z,p,r=.02)=>mesh(new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2.01,h/2.01,d/2.01)),m,x,y,z,p);
export const sph=(r,m,x,y,z,p)=>mesh(new THREE.SphereGeometry(r,32,24),m,x,y,z,p);
export const cyl=(a,b,h,m,x,y,z,p)=>mesh(new THREE.CylinderGeometry(a,b,h,40),m,x,y,z,p);
export const G=(p,x=0,y=0,z=0)=>{const g=new THREE.Group();g.position.set(x,y,z);p&&p.add(g);return g};
export function tex(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');f(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t}
export const F='"Noto Sans CJK JP"';
export function sign(p,txt,w,h,x,y,z,bg='#1c1c20',fg='#fff',o={}){
  const g=G(p,x,y,z);box(w,h,.06,o.frame||bg,0,0,0,g,.015);
  const t=tex(1024,Math.round(1024*h/w),(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
    const ls=txt.split('\n');let fs=H/ls.length*.78;c.font=`900 ${fs}px ${F}`;const mw=Math.max(...ls.map(l=>c.measureText(l).width));if(mw>W*.9){fs*=W*.9/mw;c.font=`900 ${fs}px ${F}`}
    ls.forEach((l,i)=>c.fillText(l,W/2,H/2+(i-(ls.length-1)/2)*fs*1.15+fs*.04))});
  const m=mesh(new THREE.PlaneGeometry(w*.96,h*.94),new THREE.MeshStandardMaterial({map:t,roughness:.5}),0,0,.032,g);m.castShadow=false;return g}
// 2点の間に棒を置く
const Y=V(0,1,0),q0=new THREE.Quaternion();
function between(m,a,b,L){const d=b.clone().sub(a),l=d.length();m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(Y,d.normalize());m.scale.y=l/L}
export function limb(p,r1,r2,l1,l2,m1,m2,end){
  const A=mesh(new THREE.CapsuleGeometry(r1,l1,8,20),m1,0,0,0,p),B=mesh(new THREE.CapsuleGeometry(r2,l2,8,20),m2,0,0,0,p);
  end&&p.add(end);
  return {A,B,end,set(a,t,hint){let d=t.clone().sub(a),D=d.length(),mx=(l1+l2)*.999;if(D>mx){d.multiplyScalar(mx/D);D=mx}const e=a.clone().add(d);
    const u=d.clone().normalize(),x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(0,l1*l1-x*x));
    const n=hint.clone().addScaledVector(u,-hint.dot(u)).normalize();const k=a.clone().addScaledVector(u,x).addScaledVector(n,h);
    between(A,a,k,l1);between(B,k,e,l2);A.scale.y=B.scale.y=1;if(end)end.position.copy(e);return e}}}
export function face(h,o={}){ // 頭 r=.22 の前側
  const ez=o.ez??.195,ex=o.ex??.075,ey=o.ey??.0,er=o.er??.03;const f={};
  f.eL=sph(er,M('#0b0b0d',{roughness:.12}),ex,ey,ez,h);f.eR=sph(er,M('#0b0b0d',{roughness:.12}),-ex,ey,ez,h);
  const bw=o.bw??.085,by=o.by??.07;
  f.bL=box(bw,.028,.03,o.brow||'#141210',ex,ey+by,ez+.005,h,.006);f.bR=box(bw,.028,.03,o.brow||'#141210',-ex,ey+by,ez+.005,h,.006);
  f.mood=(a,up=0)=>{f.bL.rotation.z=a;f.bR.rotation.z=-a;f.bL.position.y=f.bR.position.y=ey+by+up};f.mood(o.mood??-.12);
  f.lid=k=>{f.eL.scale.y=f.eR.scale.y=mix(1,.12,k)};
  if(o.nose!==0)sph(o.nose??.032,h.userData.skin||'#e9bd92',0,ey-.045,ez+.025,h);
  return f}
export function person(p,o={}){
  const g=G(p),skin=o.skin||'#ecc198',top=o.top||'#1f9d61',bot=o.bot||top,shoe=o.shoe||'#f3f3f3';g.userData={};
  const hipY=.84,spine=G(g,0,hipY,0);
  // 胴
  const pts=[[0,-.04],[.17,-.03],[.2,.05],[.205,.25],[.225,.42],[.2,.52],[.1,.565],[0,.57]].map(a=>new THREE.Vector2(...a));
  const torso=mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(28),40),top,0,0,0,spine);torso.scale.set(1.08,1,.74);
  cyl(.07,.08,.12,skin,0,.6,0,spine);
  const head=G(spine,0,.8,.01);head.userData.skin=skin;
  const hm=sph(.22,skin,0,0,0,head);hm.scale.set(.95,1.12,.95);
  for(const s of[1,-1]){const e=sph(.045,skin,s*.212,-.01,0,head);e.scale.set(.5,1,.8)}
  const f=face(head,o.face);
  const armR=.062,mk=()=>G(null);
  const hand=()=>{const h=G(null);sph(.062,o.glove||skin,0,0,0,h);return h};
  const L=limb(spine,armR+.008,armR-.006,.28,.27,typeof top==='string'?M(top):top,o.sleeve==='short'?M(skin):(typeof top==='string'?M(top):top),hand());
  const R=limb(spine,armR+.008,armR-.006,.28,.27,typeof top==='string'?M(top):top,o.sleeve==='short'?M(skin):(typeof top==='string'?M(top):top),hand());
  const ft=()=>{const h=G(null);const s=box(.13,.09,.25,shoe,0,-.03,.05,h,.045);return h};
  const bm=typeof bot==='string'?M(bot):bot;
  const lL=limb(g,.088,.076,.39,.39,bm,bm,ft()),lR=limb(g,.088,.076,.39,.39,bm,bm,ft());
  const inv=new THREE.Matrix4();
  const P={g,spine,head,f,torso,L,R,lL,lR,
    hand(s,v,hint){spine.updateMatrix();inv.copy(spine.matrix).invert();const t=v.clone().applyMatrix4(inv);(s>0?L:R).set(V(s*.255,.46,0),t,hint||V(s*.9,-.6,-.5))},
    foot(s,v,h){(s>0?lL:lR).set(V(s*.1,.84,0),v,h||V(0,0,1))},
    stand(){P.foot(1,V(.12,.075,0));P.foot(-1,V(-.12,.075,0))},
    rest(){P.stand();P.hand(1,V(.36,.78,.06));P.hand(-1,V(-.36,.78,.06))},
    walk(ph,a=.26){for(const s of[1,-1]){const c=ph+(s>0?0:Math.PI);P.foot(s,V(s*.11,.075+Math.max(0,Math.cos(c))*.13,Math.sin(c)*a));P.hand(s,V(s*.34,.86,-Math.sin(c)*a*.9))}g.position.y=Math.abs(Math.sin(ph))*-.02},
    droop(k){spine.rotation.x=k*.62;head.rotation.x=k*.6;f.lid(k);for(const s of[1,-1])P.hand(s,V(s*mix(.36,.3,k),mix(.78,.62,k),mix(.06,.42,k)))}};
  P.rest();return P}
export function hero(p){const h=person(p,{top:'#1f9d61',face:{mood:-.1}});
  const W='#f7f7f4';box(.018,.5,.02,W,0,.24,.158,h.spine,.004); // ファスナー
  // 七三分け
  const hair=M('#1a1613',{roughness:.3});
  const cap=mesh(new THREE.SphereGeometry(.232,40,24,0,Math.PI*2,0,Math.PI*.44),hair,0,.03,-.022,h.head);cap.scale.set(.97,1.08,.98);cap.rotation.x=-.32;
  const a=sph(.13,hair,-.075,.175,.095,h.head);a.scale.set(1.25,.62,.85);a.rotation.z=.32;const b=sph(.09,hair,.13,.175,.08,h.head);b.scale.set(.8,.7,.95);b.rotation.z=-.5;
  // ちょびひげ
  box(.075,.026,.03,hair,0,-.095,.198,h.head,.01);
  for(const s of[1,-1]){box(.012,.3,.02,W,s*.225,.22,.0,h.spine,.004)}
  return h}
export function mochi(p){const g=G(p),b=G(g,0,.34,0);const wm=M('#fdfbf4',{roughness:.5});
  const body=mesh(new RoundedBoxGeometry(.56,.6,.34,10,.15),wm,0,.3,0,b);
  const t=mesh(new RoundedBoxGeometry(.36,.05,.2,6,.024),M('#d79a4b',{roughness:.6}),0,.6,0,b);
  const f=face(b,{ez:.175,ex:.09,ey:.4,er:.033,bw:.1,by:.075,mood:.28,nose:0});
  const mk=()=>{const h=G(null);sph(.065,wm,0,0,0,h);return h};
  const L=limb(b,.05,.046,.17,.17,wm,wm,mk()),R=limb(b,.05,.046,.17,.17,wm,wm,mk());
  const fo=()=>{const h=G(null);box(.13,.08,.2,'#17171a',0,-.02,.03,h,.035);return h};
  const lL=limb(g,.055,.05,.16,.16,wm,wm,fo()),lR=limb(g,.055,.05,.16,.16,wm,wm,fo());
  const tie=G(b,0,.29,.175),rm=M('#d3202b',{roughness:.5});
  const kn=mesh(new THREE.CylinderGeometry(.045,.028,.06,4),rm,0,0,.012,tie);kn.rotation.y=Math.PI/4;kn.scale.z=.7;
  const sh=new THREE.Shape([[-.024,0],[.024,0],[.056,-.21],[0,-.28],[-.056,-.21]].map(a=>new THREE.Vector2(...a)));
  const bl=mesh(new THREE.ExtrudeGeometry(sh,{depth:.012,bevelSize:.004,bevelThickness:.004,bevelSegments:2}),rm,0,-.025,.004,tie);
  for(let i=0;i<3;i++){const s=box(.09-.012*i*0,.016,.006,'#f4d35e',0,-.07-i*.06,.024,tie,.002);s.scale.x=.55+i*.18;s.rotation.z=.35}
  const P={g,b,f,tie,L,R,body,
    hand(s,v,h){(s>0?L:R).set(V(s*.26,.26,.02),v,h||V(s,-.4,-.3))},
    foot(s,v){(s>0?lL:lR).set(V(s*.13,.38,0),v,V(0,0,1))},
    rest(){for(const s of[1,-1]){P.foot(s,V(s*.14,.06,0));P.hand(s,V(s*.38,.02,.05))}},
    walk(ph){for(const s of[1,-1]){const c=ph+(s>0?0:Math.PI);P.foot(s,V(s*.14,.06+Math.max(0,Math.cos(c))*.09,Math.sin(c)*.15));P.hand(s,V(s*.36,.04,-Math.sin(c)*.16))}b.rotation.z=Math.sin(ph)*.07}};
  P.rest();return P}
export function briefcase(p){const g=G(p);box(.34,.24,.09,'#6b3f22',0,-.17,0,g,.02);box(.35,.02,.1,'#caa14a',0,-.12,0,g,.004);const h=mesh(new THREE.TorusGeometry(.05,.012,10,20,Math.PI),'#3b2212',0,-.05,0,g);return g}
export function suitcase(p,c){const g=G(p);box(.34,.46,.2,c,0,-.31,0,g,.05);for(const x of[-.1,0,.1])box(.022,.4,.215,M(c,{roughness:.3}),x,-.31,0,g,.01);
  for(const s of[1,-1]){cyl(.008,.008,.1,'#9aa0a6',s*.06,-.04,0,g);const w=cyl(.03,.03,.03,'#222',s*.12,-.555,.05,g);w.rotation.x=Math.PI/2}
  box(.15,.025,.03,'#222',0,.01,0,g,.01);return g}
export function octopus(p){const g=G(p),m=M('#e4482f',{roughness:.33}),b=G(g);
  const hd=sph(.36,m,0,.98,-.02,b);hd.scale.set(1,1.2,.95);const bs=sph(.3,m,0,.56,0,b);bs.scale.set(1.05,.85,.95);
  const fg=G(b,0,.72,0);const f=face(fg,{ez:.335,ex:.12,ey:.06,er:.045,bw:.13,by:.1,mood:-.18,nose:0});
  const mo=mesh(new THREE.TorusGeometry(.055,.028,14,28),M('#f0725c'),0,-.09,.335,fg);
  const ts=[];for(let i=0;i<8;i++)ts.push(mesh(new THREE.BufferGeometry(),m,0,0,0,g));
  const P={g,b,f,arm(i,e,w=0){const s=i<4?1:-1,k=i%4,a=V(s*.2,.45,.05-.08*k);const c1=V(s*(.4+.1*k),.22-.03*k+w,.12-.1*k),c2=V(e.x+s*.13,e.y-.13,e.z);
    const c=new THREE.CatmullRomCurve3([a,c1,c2,e]);ts[i].geometry.dispose();const N=26,geo=new THREE.TubeGeometry(c,N,.06,12);
    const po=geo.attributes.position,v=V(0,0,0),q=V(0,0,0);for(let j=0;j<=N;j++){const r=mix(1.45,.5,j/N);c.getPointAt(j/N,q);for(let l=0;l<=12;l++){const id=j*13+l;v.fromBufferAttribute(po,id).sub(q).multiplyScalar(r).add(q);po.setXYZ(id,v.x,v.y,v.z)}}
    ts[i].geometry=geo}};return P}
export function ostrich(p){const g=G(p),bd=G(g,0,1.12,0);const bk=M('#26221f',{roughness:.65}),wh=M('#f4f1ea',{roughness:.7}),pk=M('#dcab9a',{roughness:.5});
  const b=sph(.4,bk,0,0,0,bd);b.scale.set(.85,.8,1.2);
  for(const s of[1,-1]){const w=sph(.3,bk,s*.27,.03,-.08,bd);w.scale.set(.35,.75,1.25);for(let i=0;i<4;i++){const q=sph(.09,wh,s*.3,-.06+.02*i,-.32-.06*i,bd);q.scale.set(.5,.8,1.4)}}
  for(let i=0;i<9;i++){const a=i/8*2-1;const q=sph(.11,wh,a*.2,.16-Math.abs(a)*.12,-.5-.05*(1-a*a),bd);q.scale.set(.7,1.1,1.3);q.rotation.x=-.5}
  const nk=mesh(new THREE.BufferGeometry(),pk,0,0,0,g);const hd=G(g);const h=sph(.12,pk,0,0,0,hd);h.scale.set(.85,.85,1.1);
  for(let i=0;i<7;i++){const q=cyl(.004,.008,.09,bk,(i-3)*.018,.12,-.02,hd);q.rotation.z=-(i-3)*.12}
  const be=mesh(new THREE.ConeGeometry(.062,.2,24),M('#eda43c'),0,-.025,.18,hd);be.rotation.x=Math.PI/2;be.scale.set(1.2,1,.5);
  for(const s of[1,-1]){sph(.042,wh,s*.082,.035,.05,hd);sph(.03,M('#0b0b0d',{roughness:.1}),s*.1,.035,.062,hd);const br=box(.02,.02,.09,bk,s*.1,.09,.055,hd,.005);br.rotation.x=.25}
  const fo=()=>{const q=G(null);box(.09,.05,.24,pk,0,-.01,.06,q,.02);return q};
  const l1=limb(g,.07,.035,.52,.52,pk,pk,fo()),l2=limb(g,.07,.035,.52,.52,pk,pk,fo());
  const P={g,bd,hd,neck(e,rx=0,ry=0){const c=new THREE.CatmullRomCurve3([V(0,1.15,.36),V(0,1.32,.6),V(e.x*.5,mix(1.32,e.y,.55),mix(.62,e.z,.4)),V(e.x,e.y-.05,e.z-.03)]);nk.geometry.dispose();nk.geometry=new THREE.TubeGeometry(c,24,.062,14);hd.position.copy(e);hd.rotation.set(rx,ry,0)},
    walk(ph,a=.34){for(const s of[1,-1]){const c=ph+(s>0?0:Math.PI);(s>0?l1:l2).set(V(s*.15,.98,0),V(s*.13,.05+Math.max(0,Math.cos(c))*.24,Math.sin(c)*a),V(0,0,-1))}bd.position.y=1.12+Math.abs(Math.cos(ph))*.03;bd.rotation.z=Math.sin(ph)*.03}};
  P.walk(0,0);P.neck(V(0,1.95,.72));return P}
export function strand(p,m){const s=mesh(new THREE.BufferGeometry(),m,0,0,0,p);s.set=(a,b,r0,r1,rm,sag=0)=>{const c=new THREE.QuadraticBezierCurve3(a,a.clone().add(b).multiplyScalar(.5).add(V(0,-sag,0)),b);s.geometry.dispose();const N=24,g=new THREE.TubeGeometry(c,N,1,16),po=g.attributes.position,v=V(0,0,0),q=V(0,0,0);
  for(let j=0;j<=N;j++){const u=j/N;c.getPointAt(u,q);const e=Math.pow(Math.abs(u*2-1),1.8);const r=mix(rm,u<.5?r0:r1,e);for(let l=0;l<=16;l++){const id=j*17+l;v.fromBufferAttribute(po,id).sub(q).multiplyScalar(r).add(q);po.setXYZ(id,v.x,v.y,v.z)}}g.computeVertexNormals();s.geometry=g};return s}
export function cord(p,c='#2a2a2e',r=.016){const s=mesh(new THREE.BufferGeometry(),c,0,0,0,p);s.set=pts=>{s.geometry.dispose();s.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),50,r,10)};return s}
export function plug(p){const g=G(p);box(.1,.08,.12,'#2a2a2e',0,0,0,g,.02);for(const s of[1,-1])box(.012,.035,.07,M('#d8c27a',{metalness:.8,roughness:.3}),s*.024,0,-.09,g,.003);return g}
export function outlet(p,x,y,z){const g=G(p,x,y,z);box(.2,.28,.03,'#fbfbf8',0,0,0,g,.015);for(const yy of[.06,-.06])for(const s of[1,-1])box(.014,.045,.01,'#333',s*.024,yy,.014,g,.002);return g}
export function world(o={}){const s=new THREE.Scene();s.background=new THREE.Color(o.bg||'#dfe5ea');
  s.add(new THREE.HemisphereLight('#ffffff',o.gnd||'#b9b2a8',o.hemi??1.25));
  const d=new THREE.DirectionalLight(o.sun||'#fff6e8',o.key??1.9);d.position.set(...(o.dir||[-2.6,5.2,4.2]));d.castShadow=true;d.shadow.mapSize.set(2048,2048);
  const e=o.ext||3.6,c=d.shadow.camera;c.left=-e;c.right=e;c.top=e;c.bottom=-e;c.near=.1;c.far=22;d.shadow.bias=-.0004;d.shadow.normalBias=.02;d.shadow.radius=5;
  if(o.at)d.target.position.set(...o.at),d.position.add(d.target.position);s.add(d,d.target);s.userData.sun=d;return s}
export function plane(p,w,h,m,x,y,z,rx=0,ry=0){const a=mesh(new THREE.PlaneGeometry(w,h),m,x,y,z,p);a.rotation.set(rx,ry,0);a.castShadow=false;return a}
export const floor=(p,m,w=14,h=14)=>plane(p,w,h,m,0,0,0,-Math.PI/2);
export const wall=(p,m,z=-1.6,w=14,h=6)=>plane(p,w,h,m,0,h/2,z);
export const tm=(t,o={})=>new THREE.MeshStandardMaterial({map:t,roughness:.6,envMapIntensity:.4,...o});
export const T={
 tatami:r=>tm(tex(512,1024,(g,w,h)=>{g.fillStyle='#c9cf9a';g.fillRect(0,0,w,h);for(let i=0;i<h;i+=5){g.fillStyle=i%10?'#bfc68d':'#d3d8a8';g.fillRect(0,i,w,2)}g.fillStyle='#3f5a3a';g.fillRect(0,0,26,h);g.fillRect(w-26,0,26,h);g.fillStyle='#a8ae7c';g.fillRect(0,0,w,3)},r)),
 wood:(r,a='#c89662',b='#b98450')=>tm(tex(1024,1024,(g,w,h)=>{for(let i=0;i<6;i++){g.fillStyle=i%2?a:b;g.fillRect(i*w/6,0,w/6,h);g.fillStyle='rgba(70,40,15,.35)';g.fillRect(i*w/6,0,3,h);for(let k=0;k<9;k++){g.fillStyle='rgba(90,55,25,.09)';g.fillRect(i*w/6+8+k*18,0,5,h)}g.fillStyle='rgba(70,40,15,.35)';g.fillRect(i*w/6,((i*389)%h),w/6,3)}},r)),
 tile:(r,a='#f3f5f6',l='#cfd6da')=>tm(tex(512,512,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle=l;g.fillRect(0,0,w,8);g.fillRect(0,0,8,h)},r),{roughness:.3})};
export function windowF(p,x,y,z,w=1.1,h=1.2,sky='#a9d8f5'){const g=G(p,x,y,z);plane(g,w,h,new THREE.MeshBasicMaterial({color:sky}),0,0,.01).receiveShadow=false;const f='#ffffff';box(w+.12,.08,.1,f,0,h/2,.03,g);box(w+.16,.08,.16,f,0,-h/2,.05,g);box(.08,h,.1,f,w/2,0,.03,g);box(.08,h,.1,f,-w/2,0,.03,g);return g}
