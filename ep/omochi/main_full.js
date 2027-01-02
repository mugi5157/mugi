import {THREE,V,cl,ss,mix,back,M,mesh,box,sph,cyl,G,tex,F,sign,person,hero,mochi,briefcase,suitcase,octopus,ostrich,strand,cord,plug,outlet,world,plane,floor,wall,tm,T,windowF,face,limb} from './lib.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const W=1080,H=1920;
const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NoToneMapping;
const env=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
const C=new THREE.PerspectiveCamera(33,W/H,.05,60);
const cam=(p,t,roll=0)=>{C.position.set(...p);C.lookAt(...t);C.rotateZ(roll);C.fov=33;C.updateProjectionMatrix()};
const L3=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
const cv=document.createElement('canvas');cv.width=W;cv.height=H;document.body.append(cv);const g2=cv.getContext('2d');
const TM=await (await fetch('timing.json')).json();
const blink=t=>{const x=(t*.55)%1;return x<.05?1:0};

/* ---------- 和室 ---------- */
function washitsu(o={}){const s=world({bg:'#efe6d6',gnd:'#c8bd9c',...o});floor(s,T.tatami([5,3]));wall(s,'#e9dcc0',-1.7);
  // 障子
  for(const x of[-1.55,-.5,.55,1.6]){plane(s,.98,2.1,new THREE.MeshStandardMaterial({color:'#fffdf6',emissive:'#fff6df',emissiveIntensity:.25}),x,1.12,-1.66);
    for(let i=0;i<4;i++)box(.02,2.1,.03,'#7a4f2c',x-.49+i*.327,1.12,-1.64,s,.003);for(let i=0;i<6;i++)box(.98,.02,.03,'#7a4f2c',x,.07+i*.42,-1.64,s,.003)}
  box(6,.1,.08,'#6b4526',0,2.24,-1.63,s,.01);return s}
function bowl(p,x,y,z,sc=1){const g=G(p,x,y,z);g.scale.setScalar(sc);
  const pr=[[0,0],[.16,0],[.17,.05],[.14,.07],[.3,.16],[.4,.32],[.43,.46],[.41,.46],[.37,.32],[.27,.19],[0,.14]].map(a=>new THREE.Vector2(...a));
  mesh(new THREE.LatheGeometry(pr,64),M('#8e1b1b',{roughness:.22,side:THREE.DoubleSide}),0,0,0,g);
  const so=mesh(new THREE.CircleGeometry(.4,48),M('#c98f45',{roughness:.12}),0,.385,0,g);so.rotation.x=-Math.PI/2;so.castShadow=false;
  for(const [a,c] of[[.5,'#ef7a2d'],[2.4,'#ef7a2d'],[4.1,'#ef7a2d']]){const k=cyl(.075,.075,.03,c,Math.cos(a)*.27,.395,Math.sin(a)*.27,g)}
  for(const a of[1.4,3.3,5.3]){const k=sph(.07,'#4d8f3a',Math.cos(a)*.28,.39,Math.sin(a)*.28,g);k.scale.set(1.2,.35,.8)}
  for(const [x,z,c] of[[.12,-.28,'#ff9db4'],[-.24,-.12,'#ff9db4']]){const k=cyl(.085,.085,.04,'#fff',x,.4,z,g);cyl(.06,.06,.043,c,x,.4,z,g)}
  return g}
const S={};
S.table=()=>{const s=washitsu();box(1.9,.07,1.0,'#a9743f',0,.68,.35,s,.03);for(const x of[-.85,.85])box(.09,.66,.09,'#8a5b2e',x,.33,.7,s);
  const h=hero(s);h.g.position.set(0,.0,-.42);const bw=bowl(s,0,.715,.42,.95);const m=mochi(s);m.g.scale.setScalar(.72);
  const ch=[box(.012,.012,.42,'#7d1f1f',0,0,0,h.head,.004),box(.012,.012,.42,'#7d1f1f',.03,0,0,h.head,.004)];ch.forEach(c=>c.visible=false);
  const drops=[...Array(14)].map((_,i)=>sph(.018+.012*(i%3)/2,M('#d9a157',{roughness:.1}),0,-9,0,s));
  const steam=[...Array(6)].map(()=>{const q=sph(.07,new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.25}),0,0,0,s);q.castShadow=false;return q});
  return {s,h,m,u(t){const r=back(.5,.55,t);m.g.visible=t>.5;m.g.position.set(0,1.02,.42);m.g.scale.setScalar(Math.max(.02,.72*r));m.rest();
    const k=ss(1.65,1.85,t);const yk=t<2.75?Math.sin(t*22)*.02*k:0;
    if(k>0){m.tie.visible=true;const gr=back(1.72,.3,t);m.tie.scale.set(1,cl(gr,.01,2),1);m.hand(1,V(mix(.38,.08,k),mix(.02,.27+yk,k),mix(.05,.26,k)),V(1,-.2,0));m.hand(-1,V(mix(-.38,-.06,k),mix(.02,.12-yk*1.6,k),mix(.05,.28,k)),V(-1,-.2,0));m.b.rotation.z=yk*1.5}
    else{m.tie.visible=false;for(const q of[1,-1])m.hand(q,V(q*.42,mix(-.1,.42,ss(.55,.8,t)*(1-ss(1.1,1.4,t))),.05))}
    m.f.lid(blink(t+.6));
    drops.forEach((d,i)=>{const a=i*2.4,q=(t-.55)*1.0;if(q>0&&q<.8){d.position.set(Math.cos(a)*(.2+q*.8),1.1+q*(2.1+i%4*.35)-q*q*5,.42+Math.sin(a)*(.2+q*.6))}else d.position.y=-9});
    steam.forEach((q,i)=>{const z=(t*.5+i/6)%1;q.position.set(Math.sin(i*2+t)*.25,1.15+z*.8,.3);q.scale.setScalar(.6+z*1.6);q.material.opacity=.16*(1-z)*(t<1.65?1:0)});
    const sh=ss(.55,.75,t);h.head.position.z=.01-sh*.04;h.spine.rotation.x=.1-sh*.2;h.f.mood(mix(-.1,-.3,sh),sh*.035);h.f.lid(blink(t));
    h.hand(1,V(.42,.86,.5));h.hand(-1,V(-.42,.86,.5));
    if(t<1.65)cam(L3([.25,1.75,3.75],[.1,1.68,3.35],ss(0,1.65,t)),[0,1.2,0]);else{h.g.position.set(-.5,.0,-.62);h.spine.rotation.z=.1;h.head.rotation.y=.3;cam(L3([.35,1.5,3.1],[.22,1.46,2.7],ss(1.65,3.3,t)),[-.06,1.34,.2])}}}};
