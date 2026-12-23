// 輔導寺 3D 庭院：鏡頭、操作與每一幀的更新。建模在 scenery.js，人物在 people.js，走路與尋路在 ground.js，自動調整畫質在 pace.js。
// 所有模型都由程式畫出，沒有使用任何外部模型或他人素材。
// 型別宣告在 garden3d.d.ts；本檔是純 JavaScript，方便在沒有建置工具時直接預覽。
import {THREE,shared} from './clay.js';
import {buildScenery} from './scenery.js';
import {People,boostOf,cutout} from './people.js';
import {Pace} from './pace.js';
import {AUTO,BOUND,CUSHIONS,NAMES,PAV,SAGE,STAND,TAG_AT,Walker,clamp,groundY,inPavilion,toDb,toWorld} from './ground.js';

const ICON=['🌸','🎋','🌿','✨','📐'];
const NEAR=9,FAR=46;
const CALM=8000; // 多久沒有人動、也沒有操作，就把畫面更新減半（花瓣、錦鯉照樣動），手機比較不燙
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const HUD=[['jump','跳躍','M12 4 6 11h4v5h4v-5h4zM7 20h10'],['home','找自己','M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM12 7.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z'],['mode','拖曳：平移','M12 3v18M3 12h18M9.5 5.5 12 3l2.5 2.5M9.5 18.5 12 21l2.5-2.5M5.5 9.5 3 12l2.5 2.5M18.5 9.5 21 12l-2.5 2.5'],['spin','旋轉視角','M19.5 12a7.5 7.5 0 1 1-2.4-5.5M17.8 2.8v4.4h-4.4'],['in','放大','M12 5v14M5 12h14'],['out','縮小','M5 12h14']];
const PAGE='<canvas class="g3-canvas" aria-label="輔導寺 3D 庭院"></canvas><div class="g3-labels"></div><div class="g3-hint"></div><button type="button" class="g3-prompt" hidden></button><div class="g3-toast" role="status" hidden></div><div class="g3-cheer" hidden><p></p><div><button type="button" data-cheer="💪 加油">加油</button><button type="button" data-cheer="💛 謝謝">謝謝</button><button type="button" data-cheer="🌷 陪伴">陪伴</button><button type="button" data-cheer="" aria-label="取消">×</button></div></div><div class="g3-swipe" hidden><p></p><div class="g3-pips" aria-hidden="true"></div><button type="button">接引聖光</button></div><div class="g3-hud">'+HUD.map(([act,label,d])=>'<button type="button" data-act="'+act+'" aria-label="'+label+'" title="'+label+'">'+svg(d)+'<span>'+label+'</span></button>').join('')+'</div>';
const ease=(rate,dt)=>1-Math.exp(-rate*dt); // 不管每秒幾幀，追上目標的快慢都一樣
/** 沒有顯示卡、只能用處理器硬算的電腦（學校的舊電腦、遠端桌面）。 */
function software(){try{const c=document.createElement('canvas'),g=c.getContext('webgl2',{failIfMajorPerformanceCaveat:true});if(!g)return true;const i=g.getExtension('WEBGL_debug_renderer_info'),slow=/swiftshader|llvmpipe|softpipe|basic render/i.test(i?g.getParameter(i.UNMASKED_RENDERER_WEBGL):'');g.getExtension('WEBGL_lose_context')?.loseContext();return slow}catch{return false}}

