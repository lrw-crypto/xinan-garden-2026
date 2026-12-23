// 庭院裡的人物：使用者提供的造型圖做成面向鏡頭的立牌，沿褲襠切成上半身與腿，走路時兩腿擺動。
// 每個人沿著自己的路徑走（見 ground.js 的 Walker），所以其他同學也會繞過池塘和建築，不會滑過去。
import {THREE} from './clay.js';
import {Walker,groundY,toWorld} from './ground.js';

const STRIDE=.8; // 一步的距離（世界單位）；步伐由實際走過的距離推動，腳不會打滑
const HURRY=new Set(['meditating','queue','blessing']); // 被安排去坐下或排隊時走快一點
export const boostOf=state=>HURRY.has(state)?1.7:1;
/** 造型代碼 → 人物圖的名稱。human、bear 是最早的代碼（戴眼鏡的短髮、長髮）；+g 表示戴眼鏡。 */
export function figureKey(style,figures){let v=String(style||'');if(v==='human')v='short';if(v==='bear')v='long+g';const [b,...f]=v.split('+');const k=b==='long'&&f.includes('g')?'longg':b;return figures.styles[k]?k:'short'}
/** 載入去背圖做成立牌的材質。貼圖以「預乘透明度」上傳，縮小時邊緣才不會混進背景的白色；顏色照原圖輸出，不受光線影響。 */
export function cutout(loader,url,smooth,done,failed){
 const map=loader.load(url,()=>done?.(map),undefined,failed);Object.assign(map,{premultiplyAlpha:true,anisotropy:4});
 return new THREE.ShaderMaterial({uniforms:{map:{value:map}},side:THREE.DoubleSide,alphaToCoverage:smooth,defines:smooth?{SMOOTH:''}:{},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D map;varying vec2 vUv;void main(){vec4 t=texture2D(map,vUv);
#ifdef SMOOTH
 float a=clamp((t.a-.5)/max(fwidth(t.a),.001)+.5,0.,1.);if(a<.02)discard;
#else
 float a=1.;if(t.a<.5)discard;
#endif
 gl_FragColor=vec4(t.rgb/t.a,a);}`})}
function partGeo(u0,u1,v0,v1,px,py){
 const g=new THREE.PlaneGeometry(u1-u0,v1-v0);g.translate((u0+u1)/2-px,py-(v0+v1)/2,0);
 g.setAttribute('uv',new THREE.Float32BufferAttribute([u0,1-v0,u1,1-v0,u0,1-v1,u1,1-v1],2));return g}

export class People{
 constructor({scene,renderer,labels,figures,assetBase,still}){
  Object.assign(this,{scene,renderer,labels,figures,assetBase,still});
  this.smooth=renderer?.getContext().getContextAttributes().antialias??false;this.list=new Map();this.skins=new Map();this.geos=new Map();this.loader=new THREE.TextureLoader();
  this.unit=new THREE.PlaneGeometry(1,1);this.unit.translate(0,.5,0);
  this.v=new THREE.Vector3();this.up=new THREE.Vector3();this.m=new THREE.Matrix4();this.color=new THREE.Color();
  this.reserve(48)}
 // 腳下的影子與個人光圈：所有人一次畫完
 reserve(n){
  if(this.marks){this.scene.remove(this.marks);this.marks.dispose()}
  const g=new THREE.PlaneGeometry(1.36,1.36);g.rotateX(-Math.PI/2);
  this.marks=new THREE.InstancedMesh(g,this.markMaterial||(this.markMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
   vertexShader:'varying vec2 q;varying vec3 c;void main(){q=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 q;varying vec3 c;void main(){float r=length(q),w=fwidth(r),ring=smoothstep(.79-w,.79+w,r)*(1.-smoothstep(.93-w,.93+w,r)),a=max(ring*.96,(1.-smoothstep(.12,.76,r))*.36);if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.02,.05,.05),c,ring),a);\n#include <colorspace_fragment>\n}'})),n);
  this.marks.setColorAt(0,this.color.set('#fff'));this.marks.frustumCulled=false;this.marks.count=0;this.marks.renderOrder=1;this.scene.add(this.marks);this.room=n}
 /** 造型圖：用到才載入；載好之前不會換上去，人物轉身時才不會閃一下不見。 */
 skin(key){
  let s=this.skins.get(key);if(s)return s;
  s={ready:false};this.skins.set(key,s);
  s.material=cutout(this.loader,this.assetBase+'art/figures/'+key+'.webp',this.smooth,map=>{s.ready=true;this.renderer?.initTexture(map)},()=>setTimeout(()=>this.skins.delete(key),4000));return s}
 /** 先載好某個造型的四個方向。 */
 preload(style){const k=figureKey(style,this.figures);for(const p of ['front','side','back','sit'])this.skin(k+'-'+p)}
 // 站姿圖沿褲襠切成上半身與腿：正面、背面是左右兩條腿；側面只看得到一條腿，畫兩次、前後反向擺動
 parts(key,d){
  if(!this.geos.has(key)){const L=d.legs,two=L&&L.split!==undefined,ax=L&&(two?L.l:L.pivot),bx=L&&(two?L.r:L.pivot);
   this.geos.set(key,!L?null:{upper:partGeo(0,1,0,L.cut+.012,.5,1),a:partGeo(0,two?L.split:1,L.cut-.02,1,ax,L.cut+.01),b:partGeo(two?L.split:0,1,L.cut-.02,1,bx,L.cut+.01),ax,bx})}
  return this.geos.get(key)}
 get(id){return this.list.get(id)}
 add(id,p){
  const root=new THREE.Group(),bill=new THREE.Group(),fig=new THREE.Group(),rig=new THREE.Group();
  // rig 內的座標以腳底中央為原點、圖高為 1；body 是上半身（坐姿時是整張圖），兩條腿各自以髖部為支點
  const [body,legL,legR]=[0,1,2].map(()=>new THREE.Mesh(this.unit));for(const m of [body,legL,legR])m.frustumCulled=false;
  rig.add(legL,legR,body);fig.add(rig);bill.add(fig);root.add(bill);root.visible=false;this.scene.add(root);
  const tag=document.createElement('div');tag.className='g3-tag';tag.innerHTML='<span class="g3-status" hidden></span><span class="g3-name"></span>';this.labels.append(tag);
  const [X,Z]=toWorld(p.x,p.y),a={root,bill,fig,rig,body,legL,legR,tag,walker:new Walker(X,Z),tx:p.x,ty:p.y,y:groundY(X,Z),phase:0,walk:0,view:'front',flip:1,face:1,key:'',h:1.95,seed:this.list.size*1.7,head:new THREE.Vector3(),name:'',status:'',word:false};
  this.list.set(id,a);if(this.list.size>this.room)this.reserve(this.room*2);return a}
 drop(id){const a=this.list.get(id);if(!a)return;this.scene.remove(a.root);a.tag.remove();this.list.delete(id)}
 /** 分頁從背景切回來：其他人直接出現在目前的位置，不補走剛才的路。 */
 snap(players,uid){for(const [id,a] of this.list){const p=players[id];if(!p||id===uid)continue;const [X,Z]=toWorld(p.x,p.y);a.walker.stop();a.walker.x=X;a.walker.z=Z;a.tx=p.x;a.ty=p.y}}

 /** 更新所有人，回傳有沒有人正在動。me 是自己的 Walker（由庭院依滑鼠、鍵盤推動），moved 是自己這一幀走了多遠。 */
 update({players,uid,me,moved:mine,t,dt,camera,cam,jump}){
  const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),up=this.up.setFromMatrixColumn(camera.matrixWorld,1),sink=Math.sin(cam.pitch);
  for(const id of this.list.keys())if(!players[id])this.drop(id);
  let n=0,lively=false;
  for(const id in players){
   const p=players[id],a=this.list.get(id)||this.add(id,p),local=id===uid;let moved,x0,z0,w=a.walker;
   if(local){w=me||w;x0=a.X??w.x;z0=a.Z??w.z;moved=mine}
   else{if(p.x!==a.tx||p.y!==a.ty){a.tx=p.x;a.ty=p.y;w.to(...toWorld(p.x,p.y))}
    x0=w.x;z0=w.z;moved=w.step(dt,boostOf(p.state)*(w.left()>16?1.6:1))}
   const X=w.x,Z=w.z,dx=X-x0,dz=Z-z0,step=Math.hypot(dx,dz);a.X=X;a.Z=Z;
   if(step>.0005){const side=dx*cy-dz*sy,away=-(dx*sy+dz*cy),lim=a.view==='side'?.5:.75;
    // 往遠處走是背面，橫向走是側面（朝行進的那一邊），往鏡頭走是正面；留一點緩衝避免在臨界角度來回切換
    if(Math.abs(side)>step*lim){a.view='side';a.flip=side<0?1:-1}else a.view=away>0?'back':'front';
    a.phase+=step/STRIDE*Math.PI}
   const going=dt>0&&moved/dt>.5;if(going||a.turn!==undefined||p.state==='blessing')lively=true;if(!going&&p.state==='blessing')a.view='front'; // 補運時面向大家
   a.walk+=((going?1:0)-a.walk)*Math.min(1,dt*(going?14:9));
   const seated=(p.state==='meditating'||p.state==='resting')&&!going&&!w.walking,fk=figureKey(p.style,this.figures),pose=seated?'sit':a.view,key=fk+'-'+pose,face=pose==='side'?a.flip:1;
   // 換方向時像紙片一樣快速轉過去；新的圖還沒載好就先維持原本的樣子
   if((key!==a.key||face!==a.face)&&a.turn===undefined){const s=this.skin(key);if(s.ready){if(!a.key||this.still)this.wear(a,key,fk,pose,face);else a.turn=0}}
   let thin=1;if(a.turn!==undefined){const before=a.turn;a.turn+=dt/.17;if(before<.5&&a.turn>=.5){const s=this.skin(key);if(s.ready)this.wear(a,key,fk,pose,face)}if(a.turn>=1)a.turn=undefined;else thin=Math.max(.1,Math.abs(Math.cos(a.turn*Math.PI)))}
   a.root.visible=Boolean(a.key);
   const gy=groundY(X,Z);a.y+=(gy-a.y)*Math.min(1,dt*14);const air=local?jump:0;
   a.root.position.set(X,a.y+air,Z);a.bill.quaternion.copy(camera.quaternion);
   // 立牌面向鏡頭時頭會往後仰，容易插進身後的東西；沿視線往鏡頭方向挪一點（畫面上的位置與大小幾乎不變）
   const v=this.v.copy(camera.position).sub(a.root.position).normalize().multiplyScalar(a.h*sink*.95);a.bill.position.copy(v);
   a.head.copy(a.root.position).add(v).addScaledVector(up,a.h+.12);
   a.rig.scale.set(a.wide*a.face*thin,a.h,1);
   // 走路：側面時兩腿前後擺動、身體微微前傾；正面與背面時兩腿交替抬起並微微左右擺。身體每一步輕輕起伏
   const side=a.pose==='side',k=seated||this.still?0:a.walk,sw=Math.sin(a.phase);
   a.legL.rotation.z=sw*(side?.3:.07)*k;a.legR.rotation.z=-sw*(side?.3:.07)*k;
   const raise=(side?.05:.15)*k;a.legL.scale.y=1-Math.max(0,sw)*raise;a.legR.scale.y=1-Math.max(0,-sw)*raise;
   a.fig.position.y=Math.abs(Math.cos(a.phase))*.04*k;a.fig.rotation.z=side?a.face*.035*k:sw*.03*k;a.fig.scale.y=k>.05||this.still?1:1+Math.sin(t*1.5+a.seed)*.012;
   const s=seated?1.25:1;this.m.makeScale(s,1,s).setPosition(X,a.y+.075,Z);this.marks.setMatrixAt(n,this.m);if(a.color!==p.color||a.slot!==n){a.color=p.color;a.slot=n;this.marks.setColorAt(n,this.color.set(p.color));this.marks.instanceColor.needsUpdate=true}n++;
   this.bless(a,p.state==='blessing',t);
   // 打氣的話顯示在送出者自己的頭上，只留下兩個字
   const word=p.emoji?p.emoji.split(' ').pop():'',status=word||(going&&p.state!=='blessing'?'':{meditating:'🌿 靜心中',praying:'✨ 祈福中',queue:'🌟 等候中',blessing:'💫 補運中',resting:'🍵 休息中'}[p.state]||'');
   if(a.name!==p.name){a.name=p.name;a.tag.lastChild.textContent=p.name}
   if(a.status!==status||a.word!==Boolean(word)){a.status=status;a.word=Boolean(word);const el=a.tag.firstChild;el.textContent=status;el.hidden=!status;el.classList.toggle('g3-word',a.word)}
  }
  this.marks.count=n;this.marks.instanceMatrix.needsUpdate=true;return lively}
 wear(a,key,fk,pose,face){
  const d=this.figures.styles[fk][pose],P=this.parts(key,d),m=this.skin(key).material;
  // 所有造型用同一個比例尺：以短髮同學的站姿為 1.95 高，耳朵長的自然比較高
  a.key=key;a.pose=pose;a.face=face;a.h=1.95*d.h/this.figures.ref;a.wide=a.h*d.w/d.h;a.body.material=a.legL.material=a.legR.material=m;a.legL.visible=a.legR.visible=Boolean(P);
  if(P){const y=1-d.legs.cut-.01;a.body.geometry=P.upper;a.legL.geometry=P.a;a.legL.position.set(P.ax-.5,y,-.002);a.legR.geometry=P.b;a.legR.position.set(P.bx-.5,y,-.004)}else a.body.geometry=this.unit;a.body.position.set(0,0,.004)}
 // 聖光：從上方灑下的光柱、腳下的光暈，與沿螺旋上升的星星；補運的人才有
 bless(a,on,t){
  if(!on){if(a.glow)a.glow.visible=false;return}
  if(!a.glow){const m=(o,add)=>new THREE.MeshBasicMaterial({color:add?'#fff3b8':'#ffe27a',transparent:true,opacity:o,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}),g=a.glow=new THREE.Group();
   const outer=new THREE.Mesh(new THREE.CylinderGeometry(.5,1.35,7,28,1,true),m(.1)),inner=new THREE.Mesh(new THREE.CylinderGeometry(.2,.8,7,24,1,true),m(.12)),halo=new THREE.Mesh(new THREE.CircleGeometry(1.5,32),m(.3,true)),stars=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.13),new THREE.MeshBasicMaterial({color:'#ffcf4a'}),8);
   outer.position.y=inner.position.y=3.5;halo.rotation.x=-Math.PI/2;halo.position.y=.2;stars.frustumCulled=false;g.add(outer,inner,halo,stars);g.userData={outer,inner,halo,stars,o:new THREE.Object3D()};a.root.add(g)}
  const {outer,inner,halo,stars,o}=a.glow.userData,pulse=this.still?1:.85+Math.sin(t*3)*.15;a.glow.visible=true;outer.material.opacity=.2*pulse;inner.material.opacity=.26*pulse;halo.material.opacity=.42*pulse;outer.rotation.y=t*.4;halo.scale.setScalar(1+Math.sin(t*2)*.06);
  for(let i=0;i<8;i++){const rise=(t*.35+i/8)%1,ang=t*1.6+i*.785,r=1.15-rise*.35,tw=this.still?1:.55+Math.abs(Math.sin(t*5+i*1.7))*.75;o.position.set(Math.cos(ang)*r,.3+rise*3.4,Math.sin(ang)*r);o.rotation.y=t*3+i;o.scale.setScalar(tw*(1-rise*.4));o.updateMatrix();stars.setMatrixAt(i,o.matrix)}stars.instanceMatrix.needsUpdate=true}
 /** 點到的是哪一位同學（不含自己）；沒有點到人則回傳 undefined。px、py 是畫布上的位置。 */
 pick(px,py,camera,w,h,uid){
  const v=this.v;let best,bd=1e9;
  for(const [id,a] of this.list){if(id===uid||!a.root.visible)continue;
   v.copy(a.head).project(camera);if(v.z>1)continue;const top=(1-v.y)/2*h;v.copy(a.root.position).add(a.bill.position).project(camera);const x=(v.x+1)/2*w,foot=(1-v.y)/2*h,half=Math.max(20,(foot-top)*.36);
   if(Math.abs(px-x)<half&&py>top-6&&py<foot+8){const d=Math.abs(px-x);if(d<bd){bd=d;best=id}}}
  return best}
}