/* ---------- 台所 ---------- */
S.kitchen=()=>{const s=world({bg:'#dcebee'});floor(s,T.wood([2,2]));wall(s,T.tile([14,6]),-1.5);
  box(2.0,.85,.6,'#f7f4ee',-1.7,.425,-1.2,s);box(2.06,.05,.66,'#9aa3a8',-1.7,.88,-1.18,s);for(let i=0;i<3;i++)box(.3,.02,.02,'#888',-2.35+i*.65,.7,-.88,s,.005);
  const pot=cyl(.17,.17,.2,'#c8322b',-1.1,1.0,-1.15,s);sph(.03,'#222',-1.1,1.13,-1.15,s);
  const f=G(s,.9,0,-.3);f.rotation.y=-Math.PI/2+.35;const ft=G(f,0,.02,0);const wm=M('#f6f8f9',{roughness:.25});box(.86,1.78,.68,wm,0,.92,-.02,ft,.05);
  const d1=G(ft,-.42,1.2,.33);box(.84,1.12*.5+.55-.45,.06,wm,.42,.24,.02,d1,.03);const d2=box(.84,1.05,.06,wm,0,.58,.35,ft,.03);
  box(.03,.36,.05,'#a7b0b6',.78,.2,.07,d1,.012);box(.03,.42,.05,'#a7b0b6',.36,.72,.4,ft,.012);
  plane(ft,.76,.55,new THREE.MeshBasicMaterial({color:'#fff3b8'}),0,1.44,.325);for(let i=0;i<3;i++)sph(.06,['#e23b2f','#f2b632','#5aa845'][i],-.2+i*.2,1.28,.33,ft);
  box(.12,.16,.01,'#ffe27a',.16,.12+.1,.055,d1,.003);sph(.025,'#e23b2f',.16,.3,.06,d1);
  const h=hero(s);h.g.position.set(-.8,0,.12);h.g.rotation.y=Math.PI/2-.35;
  return {s,h,u(t){const b1=ss(3.65,4.05,t)*(1-ss(4.5,4.85,t)),b2=ss(5.0,5.3,t);const b=Math.max(b1,b2)-.0;h.spine.rotation.x=b*.75;h.head.rotation.x=-b*.12;
     h.hand(1,V(mix(.36,.16,b),mix(.78,.74,b),mix(.06,.3,b)));h.hand(-1,V(mix(-.36,-.16,b),mix(.78,.74,b),mix(.06,.3,b)));h.f.lid(blink(t+.3));
     const fb=ss(5.25,5.6,t);ft.rotation.x=fb*.36+(t>5.6?Math.sin((t-5.6)*20)*.012*Math.exp(-(t-5.6)*4):0);
     const tk=t>4.35&&t<5.2?Math.abs(Math.sin((t-4.35)*13)):0;d1.rotation.y=-tk*.55;
     if(t<4.9)cam(L3([-.2,1.4,6.2],[.0,1.35,5.6],ss(3.3,4.9,t)),[.05,1.02,-.1]);else cam(L3([-.6,1.2,6.0],[-.35,1.1,5.5],ss(4.9,6.6,t)),[-.02,.98,0])}}};
