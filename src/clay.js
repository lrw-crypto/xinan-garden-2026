// 黏土質感的共用工具：材質、紋理、基本幾何體，以及把許多小零件合成一個幾何體的 bake()。
// 庭院裡不會動的東西全部合成一個網格、共用一種材質，一次就畫完；每個頂點自己帶顏色與紋理編號。
// 紋理都用畫布畫出來，沒有使用任何外部圖片。
import * as THREE from './vendor/three.module.min.js';

export function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 立體雜訊（0–1），用來讓花團、石頭不要太圓
const hash=(x,y,z)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function noise(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),w=s(z-k),m=(a,b,t)=>a+(b-a)*t;
 return m(m(m(hash(i,j,k),hash(i+1,j,k),u),m(hash(i,j+1,k),hash(i+1,j+1,k),u),v),m(m(hash(i,j,k+1),hash(i+1,j,k+1),u),m(hash(i,j+1,k+1),hash(i+1,j+1,k+1),u),v),w)}

// ── 紋理：每種 256×256，疊成一個陣列貼圖，所有材質共用 ──
const LAYERS=['plain','wood','tile','plaster','stone','grass','bark','blossom','needle','leaf'];
const TAU=Math.PI*2;
function flowerDot(x,cx,cy,r,turn,petal,edge,heart){
 for(let k=0;k<5;k++){const a=turn+k*TAU/5;x.fillStyle=petal;x.strokeStyle=edge;x.lineWidth=1;x.beginPath();x.ellipse(cx+Math.cos(a)*r*.55,cy+Math.sin(a)*r*.55,r*.52,r*.4,a,0,TAU);x.fill();x.stroke()}
 x.fillStyle=heart;x.beginPath();x.arc(cx,cy,r*.2,0,TAU);x.fill()}
