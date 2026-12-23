// 庭院的平面資料與走路規則：座標換算、景點位置、地形高度、障礙物、尋路、走路。
// 不碰畫面也不碰網路，所以可以直接用 node --test 測試；型別宣告在 ground.d.ts。

// ── 座標：資料庫沿用舊規則的範圍 (x 55–945, y 150–535)，在 3D 世界換算成 44 × 31 的地面 ──
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const toWorld=(x,y)=>[(x-500)*.05,(y-342.5)*.08];
export const toDb=(X,Z)=>({x:Math.round(clamp(500+X*20,55,945)),y:Math.round(clamp(342.5+Z*12.5,150,535))});
export const BOUND={x:21.2,zMin:-14.6,zMax:15};

export const PAV={x:0,z:-9};            // 靜心亭
export const POND={x:4.5,z:3.2,rx:5.6,rz:3.7,bridge:4.9}; // 錦鯉池與拱橋（橋沿南北向）
export const TREE={x:-14,z:-6};         // 祈福樹
export const EMA={x:-9.2,z:-3.2};       // 繪馬架
export const FORTUNE={x:-17,z:3.2};     // 求籤屋：在祈福樹前方（南側），門朝東，和靜心亭、數學上神圍成三合院
export const HUT={x:17,z:4.2};          // 補運光苗的根部；莖向西彎，花苞垂在補運台正上方
export const ALTAR={x:13.3,z:4.2};      // 補運台：在光苗花苞的正下方
export const SAGE={x:12.5,z:-10.4};     // 數學上神與黑板（黑板面向南方）
export const PLAZA={x:0,z:8.6};         // 入口廣場
export const CUSHIONS=[[-1.2,-8],[1.2,-8],[-1.2,-10.2],[1.2,-10.2]];

// 站位（世界座標）：人物走到這裡就會開啟互動
export const STAND=[[-11.2,-1.2],[FORTUNE.x+4.6,FORTUNE.z],[0,-4.2],[13.3,6.3],[SAGE.x+1.8,SAGE.z+4.2]];
export const NAMES=['心願祈福樹','暖心求籤','靜心亭子','補運光苗','數學上神'];
export const TAG_AT=[[-11.5,5.2,-4.5],[FORTUNE.x,5.8,FORTUNE.z],[0,7.4,-9],[15.6,9.6,4.2],[SAGE.x,4.9,SAGE.z-.6]];
export const spots=NAMES.map((name,i)=>({name,...toDb(STAND[i][0],STAND[i][1])}));
export const places={
 spawn:toDb(-1.6,7.1),
 hutDoor:toDb(ALTAR.x,ALTAR.z),
 queue:i=>toDb(ALTAR.x,ALTAR.z+1.5+Math.min(i,6)*1.25)
};
// 走近就自動開啟的範圍：[景點編號, x, z, 半徑]（靜心亭另外處理）
export const AUTO=[[0,STAND[0][0],STAND[0][1],1.9],[1,STAND[1][0],STAND[1][1],1.9],[3,ALTAR.x,ALTAR.z,2.4],[4,STAND[4][0],STAND[4][1],1.7]];
export const inPavilion=(X,Z)=>Math.abs(X-PAV.x)<3.4&&Math.abs(Z-PAV.z)<3.4;

// ── 植栽與擺設的位置（建模與碰撞共用同一份） ──
// 青松與梅樹交錯種植：[x, z, 大小]，偶數是青松、奇數是梅樹
export const TREES=[[-19.5,-13.5,1.25],[-7,-14,1.1],[7.5,-14.2,1],[19.5,-13.5,1.3],[-13,10,1.1],[-19.5,13,1.3],[-6.8,6.4,.9],[-9.5,14,1],[11,14,1.05],[19.8,13,1.25],[20,-3,1.1],[19.6,9.4,.95],[-5.5,-7.5,.9],[6.2,-6.4,.85],[-18.5,-6.5,.9]];
export const ROCKS=[[-17,-10.5,1.3],[-16,-11.8,.8],[17,-12,1.2],[9,-12.6,.8],[-20,8,1],[-9.5,5,.75],[20,9.5,1.1],[-3,13.5,.7],[15,12,.9],[-20,-2,.8],[9.6,-2.4,.6],[-17,-9,.6]];
export const LAMPS=[[-2.4,12.6],[2.4,12.6],[-4.2,-3.8],[4.2,-3.8],[-7.6,9.2],[11.2,7.2],[9.4,-5.4],[-8,-.2],[15.2,1.2],[-17.4,11.6]];

