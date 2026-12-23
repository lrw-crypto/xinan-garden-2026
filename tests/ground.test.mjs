import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AUTO,BOUND,CUSHIONS,PAV,POND,SPEED,STAND,Walker,blocked,inPavilion,places,route,spawnPoint,toDb,toWorld} from '../src/ground.js';
const walkAll=(w,dt=1/60)=>{let t=0;while(w.walking&&t<60){w.step(dt);t+=dt}return t};
// 擦過障礙邊緣幾公分不算穿越
const inside=(x,z)=>[[.06,0],[-.06,0],[0,.06],[0,-.06]].every(([dx,dz])=>blocked(x+dx,z+dz));
const inZone=(x,z)=>AUTO.some(([,cx,cz,r])=>Math.hypot(x-cx,z-cz)<r)||inPavilion(x,z);

test('database and world coordinates convert back and forth',()=>{for(const [X,Z] of [[0,0],[-12.4,3.2],[20,-14]]){const p=toDb(X,Z),[x,z]=toWorld(p.x,p.y);assert(Math.abs(x-X)<.03&&Math.abs(z-Z)<.05)}});
test('every spot, cushion and queue place can be reached on foot from the entrance',()=>{
 const from=toWorld(places.spawn.x,places.spawn.y),goals=[...STAND,...CUSHIONS,toWorld(places.hutDoor.x,places.hutDoor.y),...[1,3,6].map(i=>toWorld(places.queue(i).x,places.queue(i).y))];
 for(const g of goals){assert(!blocked(...g),'standing place is blocked '+g);const w=new Walker(...from);w.to(...g);walkAll(w);assert(Math.hypot(w.x-g[0],w.z-g[1])<.01,'not reached '+g)}});
test('walking never crosses the pond, buildings or walls',()=>{
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let n=0;n<160;n++){const pick=()=>{for(;;){const p=[(rnd()-.5)*2*BOUND.x,BOUND.zMin+rnd()*(BOUND.zMax-BOUND.zMin)];if(!blocked(...p))return p}};
  const a=pick(),b=pick(),w=new Walker(...a);w.to(...b);let t=0;while(w.walking&&t<60){w.step(.05);t+=.05;assert(!inside(w.x,w.z),`blocked at ${w.x.toFixed(2)},${w.z.toFixed(2)} going ${a} → ${b}`)}
  assert(Math.hypot(w.x-b[0],w.z-b[1])<.01,`did not arrive ${a} → ${b}`)}});
test('passing by does not enter an area that opens a window; going there does',()=>{
 const pass=[[[-16,8],[-6,-4]],[[-4,-5],[4,-13]],[[8.5,8.8],[17.5,-6]],[[0,10],[-20,-9]],[[9,-7],[18,-9]]];
 for(const [a,b] of pass){assert(!inZone(...a)&&!inZone(...b));const w=new Walker(...a);w.to(...b);while(w.walking){w.step(.05);assert(!inZone(w.x,w.z),`entered a zone going ${a} → ${b}`)}}
 const w=new Walker(0,10);w.to(...STAND[1]);walkAll(w);assert(inZone(w.x,w.z))});
test('a click on the pond or outside the wall ends at the nearest free place',()=>{for(const goal of [[POND.x-3,POND.z],[90,0],[PAV.x,PAV.z]]){const w=new Walker(0,10),end=w.to(...goal);assert(!blocked(...end));walkAll(w);assert(Math.hypot(w.x-end[0],w.z-end[1])<.01)}});
test('speed is steady, with a short start and stop',()=>{const w=new Walker(-10,8.5);w.to(-2,10.2);const d=w.left(),t=walkAll(w);assert(t>d/SPEED&&t<d/SPEED+.7,`${t.toFixed(2)} s for ${d.toFixed(2)}`)});
test('everybody walks the same way, so only the destination has to be sent',()=>{const a=new Walker(0,10),b=new Walker(0,10);a.to(-12,-1);b.to(-12,-1);for(let i=0;i<120;i++)a.step(1/60);for(let i=0;i<60;i++)b.step(1/30);assert(Math.hypot(a.x-b.x,a.z-b.z)<.2)});
test('keyboard walking slides along obstacles and its look-ahead stays on free ground',()=>{const w=new Walker(-2,3.2);for(let i=0;i<120;i++){w.push(1,0,1/60);assert(!blocked(w.x,w.z))}const [x,z]=w.ahead(0,-1,1.2);assert(!blocked(x,z))});
test('students enter at different places on the plaza, all of them free',()=>{for(let i=0;i<20000;i++){const p=spawnPoint();assert(!blocked(...toWorld(p.x,p.y)))}const seen=new Set();for(let i=0;i<60;i++){const p=spawnPoint(),[X,Z]=toWorld(p.x,p.y);assert(!blocked(X,Z)&&!inZone(X,Z)&&p.x>=55&&p.x<=945&&p.y>=150&&p.y<=535);seen.add(p.x+','+p.y)}assert(seen.size>40)});
test('routes are found quickly even across the whole garden',()=>{const t=performance.now();for(let i=0;i<50;i++)route([-20,14],[20,-14]);assert((performance.now()-t)/50<20)});