// 重複鋪貼時接縫要對得起來：超出邊界的筆畫在另一側再畫一次
const wrap=(x,y,r,draw)=>{for(const dx of [0,x<r?256:x>256-r?-256:NaN])for(const dy of [0,y<r?256:y>256-r?-256:NaN])if(dx===dx&&dy===dy)draw(x+dx,y+dy)};
const PAINT={
 plain(){},
 wood(x,r){for(let i=0;i<84;i++){x.strokeStyle=`rgba(96,52,30,${.05+r()*.13})`;x.lineWidth=.6+r()*2.2;const y0=r()*256,a=r()*4,b=r()*TAU;x.beginPath();for(let k=0;k<=32;k++)x.lineTo(k*8,y0+Math.sin(k/32*TAU+b)*a);x.stroke()}},
 // 筒瓦：直向一列列圓瓦，每片下緣有陰影
 tile(x){for(let c=0;c<8;c++){const g=x.createLinearGradient(c*32,0,c*32+32,0);g.addColorStop(0,'#5d7f88');g.addColorStop(.12,'#a9c3c8');g.addColorStop(.42,'#ffffff');g.addColorStop(.62,'#f2fafa');g.addColorStop(.88,'#9db9bf');g.addColorStop(1,'#587a83');x.fillStyle=g;x.fillRect(c*32,0,32,256)}
  for(let row=0;row<4;row++){const y=row*64;const g=x.createLinearGradient(0,y+34,0,y+64);g.addColorStop(0,'rgba(10,50,60,0)');g.addColorStop(.75,'rgba(10,50,60,.18)');g.addColorStop(1,'rgba(8,40,50,.55)');x.fillStyle=g;x.fillRect(0,y+34,256,30);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,y,256,3)}},
 plaster(x,r){for(let i=0;i<1300;i++){x.fillStyle=`rgba(${r()<.5?'255,255,255':'150,120,90'},${.05*r()})`;x.fillRect(r()*256,r()*256,2+r()*3,2+r()*3)}},
 stone(x,r){for(let i=0;i<1500;i++){x.fillStyle=`rgba(${r()<.45?'255,255,255':'96,82,120'},${.09*r()})`;x.fillRect(r()*256,r()*256,1+r()*3,1+r()*3)}for(let i=0;i<9;i++){x.strokeStyle=`rgba(90,78,112,${.05+r()*.07})`;x.lineWidth=1;x.beginPath();let px=r()*256,py=r()*256;x.moveTo(px,py);for(let k=0;k<5;k++)x.lineTo(px+=(r()-.5)*50,py+=(r()-.5)*50);x.stroke()}},
 grass(x,r){for(let i=0;i<2300;i++){const px=r()*256,py=r()*256,dx=(r()-.5)*4,dy=3+r()*6;x.strokeStyle=`rgba(${r()<.55?'38,104,44':'255,255,196'},${.05+r()*.12})`;x.lineWidth=1;wrap(px,py,10,(a,b)=>{x.beginPath();x.moveTo(a,b);x.lineTo(a+dx,b-dy);x.stroke()})}},
 bark(x,r){for(let i=0;i<120;i++){x.strokeStyle=`rgba(${r()<.7?'40,20,16':'255,220,190'},${.08+r()*.16})`;x.lineWidth=1+r()*3;const y0=r()*256,b=r()*TAU;x.beginPath();for(let k=0;k<=16;k++)x.lineTo(k*16,y0+Math.sin(k/16*TAU*2+b)*3);x.stroke()}},
 // 滿開的小花：先鋪一層較深的底，再由暗到亮疊上五瓣花
 blossom(x,r){x.fillStyle='#f3b9cf';x.fillRect(0,0,256,256);for(let i=0;i<170;i++){const t=i/170,v=Math.round(208+47*t),px=r()*256,py=r()*256,s=17+r()*9,turn=r()*TAU;wrap(px,py,30,(a,b)=>flowerDot(x,a,b,s,turn,`rgb(255,${v},${Math.round(222+33*t)})`,'rgba(226,140,176,.22)','rgba(255,214,150,.85)'))}},
 // 松針：一叢叢放射狀的短線
 needle(x,r){x.fillStyle='#b7cfb4';x.fillRect(0,0,256,256);for(let i=0;i<330;i++){const px=r()*256,py=r()*256,t=i/330,g=Math.round(186+69*t),n=9;const a0=r()*TAU;wrap(px,py,20,(a,b)=>{x.strokeStyle=`rgba(${Math.round(g*.93)},${g},${Math.round(g*.84)},.9)`;x.lineWidth=1.7;for(let k=0;k<n;k++){const c=a0+k*TAU/n;x.beginPath();x.moveTo(a,b);x.lineTo(a+Math.cos(c)*(10+r()*6),b+Math.sin(c)*(10+r()*6));x.stroke()}})}},
 leaf(x,r){x.fillStyle='#b4cfa6';x.fillRect(0,0,256,256);for(let i=0;i<420;i++){const px=r()*256,py=r()*256,t=i/420,g=Math.round(190+65*t),a0=r()*TAU;wrap(px,py,16,(a,b)=>{x.fillStyle=`rgb(${Math.round(g*.94)},${g},${Math.round(g*.82)})`;x.strokeStyle='rgba(60,120,60,.18)';x.lineWidth=1;x.beginPath();x.ellipse(a,b,11,5.5,a0,0,TAU);x.fill();x.stroke()})}}
};
let detail;
export function detailArray(){
 if(detail)return detail;const data=new Uint8Array(256*256*4*LAYERS.length),c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d',{willReadFrequently:true});
 LAYERS.forEach((kind,i)=>{x.fillStyle='#fff';x.fillRect(0,0,256,256);PAINT[kind](x,rng(kind.length*977+kind.charCodeAt(0)));data.set(x.getImageData(0,0,256,256).data,i*256*256*4)});
 detail=new THREE.DataArrayTexture(data,256,256,LAYERS.length);Object.assign(detail,{colorSpace:THREE.SRGBColorSpace,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,anisotropy:4,needsUpdate:true});
 return detail}