// 花叢：多半靠牆、靠石頭或建築，不擋主要步道
export const BUSHES=[[-21.3,-15.4,.95],[-14.6,-15.6,.85],[-10.4,-15.6,.95],[-3.4,-15.5,.9],[3.6,-15.5,.95],[10.8,-15.6,.85],[15.6,-15.5,.9],[21.4,-15.5,.85],[-21.6,-9.6,.9],[-21.6,-.4,.85],[-21.6,10.4,.95],[21.6,-8.4,.95],[21.6,1.4,.85],[21.6,6.4,.95],
 [-21.4,15.6,.9],[-15.6,15.7,.9],[-6.2,15.7,.95],[5.8,15.7,.95],[8.6,15.5,.8],[16.8,15.7,.95],[21.4,15.6,.85],[-4.6,-11.8,.75],[4.6,-11.8,.75],[11.4,1,.75],[10.9,5.5,.7],[-17.8,-3.6,.75],[-12.2,-9.8,.8],[8.4,-10.8,.7],[17,-9.2,.75],[19.8,1.9,.7],[18.9,6.8,.75],
 [-20.5,6.9,.85],[-14.6,7.2,.7],[-8.4,2.6,.7],[-11.6,7,.75],[8.2,12.4,.8],[-5.4,11.8,.7],[16.8,9.4,.7]];

// ── 地形高度與碰撞 ──
export function bridgeY(Z){const u=(Z-POND.z)/POND.bridge;return Math.abs(u)>=1?0:1.05*Math.cos(u*Math.PI/2)}
export function groundY(X,Z){
 if(Math.abs(X-PAV.x)<3.3&&Math.abs(Z-PAV.z)<3.3)return .5;
 if(Math.abs(X-PAV.x)<1.7&&Z>=PAV.z+3.3&&Z<PAV.z+4.5)return .5*(1-(Z-PAV.z-3.3)/1.2);
 if(Math.abs(X-POND.x)<1.15)return bridgeY(Z);
 return 0;
}
const SOLIDS=[[TREE.x,TREE.z,1.3],[EMA.x,EMA.z,1.5],[FORTUNE.x,FORTUNE.z,3],[HUT.x,HUT.z,1.1],[0,-9,.9],
 [SAGE.x-1.6,SAGE.z-.6,1.1],[SAGE.x+1.6,SAGE.z-.6,1.1],[SAGE.x,SAGE.z+1.3,.8],
 ...TREES.map(([x,z])=>[x,z,.55]),...ROCKS.map(([x,z,r])=>[x,z,r*.9]),...LAMPS.map(([x,z])=>[x,z,.45]),...BUSHES.map(([x,z,r])=>[x,z,r*.9])];
export function blocked(X,Z){
 if(Math.abs(X)>BOUND.x||Z<BOUND.zMin||Z>BOUND.zMax)return true;
 for(const [x,z,r] of SOLIDS)if((X-x)**2+(Z-z)**2<r*r)return true;
 const px=(X-POND.x)/(POND.rx+.3),pz=(Z-POND.z)/(POND.rz+.3);
 return px*px+pz*pz<1&&Math.abs(X-POND.x)>1.05;
}

