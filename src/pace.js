// 自動調整畫質：量測每一幀花多久，慢就降低解析度，順就慢慢升回來。
// 有些手機的省電模式會把畫面鎖在每秒 30 幀，降解析度也不會變快；這時還原畫質，不再往下降。
export class Pace{
 /** max：螢幕原本的像素比例；min：最低可以降到多少。 */
 constructor(max,min=.7){this.max=max;this.min=Math.min(min,max);this.ratio=max;this.lite=false;this.reset();this.good=0;this.raises=0;this.floor=26}
 reset(){this.times=[];this.sum=0}
 /** 記錄一幀的毫秒數。需要改變畫質時回傳 true（看 ratio 與 lite），否則 false。 */
 frame(ms){
  if(ms>1500){this.reset();return false}                       // 分頁剛切回來
  this.times.push(ms);this.sum+=ms;
  if(this.times.length<(this.sum>900?5:30))return false;
  const s=this.times.sort((a,b)=>a-b),mid=s[s.length>>1];this.reset();
  if(this.trial){                                               // 上一次降了解析度：真的有變快嗎？
   const {ratio,mid:was}=this.trial;this.trial=undefined;
   if(mid>was*.93){this.ratio=ratio;this.floor=mid*1.25;if(was>45&&!this.lite)this.lite=true;return true}}
  if(mid>this.floor){this.good=0;
   if(this.ratio>this.min+.01){this.trial={ratio:this.ratio,mid};this.ratio=Math.max(this.min,this.ratio*(mid>70?.6:mid>40?.75:.85));return true}
   if(!this.lite&&mid>40){this.lite=true;return true}
   return false}
  // 連續順暢一陣子才升，而且最多試兩次，畫面才不會忽清楚忽模糊
  if(mid<18.5&&this.ratio<this.max&&this.raises<2&&++this.good>=8){this.good=0;this.raises++;this.ratio=Math.min(this.max,this.ratio*1.2);return true}
  return false}
}
