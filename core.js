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

// 字幕の出る時刻。q('a',2)=台本aの3つ目の字幕の開始秒、qe('a')=aの最後の字幕の終わり
const q=(id,i=0)=>TM.caps.filter(c=>c.id===id)[i].s, qe=id=>TM.caps.filter(c=>c.id===id).at(-1).e;
const S={};