// ── 尋路：半格為單位的網格，從目的地做廣度優先搜尋，再把路徑拉直 ──
const G=.5,GW=Math.floor(2*BOUND.x/G)+1,GH=Math.floor((BOUND.zMax-BOUND.zMin)/G)+1;
const cx=i=>-BOUND.x+i*G,cz=j=>BOUND.zMin+j*G;
const STEP=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
// 會自動開啟視窗的範圍（只是路過時繞開，才不會走到一半跳出視窗）：到範圍邊緣的距離，負數代表在裡面
const ZONES=[...AUTO.map(([,x,z,r])=>(X,Z)=>Math.hypot(X-x,Z-z)-r-.15),(X,Z)=>Math.max(Math.abs(X-PAV.x),Math.abs(Z-PAV.z))-3.6];
let grid,zoneOf; // zoneOf：每一格屬於哪些範圍（位元旗標）
function prepare(){
 grid=new Uint8Array(GW*GH);zoneOf=new Uint8Array(GW*GH);
 for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const X=cx(i),Z=cz(j);grid[j*GW+i]=blocked(X,Z)?0:1;zoneOf[j*GW+i]=zoneBits(X,Z)}
}
const zoneBits=(X,Z)=>ZONES.reduce((bits,gap,k)=>gap(X,Z)<0?bits|1<<k:bits,0);
// 到最近障礙物至少還有多遠（負數代表在障礙裡）；直線檢查用它一次跨一大步，不必每公分都試
function gap(X,Z,avoid){
 let d=Math.min(BOUND.x-Math.abs(X),Z-BOUND.zMin,BOUND.zMax-Z);
 for(const [x,z,r] of SOLIDS)d=Math.min(d,Math.hypot(X-x,Z-z)-r);
 const k=Math.hypot((X-POND.x)/(POND.rx+.3),(Z-POND.z)/(POND.rz+.3)),side=1.05-Math.abs(X-POND.x);
 d=Math.min(d,k>=1?(k-1)*(POND.rz+.3)+(side>0?.1:0):side);
 for(let i=0;i<ZONES.length;i++)if(avoid&1<<i)d=Math.min(d,ZONES[i](X,Z));
 return d}
function lineFree(a,b,avoid){
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 for(let t=.1;t<len;){const d=gap(a[0]+(b[0]-a[0])*t/len,a[1]+(b[1]-a[1])*t/len,avoid);if(d<0)return false;t+=Math.max(.08,d)}
 return true}
function nearestFree(X,Z,open){
 let best=-1,bd=1e9;const i0=Math.round((X+BOUND.x)/G),j0=Math.round((Z-BOUND.zMin)/G);
 for(let r=0;r<16&&best<0;r++)for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++){if(i<0||j<0||i>=GW||j>=GH||!open(j*GW+i))continue;const d=(cx(i)-X)**2+(cz(j)-Z)**2;if(d<bd){bd=d;best=j*GW+i}}
 return best}
function search(from,to,avoid){
 const open=n=>grid[n]&&!(zoneOf[n]&avoid),free=!blocked(to[0],to[1]);
 if(free&&lineFree(from,to,avoid))return[to];
 const goal=nearestFree(to[0],to[1],open),start=nearestFree(from[0],from[1],open);if(goal<0||start<0)return;
 const dist=new Int16Array(GW*GH).fill(-1),queue=new Int16Array(GW*GH);let head=0,tail=0;dist[goal]=0;queue[tail++]=goal;
 const near=new Int16Array(8);
 // c 的鄰格放進 near，回傳個數；斜走時兩側都要是空的
 const around=c=>{const i=c%GW,j=(c-i)/GW;let k=0;for(const [di,dj] of STEP){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=GW||nj>=GH)continue;const n=nj*GW+ni;if(open(n)&&(!di||!dj||(open(j*GW+ni)&&open(nj*GW+i))))near[k++]=n}return k};
 while(head<tail&&dist[start]<0){const c=queue[head++],k=around(c);for(let m=0;m<k;m++)if(dist[near[m]]<0){dist[near[m]]=dist[c]+1;queue[tail++]=near[m]}}
 if(dist[start]<0)return;
 const cells=[];let c=start;while(c!==goal){let to=-1;const k=around(c);for(let m=0;m<k;m++){const n=near[m];if(dist[n]>=0&&dist[n]<dist[c]&&(to<0||dist[n]<dist[to]))to=n}if(to<0)break;c=to;cells.push([cx(c%GW),cz((c-c%GW)/GW)])}
 if(!cells.length)cells.push([cx(goal%GW),cz((goal-goal%GW)/GW)]);
 if(free)cells.push(to);
 // 拉直：能直線走到的中繼點就略過
 const out=[];let at=from,k=0;while(k<cells.length){let far=k;for(let m=cells.length-1;m>k;m--)if(lineFree(at,cells[m],avoid)){far=m;break}out.push(cells[far]);at=cells[far];k=far+1}
 return out}
