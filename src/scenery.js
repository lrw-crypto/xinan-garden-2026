// 庭院建模：地面、錦鯉池、靜心亭、祈福樹、求籤屋、補運光苗、數學上神、山門、圍牆與植栽。
// 全部由程式畫出，沒有外部模型。不動的東西最後合成一個網格；會動的（燈籠、許願卡、錦鯉、花苞…）各自是一個實例化網格。
import {THREE,rng,shared,SHADE,CUT,clay,detailArray,tone,put,box,cyl,ball,slab,tube,stick,lump,bump,bake,solid,many,flower} from './clay.js';
import {PAV,POND,TREE,EMA,FORTUNE,HUT,ALTAR,SAGE,PLAZA,CUSHIONS,TREES,ROCKS,LAMPS,BUSHES,bridgeY,groundY,blocked} from './ground.js';

const TAU=Math.PI*2,V=(x,y,z)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
const T={
 stone:tone('#f1e6d2','stone'),stoneDark:tone('#d9cbbb','stone'),wood:tone('#e2a06a','wood'),woodDark:tone('#b8714a','wood'),deep:tone('#7c4634','wood'),
 red:tone('#d8513f','wood'),roof:tone('#58b8b6','tile',{ao:0}),roofDark:tone('#3d8f93','plain',{ao:0}),trim:tone('#f0cf8c','plain',{ao:0}),gold:tone('#f5c04a','plain',{ao:0}),
 wall:tone('#fff4e2','plaster'),white:tone('#fffaf2'),cushion:tone('#b495d8'),cushionTop:tone('#d3bdf0'),grass:tone('#a4d98a','grass'),base:tone('#9a6388','plain',{ao:0}),
 trunk:tone('#8c5a48','bark',{ao:.4}),plum:tone('#5b423c','bark',{ao:.3}),bamboo:tone('#8fcf7a'),sprout:tone('#a9e3bf','plain',{ao:.2}),leafy:tone('#7fd0a0','plain',{ao:.2})
};
const lit=(color,glow)=>tone(color,'plain',{glow,ao:0});

/** 地面：一張畫好的大圖（草色深淺、石板路的沙土、物件底下的陰影、落花），石板另外立體鋪上。 */
const EX=24.85,EZ=18.85;
function groundMap(size,rand,stones){
 const c=document.createElement('canvas');c.width=size;c.height=Math.round(size*EZ/EX);const x=c.getContext('2d'),S=size/(2*EX),X=v=>(v+EX)*S,Z=v=>(v+EZ)*S;
 x.fillStyle='#a5d888';x.fillRect(0,0,c.width,c.height);
 const soft=(wx,wz,rx,rz,rgb,a,core=0)=>{const g=x.createRadialGradient(0,0,core,0,0,1);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(.55,`rgba(${rgb},${a*.55})`);g.addColorStop(1,`rgba(${rgb},0)`);x.save();x.translate(X(wx),Z(wz));x.scale(rx*S,rz*S);x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()};
 // 草色有深有淺
 for(let i=0;i<90;i++){const k=i%3;soft((rand()-.5)*48,(rand()-.5)*36,2.5+rand()*5,2+rand()*4,k===0?'132,202,112':k===1?'196,232,140':'120,190,128',.34)}
 for(const e of [-1,1]){soft(0,e*17.6,26,3.2,'96,168,104',.5);soft(e*23.6,0,3.2,20,'96,168,104',.5)}
 // 石板底下的沙土
 for(const [a,b] of stones)soft(a,b,1.15,1.05,'240,222,184',.62);
 soft(PLAZA.x,PLAZA.z,6,4.3,'242,226,190',.75);
 // 水池、建築、樹、石頭底下的陰影：讓東西穩穩坐在地上
 const dark='58,84,84';soft(POND.x,POND.z,POND.rx+1.5,POND.rz+1.5,dark,.55,.7);
 const pad=(wx,wz,hx,hz,a=.4)=>{for(let i=0;i<7;i++){const e=.9-i*.13;x.fillStyle=`rgba(${dark},${a/7})`;x.beginPath();x.rect(X(wx-hx-e),Z(wz-hz-e),(hx+e)*2*S,(hz+e)*2*S);x.fill()}};
 pad(PAV.x,PAV.z,3.4,3.4);pad(PAV.x,PAV.z+3.9,1.6,.6,.25);pad(FORTUNE.x,FORTUNE.z,2.1,2.9);pad(EMA.x,EMA.z,1.7,.4,.3);pad(SAGE.x,SAGE.z-.6,2.9,.5,.3);for(const s of [-1,1])pad(s*3.5,16.6,.5,.5,.35);
 pad(0,-16.6,22,.3,.3);pad(-22.6,0,.3,16.6,.3);pad(22.6,0,.3,16.6,.3);for(const s of [-1,1])pad(s*12.9,16.6,9.7,.3,.3);
 soft(TREE.x,TREE.z,4.6,4.4,dark,.34);soft(HUT.x,HUT.z,2.4,2.3,dark,.4);soft(ALTAR.x,ALTAR.z,1.9,1.8,dark,.3);
 TREES.forEach(([a,b,k])=>soft(a,b,2.2*k,2*k,dark,.42));ROCKS.forEach(([a,b,r])=>soft(a,b,r*1.8,r*1.6,dark,.5));LAMPS.forEach(([a,b])=>soft(a,b,.75,.7,dark,.42));BUSHES.forEach(([a,b,r])=>soft(a,b,r*1.7,r*1.6,dark,.42));
 // 落花：祈福樹下最多，梅樹下也有一些
 const petals=(wx,wz,r,n,colors)=>{for(let i=0;i<n;i++){const a=rand()*TAU,d=Math.sqrt(rand())*r,px=wx+Math.cos(a)*d,pz=wz+Math.sin(a)*d*.95;x.fillStyle=colors[i%colors.length];x.save();x.translate(X(px),Z(pz));x.rotate(rand()*TAU);x.beginPath();x.ellipse(0,0,(.05+rand()*.035)*S,(.03+rand()*.02)*S,0,0,TAU);x.fill();x.restore()}};
 petals(TREE.x+.6,TREE.z+.8,6.2,620,['#ffc3da','#ffdbe8','#ff9fc4','#fff0f5']);TREES.forEach(([a,b],i)=>{if(i%2)petals(a,b,2.8,70,['#f08cab','#ffd9e4','#d94f79'])});
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}

function roundRect(W,D,R){const s=new THREE.Shape();s.moveTo(-W+R,-D);s.lineTo(W-R,-D);s.quadraticCurveTo(W,-D,W,-D+R);s.lineTo(W,D-R);s.quadraticCurveTo(W,D,W-R,D);s.lineTo(-W+R,D);s.quadraticCurveTo(-W,D,-W,D-R);s.lineTo(-W,-D+R);s.quadraticCurveTo(-W,-D,-W+R,-D);return s}

/** 石板的位置：廣場排成緊密的一圈圈，步道一塊接一塊，彼此不重疊。 */
function layStones(rand){
 const out=[],add=(X,Z,k,gap=.9)=>{if(blocked(X,Z)||(Math.abs(X-POND.x)<1.3&&Math.abs(Z-POND.z)<POND.bridge+.1))return;if(out.some(s=>Math.hypot(s[0]-X,s[1]-Z)<gap*(s[2]+k)*.5))return;out.push([X,Z,k])};
 for(let ring=0;ring<=4;ring++){const n=ring?Math.round(ring*6.1):1;for(let i=0;i<n;i++){const a=(i+(ring%2)*.5)/n*TAU,r=ring*.98;add(PLAZA.x+Math.cos(a)*r*1.05,PLAZA.z+Math.sin(a)*r*.86,.94+rand()*.12,.72)}}
 const line=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(d/1.12)),px=-(b[1]-a[1])/d,pz=(b[0]-a[0])/d;for(let i=0;i<=n;i++){const t=i/n,w=(i%2?.16:-.16)+(rand()-.5)*.16;add(a[0]+(b[0]-a[0])*t+px*w,a[1]+(b[1]-a[1])*t+pz*w,.92+rand()*.26,.95)}};
 line([0,15],[0,12.6]);line([-1.6,6.2],[-3,-2.2]);line([-3,-2.2],[-.4,-4.5]);line([-3.8,-1.9],[-10.6,-1.2]);line([-11,-.4],[-12.2,3.2]);line([4.5,-2.4],[1.6,-4.4]);line([5.4,-2.8],[11.6,-6.2]);line([12,-6.4],[14.4,-6.2]);line([4.4,8.9],[7,8.8]);line([7.6,8.5],[13.2,6]);line([14.6,-5.2],[14.4,2]);
 return out}