export class Garden3D{
 players={};uid='';moved=()=>{};interact=()=>{};cheer=()=>{};ok=false;ready=Promise.resolve();
 constructor(host,opts){
 this.host=host;this.opts=opts;this.keys=new Set();this.pointers=new Map();
 this.still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;this.touch=matchMedia('(pointer: coarse)').matches;
 const weak=software(),small=weak||host.clientWidth<600;
 // 開場從山門外遠遠看進來；登入後鏡頭越過山門，落到自己身上
 const tall=host.clientWidth<host.clientHeight*1.1;this.cam={yaw:0,pitch:.5,dist:tall?39:31,follow:true,mode:'pan',t:new THREE.Vector3(0,.4,8.2)};this.close={pitch:tall?.84:.78,dist:tall?23:25};
 // 展示模式：沒有人物，鏡頭自動環繞，可拖曳旋轉、縮放，點景點會飛過去
 if(opts.showcase){Object.assign(this.cam,{yaw:.55,pitch:.42,dist:host.clientWidth<700?112:56,follow:false,mode:'rotate'});this.cam.t.set(0,1.5,0);this.view={t:this.cam.t.clone(),dist:this.cam.dist,pitch:this.cam.pitch};this.idle=0}
 this.distNow=this.cam.dist;this.jump={y:0,v:0};this.goal=-1;this.near=-1;this.wishSlot=0;this.animated=[];this.hole=0;this.walks=0;
 host.classList.add('g3','g3-loading');if(opts.showcase)host.classList.add('g3-show');
 // 頁面上原本就有的庭院圖片與等待文字留著，3D 畫好之後才淡出
 const before=[...host.children];host.innerHTML=PAGE;host.prepend(...before);
 // 用鍵盤切換到畫面邊緣的標籤時，舊瀏覽器會把整個庭院捲歪，立刻拉回來
 for(const el of [host,host.querySelector('.g3-labels')])el.addEventListener('scroll',()=>{el.scrollTop=el.scrollLeft=0});
 this.canvas=host.querySelector('canvas');this.labels=host.querySelector('.g3-labels');this.prompt=host.querySelector('.g3-prompt');this.hint=host.querySelector('.g3-hint');
 this.hint.textContent=this.touch?'點地面走路・拖曳平移・雙指縮放與旋轉':'點地面或 WASD 走路・空白鍵跳躍・E 互動・滾輪縮放・右鍵拖曳旋轉';
 // 畫布不透明：瀏覽器合成頁面時少一道混色，人物邊緣也不會透出後面的底色
 try{const context=this.canvas.getContext('webgl2',{alpha:false,antialias:!weak,powerPreference:'high-performance'});if(!context)throw new Error('WebGL 2');this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,context})}
 catch(e){this.hint.textContent='這個瀏覽器無法顯示 3D 庭院，仍可使用右側（下方）的五個按鈕互動。';host.classList.remove('g3-loading');host.classList.add('g3-failed');return}
 this.ok=true;const r=this.renderer;r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.NoToneMapping;r.shadowMap.type=THREE.BasicShadowMap;r.shadowMap.autoUpdate=false;
 this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#ffe9de');this.camera=new THREE.PerspectiveCamera(30,1,1,260);
 // 光：暖色的太陽，加上偏紫的天光，影子才不會死黑。影子圖只在開始時畫一次
 const sun=this.sun=new THREE.DirectionalLight('#fff0d2',1);sun.position.set(-18,30,16);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-31,right:31,top:25,bottom:-25,near:1,far:80});this.scene.add(sun);
 shared.sun.value.copy(sun.position).normalize();shared.sunColor.value.set('#fff0d2').multiplyScalar(.67);shared.sky.value.set('#f4eeff').multiplyScalar(.59);shared.bounce.value.set('#d9e0b4').multiplyScalar(.56);
 shared.wind.value=this.still?0:1;
 this.pace=new Pace(Math.min(window.devicePixelRatio||1,2),weak?.6:.7);if(weak){this.pace.ratio=.8;this.pace.lite=true;this.lighten()}
 this.people=new People({scene:this.scene,renderer:r,labels:this.labels,figures:opts.figures,assetBase:opts.assetBase,still:this.still});
 this.pin=new THREE.Mesh(new THREE.RingGeometry(.3,.42,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false}));this.pin.visible=false;this.pin.renderOrder=1;this.scene.add(this.pin);
 this.bindInput();new ResizeObserver(()=>{this.resize();if(this.raf)this.renderer.render(this.scene,this.camera)}).observe(host);this.resize(); // 改變大小會清空畫布，立刻補畫才不會閃一下
 this.canvas.addEventListener('webglcontextrestored',()=>{if(this.set)this.castLight()});
 this.ready=this.load(small)}
 /** 分段建好庭院並先編譯好著色器，完成後才開始畫。 */
 async load(small){
 const rest=()=>new Promise(done=>setTimeout(done,0));await rest();
 this.set=await buildScenery(this.scene,{small,calm:this.still,showcase:this.opts.showcase,assetBase:this.opts.assetBase,rest});
 this.buildSage();await rest();
 const r=this.renderer;this.placeCamera(1);this.castLight();await rest();
 // 挖空用的材質也先編譯好，走到樹後面時才不會頓一下
 await r.compileAsync(this.scene,this.camera).catch(()=>{});this.carve(true);await r.compileAsync(this.scene,this.camera).catch(()=>{});this.carve(false);
 this.last=this.stir=performance.now();this.frame(this.last/1000,.016);this.host.classList.remove('g3-loading');
 const loop=now=>{this.raf=requestAnimationFrame(loop);
  if(document.hidden){this.away=true;return}
  // 從別的分頁回來：大家直接出現在目前的位置，自己也走完剛才的路
  if(this.away){this.away=false;this.people.snap(this.players,this.uid);this.stepMe(now/1000,Math.min(60,(now-this.last)/1000));this.last=now;this.pace.reset();return}
  // 視窗開著時背景每秒約 15 幀、沒有動靜時約 30 幀就夠；高更新率螢幕每兩幀畫一次，省電
  const gap=now-this.last,quiet=this.opts.quiet?.(),calm=now-this.stir>CALM;if(gap<(quiet?62:calm?30:10.5))return;
  if(quiet||calm)this.pace.reset();else if(this.pace.frame(gap)){this.resize();if(this.pace.lite)this.lighten()}
  this.last=now;this.frame(now/1000,Math.min(.1,gap/1000))};
 this.raf=requestAnimationFrame(loop)}
 /** 畫一次影子圖，再把地面連同影子烘成一張圖；繪圖環境被系統收回再恢復時也要重做。 */
 castLight(){
 const r=this.renderer,sun=this.sun,all=[];for(const w of Object.values(this.set.walls))w.visible=true;
 // 只要影子圖、不要畫面：把鏡頭擺到什麼都看不到的地方，庭院的材質就不必為這一次多編譯一套
 const away=new THREE.PerspectiveCamera(1,1,.1,1);away.position.y=-999;away.lookAt(0,-2000,0);
 this.scene.traverse(o=>{if(o.isMesh){all.push([o,o.frustumCulled]);o.frustumCulled=true}});
 r.shadowMap.enabled=r.shadowMap.needsUpdate=sun.visible=true;r.render(this.scene,away);sun.visible=r.shadowMap.enabled=false;
 for(const [o,culled] of all)o.frustumCulled=culled;
 shared.shadow.value=sun.shadow.map.texture;shared.shadowMatrix.value.copy(sun.shadow.matrix);shared.shadowSize.value=sun.shadow.mapSize.x;this.set.bakeGround(r)}
 /** 很慢的裝置：影子只留在地面上（已經烘進貼圖，不花時間）。 */
 lighten(){shared.soft.value=0}
 resize(){const w=this.host.clientWidth||800,h=this.host.clientHeight||500;this.renderer.setPixelRatio(this.pace.ratio);this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.w=w;this.h=h}
 carve(on){if(this.carved===on)return;this.carved=on;for(const o of this.set.swap){const m=o.plain||(o.plain=o.material);o.material=on?m.holed:m}}

 // ── 數學上神：黑板的字畫在畫布貼圖上，寫字時一行一行出現 ──
 buildSage(){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=600;const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
 const board=new THREE.Mesh(new THREE.PlaneGeometry(5.05,2.86),new THREE.MeshBasicMaterial({map:tex}));board.position.set(SAGE.x,2.55,SAGE.z-.655);this.scene.add(board);
 const load=n=>cutout(this.people.loader,this.opts.assetBase+'art/sage-'+n+'.webp',this.people.smooth);
 const unit=new THREE.PlaneGeometry(1,1);unit.translate(0,.5,0);const bill=new THREE.Group(),fig=new THREE.Mesh(unit,load('front'));bill.position.set(SAGE.x,.13,SAGE.z+1.5);bill.add(fig);this.scene.add(bill);
 this.sage={bill,fig,front:fig.material,back:load('back'),cv,tex,lines:[],start:0,ms:0,writing:false,shown:-1};this.drawBoard(0)}
 drawBoard(n){
 const {cv,tex,lines}=this.sage,x=cv.getContext('2d'),sans='"PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif';const g=x.createLinearGradient(0,0,1024,600);g.addColorStop(0,'#3d7a62');g.addColorStop(1,'#2f6450');x.fillStyle=g;x.fillRect(0,0,1024,600);
 // 擦過的粉筆痕
 for(let i=0;i<7;i++){x.fillStyle='rgba(255,255,255,.028)';x.beginPath();x.ellipse(120+i*140,130+(i*173)%360,170,46,(i%3-1)*.35,0,7);x.fill()}x.strokeStyle='#ffffff26';x.lineWidth=3;x.strokeRect(18,18,988,564);
 x.fillStyle='#f7faf2';x.textBaseline='top';
 if(!lines.length){x.font='bold 74px '+sans;x.textAlign='center';x.fillText('數學上神解惑',512,120);x.font='42px '+sans;x.fillStyle='#ffe9a8';x.fillText('心裡有題解不開？說給上神聽',512,254);x.fillStyle='#cfe9da';x.font='36px '+sans;x.fillText('y = 努力 · x + 希望',512,350);
  x.strokeStyle='#ffd3e1';x.lineWidth=5;x.lineCap='round';x.beginPath();x.moveTo(332,524);x.lineTo(700,524);x.moveTo(356,548);x.lineTo(356,430);x.stroke();x.strokeStyle='#ffe9a8';x.beginPath();x.moveTo(364,516);x.quadraticCurveTo(520,506,672,430);x.stroke()}
 else{x.textAlign='left';x.font='46px '+sans;lines.slice(0,n).forEach((l,i)=>{x.fillStyle=i===lines.length-1?'#ffe9a8':'#f7faf2';x.fillText(l,70,52+i*86)})}
 tex.needsUpdate=true}
 /** 上神轉身在黑板上寫字 ms 毫秒，寫完轉回來；回傳 Promise。 */
 sageWrite(lines,ms){
 if(!this.sage)return new Promise(done=>setTimeout(done,ms));
 const s=this.sage;Object.assign(s,{lines,start:performance.now(),ms,writing:true,shown:-1});s.fig.material=s.back;this.drawBoard(0);
 this.cam.follow=false;this.cam.t.set(SAGE.x,1.4,SAGE.z);
 return new Promise(done=>{s.done=done})}

 /** 新的心願：一塊繪馬掛上架子（只在自己的畫面上）。 */
 hangWish(){
 if(!this.set)return;const list=this.set.plaques,i=this.wishSlot++%list.count,m=new THREE.Matrix4(),base=new THREE.Matrix4(),start=performance.now();list.getMatrixAt(i,base);
 list.setColorAt(i,new THREE.Color('#ffb0cb'));list.instanceColor.needsUpdate=true;
 const set=(up,turn)=>{m.makeRotationZ(turn);m.premultiply(new THREE.Matrix4().copy(base));m.elements[13]=base.elements[13]+up;list.setMatrixAt(i,m);list.instanceMatrix.needsUpdate=true};
 if(!this.still)this.animated.push(()=>{const k=Math.min(1,(performance.now()-start)/900);set((1-k)*(1-k)*2.2,Math.sin(k*9)*(1-k)*.5);return k<1})}

 // ── 操作：點地面走路、拖曳平移／旋轉、雙指縮放旋轉、滾輪縮放、鍵盤 ──
 /** 畫面上的一點對應到的地面位置；橋面與亭子比較高，再修正一次。 */
 groundAt(px,py){
 const ray=this.ray||(this.ray=new THREE.Raycaster());ray.setFromCamera(new THREE.Vector2(px/this.w*2-1,1-py/this.h*2),this.camera);const {origin:o,direction:d}=ray.ray;if(d.y>-.02)return;
 let y=0,p;for(let i=0;i<4;i++){const t=(y-o.y)/d.y;p=[o.x+d.x*t,o.z+d.z*t];const h=groundY(p[0],p[1]);if(Math.abs(h-y)<.02)break;y=h}
 return p}
 zoom(k){this.intro=undefined;this.cam.dist=clamp(this.cam.dist*k,NEAR,this.view?140:FAR);if(this.view){this.view.dist=this.cam.dist;this.idle=-4}}
 turn(yaw,pitch){this.spinTo=this.intro=undefined;this.cam.yaw+=yaw;this.cam.pitch=clamp(this.cam.pitch+pitch,this.view?.12:.34,1.2);if(this.view){this.view.pitch=this.cam.pitch;this.idle=-4}}
 bindInput(){
 const c=this.canvas,at=e=>{const b=c.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 const pair=()=>{const [a,b]=[...this.pointers.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x),y:(a.y+b.y)/2}};
 c.addEventListener('contextmenu',e=>e.preventDefault());
 c.addEventListener('pointerdown',e=>{try{c.setPointerCapture(e.pointerId)}catch{}this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now(),drag:false,rot:e.button===2||e.shiftKey});if(this.pointers.size===2)this.pinch=pair()});
 c.addEventListener('pointermove',e=>{const p=this.pointers.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(this.pointers.size===2){const now=pair();if(this.pinch){this.zoom(this.pinch.d/Math.max(now.d,1));let da=now.a-this.pinch.a;if(da>Math.PI)da-=2*Math.PI;if(da<-Math.PI)da+=2*Math.PI;this.turn(-da,(now.y-this.pinch.y)*.004)}this.pinch=now;for(const q of this.pointers.values())q.drag=true;return}
 if(!p.drag&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<8)return;p.drag=true;if(this.swipe)return;
 if(p.rot||this.cam.mode==='rotate')this.turn(-dx*.007,dy*.004);
 else{const k=2*this.distNow*Math.tan(this.camera.fov*Math.PI/360)/this.h,sy=Math.sin(this.cam.yaw),cy=Math.cos(this.cam.yaw),t=this.cam.t;this.cam.follow=false;t.x=clamp(t.x+(-cy*dx-sy*dy/Math.sin(this.cam.pitch))*k,-24,24);t.z=clamp(t.z+(sy*dx-cy*dy/Math.sin(this.cam.pitch))*k,-18,18)}});
 const up=e=>{const p=this.pointers.get(e.pointerId);this.pointers.delete(e.pointerId);this.pinch=undefined;
 if(p&&this.swipe&&p.drag&&Math.hypot(e.clientX-p.sx,e.clientY-p.sy)>45){this.addSwipe();return}
 if(!p||p.drag||p.rot||e.type==='pointercancel'||performance.now()-p.t>600||!this.set)return;
 const [x,y]=at(e),who=this.people.pick(x,y,this.camera,this.w,this.h,this.uid);if(who){this.openCheer(who);return}
 this.closeCheer();const g=this.groundAt(x,y);if(g)this.walkTo(g[0],g[1])};
 c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 c.addEventListener('wheel',e=>{e.preventDefault();this.zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?30:1),-120,120)*.0011))},{passive:false});
 const wake=()=>{this.stir=performance.now()};for(const e of ['pointerdown','pointermove','wheel'])this.host.addEventListener(e,wake,{passive:true});window.addEventListener('keydown',wake);
 const typing=()=>document.querySelector('dialog[open]')||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');
 const KEY={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
 window.addEventListener('keydown',e=>{if(typing()||!this.uid||e.ctrlKey||e.metaKey||e.altKey)return;if(KEY[e.code]){this.keys.add(KEY[e.code]);e.preventDefault()}else if(e.code==='Space'){this.doJump();e.preventDefault()}else if(e.code==='KeyE'&&this.near>=0)this.interact(this.near)});
 window.addEventListener('keyup',e=>{if(KEY[e.code])this.keys.delete(KEY[e.code])});
 window.addEventListener('blur',()=>this.keys.clear());
 this.host.querySelector('.g3-hud').addEventListener('click',e=>{const b=e.target.closest('button'),act=b?.dataset.act;if(!act)return;
 if(act==='jump')this.doJump();if(act==='home')this.cam.follow=true;if(act==='in')this.zoom(.8);if(act==='out')this.zoom(1.25);if(act==='spin')this.spinTo=(this.spinTo??this.cam.yaw)+Math.PI/4;
 if(act==='mode'){this.cam.mode=this.cam.mode==='pan'?'rotate':'pan';b.lastChild.textContent=this.cam.mode==='pan'?'拖曳：平移':'拖曳：旋轉'}});
 this.cheerBox=this.host.querySelector('.g3-cheer');
 this.cheerBox.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const id=this.cheerTo;this.closeCheer();if(b.dataset.cheer&&id&&this.players[id])this.cheer(id,b.dataset.cheer)});
 this.prompt.addEventListener('click',()=>{if(this.near>=0)this.interact(this.near)});
 this.labels.addEventListener('click',e=>{const i=e.target.closest('[data-spot]')?.dataset.spot;if(i===undefined)return;if(this.view)this.tour(Number(i));else this.goSpot(Number(i))})}

 // ── 自己的人物 ──
 /** 自己進場：站在 x、y（資料庫座標）。 */
 enter(uid,x,y,style){this.uid=uid;if(!this.ok)return;const [X,Z]=toWorld(x,y);this.me=new Walker(X,Z);this.people.preload(style);this.cam.follow=true;
 const c=this.cam;if(this.still)Object.assign(c,this.close);else this.intro={t:0,pitch:c.pitch,dist:c.dist}}
 /** 告訴外面「我要走到這裡」；其他同學的畫面會自己沿路走過去。 */
 tell(X,Z){const p=toDb(X,Z);this.moved(p.x,p.y)}
 walkTo(X,Z){if(!this.me||this.players[this.uid]?.state==='blessing')return;const [gx,gz]=this.me.to(X,Z);this.tell(gx,gz);this.goal=-1;this.cam.follow=true;this.pin.position.set(gx,groundY(gx,gz)+.1,gz);this.pinAt=performance.now();if(++this.walks===3)this.hint.classList.add('g3-seen')}
 /** 走到某個互動點，抵達後自動開啟。 */
 goSpot(i){if(!this.me)return;const [X,Z]=STAND[i];if(Math.hypot(this.me.x-X,this.me.z-Z)<2.4){this.interact(i);return}this.walkTo(X,Z);this.goal=i}
 /** 走到指定的資料庫座標（坐上蒲團、排隊）；不會觸發互動。 */
 goTo(x,y){if(!this.me)return;this.me.to(...toWorld(x,y));this.goal=-1;this.pinAt=undefined;this.cam.follow=true}
 /** 停在原地。 */
 stop(){this.goal=-1;this.pinAt=undefined;if(!this.me)return;const going=this.me.walking||this.drive;this.me.stop();this.drive=undefined;if(going)this.tell(this.me.x,this.me.z)}
 /** 從某個景點走出來，停在它前方的空地（不會再開啟互動）。 */
 walkOut(i){this.walkTo(STAND[i][0],STAND[i][1]+.9);this.pinAt=undefined}
 doJump(){if(this.jump.y===0&&this.players[this.uid])this.jump.v=6.2}
 /** 找一個空的蒲團（靜心亭共四個）。坐滿時回傳 null。 */
 findSeat(){
 const seats=CUSHIONS.map(([X,Z])=>toDb(PAV.x+X,Z)),taken=p=>Object.entries(this.players).some(([id,o])=>id!==this.uid&&o.state==='meditating'&&Math.abs(o.x-p.x)<=8&&Math.abs(o.y-p.y)<=6);
 return seats.find(p=>!taken(p))||null}
 stepMe(t,dt){
 const p=this.players[this.uid],w=this.me;if(!p||!w)return 0;
 const x0=w.x,z0=w.z,k=this.keys,cam=this.cam;let moved=0,byHand=false;
 if(k.size&&p.state!=='blessing'){const f=(k.has('u')?1:0)-(k.has('d')?1:0),r=(k.has('r')?1:0)-(k.has('l')?1:0),sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw);let vx=-sy*f+cy*r,vz=-cy*f-sy*r;const n=Math.hypot(vx,vz);
 if(n){vx/=n;vz/=n;byHand=true;this.goal=-1;this.pinAt=undefined;cam.follow=true;moved=w.push(vx,vz,dt);
 // 按著方向鍵時，預告兩秒多以後會走到哪裡；快到了或方向改變才再說一次
 const d=this.drive;if(!d||Math.hypot(d.x-vx,d.z-vz)>.2||t-d.t>2.3){this.drive={x:vx,z:vz,t};const [X,Z]=w.ahead(vx,vz,2.7);this.tell(X,Z)}}}
 if(!byHand){if(this.drive){this.drive=undefined;w.v=0;this.tell(w.x,w.z)}
 if(w.walking){moved=w.step(dt,boostOf(p.state));if(!w.walking&&this.goal>=0){const i=this.goal;this.goal=-1;this.interact(i);return moved}}}
 if(!moved)return 0;
 // 靜心亭：走進去就自動開始選時間；四個蒲團都有人時進不去
 if(p.state!=='meditating'&&inPavilion(w.x,w.z)&&!inPavilion(x0,z0)){
 if(this.findSeat()){this.stop();this.keys.clear();this.interact(2);return moved}
 w.x=x0;w.z=z0;this.stop();if(!this.fullAt||t-this.fullAt>3){this.fullAt=t;this.toast('現在蒲團滿位，請排隊稍等。')}return 0}
 // 祈福樹、求籤屋、補運台、上神：走進範圍就自動開啟（排隊、補運與被安排入座時除外）
 if(boostOf(p.state)===1)for(const [i,cx,cz,r] of AUTO)if(Math.hypot(w.x-cx,w.z-cz)<r&&Math.hypot(x0-cx,z0-cz)>=r){this.stop();this.keys.clear();this.interact(i);break}
 return moved}

 // ── 補運的滑動、打氣、短訊息 ──
 /** 請玩家在畫面上滑動 needed 下（也可以按按鈕），完成後呼叫 done。滑動期間不會平移或旋轉鏡頭。 */
 beginSwipe(needed,done){const box=this.host.querySelector('.g3-swipe');this.swipe={needed,count:0,done};box.hidden=false;box.querySelector('p').textContent='輪到你了！在畫面上滑 '+needed+' 下，接引聖光';box.querySelector('button').onclick=()=>this.addSwipe();this.drawPips()}
 cancelSwipe(){this.swipe=undefined;this.host.querySelector('.g3-swipe').hidden=true}
 drawPips(){const s=this.swipe;this.host.querySelector('.g3-pips').textContent=s?'●'.repeat(s.count)+'○'.repeat(s.needed-s.count):''}
 addSwipe(){
 const s=this.swipe;if(!s)return;s.count++;this.drawPips();
 // 每滑一下，光苗晃一晃、花苞亮一下
 if(this.set){const start=performance.now(),{sprout,glow}=this.set;this.animated.push(()=>{const k=Math.min(1,(performance.now()-start)/700);sprout.rotation.z=this.still?0:Math.sin(k*18)*(1-k)*.05;glow(1-k);return k<1})}
 if(s.count>=s.needed){this.cancelSwipe();s.done()}}
 openCheer(id){this.cheerTo=id;this.cheerBox.firstChild.textContent='給「'+this.players[id].name+'」一句打氣';this.cheerBox.hidden=false}
 closeCheer(){this.cheerTo=undefined;if(this.cheerBox)this.cheerBox.hidden=true}
 /** 在庭院上方跳出一則短訊息，幾秒後自動消失。 */
 toast(text){const el=this.host.querySelector('.g3-toast');el.textContent=text;el.hidden=false;clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>{el.hidden=true},3500)}
 /** 展示模式：把鏡頭帶到第 i 個景點（-1 為全景）。 */
 tour(i){if(!this.view)return;this.idle=-6;if(i<0){this.view.t.set(0,1.5,0);this.view.dist=this.w<700?112:56;this.view.pitch=.42}else{const [x,y,z]=TAG_AT[i];this.view.t.set(x,Math.min(2.6,y*.45),z+(i===3?0:1));this.view.dist=[26,22,22,30,20][i];this.view.pitch=.36}}

 // ── 每一幀 ──
 frame(t,dt){
 shared.time.value=t%3600;const me=this.players[this.uid],moved=this.stepMe(t,dt);
 // 跳躍只是自己畫面上的動作，不會同步給別人
 const j=this.jump;if(j.v||j.y){j.y+=j.v*dt;j.v-=18*dt;if(j.y<=0){j.y=0;j.v=0}}
 this.placeCamera(dt,me);
 const lively=this.people.update({players:this.players,uid:this.uid,me:this.me,moved,t,dt,camera:this.camera,cam:this.cam,jump:j.y});
 if(lively||j.y||this.intro||this.view||this.sage.writing||this.spinTo!==undefined)this.stir=performance.now();
 this.uncover(dt,me);this.scenes(t,dt);
 this.renderer.render(this.scene,this.camera);this.updateLabels()}
 placeCamera(dt,me){
 const cam=this.cam,v=this.view,w=this.me;
 if(v){const k=ease(2.2,dt);cam.t.lerp(v.t,k);if(!this.pointers.size){cam.dist+=(v.dist-cam.dist)*k;cam.pitch+=(v.pitch-cam.pitch)*k}else v.dist=cam.dist;this.idle+=dt;if(this.idle>0&&!this.still)cam.yaw+=dt*.085*Math.min(1,this.idle)}
 const blessed=me&&me.state==='blessing';if(blessed)cam.follow=true;
 const o=this.intro;if(o){o.t=Math.min(1,o.t+dt/2.1);const k=o.t*o.t*(3-2*o.t);cam.pitch=o.pitch+(this.close.pitch-o.pitch)*k;cam.dist=o.dist+(this.close.dist-o.dist)*k;if(o.t>=1)this.intro=undefined}
 if(w&&me&&cam.follow){const k=ease(o?2.2:6,dt);cam.t.x+=(w.x-cam.t.x)*k;cam.t.z+=(w.z-cam.t.z)*k;cam.t.y+=(groundY(w.x,w.z)-cam.t.y)*k}
 if(this.spinTo!==undefined){cam.yaw+=(this.spinTo-cam.yaw)*ease(7,dt);if(Math.abs(this.spinTo-cam.yaw)<.005){cam.yaw=this.spinTo;this.spinTo=undefined}}
 // 自己補運時鏡頭拉近一些
 const want=blessed?Math.min(cam.dist,15):cam.dist;this.distNow+=(want-this.distNow)*ease(blessed?3:9,dt);
 const cp=Math.cos(cam.pitch),d=this.distNow,c=this.camera;c.position.set(cam.t.x+Math.sin(cam.yaw)*cp*d,cam.t.y+1+Math.sin(cam.pitch)*d,cam.t.z+Math.cos(cam.yaw)*cp*d);c.lookAt(cam.t.x,cam.t.y+1,cam.t.z);c.updateMatrixWorld();
 // 四面牆：鏡頭在牆外時收起擋住視線的那一面
 if(this.set){const p=c.position,W=this.set.walls;W.n.visible=p.z>-16;W.s.visible=p.z<16;W.w.visible=p.x>-22;W.e.visible=p.x<22}}
 /** 樹、屋頂或牌樓擋住自己時，在自己四周溶出一個洞，永遠看得到自己。 */
 uncover(dt,me){
 let R=0;const c=this.camera.position,s=this.sage,f=this.focus||(this.focus=new THREE.Vector3());
 if(s.writing)f.set(SAGE.x,1.6,SAGE.z+1.5);else if(me&&this.me)f.set(this.me.x,groundY(this.me.x,this.me.z)+1.05,this.me.z);else f.y=-1;
 if(f.y>0){const inside=!s.writing&&Math.hypot(this.me.x-PAV.x,this.me.z-PAV.z)<4.8;if(inside)R=4.6;else for(const o of this.set.occluders)if(hits(o,c,f)){R=s.writing?3.4:1.9;break}}
 this.hole+=(R-this.hole)*ease(8,dt);const on=this.hole>.05;this.carve(on);
 if(on){const v=(this.probe||(this.probe=new THREE.Vector3())).copy(f).applyMatrix4(this.camera.matrixWorldInverse),z=-v.z;shared.hole.value.set(v.x/z,v.y/z,z,this.hole/z)}}
 scenes(t,dt){
 const S=this.set,s=this.sage,H=2.9,W=s.writing?499/1257:602/1264;s.bill.quaternion.copy(this.camera.quaternion);s.fig.scale.set(H*W,H,1);
 // 寫字時用背面圖、手臂隨寫字輕晃，黑板一行一行出現
 if(s.writing){const k=(performance.now()-s.start)/s.ms,n=Math.min(s.lines.length,Math.floor(k*(s.lines.length+.5)));if(n!==s.shown){s.shown=n;this.drawBoard(n)}
 s.fig.rotation.z=this.still?0:Math.sin(t*14)*.025;s.fig.position.x=this.still?0:Math.sin(t*2.2)*.35;
 if(k>=1){s.writing=false;s.fig.material=s.front;s.fig.rotation.z=0;s.fig.position.x=0;this.cam.follow=true;const d=s.done;s.done=undefined;if(d)d()}}
 else s.fig.position.y=this.still?0:Math.sin(t*1.6)*.02;
 S.koi.move(t,dt);if(S.petals)S.petals.set(this.cam.t.x,this.cam.t.z);
 const o=this.dummy||(this.dummy=new THREE.Object3D());for(let i=0;i<6;i++){const a=(this.still?0:t*.8)+i*1.047;o.position.set(-3.7+Math.cos(a)*1.35,7.5+Math.sin((this.still?0:t*2)+i)*.35,Math.sin(a)*1.35);o.rotation.y=a*2.5;o.updateMatrix();S.stars.setMatrixAt(i,o.matrix)}S.stars.instanceMatrix.needsUpdate=true;
 if(this.animated.length)this.animated=this.animated.filter(fn=>fn(t)!==false);
 // 點地面的位置亮一個小圈，走到就消失
 const pin=this.pin;if(this.pinAt!==undefined&&this.me?.walking){const age=(performance.now()-this.pinAt)/1000;pin.visible=true;pin.scale.setScalar(age<.35?1.9-age/.35*.9:this.still?1:1+Math.sin(age*5)*.07);pin.material.opacity=Math.min(.9,age*6)}else if(pin.visible){pin.material.opacity-=dt*4;if(pin.material.opacity<=0)pin.visible=false}}
 /** 把一個 HTML 標籤放到 3D 位置上；移動不到半個像素就不更新。 */
 pinLabel(el,v){
 const p=(this.lp||(this.lp=new THREE.Vector3())).copy(v).project(this.camera),show=p.z<1&&Math.abs(p.x)<1.15&&Math.abs(p.y)<1.2;if(el.shown!==show){el.shown=show;el.style.display=show?'':'none'}
 if(!show)return;const x=(p.x+1)/2*this.w,y=(1-p.y)/2*this.h;if(Math.abs(x-(el.px??-1e4))+Math.abs(y-(el.py??-1e4))<.4)return;el.px=x;el.py=y;el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-100%)'}
 updateLabels(){
 for(const a of this.people.list.values())this.pinLabel(a.tag,a.head);
 if(!this.spotTags)this.spotTags=NAMES.map((n,i)=>{const b=document.createElement('button');b.type='button';b.className='g3-spot';b.dataset.spot=String(i);b.textContent=ICON[i]+' '+n;b.at=new THREE.Vector3(...TAG_AT[i]);this.labels.append(b);return b});
 for(const b of this.spotTags)this.pinLabel(b,b.at);
 let near=-1;const busy=this.players[this.uid]?.state;if(this.me&&busy&&busy!=='blessing'&&busy!=='queue'){let best=2.6;STAND.forEach(([X,Z],i)=>{const d=Math.hypot(this.me.x-X,this.me.z-Z);if(d<best){best=d;near=i}})}
 if(near!==this.near){this.near=near;this.prompt.hidden=near<0;if(near>=0)this.prompt.textContent='進入 '+NAMES[near]+(this.touch?'':'（E）')}}
}
/** 從鏡頭到 to 的視線有沒有穿過這個遮蔽物（方塊或橢球）。 */
function hits({box:b,half:h,round},from,to){
 const o=[from.x,from.y,from.z],d=[to.x-from.x,to.y-from.y,to.z-from.z];
 if(round){let A=0,B=0,C=-1;for(let i=0;i<3;i++){const q=(o[i]-b[i])/h[i],e=d[i]/h[i];A+=e*e;B+=q*e;C+=q*q}const D=B*B-A*C;if(D<0)return false;const s=Math.sqrt(D),t0=(-B-s)/A,t1=(-B+s)/A;return t1>0&&t0<.97}
 let t0=0,t1=.97;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-6){if(Math.abs(o[i]-b[i])>h[i])return false;continue}const a=(b[i]-h[i]-o[i])/d[i],c=(b[i]+h[i]-o[i])/d[i];t0=Math.max(t0,Math.min(a,c));t1=Math.min(t1,Math.max(a,c));if(t0>t1)return false}return true}