/* ---------- 箸 → 相撲 ---------- */
S.sumo=()=>{const s=washitsu({ext:4});
  const doh=G(s);cyl(1.75,1.8,.05,'#d9b27a',0,.0,0,doh);const tr=mesh(new THREE.TorusGeometry(1.45,.055,14,80),'#e6cf97',0,.04,0,doh);tr.rotation.x=Math.PI/2;for(const z of[-.25,.25])box(.5,.02,.06,'#fff',0,.03,z,doh,.004);
  const h=hero(s);const m=mochi(s);const bc=briefcase(s);const wood=M('#8d2a22',{roughness:.3});const c1=cyl(.018,.032,1.7,wood,0,0,0,s),c2=cyl(.018,.032,1.7,wood,0,0,0,s);
  const st=strand(s,M('#fdfbf4',{roughness:.5,side:THREE.DoubleSide}));
  // 行司
  const y=person(s,{top:'#6a3fa0',bot:'#6a3fa0',shoe:'#f7f7f2',face:{mood:.32,by:.075,bw:.1},skin:'#e6b88c'});
  const rb=mesh(new THREE.LatheGeometry([[.2,0],[.24,-.2],[.33,-.5],[.38,-.74]].map(a=>new THREE.Vector2(...a)),40),M('#6a3fa0',{side:THREE.DoubleSide}),0,.02,0,y.spine);
  const ob=mesh(new THREE.CylinderGeometry(.245,.225,.1,40),'#e7b93c',0,.06,0,y.spine);ob.scale.z=.8;for(let i=0;i<10;i++){const a=i/10*6.283;sph(.035,'#e7b93c',Math.sin(a)*.315,-.45,Math.cos(a)*.315,y.spine).scale.z=.5}
  for(const q of[1,-1]){const k=box(.05,.42,.02,'#e7b93c',q*.06,.36,.165,y.spine,.004);k.rotation.z=q*.28}
  const eb=mesh(new THREE.CylinderGeometry(.09,.2,.3,32),M('#15151a',{roughness:.3}),0,.28,-.03,y.head);eb.scale.z=.7;box(.03,.02,.4,'#7a2cc0',0,-.23,.03,y.head,.004);
  const gb=G(s);cyl(.016,.016,.36,'#3b2212',0,-.02,0,gb);const fa=mesh(new THREE.CylinderGeometry(.17,.17,.02,40),'#1c1c20',0,.26,0,gb);fa.rotation.x=Math.PI/2;fa.scale.set(1.05,1,.82);const su=mesh(new THREE.CylinderGeometry(.075,.075,.026,32),'#d3202b',0,.26,0,gb);su.rotation.x=Math.PI/2;
  return {s,h,m,u(t){const f=t>=9.62;doh.visible=f;const g=ss(7.95,8.4,t);
    const pull=ss(8.45,9.4,t);const mx=mix(.62,.3,ss(6.55,7.8,t))+pull*.42-(f?0:0);
    m.g.position.set(f?.5:mx,.03,.35);m.g.scale.setScalar(.95);m.g.rotation.y=f?-.3:mix(-Math.PI/2,Math.PI/2-.35,ss(7.8,8.2,t));if(!f)m.walk(t*(t>8.4?15:9));else{m.rest();m.b.rotation.z=0}
    m.hand(1,V(.36,.0,.05));m.g.updateMatrixWorld(true);bc.position.copy(m.L.end.getWorldPosition(V(0,0,0)));bc.rotation.y=m.g.rotation.y+Math.PI/2;
    h.g.position.set(f?-.52:-.55,.03,f?.25:-.25);h.g.rotation.y=f?.25:.75;h.spine.rotation.x=f?0:.16+pull*-.3;h.f.lid(blink(t));
    const grip=V(-.05,1.02,.62);// 箸を持つ手（local）
    h.hand(1,V(.1,.98,.5));h.hand(-1,V(-.12,.98,.44));h.g.updateMatrixWorld(true);
    const hw=h.g.localToWorld(V(0,.98,.47));
    const mt=V(mx-.12,.98,.4);const tip=mt.clone();tip.x=mix(mx-.2,mix(.1,.02,pull),g);tip.y=mix(1.32,mix(.98,1.1,pull),g);tip.z=.45;
    const put=(c,a,b)=>{const d=b.clone().sub(a);c.position.copy(a).addScaledVector(d,.5);c.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())};
    const op=mix(.16,.045,g);if(!f){const bk=hw.clone().addScaledVector(tip.clone().sub(hw).normalize(),-.55);const e=bk.clone().addScaledVector(tip.clone().sub(bk).normalize(),1.7);
      put(c1,bk.clone().add(V(0,.03,0)),e.clone().add(V(0,op,0)));put(c2,bk.clone().add(V(0,-.03,0)),e.clone().add(V(0,-op,0)));
      const on=g>.9;st.visible=on;if(on)st.set(V(mx-.15,1.0,.38),e.clone(),.16,.05,mix(.12,.035,pull),pull*.08);h.f.mood(.2)}
    else{st.visible=false;h.hand(1,V(.3,.95,.36));h.hand(-1,V(-.42,.9,.22));h.g.updateMatrixWorld(true);const a=h.L.end.getWorldPosition(V(0,0,0));put(c1,V(a.x+.02,.04,a.z),V(a.x+.02,1.74,a.z));put(c2,V(a.x-.05,.04,a.z+.02),V(a.x-.02,1.74,a.z));h.f.mood(-.35,.02);h.head.rotation.y=.5}
    if(!f)h.head.rotation.y=.2;
    y.g.visible=f;gb.visible=f;if(f){const q=back(9.72,.4,t);y.g.position.set(.02,.03,-.75+q*.25);y.g.position.y=mix(-2.2,.03,q);const up=back(10.35,.28,t);y.hand(1,V(mix(.36,.42,up),mix(.9,1.72,up),mix(.2,.12,up)),V(1,-.2,-.2));y.hand(-1,V(-.36,.95,.16));y.g.updateMatrixWorld(true);gb.position.copy(y.L.end.getWorldPosition(V(0,0,0)));gb.rotation.z=mix(-1.2,-.12,up);y.f.lid(blink(t+.2));m.g.position.x=.62;m.g.rotation.y=-.4;
      cam(L3([.0,1.35,6.4],[0,1.42,5.7],ss(9.62,11.7,t)),[.05,1.12,0])}
    else cam(L3([.55,1.5,5.9],[.25,1.4,5.4],ss(6.55,9.6,t)),[.12,1.0,.1])}}};
/* ---------- タコ ---------- */
const SC=['#2f7fd6','#f2b632','#2fa36b','#8e5bd0','#ef7fa7','#20b2c4','#f07b2c','#3b4a63'];
function octoPose(o,cs,t,t0,dt){cs.forEach((c,i)=>{const s=i<4?1:-1,k=i%4;const E=[[.5,.62,.34],[.98,.7,.1],[.92,1.36,.02],[.46,2.02,-.05]][k];const q=back(t0+[0,2,4,6,1,3,5,7][i]*dt,.28,t);const e=V(s*E[0],E[1]+Math.sin(t*5+i)*.018,E[2]);
  const idle=V(s*(.5+.13*k),.16+.05*k,.3-.12*k);const p=idle.lerp(e,cl(q,0,1.15));o.arm(i,p,k==3?.5*q:k==2?.2*q:0);c.visible=q>.02;c.scale.setScalar(cl(q,.01,1.2));c.position.copy(p).add(V(0,.02,0));c.rotation.z=Math.sin(t*4+i)*.05})}
