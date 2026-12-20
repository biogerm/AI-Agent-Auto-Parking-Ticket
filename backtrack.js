// Reverse-estimate car position from walking samples after CarPlay disconnect.
// samples: [{lat,lng,alt,seq,received}] sorted by seq. Walking direction from
// first->last (least squares), backtrack 15m (configurable 10-20) from first sample.
export function backtrack(samples, backMeters=15){
  const s=samples.filter(x=>x.lat&&x.lng).sort((a,b)=>(a.seq??0)-(b.seq??0));
  if(!s.length) return null;
  if(s.length===1) return {...s[0],method:"single",backMeters:0};
  const R=6371000, lat0=s[0].lat*Math.PI/180;
  const xy=s.map(p=>({x:(p.lng-s[0].lng)*Math.PI/180*R*Math.cos(lat0),y:(p.lat-s[0].lat)*Math.PI/180*R,t:p.seq??0}));
  const n=xy.length, mt=xy.reduce((a,p)=>a+p.t,0)/n, mx=xy.reduce((a,p)=>a+p.x,0)/n, my=xy.reduce((a,p)=>a+p.y,0)/n;
  let den=0,vx=0,vy=0; for(const p of xy){den+=(p.t-mt)**2;vx+=(p.t-mt)*(p.x-mx);vy+=(p.t-mt)*(p.y-my);}
  if(den) {vx/=den;vy/=den;}
  const speed=Math.hypot(vx,vy); // meters per seq step (~3s)
  if(speed<0.5) return {lat:s[0].lat,lng:s[0].lng,alt:s[0].alt,method:"stationary",backMeters:0,samples:n};
  const ux=vx/speed, uy=vy/speed;
  const bx=-ux*backMeters, by=-uy*backMeters;
  return {lat:s[0].lat+by/R*180/Math.PI, lng:s[0].lng+bx/(R*Math.cos(lat0))*180/Math.PI,
    alt:s[0].alt, method:"backtrack", backMeters, samples:n, walkDirDeg:(Math.atan2(ux,uy)*180/Math.PI+360)%360};
}
