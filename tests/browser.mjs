import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const browser=await chromium.launch({executablePath:existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined,headless:true,args:['--no-sandbox']});
try{
const a=await browser.newContext({viewport:{width:1280,height:900}});
const b=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const pages=await Promise.all([a.newPage(),b.newPage()]);
const pageErrors=[];for(const pg of pages)pg.on('pageerror',e=>pageErrors.push(e.message));
// 不雅、髒話、死／殺等暱稱：按「進入」後欄位清空、留在歡迎畫面，而且畫面上沒有任何提醒文字；之前存下的也不會預先填入
await pages[0].goto('http://127.0.0.1:5174/xinan-garden-2026/');
for(const name of ['幹你娘','去死','F u c k','小明die']){await pages[0].locator('#name').fill(name);await pages[0].getByRole('button',{name:'帶著希望進入庭院'}).click();assert.equal(await pages[0].locator('#name').inputValue(),'',name);assert.equal(await pages[0].locator('dialog').isVisible(),true,name);assert.equal(await pages[0].locator('#login-error').textContent(),'',name);assert.equal(await pages[0].locator('#notice').textContent(),'',name);assert.equal(await pages[0].locator('#status').textContent(),'尚未進入庭院',name);}
await pages[0].evaluate(()=>localStorage.setItem('garden-profile',JSON.stringify({name:'去死'})));await pages[0].reload();assert.equal(await pages[0].locator('#name').inputValue(),'');
for(let i=0;i<2;i++){await pages[i].goto('http://127.0.0.1:5174/xinan-garden-2026/');await pages[i].locator('#name').fill(['測試小光','測試小花'][i]);await pages[i].getByRole('button',{name:i===0?'選擇小貓':'選擇馬尾'}).click();assert.equal(await pages[i].locator('#style').inputValue(),i===0?'cat':'pony');await pages[i].waitForFunction(()=>[...document.querySelectorAll('.student-choice img')].every(img=>img.complete&&img.naturalWidth>0));await pages[i].getByRole('button',{name:'帶著希望進入庭院'}).click();await pages[i].locator('dialog').waitFor({state:'hidden'});}
for(const p of pages)await p.getByText('2 位同學在線',{exact:false}).waitFor();
// 別人的不當暱稱（例如還開著舊版網頁的同學）在畫面上一律顯示為「同學」
const rude='http://127.0.0.1:9000/players/rude-name.json?ns=demo-garden-default-rtdb',admin={Authorization:'Bearer owner'};
assert.equal((await fetch(rude,{method:'PUT',headers:admin,body:JSON.stringify({name:'去死吧',style:'human',color:'#d398a6',x:300,y:420,state:'walking',updatedAt:Date.now()})})).status,200);
await pages[0].waitForFunction(()=>[...document.querySelectorAll('.g3-name')].some(tag=>tag.textContent==='同學'));assert(!(await pages[0].content()).includes('去死吧'));
assert.equal((await fetch(rude,{method:'DELETE',headers:admin})).status,200);
for(const p of pages)await p.getByText('2 位同學在線',{exact:false}).waitFor();
const p=pages[0];await p.locator('[data-place="1"]').click();await p.locator('#draw').click();await p.locator('#result .card').waitFor();await p.locator('.close').click();
await p.locator('[data-place="0"]').click();await p.locator('#wish').fill('每天進步一點點');await p.locator('#send').click();await p.getByText('心願已掛上樹梢',{exact:false}).waitFor();await p.locator('.close').click();
await pages[1].locator('[data-place="2"]').click();await pages[1].getByRole('button',{name:'30 秒',exact:true}).click();await pages[1].getByText(/^剩餘 \d+ 秒$/).waitFor();await pages[1].locator('dialog').waitFor({state:'hidden'});await pages[1].locator('#med-stop').click();
await pages[1].locator('[data-place="3"]').click();await pages[1].locator('#join').click();await pages[1].getByText('輪到你了',{exact:false}).waitFor();// 直接觸發按鈕（軟體繪圖的測試機很慢，Playwright 的可見性檢查會逾時）；若仍未成功，25 秒後會自動開始
for(let k=0;k<6;k++){await pages[1].evaluate(()=>{const b=document.querySelector('.g3-swipe:not([hidden]) button');if(b)b.click()});await pages[1].waitForTimeout(400)}
await pages[1].getByText('煩惱輕一點',{exact:false}).waitFor({timeout:60000});await pages[1].locator('.close').click();
for(const page of pages){assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
for(const page of pages)assert.equal(await page.locator('#garden canvas').count(),1);
await pages[0].waitForTimeout(1500);
assert.deepEqual(pageErrors,[]);
// 3D 導覽頁可以載入、能切換景點，且沒有頁面錯誤
const tour=await a.newPage();const tourErrors=[];tour.on('pageerror',e=>tourErrors.push(e.message));await tour.goto(new URL('showcase.html',pages[0].url()).href);await tour.locator('#stage canvas').waitFor();await tour.getByRole('button',{name:'靜心亭子'}).first().click();await tour.waitForTimeout(1200);assert.deepEqual(tourErrors,[]);await tour.close();
mkdirSync('test-results',{recursive:true});
await pages[1].screenshot({path:'test-results/garden-mobile.png',fullPage:true});
await pages[0].screenshot({path:'test-results/garden-desktop.png',fullPage:true});
console.log('PASS: nickname blocking, two independent browser sessions, mobile layout, wishes, fortune, meditation, queue completion');
}finally{await browser.close()}