S.octo=()=>{const s=world({bg:'#e9eef2',ext:4});floor(s,T.tile([12,12],'#f2efe9','#d8d2c7'));wall(s,'#d5e3ea',-2.2);sign(s,'のりば',1.5,.42,0,2.95,-2.1,'#1f4fa3');
  const o=octopus(s);const cs=SC.map(c=>suitcase(o.g,c));const h=hero(s);
  return {s,u(t){octoPose(o,cs,t,12.75,.19);o.b.rotation.z=Math.sin(t*7)*.03;o.b.position.y=Math.abs(Math.sin(t*7))*.02;o.f.lid(blink(t));o.g.position.set(0,0,0);
    h.g.position.set(-.95,0,-.95);h.g.rotation.y=.5;h.hand(1,V(.3,1.05+Math.sin(t*16)*.06,.4));h.hand(-1,V(-.3,1.05-Math.sin(t*16)*.06,.4));h.f.lid(blink(t+.5));
    if(t<12.75)cam(L3([.1,1.0,4.0],[0,1.0,4.3],ss(11.7,12.75,t)),[0,.62,0]);else cam(L3([0,1.25,6.4],[0,1.3,7.3],ss(12.75,14.7,t)),[0,.95,0])}}};
S.esc=()=>{const s=world({bg:'#dfe8ee',ext:5,at:[0,1.4,-1.4]});floor(s,T.tile([12,12],'#f2efe9','#d8d2c7'));wall(s,'#d5e3ea',-6.2,16,12);
  const st=[...Array(20)].map(()=>{const g=G(s);box(1.5,.6,.42,'#6c757d',0,-.3,0,g,.008);box(1.5,.012,.03,'#f2c230',0,.004,.195,g,.002);for(let i=0;i<14;i++)box(.012,.5,.01,'#4b5359',-.7+i*.108,-.28,.212,g,.002);return g});
  const an=Math.atan2(.27,.42);for(const q of[1,-1]){const b=box(.12,1.05,8.4,M('#cfd8dd',{roughness:.2}),q*.88,2.0,-3.0,s,.02);b.rotation.x=an;const r=box(.16,.08,8.5,'#1f2226',q*.88,2.46,-2.82,s,.035);r.rotation.x=an;
    box(.13,.92,1.3,M('#cfd8dd',{roughness:.2}),q*.88,.4,1.15,s,.05);box(.17,.08,1.4,'#1f2226',q*.88,.9,1.1,s,.035)}
  sign(s,'↑ うえ',1.1,.4,0,4.6,-3.2,'#1f8f4d');
  const o=octopus(s);o.g.scale.setScalar(.8);const cs=SC.map(c=>suitcase(o.g,c));const h=hero(s);h.g.position.set(-.62,0,1.95);h.g.rotation.y=Math.PI-.35;
  return {s,u(t){const sp=(t-14.7)*1.55;st.forEach((g,i)=>{const n=((i+sp)%20+20)%20-3;const z=.7-n*.42,y=Math.max(.02,n*.27);g.position.set(0,y,z)});
    const n=1.2+sp;const z=.7-n*.42;o.g.position.set(0,Math.max(.02,n*.27),z);octoPose(o,cs,t,0,.01);o.f.lid(blink(t));o.b.rotation.z=Math.sin(t*9)*.02;
    h.hand(-1,V(-.45,1.72+Math.sin(t*14)*.03,.05+0),V(-1,-.2,0));h.L;const w=Math.sin(t*14)*.14;h.hand(-1,V(-.42+w,1.75,.05),V(-1,-.3,0));
    cam(L3([.5,1.75,7.2],[.35,1.95,6.8],ss(14.7,16.6,t)),[0,mix(1.2,1.5,ss(14.7,16.6,t)),-.5])}}};
/* ---------- 会社 ---------- */
S.gate=()=>{const s=world({bg:'#bfe0f4',ext:4});floor(s,T.tile([10,10],'#dcdcd8','#c2c2bd'));wall(s,T.tile([12,7],'#c9d3da','#aebac3'),-1.5);
  box(1.7,1.95,.1,'#5a6b78',0,.97,-1.47,s);for(const q of[1,-1])plane(s,.76,1.82,M('#9fd3ea',{roughness:.08}),q*.4,.93,-1.41);box(.04,.5,.05,'#e8e8e8',.08,1.1,-1.38,s);box(.04,.5,.05,'#e8e8e8',-.08,1.1,-1.38,s);
  sign(s,'会　社',1.8,.54,0,2.32,-1.4,'#24303a');for(const q of[1,-1]){cyl(.17,.13,.32,'#b5563a',q*1.12,.16,-1.0,s);sph(.27,'#3f8f43',q*1.12,.55,-1.0,s)}
  const m=mochi(s);const bc=briefcase(s);
  return {s,u(t){const k=ss(16.6,18.2,t);m.g.scale.setScalar(1.15);m.g.position.set(mix(-.72,.02,ss(16.6,17.9,t)),0,.35);m.g.rotation.y=mix(Math.PI/2-.5,.15,ss(17.6,18,t));m.walk(t*13*(t<17.9?1:1));if(t>17.85){m.rest();m.b.rotation.z=0}m.f.lid(blink(t));m.g.updateMatrixWorld(true);bc.position.copy(m.L.end.getWorldPosition(V(0,0,0)));bc.rotation.y=m.g.rotation.y+Math.PI/2;
    cam(L3([.35,1.15,5.7],[.1,1.15,5.2],k),[0,.9,-.3])}}};
