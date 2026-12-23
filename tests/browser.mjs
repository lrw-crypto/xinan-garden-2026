// 真正的瀏覽器測試：桌面與手機兩個互相獨立的同學，連到本機的 Firebase 模擬器，把每一項互動走過一遍。
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const HOME='http://127.0.0.1:5174/xinan-garden-2026/',DB='http://127.0.0.1:9000/',NS='.json?ns=demo-garden-default-rtdb',ADMIN={Authorization:'Bearer owner'};
const db=async(path,options={})=>{const r=await fetch(DB+path+NS,{headers:ADMIN,...options});assert.equal(r.status,200,path);return r.json()};
const step=name=>console.log('· '+name);
const browser=await chromium.launch({executablePath:['/usr/bin/chromium','/usr/bin/google-chrome'].find(existsSync),headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
try{
const desktop=await browser.newContext({viewport:{width:1366,height:768}}),phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const [a,b]=await Promise.all([desktop.newPage(),phone.newPage()]),problems=[];
const watch=page=>{page.on('pageerror',e=>problems.push('頁面錯誤：'+e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(HOME))problems.push(r.status()+' '+r.url())})};
watch(a);watch(b);
const enterButton=page=>page.getByRole('button',{name:'帶著希望進入庭院'});

step('歡迎畫面不必等 3D 程式，按鈕不用捲動就看得到');
await a.route('**/src/garden3d.js*',async route=>{await new Promise(r=>setTimeout(r,2500));await route.continue()});
await a.goto(HOME);await a.locator('#name').waitFor();
assert.equal(await a.locator('#garden canvas').count(),0,'the login screen must not wait for the garden');
for(const page of [a,b]){if(page===b)await b.goto(HOME);const box=await enterButton(page).boundingBox(),{height}=page.viewportSize();assert(box.y>0&&box.y+box.height<=height,'login button is outside the screen')}

step('不合適的暱稱直接擋下，沒有任何提醒文字');
for(const name of ['幹你娘','去死','F u c k','小明die']){
  await a.locator('#name').fill(name);await enterButton(a).click();
  assert.equal(await a.locator('#name').inputValue(),'',name);assert.equal(await a.locator('dialog').isVisible(),true,name);
  for(const [at,text] of [['#login-error',''],['#notice',''],['#status','尚未進入庭院']])assert.equal(await a.locator(at).textContent(),text,name)}
await a.evaluate(()=>localStorage.setItem('garden-profile',JSON.stringify({name:'去死'})));await a.reload();assert.equal(await a.locator('#name').inputValue(),'');

step('兩位同學選造型、登入，看得到彼此');
for(const [page,name,look] of [[a,'測試小光','選擇小貓'],[b,'測試小花','選擇馬尾']]){
  await page.goto(HOME);await page.locator('#name').fill(name);await page.getByRole('radio',{name:look}).check({force:true});
  await page.waitForFunction(()=>[...document.querySelectorAll('.student-choice img')].every(img=>img.complete&&img.naturalWidth>0));
  await enterButton(page).click();await page.locator('dialog').waitFor({state:'hidden',timeout:60000})}
for(const page of [a,b]){await page.getByText('2 位同學在線',{exact:false}).waitFor();await page.waitForFunction(()=>window.garden?.set&&!document.querySelector('.g3-loading'),undefined,{timeout:60000})}
const [uidA,uidB]=await Promise.all([a,b].map(page=>page.evaluate(()=>window.garden.uid)));assert.notEqual(uidA,uidB);
assert.equal((await db('players/'+uidA)).style,'cat');assert.equal((await db('players/'+uidB)).style,'pony');
await a.waitForFunction(()=>document.querySelectorAll('.g3-name').length===2);

step('別人的不當暱稱一律顯示為「同學」');
await db('players/rude-name',{method:'PUT',body:JSON.stringify({name:'去死吧',style:'human',color:'#d398a6',x:300,y:420,state:'walking',updatedAt:Date.now()})});
await a.waitForFunction(()=>[...document.querySelectorAll('.g3-name')].some(tag=>tag.textContent==='同學'));assert(!(await a.content()).includes('去死吧'));
await db('players/rude-name',{method:'DELETE'});for(const page of [a,b])await page.getByText('2 位同學在線',{exact:false}).waitFor();

step('點一次地面只送出一次目的地，另一邊會自己走過去並停在同一點');
const spot=(page,id)=>page.evaluate(id=>{const g=window.garden,w=id===g.uid?g.me:g.people.get(id).walker;return{x:w.x,z:w.z,walking:w.walking}},id);
const start=await spot(b,uidA);
await a.evaluate(()=>{const g=window.garden,send=g.moved;window.sent=[];g.moved=(x,y)=>{window.sent.push([x,y]);send(x,y)};g.walkTo(-8,12)});
await b.waitForFunction(id=>window.garden.people.get(id).walker.walking,uidA);
const seen=[];for(let i=0;i<120;i++){const p=await spot(b,uidA);seen.push(p);if(!p.walking)break;await b.waitForTimeout(150)}
const end=seen.at(-1),jump=Math.max(...seen.map((p,i)=>i?Math.hypot(p.x-seen[i-1].x,p.z-seen[i-1].z):0)),whole=Math.hypot(end.x-start.x,end.z-start.z);
assert(!end.walking&&whole>4,'the other student did not arrive');assert(jump<whole*.6,'the other student jumped instead of walking');
await a.waitForFunction(()=>!window.garden.me.walking,undefined,{timeout:30000});const own=await spot(a,uidA);
assert(Math.hypot(own.x-end.x,own.z-end.z)<.2,'both screens must agree on the place');
assert.equal(await a.evaluate(()=>window.sent.length),1);

step('一格畫面的繪製次數維持在很低的水準');
for(const page of [a,b]){const calls=await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>setTimeout(()=>done(window.garden.renderer.info.render.calls),0))));assert(calls>10&&calls<80,'draw calls: '+calls)}