// ── 屋頂 ──
/** 一面瓦坡：u 橫向（-1..1）、v 由屋簷（0）到屋脊（1）；at(u,v) 回傳座標。 */
function slope(at,width,length,nu=14,nv=7){
 const pos=[],uv=[],idx=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu*2-1,v=j/nv,[a,b,c,d]=at(u,v);pos.push(a,b,c);uv.push(d??u*width/2/2.72,v*length/2.4)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,b,d,a,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
/** 四角攢尖屋頂：屋面內凹、四個角往上翹，戧脊收成彎鉤，頂端是寶珠。 */
function hipRoof(parent,y,half,rise){
 const lift=.62,at=(u,v)=>{const r=half*(1-v)+.1*v,c=Math.pow(Math.abs(u),4)*(1-v)*(1-v),o=1+.07*c;return[u*r*o,y+rise*Math.pow(v,1.55)+lift*c,r*o]},len=Math.hypot(half,rise);
 for(let s=0;s<4;s++){const g=new THREE.Group();g.rotation.y=s*Math.PI/2;parent.add(g);
  put(g,slope((u,v)=>{const p=at(u,v);return[...p,p[0]/2.72]},half*2,len),T.roof,0,0,0);
  put(g,slope((u,v)=>{const p=at(-u,v);return[p[0]*.985,p[1]-.16,p[2]*.985]},half*2,len,10,3),T.deep,0,0,0);
  // 屋簷的瓦當與封簷板
  const n=Math.round(half*2/.34);for(let i=0;i<n;i++){const [a,b,c]=at((i+.5)/n*2-1,0);put(g,cyl(.085,.085,.1,7),T.trim,a,b-.03,c+.02,{rx:Math.PI/2})}
  const eave=[];for(let i=0;i<=12;i++){const [a,b,c]=at(i/6-1,0);eave.push([a,b-.13,c-.03])}put(g,tube(eave,.075,24,5),T.red,0,0,0);
  const hip=[];for(let i=0;i<=8;i++){const [a,b,c]=at(1,i/8);hip.unshift([a,b+.09,c])}const [ex,ey,ez]=at(1,0);hip.push([ex+.24,ey+.26,ez+.24],[ex+.34,ey+.58,ez+.34]);put(g,tube(hip,[.15,.09],26,7),T.trim,0,0,0);put(g,ball(.12,1),T.gold,ex+.35,ey+.62,ez+.35)}
 put(parent,cyl(.24,.42,.32,12),T.trim,0,y+rise+.06,0);put(parent,ball(.34,2),T.gold,0,y+rise+.5,0);put(parent,cyl(.02,.16,.34,8),T.gold,0,y+rise+.93,0)}
/** 兩坡屋頂：屋面內凹，正脊兩端像燕尾一樣翹起。w 是屋脊方向的長度，d 是進深。 */
function gableRoof(parent,y,w,d,rise,gable=T.wall){
 const hw=w/2+.62,hd=d/2+.55,up=u=>.34*Math.pow(Math.abs(u),3.2),at=(u,v)=>[u*hw,y+rise*Math.pow(v,1.35)+up(u),hd*(1-v)],len=Math.hypot(hd,rise);
 for(const s of [1,-1]){const g=new THREE.Group();g.rotation.y=s>0?0:Math.PI;parent.add(g);
  put(g,slope(at,hw*2,len,12,6),T.roof,0,0,0);put(g,slope((u,v)=>{const p=at(-u,v);return[p[0]*.99,p[1]-.17,p[2]*.985]},hw*2,len,10,3),T.deep,0,0,0);
  const n=Math.round(hw*2/.34);for(let i=0;i<n;i++){const [a,b,c]=at((i+.5)/n*2-1,0);put(g,cyl(.08,.08,.1,7),T.trim,a,b-.03,c+.02,{rx:Math.PI/2})}
  const eave=[];for(let i=0;i<=10;i++){const [a,b,c]=at(i/5-1,0);eave.push([a,b-.13,c-.03])}put(g,tube(eave,.07,18,5),T.red,0,0,0);
  for(const e of [-1,1]){const side=[];for(let i=0;i<=6;i++){const [a,b,c]=at(e,i/6);side.push([a,b+.05,c])}put(g,tube(side,.12,14,6),T.trim,0,0,0)}}
 const ridge=[];for(let i=0;i<=12;i++){const u=i/6-1;ridge.push([u*(hw+.06),y+rise+.12+up(u),0])}ridge.unshift([-hw-.42,y+rise+.82,0]);ridge.push([hw+.42,y+rise+.82,0]);put(parent,tube(ridge,.16,34,8),T.trim,0,0,0);
 for(const e of [-1,1])put(parent,ball(.13,1),T.gold,e*(hw+.44),y+rise+.86,0);
 const tri=new THREE.Shape();tri.moveTo(-d/2,0);tri.lineTo(d/2,0);tri.lineTo(0,rise*.9);tri.closePath();
 for(const e of [-1,1]){const g=new THREE.ExtrudeGeometry(tri,{depth:.2,bevelEnabled:false});put(parent,g,gable,e*(w/2-.1)-.1,y-.02,0,{ry:Math.PI/2})}}

/** 欄杆：上下橫木加一排直木。from、to 是平面座標 [x,z]。 */
function railing(parent,from,to,y,h){const d=Math.hypot(to[0]-from[0],to[1]-from[1]),n=Math.round(d/.36),mx=(from[0]+to[0])/2,mz=(from[1]+to[1])/2,ry=-Math.atan2(to[1]-from[1],to[0]-from[0]);
 for(const k of [.12,h])put(parent,box(d,.11,.13),T.red,mx,y+k,mz,{ry});for(let i=1;i<n;i++)put(parent,box(.075,h-.1,.075),T.red,from[0]+(to[0]-from[0])*i/n,y+h/2+.06,from[1]+(to[1]-from[1])*i/n,{ry})}

/** 招牌：全部寫在同一張貼圖上，合成一個網格。 */
function signs(scene,list){
 const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
 const draw=()=>{const serif='"Garden Serif","Noto Serif TC","Songti TC",serif';x.clearRect(0,0,1024,512);x.fillStyle='#8f2f35';x.fillRect(0,0,1024,222);x.fillStyle='#ffe08a';x.textAlign='center';x.textBaseline='middle';x.font='900 158px '+serif;x.fillText('輔　導　寺',512,118);
  [['靜','#3f9a9a'],['籤','#d8513f'],['願','#e2719f']].forEach(([w,bg],i)=>{const cx=130+i*250;x.fillStyle='#f5c04a';x.beginPath();x.arc(cx,366,124,0,TAU);x.fill();x.fillStyle=bg;x.beginPath();x.arc(cx,366,112,0,TAU);x.fill();x.fillStyle='#fff8ec';x.font='900 150px '+serif;x.fillText(w,cx,376)});t.needsUpdate=true};draw();
 const pos=[],uv=[],idx=[],q=new THREE.Vector3();
 for(const {g,rect:[u0,v0,u1,v1],w,h,round} of list){g.updateWorldMatrix(true,false);const at=pos.length/3,n=round?28:4,ring=round?[...Array(n)].map((_,i)=>[Math.cos(i/n*TAU)*.5,Math.sin(i/n*TAU)*.5]):[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
  for(const [a,b] of ring){q.set(a*w,b*h,0).applyMatrix4(g.matrixWorld);pos.push(q.x,q.y,q.z);uv.push(u0+(u1-u0)*(a+.5),1-(v1+(v0-v1)*(b+.5)))}for(let i=1;i<n-1;i++)idx.push(at,at+i,at+i+1)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);
 const make=hole=>new THREE.ShaderMaterial({uniforms:{map:{value:t},uHole:shared.hole},defines:hole?{HOLE:''}:{},
  vertexShader:'varying vec2 vUv;varying vec3 vView;varying float vY;void main(){vUv=uv;vY=position.y;vec4 v=modelViewMatrix*vec4(position,1.);vView=v.xyz;gl_Position=projectionMatrix*v;}',
  fragmentShader:`uniform sampler2D map;varying vec2 vUv;varying vec3 vView;varying float vY;
#ifdef HOLE
${CUT}
#endif
void main(){
#ifdef HOLE
 cut(vView,vY);
#endif
 gl_FragColor=vec4(texture2D(map,vUv).rgb,1.);
#include <colorspace_fragment>
}`});
 const m=make(false);m.holed=make(true);const mesh=new THREE.Mesh(geo,m);scene.add(mesh);
 // 招牌字型載好後重畫一次
 document.fonts?.load('900 100px "Garden Serif"','輔導寺靜籤願').then(f=>{if(f.length)draw()}).catch(()=>{});return mesh}
const ROUND=i=>[(6+i*250)/1024,242/512,(254+i*250)/1024,490/512];

/** 建好整座庭院。每完成一大塊就 await 一次 rest()，讓登入畫面保持靈敏。 */
export async function buildScenery(scene,{small=false,calm=false,showcase=false,assetBase,rest}){
 const rand=rng(20261114),still=new THREE.Group(),out={walls:{},swap:[],blossoms:[],occluders:[]},plates=[],lanterns=[],flowers=[],puffs=[],pads=[],bushes=[],needles=[];
 const mat=clay('shaded'),leafy=clay(),add=(geo,m,{cast=true}={})=>{const o=new THREE.Mesh(geo,m);o.castShadow=cast;o.frustumCulled=false;o.matrixAutoUpdate=false;return o},swap=o=>{if(o.material.holed)out.swap.push(o);return o};
 const plate=(parent,x,y,z,o)=>{const g=new THREE.Group();g.position.set(x,y,z);if(o.rx)g.rotation.x=o.rx;if(o.ry)g.rotation.y=o.ry;parent.add(g);plates.push({g,...o});return g};
 const lantern=(parent,x,y,z)=>{parent.updateWorldMatrix(true,false);lanterns.push(parent.localToWorld(V(x,y,z)))};
 /** 在起伏的花團表面撒東西：n 個、方向的高度不低於 low；add(位置, 朝外的方向, 第幾個)。 */
 const scatter=(p,q,s,shape,n,low,add)=>{const r=bump(shape);for(let m=0;m<n;m++){const d=V(rand()*2-1,rand()*2-1,rand()*2-1).normalize();const out=d.clone().applyQuaternion(q);if(out.y<low){m-=rand()<.75?1:0;continue}const k=r(d),at=V(d.x*k*s[0],d.y*k*s[1],d.z*k*s[2]).applyQuaternion(q).add(p);add(at,V(d.x/s[0],d.y/s[1],d.z/s[2]).applyQuaternion(q).normalize(),m)}};
 const inWorld=(g,x,y,z)=>{g.updateWorldMatrix(true,false);return g.localToWorld(V(x,y,z))};

 // ── 地面與底座 ──
 const stones=layStones(rand),top=new THREE.ShapeGeometry(roundRect(EX,EZ,4.3),10),tp=top.attributes.position,tu=top.attributes.uv;
 for(let i=0;i<tp.count;i++){const X=tp.getX(i),Z=-tp.getY(i);tp.setXYZ(i,X,0,Z);tu.setXY(i,(X+EX)/(2*EX),1-(Z+EZ)/(2*EZ));top.attributes.normal.setXYZ(i,0,1,0)}
 const lawn=groundMaterial(groundMap(small?1536:2048,rand,stones));out.bakeGround=lawn.bake;
 const ground=add(top,lawn,{cast:false});ground.renderOrder=5;scene.add(ground);out.ground=ground;
 const rim=(W,D,R,h,y,t,bevel)=>{const g=new THREE.ExtrudeGeometry(roundRect(W,D,R),{depth:h,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:10});put(still,g,t,0,y,0,{rx:-Math.PI/2})};
 rim(EX-.36,EZ-.36,4.1,.24,-.62,T.grass,.36);rim(EX-.5,EZ-.5,4,1.7,-2.75,T.base,.3);
 await rest();

 // ── 石板 ──
 const slabGeo=solid(slab(.52,.11,9,.35),tone('#ffffff','stone',{ao:0}));
 scene.add(many(slabGeo,mat,stones.map(([X,Z,k])=>[V(X,.012,Z),new THREE.Quaternion().setFromAxisAngle(UP,rand()*TAU),[k,1,k*(.86+rand()*.2)],['#fbefd8','#f6e4c8','#f7dcd8','#ece2f2','#fbefd8'][Math.floor(rand()*5)]]),{cast:false}));

 // ── 錦鯉池與拱橋 ──
 {const g=new THREE.Group();g.position.set(POND.x,0,POND.z);still.add(g);
 for(let i=0;i<34;i++){const t=(i+rand()*.35)/34*TAU,X=Math.cos(t)*(POND.rx+.18),Z=Math.sin(t)*(POND.rz+.18);if(Math.abs(X)<1.5&&Math.abs(Z)>2)continue;const r=.4+rand()*.3;put(g,lump({detail:1,amp:.16,seed:i,tile:.7,low:.74,high:1.05}),tone(['#c3b2e0','#d5c8ec','#b3a4d2','#e2d3e6'][i%4],'stone'),X,.1,Z,{s:[r*1.2,r*.74,r],ry:rand()*3})}
 const pad=slab(.44,.035,16,.5);for(let i=0;i<13;i++){const a=rand()*TAU,r=.35+rand()*.5,X=Math.cos(a)*POND.rx*r,Z=Math.sin(a)*POND.rz*r;if(Math.abs(X)<1.7)continue;const k=.7+rand()*.6;put(g,pad,tone(i%2?'#6fbf6a':'#8fd07c','leaf',{ao:0}),X,.115,Z,{s:[k,1,k],ry:rand()*6});if(i%2===0){const b=inWorld(g,X+.05,.2,Z);flowers.push([b,.3,UP,'#ffb7d3',rand()*6],[b.clone().add(V(0,.07,0)),.2,UP,'#ffe3ee',rand()*6])}}
 // 橋面木板沿弧線鋪，欄杆有橫木與直柱
 const n=16;for(let i=0;i<n;i++){const z0=-POND.bridge+(i+.5)*2*POND.bridge/n,Z=POND.z+z0,y=bridgeY(Z),s=Math.atan2(bridgeY(Z+.1)-bridgeY(Z-.1),.2);put(g,box(2.34,.15,2*POND.bridge/n+.03),i%2?T.wood:tone('#eeb381','wood'),0,y-.02,z0,{rx:-s})}
 for(const sx of [-1,1]){const rail=k=>[...Array(n+1)].map((_,i)=>{const z0=-POND.bridge+i*2*POND.bridge/n;return[sx*1.12,bridgeY(POND.z+z0)+k,z0]});put(g,tube(rail(.8),.085,30,7),T.red,0,0,0);put(g,tube(rail(.44),.05,30,5),T.red,0,0,0);put(g,tube(rail(-.06),.11,30,6),T.woodDark,0,0,0);
  for(let i=0;i<=8;i++){const z0=-POND.bridge+i*2*POND.bridge/8,y=bridgeY(POND.z+z0);put(g,cyl(.075,.075,.86,7),T.red,sx*1.12,y+.38,z0)}for(const e of [-1,1]){put(g,cyl(.13,.15,1.05,9),T.red,sx*1.12,.5,e*POND.bridge);put(g,ball(.16,1),T.gold,sx*1.12,1.12,e*POND.bridge)}}
 out.water=pondWater(scene);out.koi=koiSchool(scene)}
 await rest();

 // ── 靜心亭 ──
 {const g=new THREE.Group();g.position.set(PAV.x,0,PAV.z);still.add(g);
 put(g,box(6.9,.34,6.9),T.stone,0,.17,0);put(g,box(6.6,.2,6.6),T.stoneDark,0,.4,0);put(g,box(6.1,.06,6.1),tone('#e9b98b','wood',{ao:0}),0,.5,0);
 for(let i=0;i<3;i++)put(g,box(3.2,.5-i*.17,.42),T.stone,0,(.5-i*.17)/2,3.6+i*.4);
 for(const sx of [-1,1])for(const sz of [-1,1]){put(g,cyl(.21,.23,3.4,14),T.red,sx*2.8,2.2,sz*2.8);put(g,slab(.36,.24,14),T.stone,sx*2.8,.6,sz*2.8);put(g,cyl(.27,.24,.16,14),T.gold,sx*2.8,3.72,sz*2.8)}
 for(const s of [-1,1]){put(g,box(6.3,.3,.3),T.woodDark,0,3.95,s*2.8);put(g,box(.3,.3,6.3),T.woodDark,s*2.8,3.95,0);put(g,box(5.3,.1,.12),T.red,0,3.42,s*2.8);put(g,box(.12,.1,5.3),T.red,s*2.8,3.42,0);for(let i=-6;i<=6;i++){put(g,box(.07,.36,.07),T.red,i*.42,3.6,s*2.8);put(g,box(.07,.36,.07),T.red,s*2.8,3.6,i*.42)}}
 for(const s of [-1,1])railing(g,[s*2.8,-2.6],[s*2.8,2.6],.52,.72);railing(g,[-2.6,-2.8],[2.6,-2.8],.52,.72);for(const s of [-1,1])railing(g,[s*1.7,2.8],[s*2.6,2.8],.52,.72);
 hipRoof(g,4.12,4.05,2.35);
 for(const [X,Z] of CUSHIONS){put(g,slab(.6,.2,20,.45),T.cushion,X,.62,Z-PAV.z);put(g,slab(.42,.06,20,.4),T.cushionTop,X,.74,Z-PAV.z)}
 put(g,slab(.56,.1,16),T.woodDark,0,.86,0);put(g,cyl(.13,.2,.34,10),T.woodDark,0,.68,0);put(g,ball(.15,2),tone('#f7c9d9'),.12,.99,.05,{s:[1,.8,1]});for(const [a,b] of [[-.25,.1],[-.05,-.26]])put(g,cyl(.07,.05,.09,9),T.white,a,.95,b);
 for(const s of [-1,1])lantern(g,s*2.8,3.2,3.32);
 plate(g,0,4.78,4.16,{rx:-.42,rect:ROUND(0),w:1.15,h:1.15,round:true});put(g,box(.12,.5,.12),T.trim,0,4.32,4.1);
 out.occluders.push({box:[0,5.6,PAV.z],half:[4.3,1.6,4.3]})}

 // ── 祈福樹：滿開的櫻花樹 ──
 {const g=new THREE.Group();g.position.set(TREE.x,0,TREE.z);still.add(g);
 put(g,slab(2.15,.34,30,.4),T.stone,0,.13,0);put(g,slab(1.86,.1,30),tone('#9ed683','grass',{ao:0}),0,.3,0);
 put(g,tube([[.1,0,.05],[-.15,1.5,0],[.22,2.9,.1],[.05,4.4,0]],[.92,.5],16,11),T.trunk,0,0,0);
 for(let i=0;i<7;i++){const a=i/7*TAU+.2;put(g,tube([[0,.75,0],[Math.cos(a)*.75,.4,Math.sin(a)*.75],[Math.cos(a)*1.5,.24,Math.sin(a)*1.5]],[.4,.1],7,7),T.trunk,0,0,0)}
 const limbs=[];for(let i=0;i<7;i++){const a=i/7*TAU+rand()*.4,r=2.5+rand()*.9,y=4.9+rand()*1.1;put(g,tube([[0,3.3,0],[Math.cos(a)*r*.42,4.35,Math.sin(a)*r*.42],[Math.cos(a)*r,y,Math.sin(a)*r]],[.36,.1],10,7),T.trunk,0,0,0);limbs.push([Math.cos(a)*r,y,Math.sin(a)*r])}
 // 樹冠：外圈低、中間高的花團，表面再撒上一朵朵小花
 const tint=['#ffb3d0','#ffa3c6','#ffc4da','#ff9ac1','#ffd0e1'];const crown=[];
 const ring=(n,r,y,k)=>{for(let i=0;i<n;i++){const a=(i+rand()*.5)/n*TAU;crown.push([Math.cos(a)*r,y+rand()*.5,Math.sin(a)*r,k*(.88+rand()*.26)])}};
 ring(17,4.15,4.6,.84);ring(15,3.55,5.4,.96);ring(12,2.7,6.15,1.04);ring(8,1.7,6.8,1.04);ring(4,.7,7.3,1);ring(9,2.7,4.5,.82);
 const balls=crown.map(([a,b,c,k],i)=>[V(TREE.x+a,b,TREE.z+c),randomTurn(rand),[k*1.12,k*.94,k*1.12],tint[i%5]]);puffs.push(...balls);
 // 小花貼在花團表面；埋在別的花團裡的不放
 balls.forEach(([p,q,s],i)=>scatter(p,q,s,PUFF,small?22:46,-.6,(at,d,m)=>{if(balls.some(([o,,k],j)=>j!==i&&at.distanceTo(o)<k[1]*.94))return;flowers.push([at,.15+rand()*.1,d.lerp(UP,.12).normalize(),['#fff4f8','#ffd6e5','#ffc0d8','#ffe6ef','#ffa9ca'][m%5],rand()*6])}));
 out.occluders.push({box:[TREE.x,6,TREE.z],half:[4.9,2.3,4.9],round:true},{box:[TREE.x,2,TREE.z],half:[.9,2,.9]});
 // 許願卡：多半掛在樹冠外緣，從高處也看得到
 const cards=[];for(let i=0;i<30;i++){const a=i/30*TAU+rand()*.12,r=[4.75,3.5,4.95][i%3];cards.push([V(TREE.x+Math.cos(a)*r,[4.55,4.4,4.95][i%3]+rand()*.25,TREE.z+Math.sin(a)*r),new THREE.Quaternion().setFromAxisAngle(UP,a),[1,1,1],['#ffd9e6','#fff1cf','#ffe6ee','#e8e0ff'][i%4]])}
 const card=new THREE.Group();put(card,cyl(.018,.018,.85,4),tone('#e2574c'),0,-.42,0);put(card,box(.4,.64,.05),tone('#ffffff'),0,-1.12,0);put(card,box(.05,.4,.06),tone('#e8829f'),.08,-1.12,0);put(card,box(.05,.3,.06),tone('#e8829f'),-.08,-1.08,0);
 out.cards=many(bake(card),clay('swing'),cards);scene.add(out.cards)}
 await rest();

 // ── 繪馬架 ──
 {const g=new THREE.Group();g.position.set(EMA.x,0,EMA.z);g.rotation.y=.35;still.add(g);
 for(const s of [-1,1]){put(g,box(.2,2.6,.2),T.red,s*1.6,1.3,0);put(g,box(.42,.2,.9),T.stone,s*1.6,.1,0)}for(let i=0;i<3;i++)put(g,box(3.3,.1,.12),T.red,0,.78+i*.6,0);
 gableRoof(g,2.62,3.1,.7,.62,T.woodDark);
 g.updateWorldMatrix(true,false);const list=[],q=new THREE.Quaternion().setFromAxisAngle(UP,.35);for(let r=0;r<3;r++)for(let c=0;c<5;c++)list.push([inWorld(g,-1.16+c*.58,.72+r*.6,.12),q,[1,1,1],c%2?'#ffe0a8':'#ffeec6']);
 const p=new THREE.Group();put(p,box(.04,.16,.03),tone('#e2574c'),0,-.06,0);const house=new THREE.Shape();house.moveTo(-.23,-.4);house.lineTo(.23,-.4);house.lineTo(.23,-.18);house.lineTo(0,-.08);house.lineTo(-.23,-.18);house.closePath();put(p,new THREE.ExtrudeGeometry(house,{depth:.05,bevelEnabled:false}),tone('#ffffff','wood'),0,0,0);put(p,box(.2,.03,.06),tone('#c9776a'),0,-.25,.03);put(p,box(.14,.03,.06),tone('#c9776a'),0,-.32,.03);
 out.plaques=many(bake(p),leafy,list);scene.add(out.plaques);
 plate(g,0,3.32,.9,{rx:-.5,rect:ROUND(2),w:.86,h:.86,round:true});
 out.occluders.push({box:[EMA.x,2.1,EMA.z],half:[2.2,1.4,1.2]})}

 // ── 求籤屋 ──
 {const w=5,d=3.4,h=2.6,g=new THREE.Group();g.position.set(FORTUNE.x,0,FORTUNE.z);g.rotation.y=Math.PI/2;still.add(g);
 put(g,box(w+.9,.3,d+.9),T.stone,0,.15,0);put(g,box(1.9,.2,.5),T.stoneDark,0,.1,d/2+.68);put(g,box(w,h,d-.5),T.wall,0,.3+h/2,-.25);
 for(const sx of [-1,1])for(const sz of [-1,1]){put(g,cyl(.16,.17,h,12),T.red,sx*w/2,.3+h/2,sz*d/2);put(g,slab(.27,.18,12),T.stone,sx*w/2,.38,sz*d/2)}
 put(g,box(w+.3,.24,.26),T.woodDark,0,.3+h,d/2);put(g,box(w+.3,.24,.26),T.woodDark,0,.3+h,-d/2);for(const s of [-1,1])put(g,box(.26,.24,d),T.woodDark,s*w/2,.3+h,0);
 gableRoof(g,3.12,w,d,1.55);
 const f=d/2;put(g,box(3.1,1.7,.12),T.deep,0,1.55,f-.42);put(g,box(3.4,.12,.2),T.red,0,2.45,f-.36);for(const s of [-1,1]){put(g,box(.14,2.1,.2),T.red,s*1.66,1.4,f-.36);// 格子窗
  put(g,box(.62,.9,.08),tone('#ffe7a8','plain',{glow:.35,ao:0}),s*2.06,1.75,f-.45);for(const k of [-1,0,1])put(g,box(.05,.96,.1),T.woodDark,s*2.06+k*.2,1.75,f-.42);for(const k of [-1,0,1])put(g,box(.68,.05,.1),T.woodDark,s*2.06,1.75+k*.3,f-.42)}
 put(g,box(3.5,.16,.8),T.wood,0,1.12,f+.12);put(g,box(3.3,.8,.5),T.woodDark,0,.7,f+.08);for(let i=-3;i<=3;i++)put(g,box(.05,.7,.06),T.deep,i*.45,.72,f+.34);
 put(g,cyl(.3,.24,.62,14),tone('#d9774f'),-.6,1.5,f+.12);put(g,cyl(.32,.32,.08,14),T.gold,-.6,1.78,f+.12);put(g,new THREE.TorusGeometry(.27,.035,5,14),T.gold,-.6,1.32,f+.12,{rx:Math.PI/2});for(let i=0;i<7;i++){const a=i/7*TAU;put(g,box(.055,.72,.03),tone('#fbe8b8'),-.6+Math.cos(a)*.14,2,f+.12+Math.sin(a)*.14,{rz:-Math.cos(a)*.22,rx:Math.sin(a)*.22})}
 put(g,slab(.27,.1,14),T.white,.55,1.24,f+.12);for(const [a,b] of [[-.09,0],[.1,.05],[0,-.1]])put(g,ball(.11,1),tone('#ffb9cf'),.55+a,1.35,f+.12+b);
 lantern(g,-w/2-.1,h-.02,f+.52);lantern(g,w/2+.1,h-.02,f+.52);
 plate(g,0,3.62,f+.92,{rx:-.42,rect:ROUND(1),w:1.1,h:1.1,round:true});put(g,box(.12,.5,.12),T.trim,0,3.2,f+.86);
 // 門口兩側的竹盆栽
 for(const sx of [-1,1]){const px=sx*3.35,pz=f+.3;put(g,slab(.42,.5,14,.2),tone('#e2926c'),px,.25,pz);for(let i=0;i<3;i++){const h2=1.7+i*.45,bx=px+(i-1)*.17,bz=pz+(i%2)*.1;put(g,cyl(.065,.075,h2,7),T.bamboo,bx,.4+h2/2,bz);for(let k=1;k<4;k++)put(g,cyl(.085,.085,.05,7),tone('#6fae62'),bx,.4+h2*k/4,bz);for(let k=0;k<5;k++){const a=k*1.9+i;put(g,ball(.2,1),T.leafy,bx+Math.cos(a)*.24,.55+h2*(.55+k*.1),bz+Math.sin(a)*.24,{s:[1.3,.16,.36],ry:-a,rz:-.4})}}}
 out.occluders.push({box:[FORTUNE.x,3,FORTUNE.z],half:[2.6,1.9,3.4]})}
 await rest();

 // ── 補運光苗 ──
 {const base=new THREE.Group();base.position.set(HUT.x,0,HUT.z);still.add(base);put(base,slab(1.75,.32,26,.4),T.stone,0,.14,0);put(base,slab(1.46,.1,26),tone('#9ed683','grass',{ao:0}),0,.3,0);for(let i=0;i<11;i++){const a=i/11*TAU;flowers.push([V(HUT.x+Math.cos(a)*1.2,.44,HUT.z+Math.sin(a)*1.2),.2,UP,['#ff9cc2','#fff1cf','#cdb6f2'][i%3],i])}
 const g=new THREE.Group();g.position.copy(base.position);scene.add(g);const m=new THREE.Group();
 put(m,tube([[0,.2,0],[.3,2.2,0],[.12,4.6,0],[-.7,6.9,0],[-2.2,8.25,0],[-3.4,8.2,0],[-3.7,7.75,0]],[.42,.19],44,12),T.sprout,0,0,0);
 const leaf=(x,y,z,ry,rz,k)=>put(m,ball(1,3),T.leafy,x,y,z,{s:[1.55*k,.13*k,.6*k],ry,rz});leaf(1.3,1.15,.3,.3,.5,1);leaf(-1.1,.95,-.3,2.9,.45,.9);leaf(1.15,3.7,0,0,.6,.74);leaf(-.72,5.4,.1,3.1,.5,.62);
 put(m,cyl(.4,.16,.34,12),T.leafy,-3.7,8.02,0);for(let i=0;i<9;i++){const p=new THREE.Group();p.position.set(-3.7,7.5,0);p.rotation.y=i/9*TAU;m.add(p);put(p,ball(.46,2),tone(i%2?'#ffd3e4':'#ffc0d8','plain',{glow:.22,ao:0}),.52,.02,0,{s:[.26,1.2,.62],rz:.3})}
 const stem=swap(add(bake(m),mat));stem.matrixAutoUpdate=true;g.add(stem);
 const bud=new THREE.MeshBasicMaterial(),dim=new THREE.Color('#ffe27e'),bright=new THREE.Color('#fffbe6');out.glow=k=>bud.color.lerpColors(dim,bright,k);out.glow(0);const core=new THREE.Mesh(ball(.56,2),bud);core.scale.set(1,1.15,1);core.position.set(-3.7,7.5,0);g.add(core);out.sprout=g;
 // 繞著花苞轉的小星星
 const stars=many(new THREE.OctahedronGeometry(.15),new THREE.MeshBasicMaterial({color:'#ffffff'}),[...Array(6)].map(()=>[V(0,0,0),null,[1,1,1],'#ffd45e']),{cast:false});g.add(stars);out.stars=stars;
 for(let i=1;i<=5;i++)put(still,slab(.44,.05,16,.5),tone('#ffe0ea','plain',{ao:0}),ALTAR.x,.03,ALTAR.z+1.5+i*1.25);
 put(still,slab(1.38,.16,32,.4),tone('#fff3d0','stone',{ao:0}),ALTAR.x,.05,ALTAR.z);put(still,slab(1,.06,32),lit('#ffdf83',.35),ALTAR.x,.14,ALTAR.z);for(let i=0;i<8;i++){const a=i/8*TAU;put(still,new THREE.OctahedronGeometry(.1),lit('#ffc94a',.55),ALTAR.x+Math.cos(a)*1.17,.22,ALTAR.z+Math.sin(a)*1.17)}
 out.occluders.push({box:[HUT.x+.2,2.5,HUT.z],half:[.6,2.6,.6]},{box:[HUT.x-.4,6.2,HUT.z],half:[1,1.5,.6]},{box:[HUT.x-2.6,8.1,HUT.z],half:[1.5,.7,.6]},{box:[HUT.x-3.7,7.5,HUT.z],half:[.95,.9,.95]})}

 // ── 數學上神的黑板 ──
 {const g=new THREE.Group();g.position.set(SAGE.x,0,SAGE.z);still.add(g);out.sageAt=g;
 put(g,box(5.6,3.3,.16),T.wood,0,2.55,-.74);put(g,box(5.1,.1,.22),T.woodDark,0,4.04,-.7);put(g,box(5.5,.14,.36),T.woodDark,0,1.02,-.55);for(const [a,c] of [[-1.7,'#ffffff'],[-1.2,'#ffc3d6'],[-.8,'#ffe79a']])put(g,cyl(.04,.04,.34,7),tone(c),a,1.13,-.5,{rz:Math.PI/2});put(g,box(.42,.13,.18),T.deep,1.5,1.15,-.5);
 for(const s of [-1,1]){put(g,box(.2,4.3,.2),T.woodDark,s*2.72,2.15,-.74);put(g,box(.3,.18,1.5),T.woodDark,s*2.72,.09,-.7);put(g,ball(.15,1),T.gold,s*2.72,4.36,-.74)}
 put(g,slab(1.62,.16,30,.4),tone('#fff3d0','stone',{ao:0}),0,.05,1.3);
 // 幾何積木與疊起來的書
 put(g,new THREE.ConeGeometry(.34,.62,4),tone('#ff9fb8'),2.05,.31,1.2,{ry:.5});put(g,ball(.27,2),tone('#8ec9f2'),2.55,.27,.75);put(g,box(.44,.44,.44),tone('#ffd479'),2.72,.22,1.5,{ry:.4});['#e2719f','#58b8b6','#f5c04a'].forEach((c,i)=>put(g,box(.8,.14,.56),tone(c),-2.2,.08+i*.15,1.1,{ry:.2+i*.25}));
 out.occluders.push({box:[SAGE.x,2.4,SAGE.z-.7],half:[2.9,1.9,.3]})}

 // ── 山門：正門口的牌樓 ──
 {const g=new THREE.Group();g.position.set(0,0,16.6);still.add(g);
 for(const s of [-1,1]){put(g,cyl(.33,.36,5.1,14),T.red,s*3.5,2.55,0);put(g,box(1.05,.5,1.05),T.stone,s*3.5,.25,0);put(g,box(.86,.2,.86),T.stoneDark,s*3.5,.58,0);put(g,cyl(.42,.36,.2,14),T.gold,s*3.5,4.72,0);stick(g,[s*3.5,3.6,0],[s*2.5,4.75,0],.09,T.red);lantern(g,s*2.35,3.42,.12)}
 put(g,box(8.7,.42,.5),T.woodDark,0,5,0);put(g,box(7.4,.26,.36),T.red,0,3.62,0);for(let i=-7;i<=7;i++)if(Math.abs(i)>5)put(g,box(.09,1.1,.12),T.red,i*.42,4.3,0);
 gableRoof(g,5.28,8,1.9,1.05,T.red);
 // 匾額掛在屋簷前緣並微微上仰，從高處往下看也讀得到
 const b=new THREE.Group();b.position.set(0,4.12,1.42);b.rotation.x=-.5;g.add(b);put(b,box(6.1,1.58,.14),T.gold,0,0,-.03);put(b,box(5.8,1.28,.2),tone('#8f2f35','plain',{ao:0}),0,0,0);
 plate(b,0,0,.115,{rect:[0,0,1,222/512],w:5.6,h:1.21});put(g,box(5.8,1.25,.2),tone('#8f2f35','plain',{ao:0}),0,4.28,-.34);plate(g,0,4.28,-.45,{ry:Math.PI,rect:[0,0,1,222/512],w:5.6,h:1.21});
 out.occluders.push({box:[0,5.2,16.9],half:[4.9,1.9,1.9]},{box:[-3.5,2.4,16.6],half:[.5,2.4,.5]},{box:[3.5,2.4,16.6],half:[.5,2.4,.5]})}

 // ── 圍牆：四面各自一組，鏡頭繞到牆外時把擋住視線的那一面收起來 ──
 const wall=(name,segs)=>{const g=new THREE.Group();for(const [x,z,len,along] of segs){const s=new THREE.Group();s.position.set(x,0,z);if(!along)s.rotation.y=Math.PI/2;g.add(s);put(s,box(len,.34,.78),T.stoneDark,0,.17,0);put(s,box(len,1.05,.56),T.wall,0,.82,0);
  const hw=len/2+.12;for(const e of [1,-1]){const r=new THREE.Group();r.rotation.y=e>0?0:Math.PI;s.add(r);put(r,slope((u,v)=>[u*hw,1.34+.34*Math.pow(v,1.3),.62*(1-v),u*hw/2.72],hw*2,.72,Math.ceil(len/4),3),T.roof,0,0,0);put(r,box(hw*2,.09,.1),T.red,0,1.3,.52)}put(s,cyl(.13,.13,hw*2+.06,8),T.trim,0,1.72,0,{rz:Math.PI/2});
  const n=Math.floor(len/5.5);for(let i=0;i<n;i++){const X=(i+.5)/n*len-len/2;put(s,cyl(.31,.31,.6,12),T.stoneDark,X,.86,0,{rx:Math.PI/2});put(s,cyl(.24,.24,.62,12),T.roofDark,X,.86,0,{rx:Math.PI/2})}}
  const o=add(bake(g),mat);scene.add(o);out.walls[name]=o};
 wall('n',[[0,-16.6,44.4,true]]);wall('w',[[-22.6,0,33.8,false]]);wall('e',[[22.6,0,33.8,false]]);wall('s',[[-13.15,16.6,18.3,true],[13.15,16.6,18.3,true]]);
 await rest();

 // ── 青松與梅樹：輕鬆、沒事 ──
 TREES.forEach(([x,z,k],i)=>{if(i%2)plumTree(x,z,k*1.15);else pineTree(x,z,k)});
 function pineTree(x,z,k){
  // 微彎的樹幹，一層層像雲一樣的松針
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rand()*6;still.add(g);const lean=(rand()-.5)*.9,h=4.3*k,spine=t=>[Math.sin(t*2.4)*.34*k+lean*t*k,h*t,Math.cos(t*2)*.12*k-.12*k];
  put(g,tube([0,.25,.5,.75,1].map(spine),[.36*k,.12*k],10,7),T.trunk,0,0,0);
  const green=['#63b57c','#74c48a','#57a874','#83d096'];
  const pad=(px,py,pz,r,c)=>{const p=inWorld(g,px,py,pz),q=new THREE.Quaternion().setFromAxisAngle(UP,rand()*6),s=[r*1.28,r*.52,r*1.08];pads.push([p,q,s,c]);scatter(p,q,s,PAD,Math.round((small?13:24)*r),-.1,(at,d,m)=>needles.push([at,new THREE.Quaternion().setFromUnitVectors(UP,d.lerp(UP,.45).normalize()),[.3*k+rand()*.12,.26*k+rand()*.12,.3*k+rand()*.12],['#8fd89c','#a9e4a9','#76c98c'][m%3]]))};
  [[.42,1.42,3],[.58,1.26,3],[.75,1.02,2],[.98,.86,1]].forEach(([t,r,arms],lv)=>{const [cx,cy,cz]=spine(t);for(let a=0;a<arms;a++){const q=a/arms*TAU+lv*1.15+rand()*.35,d=arms===1?0:(1.3-lv*.2)*k,X=cx+Math.cos(q)*d,Z=cz+Math.sin(q)*d;if(d)put(g,tube([[cx,cy-.3*k,cz],[cx+Math.cos(q)*d*.5,cy-.12*k,cz+Math.sin(q)*d*.5],[X,cy+.04*k,Z]],[.11*k,.05*k],4,5),T.trunk,0,0,0);
   pad(X,cy+.2*k,Z,r*k*(arms===1?1.05:.86),green[(lv+a)%4]);if(arms>1)pad(cx+Math.cos(q+.5)*d*.45,cy+.46*k,cz+Math.sin(q+.5)*d*.45,r*k*.62,green[(lv+a+1)%4])}});
  out.occluders.push({box:[x,h*.66,z],half:[2.1*k,1.9*k,2.1*k],round:true})}
 function plumTree(x,z,k){
  // 老幹彎曲、枝條曲折，末端有筆直向上的新枝；花直接開在枝條上，沒有葉子
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rand()*6;still.add(g);const limbs=[],branch=(pts,r,seg=5,n=5)=>{put(g,tube(pts,r,seg,n),T.plum,0,0,0);limbs.push(pts)};
  put(g,tube([[0,-.05,0],[.3*k,.62*k,.08*k],[.42*k,1.05*k,.12*k],[.12*k,1.6*k,-.04*k],[.1*k,2.1*k,-.1*k]],[.4*k,.2*k],10,8),T.plum,0,0,0);put(g,ball(.2*k,1),T.plum,.55*k,.98*k,.12*k);
  const top=[.1*k,2*k,-.1*k];for(let i=0;i<6;i++){const a=i/6*TAU+rand()*.5,len=(1.45+rand()*.6)*k,go=(p,q,d,up)=>[p[0]+Math.cos(q)*d,p[1]+up,p[2]+Math.sin(q)*d],m=go(top,a,len*.5,len*.36),e=go(m,a+.6,len*.52,len*.16);
   branch([top,go(top,a+.25,len*.24,len*.12),m],[.15*k,.095*k],5,6);branch([m,go(m,a+.1,len*.26,len*.2),e],[.09*k,.045*k]);const s=go(m,a-.85,len*.46,len*.24);branch([m,go(m,a-.6,len*.22,len*.06),s],[.07*k,.035*k]);
   for(const [p,d] of [[e,.95],[m,.8],[s,.7]])branch([p,[p[0]+(rand()-.5)*.14*k,p[1]+d*.5*k,p[2]+(rand()-.5)*.14*k],[p[0]+(rand()-.5)*.26*k,p[1]+(d+rand()*.35)*k,p[2]+(rand()-.5)*.26*k]],[.045*k,.02*k],3,4)}
  const hue=[['#fff4f7','#ffe0ea','#ffc9da'],['#ff9fbd','#ffb9cf','#ffdbe6'],['#e2476f','#f0698c','#ff94b0']][Math.floor(rand()*3)];
  for(const pts of limbs){const c=new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),n=Math.max(2,Math.round(c.getLength()/(small?.2:.145)));for(let i=0;i<n;i++){const t=Math.min(1,(i+.4+rand()*.5)/n),p=c.getPoint(t),ax=c.getTangent(t),side=V(rand()-.5,rand()*.9+.2,rand()-.5);side.addScaledVector(ax,-side.dot(ax)).normalize();const r=(.125+rand()*.075)*Math.min(1.15,k);
    const w=inWorld(g,p.x+side.x*(r*.5+.02),p.y+side.y*(r*.5+.02),p.z+side.z*(r*.5+.02)),dir=side.clone().lerp(UP,.25).normalize().applyQuaternion(g.quaternion);if(rand()<.16)out.blossoms.push([w,null,[r*.42,r*.42,r*.42],hue[2]]);else flowers.push([w,r,dir,hue[Math.floor(rand()*3)],rand()*6,true])}}
  out.occluders.push({box:[x,2.7*k,z],half:[1.5*k,1.1*k,1.5*k],round:true})}
 await rest();

 // ── 石頭、花叢、草、石燈 ──
 ROCKS.forEach(([x,z,r],i)=>{put(still,lump({detail:2,amp:.24,freq:1.2,seed:i*3.1,tile:.8,low:.7,high:1.06}),tone(['#c0afdd','#d2c4ea','#b0a1cf'][i%3],'stone'),x,r*.42,z,{s:[r*1.16,r*.86,r],ry:rand()*3});put(still,lump({detail:1,amp:.2,seed:i,tile:.6,low:.74,high:1.05}),tone('#d9ccec','stone'),x+r*1.05,r*.16,z+r*.5,{s:[r*.42,r*.32,r*.4]})});
 const bloom=[['#ff8fb8','#ffc0d6'],['#b99bf0','#dccbff'],['#fff6e0','#ffe9a8'],['#ff7f9e','#ffd0da'],['#9cc0ff','#d3e4ff']];
 BUSHES.forEach(([x,z,r],i)=>{for(let k=0;k<3;k++){const a=k/3*TAU+i,d=k?r*.5:0,s=r*(k?.72:.95),p=V(x+Math.cos(a)*d,s*.5,z+Math.sin(a)*d);const q=new THREE.Quaternion().setFromAxisAngle(UP,rand()*6),w=[s,s*.82,s];bushes.push([p,q,w,['#86cf78','#9adb84','#74c07a'][(i+k)%3]]);
  scatter(p,q,w,BUSH,Math.round((small?11:20)*r*(k?.8:1.2)),.05,(at,d,m)=>flowers.push([at,.15+rand()*.08,d.lerp(UP,.25).normalize(),bloom[i%5][m%2],rand()*6]))}});
 const lamp=(x,z)=>{const g=new THREE.Group();g.position.set(x,0,z);still.add(g);put(g,slab(.4,.18,12,.4),T.stoneDark,0,.08,0);put(g,cyl(.13,.19,.62,8),T.stone,0,.46,0);put(g,slab(.34,.12,8),T.stone,0,.8,0);put(g,box(.42,.4,.42),lit('#ffe9a6',.62),0,1.06,0);for(const a of [-1,1])for(const b of [-1,1])put(g,box(.07,.42,.07),T.stoneDark,a*.21,1.06,b*.21);put(g,new THREE.CylinderGeometry(.07,.5,.34,4),tone('#c9bddc','stone',{ao:0}),0,1.43,0,{ry:Math.PI/4});put(g,ball(.1,1),tone('#c9bddc','stone',{ao:0}),0,1.66,0)};
 for(const [x,z] of LAMPS)lamp(x,z);
 // 草叢與散落的小花
 const tufts=[];for(let i=0;i<(small?170:340);i++){const x=(rand()-.5)*45,z=(rand()-.5)*33;if(blocked(x*.94,z*.92)||stones.some(s=>Math.hypot(s[0]-x,s[1]-z)<.72)||Math.hypot((x-PLAZA.x)/4.6,(z-PLAZA.z)/3.6)<1||(Math.abs(x)<3.6&&z>-12.6&&z<-4.2))continue;const k=.7+rand()*.75;tufts.push([V(x,0,z),new THREE.Quaternion().setFromAxisAngle(UP,rand()*TAU),[k,k*(.8+rand()*.5),k],['#8fd077','#b4e08a','#74bd72'][i%3]]);if(i%4===0)flowers.push([V(x+.25,.2+rand()*.08,z+.15),.12+rand()*.05,V((rand()-.5)*.5,1,(rand()-.5)*.5).normalize(),['#ffffff','#ffe27d','#ffb7d0','#d7c2ff'][i/4%4|0],rand()*6])}
 scene.add(many(tuft(),clay('thin'),tufts,{cast:false}));

 // ── 合成與上架 ──
 const body=swap(add(bake(still),mat));scene.add(body);out.body=body;await rest();
 const shape=(geo,list,o,material=leafy)=>{const m=swap(many(geo,material,list,o));m.renderOrder=1;scene.add(m);return m};
 shape(solid(lump({...PUFF,detail:small?2:3,tile:.5,low:.84,high:1.03,soft:.55}),tone('#ffffff','blossom',{ao:0}),{sway:.045}),puffs);
 shape(solid(lump({...PAD,detail:small?1:2,tile:.7,low:.72,high:1.06,soft:.55}),tone('#ffffff','needle',{ao:0}),{sway:.03}),pads);
 shape(solid(lump({...BUSH,detail:small?1:2,tile:.8,low:.74,high:1.05,soft:.5}),tone('#ffffff','leaf',{ao:0}),{sway:.02}),bushes);
 shape(spray(),needles,{cast:false},clay('thin'));
 shape(solid(ball(1,0),tone('#ffffff')),out.blossoms,{cast:false});
 for(const fine of [true,false]){const list=flowers.filter(f=>Boolean(f[5])===fine),m=many(flower(fine),clay('flower'),list.map(([p,r,n,c,turn])=>[p,new THREE.Quaternion().setFromUnitVectors(UP,n).multiply(new THREE.Quaternion().setFromAxisAngle(UP,turn)),[r,r,r],c]),{cast:fine});m.renderOrder=2;scene.add(swap(m))}
 // 燈籠
 const l=new THREE.Group();put(l,cyl(.02,.02,.5,5),T.deep,0,.45,0);put(l,slab(.17,.1,12),T.gold,0,.27,0);put(l,new THREE.SphereGeometry(.31,12,7),lit('#ff5a43',.34),0,0,0,{s:[1,.96,1]});for(let i=0;i<6;i++){const a=i/6*TAU;put(l,new THREE.TorusGeometry(.305,.014,3,8,Math.PI),tone('#ffb37a','plain',{glow:.3,ao:0}),0,0,0,{ry:a,rz:-Math.PI/2,s:[.96,1,1]})}put(l,slab(.17,.1,12),T.gold,0,-.27,0);put(l,cyl(.035,.05,.34,6),tone('#ffcf5c'),0,-.5,0);
 out.lanterns=many(bake(l),clay('swing'),lanterns.map((p,i)=>[p,null,[1.06,1.06,1.06],i%2?'#ffffff':'#fff4f0']));scene.add(out.lanterns);
 swap(signs(scene,plates));
 if(!calm)out.petals=fallingPetals(scene,rand,small?70:130);
 sky(scene);
 return out}

const PUFF={amp:.15,freq:1.7,seed:3},PAD={amp:.17,freq:1.9,seed:8},BUSH={amp:.2,freq:1.8,seed:5};
const randomTurn=r=>new THREE.Quaternion().setFromEuler(new THREE.Euler(r()*TAU,r()*TAU,r()*TAU));

/** 一小撮松針：幾根往外張開的尖葉。 */
function spray(){
 const pos=[],nor=[],col=[],aux=[];for(let i=0;i<7;i++){const a=i/7*TAU,o=i?.62:0,x=Math.cos(a)*o,z=Math.sin(a)*o,y=i?.8:1.05,w=.085,sx=-Math.sin(a)*w,sz=Math.cos(a)*w;const P=[[-sx,-.12,-sz,.62],[sx,-.12,sz,.62],[x,y,z,1.05]];for(const k of [0,1,2]){const [px,py,pz,s]=P[k];pos.push(px,py,pz);nor.push(x*.5,1,z*.5);col.push(s,s,s,1);aux.push(0,10,0,0)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,4));g.setAttribute('aux',new THREE.BufferAttribute(new Uint8Array(aux),4));return g}
/** 一叢草：幾片彎彎的葉子，根部深、尖端亮。 */
function tuft(){
 const g=new THREE.BufferGeometry(),pos=[],nor=[],col=[],aux=[];for(let i=0;i<7;i++){const a=i/7*TAU+i*.6,l=.34+(i%3)*.12,b=.14+(i%2)*.1,w=.035,px=Math.cos(a)*.05,pz=Math.sin(a)*.05,tx=Math.cos(a)*b*1.5,tz=Math.sin(a)*b*1.5,sx=-Math.sin(a)*w,sz=Math.cos(a)*w,mx=Math.cos(a)*b*.6,mz=Math.sin(a)*b*.6;
  const P=[[px-sx,0,pz-sz,.5],[px+sx,0,pz+sz,.5],[mx+sx*.8,l*.62,mz+sz*.8,.86],[mx-sx*.8,l*.62,mz-sz*.8,.86],[tx,l,tz,1.08]];for(const [i0,i1,i2] of [[0,1,2],[0,2,3],[3,2,4]])for(const k of [i0,i1,i2]){const [x,y,z,s]=P[k];pos.push(x,y,z);nor.push(0,1,0);col.push(s,s,s*.96,1);aux.push(0,y*46,0,0)}
  }
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setAttribute('color',new THREE.Float32BufferAttribute(col,4));g.setAttribute('aux',new THREE.BufferAttribute(new Uint8Array(aux),4));return g}

/** 地面材質：第一次先把畫好的地面和影子一起烘成一張圖（bake），之後每一幀只要貼圖，非常省。 */
function groundMaterial(paint){
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uPaint:{value:paint},uSun:shared.sun,uSunColor:shared.sunColor,uSky:shared.sky,uShadow:shared.shadow,uShadowMatrix:shared.shadowMatrix,uShadowSize:shared.shadowSize,uSoft:{value:1}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`#include <common>
#include <packing>
uniform sampler2D uPaint;uniform vec3 uSun,uSunColor,uSky;uniform mat4 uShadowMatrix;varying vec2 vUv;
${SHADE}
void main(){vec3 c=texture2D(uPaint,vUv).rgb,at=vec3((vUv.x*2.-1.)*${EX.toFixed(2)},.03,(1.-vUv.y*2.)*${EZ.toFixed(2)});
 float s=0.;for(int i=0;i<12;i++){float a=float(i)*2.4,r=sqrt((float(i)+.5)/12.)*.085;s+=shade((uShadowMatrix*vec4(at+vec3(cos(a)*r,0.,sin(a)*r),1.)).xyz);}
 float grass=smoothstep(.03,.16,c.g-max(c.r,c.b));c*=uSky+uSunColor*uSun.y*s/12.;
 gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c)),grass);}`}));
 const map={value:null},m=new THREE.ShaderMaterial({uniforms:{uMap:map,uDetail:{value:detailArray()}},vertexShader:'varying vec2 vUv,vG;void main(){vUv=uv;vG=position.xz*.42;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D uMap;uniform mediump sampler2DArray uDetail;varying vec2 vUv,vG;void main(){vec4 t=texture2D(uMap,vUv);gl_FragColor=vec4(t.rgb*mix(vec3(1.),sqrt(texture(uDetail,vec3(vG,5.)).rgb),t.a),1.);}'});
 m.bake=renderer=>{const w=paint.image.width,h=paint.image.height,rt=map.target||(map.target=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:4}));
  const s=new THREE.Scene(),before=renderer.getRenderTarget();s.add(quad);renderer.setRenderTarget(rt);renderer.render(s,new THREE.Camera());renderer.setRenderTarget(before);map.value=rt.texture;paint.dispose()}; // 畫好的原圖不再需要，讓出顯示卡記憶體；要重烘時會自動再上傳

 return m}