S.boss=()=>{const s=world({bg:'#e3e8ea',ext:3.4});floor(s,'#8f9aa3');wall(s,'#e6e3da',-1.7);windowF(s,-.75,1.75,-1.67,1.0,1.1);
  box(.7,1.5,.35,'#a7afb5',1.15,.75,-1.45,s);for(let i=0;i<3;i++)box(.2,.02,.03,'#666',1.15,.4+i*.45,-1.26,s,.004);
  box(1.7,.06,.75,'#7c4a26',0,.78,-.2,s);box(1.6,.75,.06,'#8d572e',0,.39,.1,s);sign(s,'部長',.42,.15,-.5,.89,.1,'#f3efe4','#1b1b1b');
  const p=person(s,{top:'#26324a',face:{mood:.25,by:.085,bw:.1},skin:'#e9b98e'});p.g.position.set(0,0,-.72);
  box(.13,.34,.02,'#fff',0,.4,.155,p.spine,.004);box(.05,.3,.02,'#2f7a4d',0,.39,.17,p.spine,.004);
  for(let i=0;i<5;i++){const a=mesh(new THREE.TorusGeometry(.236,.008,8,40,Math.PI*.8),'#1a1613',0,.02,.02+(i-2)*.035,p.head);a.rotation.z=Math.PI*.1;a.scale.set(.95,1.1*(1-Math.abs(i-2)*.02),1)}
  for(const q of[1,-1]){const e=sph(.1,'#1a1613',q*.17,.02,-.08,p.head);e.scale.set(.6,1,1);const r=mesh(new THREE.TorusGeometry(.058,.009,10,28),M('#2a2a2a'),q*.075,0,.225,p.head)}box(.035,.01,.01,'#2a2a2a',0,0,.23,p.head,.003);
  const m=mochi(s);m.g.scale.setScalar(1.05);
  const lt=tex(512,400,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.strokeStyle='#d3202b';g.lineWidth=16;g.strokeRect(12,12,w-24,h-24);g.fillStyle='#111';g.textAlign='center';g.font=`900 84px ${F}`;g.fillText('賞味期限',w/2,140);g.fillStyle='#d3202b';g.font=`900 150px ${F}`;g.fillText('きのう',w/2,310)});
  const lb=plane(m.b,.36,.28,tm(lt),0,.33,-.176,0,Math.PI);
  const lens=G(s);const ri=mesh(new THREE.TorusGeometry(.1,.016,12,40),'#222',0,0,0,lens);cyl(.014,.018,.2,'#222',0,-.2,0,lens);const gl=mesh(new THREE.CircleGeometry(.1,32),new THREE.MeshStandardMaterial({color:'#cfeaff',transparent:true,opacity:.35,roughness:.05}),0,0,0,lens);gl.castShadow=false;
  return {s,u(t){p.f.lid(blink(t+.4));const c=t<18.95;lens.visible=!c;m.f.lid(blink(t));m.rest();
    if(c){m.g.visible=false;p.spine.rotation.x=.05;p.hand(1,V(.3,.86,.42));p.hand(-1,V(-.3,.86,.42));p.head.rotation.x=mix(0,.12,ss(18.3,18.7,t));cam(L3([.1,1.5,3.2],[.05,1.52,2.45],ss(18.15,18.95,t)),[0,1.42,-.6])}
    else{m.g.visible=true;const k=ss(19.0,19.5,t);p.spine.rotation.x=mix(.05,.36,k);p.g.position.set(.12,0,-.72);p.head.rotation.x=.05;p.hand(-1,V(-.3,.86,.42));p.hand(1,V(.24,1.12+Math.sin(t*3)*.01,.72));p.g.updateMatrixWorld(true);lens.position.copy(p.L.end.getWorldPosition(V(0,0,0))).add(V(0,.2,0));
      m.g.position.set(-.18,0,.95);m.g.rotation.y=Math.PI-.15;const sh=t>19.6?Math.sin(t*48)*.012:0;m.g.position.x+=sh;
      const z=ss(19.75,20.15,t);cam(L3([.1,1.5,5.4],[-.05,1.2,4.6],z),L3([0,1.0,0],[-.08,.76,.6],z))}}}};
/* ---------- ふつうは ---------- */
S.normal=()=>{const s=washitsu();box(1.7,.07,.9,'#a9743f',0,.68,.35,s,.03);for(const x of[-.78,.78])box(.09,.66,.09,'#8a5b2e',x,.33,.68,s);
  const h=hero(s);h.g.position.set(0,0,-.35);for(const [x,z] of[[.42,.4],[.6,.45],[.51,.55]])sph(.075,'#f28c1e',x,.785,z,s).scale.y=.85;const mk=sph(.075,'#f28c1e',0,0,0,s);mk.scale.y=.85;sph(.075,'#f28c1e',.51,.89,.46,s).scale.y=.85;
  const cup=cyl(.05,.04,.12,'#3f7f6a',-.5,.775,.45,s);
  return {s,u(t){h.f.lid(blink(t+.1));const k=ss(20.5,21.2,t);h.head.rotation.x=.2*(1-k);h.hand(-1,V(-.35,.8,.5));h.hand(1,V(.16,1.02+.18*ss(21.2,21.6,t),.4));h.g.updateMatrixWorld(true);mk.position.copy(h.L.end.getWorldPosition(V(0,0,0))).add(V(0,.09,.03));cam(L3([0,1.5,4.2],[0,1.48,3.5],ss(20.5,22.1,t)),[0,1.25,-.2])}}};
function grandpa(p){const st=tex(256,64,(g,w,h)=>{g.fillStyle='#a9cdf0';g.fillRect(0,0,w,h);g.fillStyle='#5b8fd0';for(let i=0;i<16;i++)g.fillRect(i*16,0,6,h)});const mm=tm(st);
  const o=person(p,{top:mm,bot:mm,shoe:'#c9835a',skin:'#edc6a4',face:{brow:'#f4f4f2',mood:-.28,bw:.1}});const w=M('#f4f4f2',{roughness:.7});
  for(const q of[1,-1]){const e=sph(.08,w,q*.19,.03,-.07,o.head);const mu=sph(.05,w,q*.05,-.1,.19,o.head);mu.scale.set(1.4,.6,.6);mu.rotation.z=-q*.3}
  const hat=mesh(new THREE.ConeGeometry(.215,.42,32),mm,0,.29,-.05,o.head);hat.rotation.x=-.25;sph(.055,w,0,.5,-.11,o.head);const ri=mesh(new THREE.TorusGeometry(.2,.03,12,32),w,0,.1,-.01,o.head);ri.rotation.x=Math.PI/2-.2;return o}
