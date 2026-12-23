// 產生三張庭院圖片：歡迎畫面背後的 poster.webp、poster-tall.webp（3D 載入前先看到的樣子），和分享連結用的 share.jpg。
// 庭院外觀改變後重跑：node tools/make-pictures.mjs   （需要 Chromium 或 Google Chrome，以及 python3 的 Pillow）
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {execFileSync} from 'node:child_process';
import {existsSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const out='public/art/',tmp=mkdtempSync(join(tmpdir(),'garden-'));
const server=await createServer({server:{host:'127.0.0.1',port:5199,strictPort:true},logLevel:'error'});await server.listen();
const base='http://127.0.0.1:5199/xinan-garden-2026/';
const browser=await chromium.launch({executablePath:['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-proxy-server']});
// [檔名, 庭院寬, 高, 輸出寬, 高, 品質, 分享圖？]
const jobs=[['poster.webp',1440,760,1000,528,46],['poster-tall.webp',760,840,640,708,46],['share.jpg',1200,630,1200,630,82,true]];
const only=process.argv.slice(2); // 可以只指定要重做的檔名
try{for(const [name,w,h,W,H,quality,share] of jobs){if(only.length&&!only.includes(name))continue;
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});
  // 假裝有顯示卡，才會用完整畫質
  await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,a){return get.call(this,t,a&&{...a,failIfMajorPerformanceCaveat:false})};const p=WebGL2RenderingContext.prototype,param=p.getParameter;p.getParameter=function(k){return k===0x9246?'GPU':param.call(this,k)}});
  await page.route(base+'empty.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel="stylesheet" href="src/style.css"><div id="shot" style="position:fixed;inset:0"></div>'}));await page.goto(base+'empty.html');
  await page.evaluate(async({base,share})=>{
    const {Garden3D}=await import(base+'src/garden3d.js'),figures=(await import(base+'src/figures.json')).default;
    const g=new Garden3D(document.querySelector('#shot'),{assetBase:base,figures});await g.ready;cancelAnimationFrame(g.raf);
    document.querySelectorAll('.g3-hud,.g3-hint,.g3-spot').forEach(e=>e.style.visibility='hidden');
    if(share){
      const looks=['short+g','bunny','pony','shiba','long','crew','cat'],at=[[-8.7,10.3],[-3.9,4.4],[-2.1,-1.4],[7.2,9.7],[4.5,1.4],[-7.4,-1.1],[9.3,8.8]],rings=['#d398a6','#80a891','#b4a1cb','#c9a560'];
      g.players=Object.fromEntries(at.map(([x,z],i)=>['p'+i,{name:'',color:rings[i%4],style:looks[i],x:500+x*20,y:342.5+z*12.5,state:'walking',updatedAt:0}]));
      Object.assign(g.cam,{yaw:.1,pitch:.47,dist:33,follow:false});g.cam.t.set(0,1.1,5.4);g.distNow=33;
      for(let i=0;i<200&&![...g.people.list.values()].every(a=>a.key)||i<2;i++){g.frame(10+i*.1,.1);await new Promise(r=>setTimeout(r,100))}
      document.querySelectorAll('.g3-tag').forEach(e=>e.remove())}
    g.frame(41,.016);await new Promise(r=>requestAnimationFrame(r))},{base,share});
  const shot=join(tmp,name+'.png');await page.screenshot({path:shot});await page.close();
  execFileSync('python3',['-c','import sys;from PIL import Image;a=sys.argv;Image.open(a[1]).convert("RGB").resize((int(a[3]),int(a[4])),Image.LANCZOS).save(a[2],quality=int(a[5]),**({"method":6} if a[2].endswith("webp") else {"optimize":True,"progressive":True}))',shot,out+name,String(W),String(H),String(quality)]);
  console.log(name)}
}finally{await browser.close();await server.close()}
process.exit();