/** 池水：岸邊淺、中央深，水面有緩緩移動的光紋。 */
function pondWater(scene){
 const seg=56,rings=[0,.35,.65,.86,1],pos=[],col=[],idx=[],deep=new THREE.Color('#2f9fb4'),mid=new THREE.Color('#56c3c9'),edge=new THREE.Color('#aeeee0'),c=new THREE.Color();
 rings.forEach(r=>{for(let i=0;i<seg;i++){const a=i/seg*TAU;pos.push(POND.x+Math.cos(a)*r*POND.rx,.09,POND.z+Math.sin(a)*r*POND.rz);if(r<.65)c.lerpColors(deep,mid,r/.65);else c.lerpColors(mid,edge,(r-.65)/.35);col.push(c.r,c.g,c.b)}});
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<seg;i++){const a=j*seg+i,b=j*seg+(i+1)%seg,d=a+seg,e=b+seg;idx.push(a,b,e,a,e,d)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));g.setIndex(idx);
 const m=new THREE.ShaderMaterial({vertexColors:true,uniforms:{uTime:shared.time,uSun:shared.sun,uSunColor:shared.sunColor,uSky:shared.sky,uShadow:shared.shadow,uShadowMatrix:shared.shadowMatrix,uShadowSize:shared.shadowSize,uSoft:shared.soft},
 vertexShader:'uniform mat4 uShadowMatrix;varying vec3 vC,vS;varying vec2 vW;void main(){vC=color;vW=position.xz;vS=(uShadowMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
 fragmentShader:`#include <common>
#include <packing>
uniform float uTime;uniform vec3 uSun,uSunColor,uSky;varying vec3 vC,vS;varying vec2 vW;
${SHADE}
void main(){vec2 p=vW;float t=uTime*.55,s=shade(vS);vec3 c=vC*(uSky+uSunColor*uSun.y*s);
 float n=sin(p.x*2.1+t+1.6*sin(p.y*1.7-t*.7))+sin(p.y*2.7-t*1.2+1.5*sin(p.x*1.3+t*.6)),m=sin(p.x*3.3-t*1.1+1.3*sin(p.y*2.9+t))+sin(p.y*3.9+t*.9+1.4*sin(p.x*2.2-t*.8));
 c+=vec3(.75,.98,1.)*(smoothstep(1.2,1.95,n)*.2+smoothstep(1.35,1.95,m)*.14)*(.45+.55*s);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;scene.add(o);
 return o}

/** 錦鯉：六隻共用一個幾何體，身體在著色器裡左右擺動。 */
function koiSchool(scene){
 const f=new THREE.Group(),A=tone('#ff0000'),B=tone('#00ff00'),E=tone('#0000ff');
 put(f,ball(.5,2),A,0,0,0,{s:[1,.34,.36]});put(f,ball(.27,1),A,.37,0,0,{s:[1,.52,.66]});put(f,ball(.2,1),B,.1,.11,.03,{s:[1.15,.3,.72]});put(f,ball(.15,1),B,-.2,.095,-.03,{s:[1.1,.3,.8]});put(f,ball(.1,1),B,.42,.09,0,{s:[1,.3,1]});for(const s of [-1,1]){put(f,ball(.034,0),E,.53,.06,s*.11);put(f,ball(.15,1),B,.18,-.03,s*.24,{s:[.8,.1,.6],ry:s*.7})}
 put(f,new THREE.ConeGeometry(.12,.34,4),A,-.02,.17,0,{s:[1.7,.5,.14],rz:.3});for(const s of [-1,1])put(f,ball(.2,1),B,-.66,0,s*.07,{s:[1.15,.13,.42],ry:s*.42});
 const geo=bake(f),N=6,looks=[['#ff8a3a','#fff6ea'],['#fffaf0','#f4502f'],['#ffb63c','#fffaf0'],['#fffaf0','#3f3d4c'],['#f4502f','#fff6ea'],['#ffd3a6','#ff8a3a']],c1=[],c2=[],ph=[];
 looks.forEach(([a,b],i)=>{const p=new THREE.Color(a),q=new THREE.Color(b);c1.push(p.r,p.g,p.b);c2.push(q.r,q.g,q.b);ph.push(i*1.7)});
 geo.setAttribute('c1',new THREE.InstancedBufferAttribute(new Float32Array(c1),3));geo.setAttribute('c2',new THREE.InstancedBufferAttribute(new Float32Array(c2),3));geo.setAttribute('swim',new THREE.InstancedBufferAttribute(new Float32Array(ph),1));
 const o=new THREE.InstancedMesh(geo,clay('koi'),N);o.frustumCulled=false;scene.add(o);
 const d=new THREE.Object3D(),state=looks.map((_,i)=>({a:i*1.1,r:.42+.08*(i%4),side:i%2?1:-1,sp:.22+.05*i,k:.85+(i%3)*.17}));
 return{move(t,dt){state.forEach((f,i)=>{f.a+=dt*f.sp*f.side;const rx=3*f.r,rz=4*f.r;d.position.set(POND.x+f.side*3+Math.cos(f.a)*rx,.1+Math.sin(t*1.3+f.a)*.012,POND.z+Math.sin(f.a)*rz);d.rotation.y=Math.atan2(-Math.cos(f.a)*rz*f.side,-Math.sin(f.a)*rx*f.side);d.scale.setScalar(f.k);d.updateMatrix();o.setMatrixAt(i,d.matrix)});o.instanceMatrix.needsUpdate=true}}}

/** 飄落的花瓣：位置由著色器依時間算出，不用每一幀重算。 */
function fallingPetals(scene,rand,n){
 const g=new THREE.InstancedBufferGeometry(),s=new THREE.Shape();s.moveTo(0,-.13);s.quadraticCurveTo(.13,-.04,.07,.1);s.lineTo(0,.05);s.lineTo(-.07,.1);s.quadraticCurveTo(-.13,-.04,0,-.13);const b=new THREE.ShapeGeometry(s,5);g.index=b.index;g.setAttribute('position',b.attributes.position);
 const a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set([rand(),rand(),rand(),rand()],i*4);g.setAttribute('seed',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=n;
 const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uTime:shared.time,uAt:{value:new THREE.Vector2()}},vertexShader:`uniform float uTime;uniform vec2 uAt;attribute vec4 seed;varying float vS;
void main(){float sp=.55+seed.w*.75,h=11.,y=mod(seed.y*h-uTime*sp,h),ph=seed.x*40.;vec2 box=vec2(46.,36.),c=vec2(seed.x,seed.z)*box+vec2(uTime*.35+sin(uTime*sp+ph)*.9,cos(uTime*.6*sp+ph)*.5);c=mod(c-uAt+box*.5,box)-box*.5+uAt;
 vec3 r=vec3(uTime*sp*1.3+ph,ph*.7,uTime*sp*.9);vec3 p=position*(.75+seed.z*.5);p.yz=mat2(cos(r.x),sin(r.x),-sin(r.x),cos(r.x))*p.yz;p.xz=mat2(cos(r.y),sin(r.y),-sin(r.y),cos(r.y))*p.xz;p.xy=mat2(cos(r.z),sin(r.z),-sin(r.z),cos(r.z))*p.xy;
 vec3 at=vec3(c.x,y+.05,c.y);p*=smoothstep(7.,14.,distance(at,cameraPosition));vS=seed.w;gl_Position=projectionMatrix*viewMatrix*vec4(p+at,1.);}`,fragmentShader:'varying float vS;void main(){gl_FragColor=vec4(mix(vec3(1.,.70,.83),vec3(1.,.90,.94),vS),1.);}'});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;scene.add(o);return m.uniforms.uAt.value}

/** 天空：漸層加幾抹雲，畫成一張圖貼在大球內側。 */
function sky(scene){
 const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,300);g.addColorStop(0,'#a9d4f7');g.addColorStop(.55,'#cfe6fb');g.addColorStop(.85,'#fdeee6');g.addColorStop(1,'#ffe3d8');x.fillStyle=g;x.fillRect(0,0,1024,512);
 const r=rng(77);for(let i=0;i<16;i++){const cx=r()*1024,cy=120+r()*100,w=60+r()*110;for(let k=0;k<16;k++){const px=cx+(r()-.5)*w*2,py=cy+(r()-.5)*w*.22,s=w*(.16+r()*.26);for(const dx of [-1024,0,1024]){const q=x.createRadialGradient(px+dx,py,0,px+dx,py,s);q.addColorStop(0,'rgba(255,252,250,.34)');q.addColorStop(1,'rgba(255,252,250,0)');x.fillStyle=q;x.fillRect(px+dx-s,py-s,s*2,s*2)}}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const o=new THREE.Mesh(new THREE.SphereGeometry(170,32,16),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,depthWrite:false}));o.renderOrder=9;scene.add(o)}