function ride(os,gp,t){gp.g.position.set(0,os.bd.position.y+.28-.84,-.02);gp.foot(1,V(.36,.42,.16),V(.6,.3,1));gp.foot(-1,V(-.36,.42,.16),V(-.6,.3,1))}
S.ride=()=>{const s=world({bg:'#a8dcf6',gnd:'#9ec58a',ext:5});floor(s,'#7cc05f',40,40);const rd=plane(s,40,2.4,'#70767c',0,.01,0,-Math.PI/2);const mv=G(s);
  for(let i=0;i<16;i++){box(.7,.012,.1,'#fff',-10+i*1.6,.012,.0,mv,.003)}
  for(let i=0;i<9;i++){const g=G(mv,-9+i*2.6,0,-3.2);box(1.7,1.5,1.2,['#f3e6cf','#dfe9f0','#f6d9cf'][i%3],0,.75,0,g);const r=mesh(new THREE.ConeGeometry(1.35,.8,4),['#b5533c','#4d6a86','#7b5a45'][i%3],0,1.88,0,g);r.rotation.y=Math.PI/4;box(.4,.45,.04,'#8fd0ee',.35,.85,.6,g);box(.35,.75,.04,'#7a4f2c',-.35,.4,.6,g);
    cyl(.07,.09,.8,'#7a4f2c',1.35,.4,.7,g);sph(.45,'#3f9a46',1.35,1.1,.7,g)}
  const rg=G(s);rg.rotation.y=Math.PI/2;const os=ostrich(rg),gp=grandpa(rg);const rn=cord(s,'#7a3d1a',.012);
  return {s,u(t){const ph=t*10.5;mv.position.x=-((t-22)*4.2)%5.2+1;os.walk(ph,.42);const bob=Math.abs(Math.cos(ph))*.05;os.neck(V(0,2.02+bob*.5,.72+Math.sin(ph*2)*.05),.0);ride(os,gp,t);gp.hand(1,V(.12,1.12,.45));gp.hand(-1,V(-.12,1.12,.45));gp.spine.rotation.x=.1+Math.sin(ph*2)*.03;gp.f.lid(blink(t));rg.updateMatrixWorld(true);
    const a=rg.localToWorld(gp.g.position.clone().add(V(0,1.12,.45))),b=os.hd.getWorldPosition(V(0,0,0)).add(V(0,-.06,0));rn.set([a,a.clone().lerp(b,.5).add(V(0,-.12,0)),b]);
    const z=ss(23.45,23.85,t);rn.visible=z>.02;cam(L3([1.75,2.25,2.4],[1.9,1.75,7.1],z),L3([.02,2.12,0],[.1,1.28,0],z))}}};
S.drive=()=>{const s=world({bg:'#a8dcf6',gnd:'#c9c0b0',ext:5});floor(s,'#7d8389',30,30);wall(s,T.tile([14,6],'#f6ead6','#e4d3b6'),-1.0,14,7);
  box(1.35,1.2,.1,'#fff',.35,2.15,-.97,s);plane(s,1.2,1.05,'#5b4a3f',.35,2.15,-.915);box(1.5,.08,.42,'#c0392b',.35,1.56,-.82,s);
  for(let i=0;i<8;i++){const a=box(.19,.06,.6,i%2?'#fff':'#d3202b',-.32+i*.19,2.76,-.72,s,.01);a.rotation.x=.42}
  sign(s,'ドライブスルー',2.0,.34,.05,3.42,-.93,'#d3202b');sign(s,'は ん こ',1.1,.24,.05,3.09,-.95,'#fff','#d3202b');
  const c=person(s,{top:'#d3202b',face:{mood:-.05}});c.g.position.set(.48,.78,-1.05);const vi=mesh(new THREE.CylinderGeometry(.225,.225,.07,40),'#d3202b',0,.11,0,c.head);const br=box(.3,.02,.2,'#d3202b',0,.09,.22,c.head,.01);
  const hk=G(s);const bd=cyl(.13,.13,.62,M('#e9dcbc',{roughness:.25}),0,0,0,hk);const it=tex(256,256,(g)=>{g.fillStyle='#e9dcbc';g.fillRect(0,0,256,256);g.fillStyle='#d3202b';g.beginPath();g.arc(128,128,122,0,7);g.fill();g.fillStyle='#fff';g.font=`900 150px ${F}`;g.textAlign='center';g.textBaseline='middle';g.fillText('印',128,134)});
  const fc=mesh(new THREE.CircleGeometry(.128,40),tm(it),0,-.312,0,hk);fc.rotation.x=Math.PI/2;
  const rg=G(s);const os=ostrich(rg),gp=grandpa(rg);rg.rotation.y=Math.PI/2;
  return {s,u(t){const ar=ss(24.55,25.0,t);rg.position.set(mix(-1.7,-.42,ar),0,.35);os.walk(ar<1?t*10:.6,ar<1?.36:.12);os.neck(V(0,mix(2.0,1.62,ss(24.9,25.4,t)),mix(.7,.95,ss(24.9,25.4,t))),ss(24.9,25.4,t)*.25,0);ride(os,gp,t);gp.f.lid(blink(t));c.f.lid(blink(t+.7));
    const gv=ss(25.05,25.45,t),tk=ss(25.55,25.8,t);c.spine.rotation.x=gv*.25*(1-tk);c.hand(1,V(.2,1.18,mix(.3,.6,gv)));c.hand(-1,V(-.2,1.18,mix(.3,.6,gv)));c.g.updateMatrixWorld(true);const cp=c.g.localToWorld(V(-.05,1.32,mix(.3,.62,gv)));
    gp.head.rotation.y=ss(24.9,25.2,t)*.6*(1-ss(25.8,26,t))-ss(25.8,26,t)*1.2*0;const up=ss(25.8,26.05,t);
    gp.hand(1,V(mix(.2,.36,tk),mix(1.1,1.35,tk),mix(.35,.3,tk)));gp.hand(-1,V(mix(-.2,-.1,tk),mix(1.1,1.35,tk),mix(.35,.42,tk)));rg.updateMatrixWorld(true);const gpw=rg.localToWorld(gp.g.position.clone().add(V(.0,1.45,.42)));
    hk.position.copy(cp).lerp(gpw,tk);hk.rotation.set(0,0,0);
    // はんこを画面へ
    const ps=ss(26.05,26.38,t);hk.rotation.x=-Math.PI/2*ss(25.85,26.15,t);if(up>0)hk.position.lerp(V(mix(hk.position.x,.1,ps),mix(hk.position.y,1.87,ps),mix(hk.position.z,5.52,ps)),ps>0?1:0);
    cam([.12,1.78,6.7],[.0,1.72,0])}}};