// ── 材質 ──
// 庭院只有一個太陽和天光，而且影子不會動，所以自己寫精簡的著色器：明暗在頂點算好，
// 每個像素只查一次紋理和影子，舊手機和沒有顯示卡的電腦也跑得動。
/** 所有材質共用的數值：time、wind 是風；hole 是挖空（畫面位置 x、y，深度 z，半徑 w）；其餘是光線與影子。 */
export const shared={time:{value:0},wind:{value:1},hole:{value:new THREE.Vector4(0,0,1,0)},sun:{value:new THREE.Vector3(0,1,0)},sunColor:{value:new THREE.Color()},sky:{value:new THREE.Color()},bounce:{value:new THREE.Color()},shadow:{value:null},shadowMatrix:{value:new THREE.Matrix4()},shadowSize:{value:2048},soft:{value:1}};
const uniforms=()=>({uTime:shared.time,uWind:shared.wind,uHole:shared.hole,uSun:shared.sun,uSunColor:shared.sunColor,uSky:shared.sky,uBounce:shared.bounce,uShadow:shared.shadow,uShadowMatrix:shared.shadowMatrix,uShadowSize:shared.shadowSize,uSoft:shared.soft,uDetail:{value:detailArray()}});
/** 太陽有沒有照到這一點（0–1）：影子圖取四點內插。 */
export const SHADE=`uniform sampler2D uShadow;uniform float uShadowSize,uSoft;
float tap(vec2 u,float z){return step(z,unpackRGBAToDepth(texture2D(uShadow,u)));}
float shade(vec3 s){if(uSoft<.5||s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;vec2 g=s.xy*uShadowSize-.5,f=fract(g),b=(floor(g)+.5)/uShadowSize;float t=1./uShadowSize,z=s.z-.0011;return mix(mix(tap(b,z),tap(b+vec2(t,0.),z),f.x),mix(tap(b+vec2(0.,t),z),tap(b+vec2(t,t),z),f.x),f.y);}`;
/** 擋在人物前面的樹、屋頂、牌樓，在人物四周溶出一個洞；離地 1.2 以下的東西不挖。view 是鏡頭座標，y 是離地高度。 */
export const CUT=`uniform vec4 uHole;
void cut(vec3 view,float y){if(y>1.2&&-view.z<uHole.z-.6){vec2 q=view.xy/-view.z-uHole.xy;float k=smoothstep(.74,1.,length(q)/uHole.w);if(k<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.98+.01)discard;}}`;
const VERTEX=`uniform float uTime,uWind;uniform vec3 uSun,uSky,uBounce;uniform mat4 uShadowMatrix;
varying vec3 vBase;varying vec4 vLight;varying vec4 vTex;varying vec3 vShadow;
#ifdef HOLE
varying vec3 vView;
#endif
#ifdef FLOWER
attribute vec2 petal;
#else
attribute vec4 aux;
#endif
#ifdef KOI
attribute vec3 c1,c2;attribute float swim;
#endif
float gust(vec3 at){return sin(uTime*1.1+at.x*.35+at.z*.2)+.5*sin(uTime*2.3+at.x+at.y*1.7);}
void main(){
 vec3 p=position,n=normal;
#ifdef SWING
 {vec3 at=instanceMatrix[3].xyz;float a=(sin(uTime*1.25+at.x*1.7+at.z)+.4*sin(uTime*2.7+at.z*2.1))*.075*uWind,c=cos(a),s=sin(a);p.xy=mat2(c,s,-s,c)*p.xy;}
#endif
#ifdef KOI
 {float back=max(0.,.5-p.x);p.z+=sin(uTime*5.2+swim-back*2.6)*.13*back*back;}
#endif
 mat4 M=modelMatrix;
#ifdef USE_INSTANCING
 M=M*instanceMatrix;
#endif
 vec4 w=M*vec4(p,1.);
 vec3 N=normalize(mat3(M)*(n/vec3(dot(M[0].xyz,M[0].xyz),dot(M[1].xyz,M[1].xyz),dot(M[2].xyz,M[2].xyz))));
#ifdef FLOWER
 w.xz+=gust(M[3].xyz)*.035*uWind;
 vBase=mix(instanceColor*mix(vec3(.93,.66,.76),vec3(1.),petal.x),vec3(1.,.78,.25),petal.y);
 vTex=vec4(0.,0.,0.,w.y);vLight=vec4(mix(uBounce,uSky,N.y*.5+.5)+.12,max(dot(N,uSun),0.)*.8+.12);
#else
 vBase=color.rgb;
#ifdef USE_INSTANCING
 w.xz+=gust(M[3].xyz)*aux.y/255.*uWind*vec2(.8,.45);
#endif
#ifdef USE_INSTANCING_COLOR
 vBase*=instanceColor;
#endif
#ifdef KOI
 vBase=color.r*c1+color.g*c2+color.b*vec3(.05,.04,.07);
#endif
 vTex=vec4(uv,aux.x,w.y);vLight=vec4(mix(uBounce,uSky,N.y*.5+.5)+aux.z/255.*1.15,max(dot(N,uSun),0.));
 // 牆腳略暗：aux.w 是強度，朝上的面不受影響
 vBase*=1.-aux.w/255.*(1.-abs(N.y))*(1.-smoothstep(0.,1.6,w.y))*.36;
#endif
 vShadow=(uShadowMatrix*vec4(w.xyz+N*.06,1.)).xyz;
 vec4 v=viewMatrix*w;
#ifdef HOLE
 vView=v.xyz;
#endif
 gl_Position=projectionMatrix*v;}`;