/** 從 from 走到 to 的轉折點（世界座標）。目的地走不到時，走到最近的空地。 */
export function route(from,to){
 if(!grid)prepare();
 const goal=[clamp(to[0],-BOUND.x,BOUND.x),clamp(to[1],BOUND.zMin,BOUND.zMax)];
 const avoid=((1<<ZONES.length)-1)&~zoneBits(from[0],from[1])&~zoneBits(goal[0],goal[1]);
 return search(from,goal,avoid)||search(from,goal,0)||[goal]}

// ── 走路 ──
export const SPEED=3.9;   // 走路速度（世界單位／秒）
const GAIN=16,BRAKE=14;   // 起步與停下的快慢
/** 沿著路徑走的人。自己和其他同學共用同一套走法，所以網路上只需要傳目的地。 */
export class Walker{
 constructor(x,z){this.x=x;this.z=z;this.v=0;this.path=[]}
 get walking(){return this.path.length>0}
 /** 還要走多遠。 */
 left(){let d=0,x=this.x,z=this.z;for(const [px,pz] of this.path){d+=Math.hypot(px-x,pz-z);x=px;z=pz}return d}
 to(x,z){this.path=route([this.x,this.z],[x,z]);return this.path[this.path.length-1]}
 stop(){this.path=[];this.v=0}
 /** 前進 dt 秒；boost 是速度倍率。回傳這一步走了多遠。 */
 step(dt,boost=1){
  if(!this.path.length){this.v=0;return 0}
  this.v=Math.min(SPEED*boost,this.v+GAIN*boost*dt,Math.sqrt(2*BRAKE*this.left())+.3);
  let d=this.v*dt,moved=0;
  while(d>0&&this.path.length){const [px,pz]=this.path[0],gx=px-this.x,gz=pz-this.z,g=Math.hypot(gx,gz);
   if(g<=d){this.x=px;this.z=pz;moved+=g;d-=g;this.path.shift()}else{this.x+=gx/g*d;this.z+=gz/g*d;moved+=d;d=0}}
  if(!this.path.length)this.v=0;
  return moved}
 /** 用鍵盤朝 (dx,dz)（單位向量）走 dt 秒；碰到障礙會沿著邊緣滑過去。 */
 push(dx,dz,dt){
  this.path=[];this.v=Math.min(SPEED,this.v+GAIN*dt);const s=this.v*dt,x=this.x,z=this.z;let nx=x+dx*s,nz=z+dz*s;
  if(blocked(nx,nz)&&!blocked(x,z)){if(!blocked(nx,z))nz=z;else if(!blocked(x,nz))nx=x;else{nx=x;nz=z}}
  this.x=nx;this.z=nz;const moved=Math.hypot(nx-x,nz-z);if(moved<s*.2)this.v=0;return moved}
 /** 維持這個方向走 seconds 秒會到哪裡；鍵盤走路時預告給其他同學。 */
 ahead(dx,dz,seconds){const w=new Walker(this.x,this.z);w.v=SPEED;for(let t=0;t<seconds;t+=.05)w.push(dx,dz,.05);return[w.x,w.z]}
}
/** 進場位置：散在廣場上，才不會所有人疊在同一點；也不會站到山門的屋簷後面。 */
export function spawnPoint(random=Math.random){
 for(let n=0;n<40;n++){const a=random()*Math.PI*2,r=Math.sqrt(random()),p=toDb(PLAZA.x-1.6+Math.cos(a)*r*3.4,PLAZA.z-1.5+Math.sin(a)*r*1.7),at=toWorld(p.x,p.y); // 用取整之後的位置檢查
  if(!blocked(...at)&&!zoneBits(...at))return p}
 return places.spawn}
