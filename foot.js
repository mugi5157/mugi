const built={};
function cap(t){const c=TM.caps.findLast(c=>t>=c.s-.03&&t<c.e+.22);if(!c)return;const nx=TM.caps.find(d=>d.s>c.s);if(nx&&t>=nx.s-.03)return;
  let fs=92;g2.font=`900 ${fs}px ${F}`;const w=g2.measureText(c.t).width;if(w>960){fs*=960/w;g2.font=`900 ${fs}px ${F}`}
  const k=1+.1*(1-ss(0,.1,t-c.s+.03));g2.save();g2.translate(W/2,1225);g2.scale(k,k);g2.textAlign='center';g2.textBaseline='middle';g2.lineJoin='round';g2.lineWidth=22;g2.strokeStyle='#0c0c0e';g2.strokeText(c.t,0,0);g2.fillStyle='#fff';g2.fillText(c.t,0,0);g2.restore()}
window.draw=async(t)=>{const [n]=SH.find(a=>t>=a[1]&&t<a[2]);if(!built[n]){for(const k in built)delete built[k];built[n]=S[n]();built[n].s.environment=env;built[n].s.environmentIntensity=.22}
  built[n].u(t);R.render(built[n].s,C);g2.globalAlpha=1;
  g2.drawImage(R.domElement,0,0);cap(t)};
window.frame=async(t,q=.93)=>{await draw(t);return cv.toDataURL('image/jpeg',q)};
await document.fonts.ready;window.ready=true;