/* ---------- お父さん ---------- */
S.dad=()=>{const s=world({bg:'#cfc6b4',ext:3.6,key:1.7,hemi:.95,sun:'#ffe2b4'});floor(s,T.wood([2,2],'#a97445','#9a683c'));wall(s,'#d9c9a6',-1.3);box(8,.12,.04,'#8a5b2e',0,.06,-1.28,s,.005);
  windowF(s,-.72,1.72,-1.27,.8,.9,'#1b2748');const mo=mesh(new THREE.CircleGeometry(.12,32),new THREE.MeshBasicMaterial({color:'#ffeeb0'}),-.6,1.9,-1.25,s);sign(s,'22:00',.5,.2,.55,2.12,-1.25,'#111','#7dff9a');
  const o=outlet(s,.95,.45,-1.27);
  const d=person(s,{top:'#fbfbf8',bot:'#8a9099',sleeve:'short',shoe:'#e9bd92',skin:'#e9bd92',face:{mood:.02}});const hb=mesh(new THREE.CylinderGeometry(.235,.235,.2,40),'#b98a56',0,.1,0,d.spine);hb.scale.z=.76;
  const hr=mesh(new THREE.SphereGeometry(.232,36,20,0,6.283,0,1.25),'#3a3330',0,.02,-.03,d.head);hr.rotation.x=-.45;hr.scale.y=1.08;const by=sph(.15,M('#8d8178'),0,-.115,.07,d.head);by.scale.set(1.05,.62,.95);
  const tb=box(.02,.02,.2,'#2f7fd6',0,0,0,s,.006);
  const h=hero(s);const cd=cord(s);const pl=plug(s);const zz=[];
  return {s,u(t){const pu=ss(29.42,29.6,t),dr=ss(29.62,29.95,t);const v=t<28.35;
    d.g.position.set(-.25,0,-.25);d.g.rotation.y=v?.12:-.45;
    if(dr<=0){const q=Math.sin(t*17)*.04;d.droop(0);d.hand(-1,V(-.12+q,1.5,.33),V(-1,-.3,0));d.f.lid(blink(t));tb.visible=true;d.g.updateMatrixWorld(true);tb.position.copy(d.R.end.getWorldPosition(V(0,0,0))).add(V(.03,.05,.04));tb.rotation.y=.9}else{d.droop(dr);tb.position.y=mix(1.5,.02,Math.min(1,dr*1.4))}
    h.g.position.set(.5,0,.05);h.g.rotation.y=Math.PI*.72;h.g.visible=!v;
    const hp=V(mix(.95,.72,pu),mix(.52,.86,pu),mix(-1.12,-.62,pu));h.spine.rotation.x=mix(.75,.15,pu);h.head.rotation.x=mix(-.3,0,pu);h.g.position.z=-.25;h.g.position.x=.62;h.g.updateMatrixWorld(true);const lc=h.g.worldToLocal(hp.clone());h.hand(1,lc,V(.6,-.5,0));h.hand(-1,V(-.34,.8,.15));
    h.g.updateMatrixWorld(true);const pw=v?V(.95,.51,-1.17):h.L.end.getWorldPosition(V(0,0,0));if(!v&&pu<=0)pw.set(.95,.51,-1.17);pl.position.copy(pw);
    d.g.updateMatrixWorld(true);const bk=d.spine.localToWorld(V(0,.12,-.17)),bk2=d.spine.localToWorld(V(0,.05,-.42));cd.set([bk,bk2,V(mix(bk2.x,.4,.4),.05,-.75),V(.45,.03,-.8),V(pw.x-.05,Math.max(.05,pw.y-.3),pw.z+.22),pw.clone().add(V(0,0,.05))]);
    if(v)cam(L3([.5,1.45,4.6],[.3,1.4,3.9],ss(26.7,28.35,t)),[0,1.15,-.3]);else cam(L3([.2,1.35,5.5],[.25,1.25,5.0],ss(28.35,30.4,t)),[.2,.9,-.5])}}};
