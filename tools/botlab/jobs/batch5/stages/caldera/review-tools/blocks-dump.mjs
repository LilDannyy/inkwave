// A6.9: the stage's drawn solid blocks as JSON, for slit-colour.py:  node blocks-dump.mjs <tree> <out.json>
import {register} from 'node:module'; import fs from 'node:fs';
const T=process.argv[2], V='file://'+T+'/vendor/three/', u=(p)=>'file://'+T+'/'+p;
register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){ if(s==='three') return {url:'${V}build/three.module.js',shortCircuit:true}; if(s.startsWith('three/addons/')) return {url:'${V}jsm/'+s.slice(13),shortCircuit:true}; return n(s,c); }`));
const {MAP_LAYOUTS}=await import(u('src/world/maps.js')); await import(u('src/world/mapThumb.js')); const {layoutFor}=await import(u('src/world/variants.js')); const {Level}=await import(u('src/world/level.js'));
const L=new Level(layoutFor(MAP_LAYOUTS.caldera,'turf'));
fs.writeFileSync(process.argv[3],JSON.stringify(L.blocks.filter(b=>b.solid).map(b=>({id:b.id,tag:b.tag,hidden:b.hidden||b.grate,off:b.roof||b.perch,c:b.center.toArray(),h:b.half.toArray(),a:b.axes.map(x=>x.toArray())}))));
