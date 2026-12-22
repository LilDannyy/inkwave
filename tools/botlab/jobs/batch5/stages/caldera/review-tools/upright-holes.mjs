// A6.10: upright joints a player can see through, in Node (level mesh and the joint strips of src/fx/floorJoints.js, sharp geometry only: no
// dressing, no lava surface; a hit is judged against what stands behind it, so sky, lava and far ground count alike).
//   node tools/botlab/jobs/batch5/stages/caldera/review-tools/upright-holes.mjs <tree>      (MODE=turf; BARE=1: without strips; FILL=<file>: another floorJoints.js; CLASS=<file.json>: write the rows)
// Every upright arris of a drawn block that level.js rounds and that has another drawn block within 12 cm of it, every 0.15 m of its height, looked at
// from eyes 1.5 and 2.7 m over every walkable place 1.5 to 15 m away in 48 directions: 61 rays side by side, 0.8 cm apart at the joint. A run
// of at most 16 rays that go at least 0.35 m deeper than BOTH its flanks, which lie within 0.35 m of each other, is a hole. Two rays or fewer: a hairline, not counted.
// ROCK: such a ray runs at least 5 cm through the inside of a drawn block within 1.5 m behind the joint: a wall one sees through (a side that is not
// drawn). The rest look between two blocks that stand apart (a gap that is there in the layout too), or over an edge. FOOT: the row's joint has an upright
// strip that ends more than 10 cm over its block's foot, and rays pass below the strip's lower end.
import {register} from 'node:module'; import {writeFileSync} from 'node:fs'; import {resolve as abs} from 'node:path';
const T=abs(process.argv[2]), V='file://'+T+'/vendor/three/', u=(p)=>'file://'+T+'/'+p, MODE=process.env.MODE||'turf';
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:'${V}build/three.module.js',shortCircuit:true}; if(s.startsWith('three/addons/')) return {url:'${V}jsm/'+s.slice(13),shortCircuit:true}; return n(s,c); }`));
const {MAP_LAYOUTS}=await import(u('src/world/maps.js')); await import(u('src/world/mapThumb.js')); const {layoutFor}=await import(u('src/world/variants.js')); const {Level}=await import(u('src/world/level.js')); const THREE=await import('three');
const {jointFill}=await import(process.env.FILL?'file://'+abs(process.env.FILL):u('src/fx/floorJoints.js'));
const L=new Level(layoutFor(MAP_LAYOUTS.caldera,MODE)); let S=[]; const tris=[]; const add=(g)=>{const p=g.attributes.position.array,I=g.index.array; for(let t=0;t<I.length;t+=3) tris.push([0,1,2].flatMap(k=>[p[I[t+k]*3],p[I[t+k]*3+1],p[I[t+k]*3+2]]));};
add(L.buildGeometry(4096)); if(!process.env.BARE){const q=jointFill(L,4096); S=q.strips.filter(s=>s.upright); if(q.geometry) add(q.geometry); console.log('strips',q.strips.length);}
const N=tris.length, P=new Float64Array(N*9); tris.forEach((t,i)=>P.set(t,i*9)); const CS=0.75, grid=new Map(), key=(i,j)=>i*4096+j+2048*4097;
for(let i=0;i<N;i++){const t=tris[i],x0=Math.floor(Math.min(t[0],t[3],t[6])/CS),x1=Math.floor(Math.max(t[0],t[3],t[6])/CS),z0=Math.floor(Math.min(t[2],t[5],t[8])/CS),z1=Math.floor(Math.max(t[2],t[5],t[8])/CS); for(let a=x0;a<=x1;a++)for(let b=z0;b<=z1;b++){const k=key(a,b); let c=grid.get(k); if(!c) grid.set(k,c=[]); c.push(i);}}
const seen=new Int32Array(N).fill(-1); let stamp=0;
function cast(ox,oy,oz,dx,dy,dz,max){ stamp++; let best=max, i=Math.floor(ox/CS),j=Math.floor(oz/CS); const si=dx>0?1:-1,sj=dz>0?1:-1; let tx=Math.abs(dx)<1e-9?1e9:((dx>0?i+1:i)*CS-ox)/dx,tz=Math.abs(dz)<1e-9?1e9:((dz>0?j+1:j)*CS-oz)/dz; const ax=Math.abs(CS/dx),az=Math.abs(CS/dz); let t=0;
 while(t<best){ const c=grid.get(key(i,j)); if(c) for(const f of c){ if(seen[f]===stamp) continue; seen[f]=stamp; const o=f*9,e1x=P[o+3]-P[o],e1y=P[o+4]-P[o+1],e1z=P[o+5]-P[o+2],e2x=P[o+6]-P[o],e2y=P[o+7]-P[o+1],e2z=P[o+8]-P[o+2]; const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz; if(det<1e-9) continue;   // (front faces only)
   const sx=ox-P[o],sy=oy-P[o+1],sz=oz-P[o+2],U=(sx*px+sy*py+sz*pz)/det; if(U<-1e-6||U>1+1e-6) continue; const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,W=(dx*qx+dy*qy+dz*qz)/det; if(W<-1e-6||U+W>1+1e-6) continue; const h=(e2x*qx+e2y*qy+e2z*qz)/det; if(h>0.02&&h<best) best=h; }
  if(tx<tz){t=tx;tx+=ax;i+=si;}else{t=tz;tz+=az;j+=sj;} } return best; }
const E=new THREE.Vector3(), ok=(b)=>b.solid&&!b.hidden&&!b.grate&&!b.dynamic; const rows=[]; let joints=0;
for(const b of L.blocks){ if(!ok(b)||b.axes[1].y<0.9999) continue; const h=[b.half.x,b.half.y,b.half.z],mh=Math.min(...h),bev=Math.min(b.bevel??Math.max(0.04,Math.min(0.13,mh*0.14)),mh*0.45); if(bev<0.01) continue;
 for(const sa of [1,-1])for(const sb of [1,-1]){ if(b.faces[sa>0?0:1]<0||b.faces[sb>0?4:5]<0) continue; const at=(y,a,d)=>b.center.clone().addScaledVector(b.axes[1],y).addScaledVector(b.axes[0],sa*(h[0]+a)).addScaledVector(b.axes[2],sb*(h[2]+d));
  let sharp=false; for(let t=-1;t<=1;t+=0.25) if(L.pointInside(at(t*h[1]*0.98,0.04,0.04),0,b.id,L._need(b))) sharp=true; if(sharp) continue;
  let any=false, r={block:b.id,tag:b.tag,at:at(0,0,0).toArray().map(v=>+v.toFixed(2)),views:0,rays:0,rock:0,rockViews:0,rockEye:null,below:0,wide:0,y0:1e9,y1:-1e9,eye:null,mate:new Set()};
  const mine=S.filter(s=>s.block===b.id&&Math.hypot(s.a[0]-r.at[0],s.a[2]-r.at[2])<0.02), low=mine.length?Math.min(...mine.map(s=>s.a[1])):null, foot=low!=null&&low>b.center.y-h[1]+0.1?low:null; r.foot=foot;
  const n=Math.max(2,Math.ceil(2*h[1]/0.15)); for(let q=0;q<=n;q++){ const y=-h[1]+0.03+q/n*(2*h[1]-0.06), J=at(y,-0.02,-0.02); if(J.y<-0.55) continue;
   let near=false; for(const id of L.queryBlocks(J.x-0.12,J.z-0.12,J.x+0.12,J.z+0.12,[])){const o=L.blocks[id]; if(id!==b.id&&ok(o)&&L.pointInBlock(o,J,0.14)){near=true; r.mate.add(id);}} if(!near) continue; any=true;
   for(let a=0;a<48;a++)for(const D of [1.5,3,6,9,12,15]){ const an=a/48*Math.PI*2+0.03,ex=J.x+Math.cos(an)*D,ez=J.z+Math.sin(an)*D,g=L.groundHeight(ex,ez,J.y+3.5); if(!(g>-1)) continue;
    for(const eh of [1.5,2.7]){ const ey=g+eh; E.set(ex,ey,ez); if(L.pointInside(E,0.05)) continue; const lx=-Math.sin(an),lz=Math.cos(an),d=[]; let m=0;
     for(let i=-30;i<=30;i++){ const tx=J.x+lx*i*0.008-ex,ty=J.y-ey,tz=J.z+lz*i*0.008-ez,l=Math.hypot(tx,ty,tz); d.push(cast(ex,ey,ez,tx/l,ty/l,tz/l,l+40)); if(i===0) m=l; }
     for(let i=1;i<60;i++){ if(d[i]<d[i-1]+0.35) continue; let k=i; while(k<61&&d[k]>=d[i-1]+0.35) k++; const w=k-i; if(k<61&&w>2&&w<=16&&Math.abs(d[k]-d[i-1])<0.35&&Math.abs(d[i-1]-m)<0.4&&i<=36&&k>=25){ r.views++; r.rays+=w; if(foot!=null&&J.y<foot) r.below+=w; let rk=0;
       for(let c=i;c<k;c++){ const tx=J.x+lx*(c-30)*0.008-ex,ty=J.y-ey,tz=J.z+lz*(c-30)*0.008-ez,l=Math.hypot(tx,ty,tz),end=Math.min(d[c]-0.01,d[i-1]+1.5); let ins=0; for(let t=d[i-1]-0.1;t<end&&ins<3;t+=0.02){E.set(ex+tx/l*t,ey+ty/l*t,ez+tz/l*t); for(const id of L.queryBlocks(E.x,E.z,E.x,E.z,[])){const o=L.blocks[id]; if(ok(o)&&L.pointInBlock(o,E,-0.004)){ins++;break;}}} if(ins>=3) rk++; }
       if(rk>2){r.rock+=rk; r.rockViews++; if(!r.rockEye||rk>r.rockW){r.rockW=rk; r.rockEye=[ex,ey,ez].map(v=>+v.toFixed(2)); r.rockLook=J.toArray().map(v=>+v.toFixed(2));}} if(w>r.wide){r.wide=w; r.eye=[ex,ey,ez].map(v=>+v.toFixed(2)); r.look=J.toArray().map(v=>+v.toFixed(2));} r.y0=Math.min(r.y0,J.y); r.y1=Math.max(r.y1,J.y);} i=k; } } } }
  if(any) joints++; if(r.views){r.mate=[...r.mate].map(i=>L.blocks[i].tag+'#'+i).slice(0,6); rows.push(r);} } }
const rock=rows.filter(r=>r.rock).sort((a,b)=>b.rock-a.rock), ft=rows.filter(r=>r.below);
console.log(MODE,'joints looked at',joints,'| ROCK joints',rock.length,'rays',rock.reduce((s,r)=>s+r.rock,0),'| FOOT joints',ft.length,'rays',ft.reduce((s,r)=>s+r.below,0),'| other gaps',rows.length-new Set([...rock,...ft]).size);
const say=(r)=>`${r.tag}#${r.block} (${r.at}) y ${r.y0.toFixed(2)}..${r.y1.toFixed(2)}`;
for(const r of rock) console.log(`  ROCK ${say(r)} rays ${r.rock} views ${r.rockViews} widest ${(r.rockW*0.8).toFixed(1)} cm from ${r.rockEye} at ${r.rockLook} | ${r.mate.join(' ')}`);
for(const r of ft) console.log(`  FOOT ${say(r)} strip from y ${r.foot.toFixed(2)}, rays below ${r.below} widest ${(r.wide*0.8).toFixed(1)} cm from ${r.eye} at ${r.look} | ${r.mate.join(' ')}`);
if(process.env.ALL) for(const r of rows.filter(r=>!r.rock&&!r.below)) console.log(`  gap ${say(r)} rays ${r.rays} widest ${(r.wide*0.8).toFixed(1)} cm from ${r.eye} at ${r.look} | ${r.mate.join(' ')}`);
if(process.env.CLASS) writeFileSync(process.env.CLASS,JSON.stringify(rows));