step('求籤、祈福');
await a.locator('[data-place="1"]').click();await a.locator('#draw').click();await a.locator('#result .card').waitFor();await a.locator('.close').click();
await a.locator('[data-place="0"]').click();await a.locator('#wish').fill('每天進步一點點');await a.getByRole('radio',{name:'公開'}).check({force:true});await a.locator('#send').click();await a.getByText('心願已掛上樹梢',{exact:false}).waitFor();await a.getByText('✿ 每天進步一點點').first().waitFor();
assert.equal(Object.values(await db('publicWishes')).at(-1).text,'每天進步一點點');await a.locator('#wish').fill('我想死');await a.locator('#send').click();await a.getByText('請找輔導老師聊聊，好嗎？').waitFor();await a.locator('.close').click();

step('打氣：兩個字顯示在自己頭上');
await a.evaluate(id=>window.garden.cheer(id,'💪 加油'),uidB);await b.waitForFunction(()=>[...document.querySelectorAll('.g3-word')].some(e=>e.textContent==='加油'));

step('靜心：選好時間後自動回到庭院打坐，結束後走出亭子');
await b.locator('[data-place="2"]').click();await b.getByRole('button',{name:'30 秒',exact:true}).click();await b.getByText(/^剩餘 \d+ 秒$/).waitFor();await b.locator('dialog').waitFor({state:'hidden'});
assert.equal((await db('players/'+uidB)).state,'meditating');await b.locator('#med-stop').click();await b.waitForFunction(()=>window.garden.players[window.garden.uid].state==='walking');

step('兩個人選到同一個蒲團時，其中一位會換位子');
await b.locator('[data-place="2"]').click();await b.locator('[data-time="60"]').waitFor();const seat=await db('players/'+uidB);
await db('players/0first',{method:'PUT',body:JSON.stringify({name:'先來的',style:'cat',color:'#80a891',x:seat.x,y:seat.y,state:'meditating',updatedAt:Date.now()})});
await b.waitForFunction(([x,y])=>{const me=window.garden.players[window.garden.uid];return me.state==='meditating'&&(me.x!==x||me.y!==y)},[seat.x,seat.y]);
await db('players/0first',{method:'DELETE'});await b.locator('.close').click();

step('排隊補運：輪到時滑兩下，聖光灑下後得到祝福卡');
await b.locator('[data-place="3"]').click();await b.locator('#join').click();await b.getByText('輪到你了',{exact:false}).waitFor();
// 直接觸發按鈕（軟體繪圖的測試機很慢，Playwright 的可見性檢查會逾時）；若仍未成功，25 秒後會自動開始
for(let k=0;k<6;k++){await b.evaluate(()=>document.querySelector('.g3-swipe:not([hidden]) button')?.click());await b.waitForTimeout(400)}
await b.getByText('煩惱輕一點',{exact:false}).waitFor({timeout:60000});await b.locator('.close').click();
assert.equal(await db('queue'),null,'the queue must be empty again');

step('數學上神：寫完黑板後回話');
await a.locator('[data-place="4"]').click();await a.locator('#ask').fill('模擬考又考差了，覺得好累');await a.locator('#ask-send').click();await a.locator('.card[class*=sage-]').waitFor({timeout:60000});await a.locator('.close').click();

step('版面：不會左右捲動，QR Code 在桌面的第一個畫面裡');
for(const page of [a,b])assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
const qr=await a.locator('.places .qr img').boundingBox();assert(qr.y+qr.height<768&&qr.width>100);
mkdirSync('test-results',{recursive:true});
await b.screenshot({path:'test-results/garden-mobile.png'});await a.screenshot({path:'test-results/garden-desktop.png'});

step('同一個瀏覽器開兩個分頁，關掉一個，另一個不會跟著消失');
const twin=await desktop.newPage();watch(twin);await twin.goto(HOME);await twin.locator('#name').fill('測試小光');await enterButton(twin).click();await twin.locator('dialog').waitFor({state:'hidden',timeout:60000});
assert.equal(await twin.evaluate(()=>window.garden.uid),uidA);await twin.close();
await b.waitForTimeout(1500);assert.equal((await db('players/'+uidA))?.name,'測試小光');await b.getByText('2 位同學在線',{exact:false}).waitFor();

step('離開後，另一邊會少一位同學');
await b.close();await a.getByText('1 位同學在線',{exact:false}).waitFor();

step('3D 導覽頁');
const tour=await desktop.newPage();watch(tour);await tour.goto(HOME+'showcase.html');await tour.waitForFunction(()=>!document.querySelector('.g3-loading'),undefined,{timeout:60000});
await tour.locator('[data-view="2"]').click();await tour.getByText('走進亭子坐上蒲團').waitFor();await tour.waitForTimeout(1200);await tour.screenshot({path:'test-results/showcase.png'});
assert.deepEqual(problems,[]);
console.log('PASS');
}finally{await browser.close()}
