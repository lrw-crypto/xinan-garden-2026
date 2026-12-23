// 首頁：歡迎畫面先出來，3D 庭院與連線在背後載入，按下「進入」時通常已經準備好。
import {$,modal,show} from './ui';
import {figures,studentChoices,studentPreview} from './student-appearance';
import {nameAllowed} from './nickname.js';

const COLORS:[string,string][]=[['#d398a6','櫻花粉'],['#80a891','薄荷綠'],['#b4a1cb','薰衣草紫'],['#c9a560','奶油黃']];
let saved:{name?:string;color?:string;style?:string}={};
try{saved=JSON.parse(localStorage.getItem('garden-profile')||'{}')||{}}catch{}
const style=studentChoices.some(c=>c[0]===saved.style)?saved.style!:saved.style==='bear'?'long+g':'short+g';
const color=COLORS.some(c=>c[0]===saved.color)?saved.color!:COLORS[0][0];

show(`<form id="login" tabindex="-1" autofocus><div class="top"><div class="eyebrow">WELCOME HOME</div><h2>歡迎來到輔導寺</h2><p>穿上藍白運動服，一起走進小院。</p></div>
<label class="field">暱稱（1–12 字）<input id="name" maxlength="12" required autocomplete="nickname" enterkeyhint="go"></label>
<fieldset class="halo"><legend>個人光圈顏色</legend>${COLORS.map(([value,label])=>`<label title="${label}"><input type="radio" name="halo" value="${value}" aria-label="${label}"${value===color?' checked':''}><span style="--halo:${value}"></span></label>`).join('')}</fieldset>
<div class="student-options" role="radiogroup" aria-label="選擇造型">${studentChoices.map(([code,key,label])=>`<label class="student-choice"><input type="radio" name="look" value="${code}" aria-label="選擇${label}"${code===style?' checked':''}><span class="tile">${studentPreview(key,'')}${label}</span></label>`).join('')}</div>
<div class="preview" aria-hidden="true"><i></i><img alt="" loading="lazy" width="134" height="264"></div>
<div class="enter"><button id="enter">帶著希望進入庭院 →</button><p id="login-error" role="alert"></p><p class="muted">匿名登入，暱稱與外觀會保留在這個瀏覽器。</p></div></form>`,false);
modal.classList.add('welcome');
const form=$<HTMLFormElement>('#login'),field=$<HTMLInputElement>('#name'),button=$<HTMLButtonElement>('#enter'),error=$('#login-error');
field.value=nameAllowed(saved.name)?saved.name!:'';
if(matchMedia('(pointer: fine)').matches)field.focus();

// 寬螢幕左下角的大預覽：站在自己的光圈上（用的就是庭院裡的那張圖，順便先載好）
const preview=$('.preview'),portrait=preview.querySelector('img')!;
function look(){
  const data=new FormData(form),key=studentChoices.find(c=>c[0]===data.get('look'))![1],src=import.meta.env.BASE_URL+'art/figures/'+key+'-front.webp';
  if(portrait.getAttribute('src')!==src)portrait.src=src;
  preview.style.setProperty('--halo',String(data.get('halo')));
}
form.addEventListener('change',look);look();

// 歡迎畫面沒有完成之前不能關掉
let entered=false;
modal.addEventListener('cancel',e=>{if(!entered)e.preventDefault()});
modal.addEventListener('close',()=>{if(!entered)modal.showModal()});

// 先讓歡迎畫面的圖片載完（最多等 1.5 秒），再開始載入比較大的 3D 與連線程式
const pictures=Promise.all(Array.from(modal.querySelectorAll<HTMLImageElement>('.student-choice img'),img=>img.decode().catch(()=>{})));
const ready=Promise.race([pictures,new Promise(done=>setTimeout(done,1500))]);
const garden=ready.then(()=>import('./garden3d.js')).then(({Garden3D})=>new Garden3D($('#garden'),{assetBase:import.meta.env.BASE_URL,figures,quiet:()=>modal.open}));
const activities=ready.then(()=>import('./activities'));
let broken=false;for(const part of [garden,activities])part.catch(e=>{broken=true;console.error(e)});

form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(broken&&button.dataset.reload){location.reload();return}
  const data=new FormData(form),name=field.value.trim(),profile={name,style:String(data.get('look')),color:String(data.get('halo'))};
  error.textContent='';
  // 不合適的暱稱直接擋下：清空欄位、留在歡迎畫面，不顯示任何提醒文字
  if(!nameAllowed(name)){field.value='';field.focus();return}
  const label=button.textContent;button.disabled=true;button.textContent='正在走進庭院……';
  try{localStorage.setItem('garden-profile',JSON.stringify(profile))}catch{}
  try{
    const [scene,{enter}]=await Promise.all([garden,activities]);
    await enter(scene,profile);entered=true;modal.close();
    if(import.meta.env.DEV)Object.assign(window,{garden:scene}); // 只有開發與測試時才有，正式網站沒有
  }catch(err){
    console.error(err);button.disabled=false;
    if(broken){button.dataset.reload='1';button.textContent='重新整理，再試一次';error.textContent='網路不太穩，庭院沒有載入完成。'}
    else{button.textContent=label;error.textContent='連線沒有成功，請確認網路後再按一次。'}
  }
});

// 尚未進入前，右側按鈕只會看到歡迎畫面；QR Code 可以放大給同學掃描
$('.qr').addEventListener('click',()=>show('<h2>掃描進入輔導寺</h2><img class="qr-large" src="'+import.meta.env.BASE_URL+'art/qr.svg" alt="掃描進入輔導寺的 QR Code" width="600" height="600">'));