/* ---------- しめ ---------- */
S.end=()=>{const s=world({bg:'#dfe6ea',ext:4});floor(s,T.wood([2,2]));wall(s,'#e9e3d6',-1.9);windowF(s,-.72,1.85,-1.86,1.0,1.15);
  const ou=outlet(s,.98,.42,-1.87);
  const ohg=G(s,-.72,-.12,-1.75);const os=ostrich(ohg);os.g.scale.setScalar(.98);[...os.g.children].forEach(c=>{});os.neck(V(0,1.98,.35),.05,.25);mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.05,1.42,-.1),V(-.04,1.6,.12),V(0,1.93,.32)]),20,.062,14),M('#dcab9a',{roughness:.5}),0,0,0,ohg);os.bd.visible=false;os.g.children.forEach(c=>{if(c!==os.hd&&c.geometry)c.visible=false;if(c.isGroup&&c!==os.hd)c.visible=false});
  const oc=octopus(s);oc.g.position.set(-.78,0,-.85);oc.g.scale.setScalar(.78);for(let i=0;i<8;i++){const q=i<4?1:-1,k=i%4;oc.arm(i,V(q*(.42+.1*k),.09,.36-.2*k))}
  const by=person(s,{top:'#26324a',face:{mood:.25,by:.085},skin:'#e9b98e'});by.g.visible=false;
  const gp=grandpa(s);gp.g.position.set(.72,0,-1.15);gp.rest();
  const h=hero(s);const fg=mesh(new THREE.CapsuleGeometry(.021,.09,6,14),'#ecc198',0,.085,.0,h.L.end);const m=mochi(s);m.g.scale.setScalar(.95);const cd=cord(s);const pl=plug(s);
  return {s,u(t){const v=t<31.62;gp.f.lid(blink(t+.3));oc.f.lid(blink(t+.6));m.rest();
    const pu=ss(32.38,32.5,t),dr=ss(32.52,32.86,t);
    if(v){m.g.visible=false;h.g.position.set(0,0,.1);h.g.rotation.y=0;const k=back(30.62,.25,t);h.hand(1,V(mix(.36,.4,k),mix(.8,1.38,k),mix(.1,.24,k)),V(1,-.6,0));h.hand(-1,V(-.36,.78,.06));h.f.lid(blink(t+.05));h.f.mood(.05);cd.visible=pl.visible=false;
      cam(L3([0,1.45,5.0],[0,1.45,4.3],ss(30.4,31.6,t)),[0,1.12,0])}
    else{cd.visible=pl.visible=true;m.g.visible=true;h.g.position.set(-.3,0,.0);h.g.rotation.y=-.6;gp.g.position.set(.28,0,-1.5);
      if(dr<=0){h.droop(0);h.hand(1,V(.42,1.36,.2),V(1,-.6,0));h.head.rotation.y=ss(32.0,32.25,t)*.75;h.f.mood(-.1-.2*ss(32.0,32.2,t),.03*ss(32,32.2,t))}else{h.head.rotation.y=.75*(1-dr);h.droop(dr)}
      m.g.position.set(.62,0,-.5);m.g.rotation.y=mix(2.7,-.35,ss(32.34,32.55,t));m.f.lid(0);m.g.updateMatrixWorld(true);
      const sock=V(.98,.48,-1.77),pw=sock.clone().lerp(V(.3,.78,-.22),pu);m.hand(pu>.5?-1:1,m.b.worldToLocal(pw.clone()),V(0,-.3,.3));pl.position.copy(pw);
      h.g.updateMatrixWorld(true);const bk=h.spine.localToWorld(V(0,.12,-.17)),b2=h.spine.localToWorld(V(0,.04,-.4));cd.set([bk,b2,V(.15,.04,-.55),V(.5,.03,-.75),V(pw.x-.04,Math.max(.06,pw.y-.3),pw.z+.2),pw.clone().add(V(0,0,.05))]);
      cam(L3([.25,1.4,5.5],[.2,1.35,5.1],ss(31.62,33,t)),[.1,.95,-.3])}}}};
export const SH=[['table',0,3.32],['kitchen',3.32,6.55],['sumo',6.55,11.7],['octo',11.7,14.7],['esc',14.7,16.6],['gate',16.6,18.15],['boss',18.15,20.45],['normal',20.45,22.1],['ride',22.1,24.55],['drive',24.55,26.75],['dad',26.75,30.4],['end',30.4,99]];
const built={};
function cap(t){const c=TM.caps.findLast(c=>t>=c.s-.03&&t<c.e+.22);if(!c)return;const nx=TM.caps.find(d=>d.s>c.s);if(nx&&t>=nx.s-.03)return;
  let fs=92;g2.font=`900 ${fs}px ${F}`;const w=g2.measureText(c.t).width;if(w>960){fs*=960/w;g2.font=`900 ${fs}px ${F}`}
  const k=1+.1*(1-ss(0,.1,t-c.s+.03));g2.save();g2.translate(W/2,1225);g2.scale(k,k);g2.textAlign='center';g2.textBaseline='middle';g2.lineJoin='round';g2.lineWidth=22;g2.strokeStyle='#0c0c0e';g2.strokeText(c.t,0,0);g2.fillStyle='#fff';g2.fillText(c.t,0,0);g2.restore()}
function stamp(t){if(t<26.36||t>26.76)return;g2.save();g2.translate(W/2,800);g2.rotate(-.12);const k=1+.12*(1-ss(26.36,26.44,t));g2.scale(k,k);g2.globalAlpha=.94;g2.strokeStyle=g2.fillStyle='#d3202b';g2.lineWidth=34;g2.beginPath();g2.arc(0,0,390,0,7);g2.stroke();g2.font=`900 300px ${F}`;g2.textAlign='center';g2.textBaseline='middle';g2.fillText('注文',0,-0+10);g2.restore()}
window.draw=async(t)=>{const [n]=SH.find(a=>t>=a[1]&&t<a[2]);if(!built[n]){for(const k in built)delete built[k];built[n]=S[n]();built[n].s.environment=env;built[n].s.environmentIntensity=.22}
  built[n].u(t);R.render(built[n].s,C);g2.globalAlpha=1;
  if(t>=32.98){ // ブラウン管オフ
    const k=ss(32.98,33.1,t),j=ss(33.12,33.3,t);g2.fillStyle='#000';g2.fillRect(0,0,W,H);const h=Math.max(6,H*(1-k)),w=W*(1-j);if(j<1){g2.drawImage(R.domElement,(W-w)/2,(H-h)/2,w,h);g2.fillStyle=`rgba(255,255,255,${k})`;g2.fillRect((W-w)/2,(H-h)/2,w,h)}return}
  g2.drawImage(R.domElement,0,0);cap(t)};
window.frame=async(t,q=.93)=>{await draw(t);return cv.toDataURL('image/jpeg',q)};
await document.fonts.ready;window.ready=true;