const FRAGMENT=`#include <common>
#include <packing>
uniform vec3 uSunColor;uniform mediump sampler2DArray uDetail;
varying vec3 vBase;varying vec4 vLight;varying vec4 vTex;varying vec3 vShadow;
#ifdef HOLE
varying vec3 vView;
${CUT}
#endif
${SHADE}
void main(){
#ifdef HOLE
 cut(vView,vTex.w);
#endif
 vec3 c=vBase;
#ifdef FLOWER
 c*=vLight.rgb+uSunColor*vLight.w;
#else
 c*=texture(uDetail,vec3(vTex.xy,floor(vTex.z+.5))).rgb;
#ifdef SHADED
 c*=vLight.rgb+uSunColor*vLight.w*(vLight.w>.001?shade(vShadow):0.);
#else
 c*=vLight.rgb+uSunColor*vLight.w;
#endif
#endif
 gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;
const cache=new Map();
/** 取得材質；kind 可組合：shaded 接收影子、flower 小花、thin 薄葉片（兩面都看得到）、swing 吊著的東西、koi 錦鯉。材質的 holed 是挖空用的版本。 */
export function clay(kind=''){
 let m=cache.get(kind);if(m)return m;
 const make=hole=>new THREE.ShaderMaterial({uniforms:uniforms(),vertexShader:VERTEX,fragmentShader:FRAGMENT,vertexColors:!kind.includes('flower'),side:/flower|thin/.test(kind)?THREE.DoubleSide:THREE.FrontSide,defines:Object.fromEntries([...kind.split(' ').filter(Boolean).map(k=>[k.toUpperCase(),'']),...(hole?[['HOLE','']]:[])])});
 m=make(false);m.holed=make(true);cache.set(kind,m);return m}

// ── 零件：mesh 先帶著 tone（顏色與紋理），bake() 時才寫進頂點 ──
const tones=new Map(),none=new THREE.MeshBasicMaterial();
/** 顏色與紋理。glow 0–1 是發光程度，ao 0–1 是牆腳變暗的程度。 */
export function tone(color,layer='plain',{glow=0,ao=1}={}){const key=color+layer+glow+'/'+ao;let t=tones.get(key);if(!t){t={color:new THREE.Color(color),layer:LAYERS.indexOf(layer),glow,ao};tones.set(key,t)}return t}
export function put(parent,geo,t,x,y,z,o={}){const m=new THREE.Mesh(geo,none);m.tone=t;m.position.set(x,y,z);if(o.rx)m.rotation.x=o.rx;if(o.ry)m.rotation.y=o.ry;if(o.rz)m.rotation.z=o.rz;if(o.s)m.scale.set(...o.s);parent.add(m);return m}

// 木紋、石紋依實際尺寸鋪，並沿著長邊走，長樑和短柱的紋理才會一樣粗細
export function box(w,h,d){
 const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]],K=.5;
 for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k,[a,b]=dims[f],u=uv.getX(i)*a*K,v=uv.getY(i)*b*K;if(b>a)uv.setXY(i,v,u);else uv.setXY(i,u,v)}
 return g}
export function cyl(a,b,h,n=20){const g=new THREE.CylinderGeometry(a,b,h,n),uv=g.attributes.uv,side=(n+1)*2;for(let i=0;i<uv.count;i++){const u=uv.getX(i),v=uv.getY(i);if(i<side)uv.setXY(i,v*h*.5,Math.round(u*TAU*Math.max(a,b)*2)*.25||u);else uv.setXY(i,u*b,v*b)}return g}
export const ball=(r,d=2)=>new THREE.IcosahedronGeometry(r,d);
/** 倒角的圓柱：石板、坐墊、台座。 */
export function slab(r,h,n=16,bevel=.25){const e=h*bevel;return new THREE.LatheGeometry([[0,h/2],[r-e*1.6,h/2],[r-e*.4,h/2-e*.4],[r,h/2-e*1.4],[r,-h/2]].map(p=>new THREE.Vector2(...p)).reverse(),n)}
/** 沿著一串點走的管子；radius 可以是頭尾粗細 [r0, r1]。 */
export function tube(points,radius,seg=16,n=7){
 const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),[r0,r1]=Array.isArray(radius)?radius:[radius,radius],g=new THREE.TubeGeometry(c,seg,1,n),p=g.attributes.position,uv=g.attributes.uv,len=c.getLength(),v=new THREE.Vector3(),q=new THREE.Vector3();
 for(let i=0;i<=seg;i++){c.getPointAt(i/seg,v);const r=r0+(r1-r0)*i/seg;for(let k=0;k<=n;k++){const at=i*(n+1)+k;q.fromBufferAttribute(p,at).sub(v).multiplyScalar(r).add(v);p.setXYZ(at,q.x,q.y,q.z);uv.setXY(at,i/seg*len*.5,k/n)}}
 return g}
export function stick(parent,a,b,r,t){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),[r0,r1]=Array.isArray(r)?r:[r,r],m=put(parent,cyl(r1,r0,A.distanceTo(B),8),t,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());return m}
/** 起伏的球在 q 方向（單位向量）的半徑。 */
export const bump=({amp=.2,freq=1.6,seed=0}={})=>q=>1+amp*(noise(q.x*freq+seed,q.y*freq+seed*.7,q.z*freq-seed)*2-1)+amp*.4*(noise(q.x*freq*2.3-seed,q.y*freq*2.3,q.z*freq*2.3+seed)*2-1);
/** 表面起伏的球：花團、樹冠、石頭。頂點顏色由下往上變亮；soft 0–1 讓明暗更柔和。 */
export function lump({detail=3,amp=.2,freq=1.6,seed=0,tile=1.1,low=.72,high=1.06,soft=0}={}){
 const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,shade=new Float32Array(p.count),v=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),t=new THREE.Vector3();
 const r=bump({amp,freq,seed});
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).normalize();const r0=r(v);
  // 法線：在兩個切線方向各走一小步，量出表面斜率
  a.set(Math.abs(v.y)<.9?0:1,Math.abs(v.y)<.9?1:0,0).cross(v).normalize();b.copy(v).cross(a);const e=.06,ra=r(t.copy(v).addScaledVector(a,e).normalize()),rb=r(t.copy(v).addScaledVector(b,e).normalize());
  t.copy(v).multiplyScalar(r0).addScaledVector(a,-(ra-r0)/e).addScaledVector(b,-(rb-r0)/e).normalize().lerp(v,soft).normalize();
  shade[i]=low+(high-low)*(v.y*.5+.5);p.setXYZ(i,v.x*r0,v.y*r0,v.z*r0);n.setXYZ(i,t.x,t.y,t.z)}
 // 每個面依朝向選投影平面，紋理不會在兩極擠成一團
 for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);t.fromBufferAttribute(p,i+2);const cx=Math.abs(a.x+b.x+t.x),cy=Math.abs(a.y+b.y+t.y),cz=Math.abs(a.z+b.z+t.z);for(const [k,q] of [[i,a],[i+1,b],[i+2,t]])cy>=cx&&cy>=cz?uv.setXY(k,q.x*tile,q.z*tile):cx>=cz?uv.setXY(k,q.z*tile,q.y*tile):uv.setXY(k,q.x*tile,q.y*tile)}
 g.userData.shade=shade;return g}

const _m=new THREE.Matrix4(),_n=new THREE.Matrix3(),_v=new THREE.Vector3();
/** 把 root 底下所有零件（標記 live 的子樹除外）合成一個幾何體，座標以 space 為準。 */
export function bake(root,{space,sway=0}={}){
 root.updateWorldMatrix(true,true);const inv=space?new THREE.Matrix4().copy(space.matrixWorld).invert():new THREE.Matrix4(),parts=[];let nv=0,ni=0;
 const visit=o=>{if(o!==root&&o.live)return;if(o.tone){const c=o.geometry.attributes.position.count;parts.push(o);nv+=c;ni+=o.geometry.index?o.geometry.index.count:c}for(const k of o.children)visit(k)};visit(root);
 const pos=new Float32Array(nv*3),nor=new Int8Array(nv*4),uv=new Float32Array(nv*2),col=new Uint16Array(nv*4),aux=new Uint8Array(nv*4),idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let at=0,ai=0;
 for(const o of parts){const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,shade=g.userData.shade,{color,layer,glow,ao}=o.tone;_m.multiplyMatrices(inv,o.matrixWorld);_n.getNormalMatrix(_m);const flip=_m.determinant()<0;
  for(let i=0;i<P.count;i++){const k=at+i,s=shade?shade[i]:1;_v.fromBufferAttribute(P,i).applyMatrix4(_m);pos[k*3]=_v.x;pos[k*3+1]=_v.y;pos[k*3+2]=_v.z;_v.fromBufferAttribute(N,i).applyMatrix3(_n).normalize();nor[k*4]=_v.x*127;nor[k*4+1]=_v.y*127;nor[k*4+2]=_v.z*127;if(U){uv[k*2]=U.getX(i);uv[k*2+1]=U.getY(i)}
   col[k*4]=Math.min(1,color.r*s)*65535;col[k*4+1]=Math.min(1,color.g*s)*65535;col[k*4+2]=Math.min(1,color.b*s)*65535;col[k*4+3]=65535;aux[k*4]=layer;aux[k*4+1]=sway*255;aux[k*4+2]=glow*255;aux[k*4+3]=ao*255}
  const c=g.index?g.index.count:P.count;for(let i=0;i<c;i+=3){const t=k=>(g.index?g.index.getX(k):k)+at;idx[ai++]=t(i);idx[ai++]=t(flip?i+2:i+1);idx[ai++]=t(flip?i+1:i+2)}
  at+=P.count}
 for(const o of parts)o.removeFromParent();
 const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,4,true));out.setAttribute('uv',new THREE.BufferAttribute(uv,2));out.setAttribute('color',new THREE.BufferAttribute(col,4,true));out.setAttribute('aux',new THREE.BufferAttribute(aux,4));out.setIndex(new THREE.BufferAttribute(idx,1));return out}
/** 單一幾何體直接套上顏色與紋理（給實例化網格用）。 */
export function solid(geo,t,opts){const g=new THREE.Group();put(g,geo,t,0,0,0);return bake(g,opts)}
/** 實例化網格：list 是 [位置, 旋轉四元數或 null, 縮放 [x,y,z], 顏色]。 */
export function many(geo,material,list,{cast=true}={}){
 const m=new THREE.InstancedMesh(geo,material,Math.max(1,list.length)),d=new THREE.Object3D(),c=new THREE.Color();m.count=list.length;
 list.forEach(([p,q,s,color],i)=>{d.position.copy(p);if(q)d.quaternion.copy(q);else d.quaternion.identity();d.scale.set(...s);d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,c.set(color||'#fff'))});
 m.castShadow=cast;m.frustumCulled=false;return m}
/** 一朵五瓣花（面向 +Y）。fine 時花瓣有弧度與缺口，供近看的梅花；否則用較少的面。 */
export function flower(fine){
 const pos=[],petal=[],tri=(...pts)=>{for(const [x,y,z,e,h=0] of pts){pos.push(x,y,z);petal.push(e,h)}};
 const shape=fine?[[.04,0,0,0],[.52,.12,-.31,.75],[.9,.2,-.17,1],[.9,.2,.17,1],[.52,.12,.31,.75]]:[[.05,0,0,0],[.6,.14,-.33,.85],[1,.2,0,1],[.6,.14,.33,.85]];
 for(let k=0;k<5;k++){const a=k*TAU/5,c=Math.cos(a),s=Math.sin(a),at=([x,y,z,e])=>[x*c-z*s,y,x*s+z*c,e];for(let i=1;i<shape.length-1;i++)tri(at(shape[0]),at(shape[i+1]),at(shape[i]))}
 const n=fine?5:4;for(let k=0;k<n;k++){const a=k*TAU/n,b=(k+1)*TAU/n,r=.2;tri([0,.17,0,1,1],[Math.cos(b)*r,.06,Math.sin(b)*r,1,1],[Math.cos(a)*r,.06,Math.sin(a)*r,1,1])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('petal',new THREE.Float32BufferAttribute(petal,2));g.computeVertexNormals();
 // 法線往上靠，花看起來柔和，不會一瓣亮一瓣暗
 const nr=g.attributes.normal,v=new THREE.Vector3();for(let i=0;i<nr.count;i++){v.fromBufferAttribute(nr,i);if(v.y<0)v.negate();v.lerp(new THREE.Vector3(0,1,0),.5).normalize();nr.setXYZ(i,v.x,v.y,v.z)}
 return g}
export {THREE};
