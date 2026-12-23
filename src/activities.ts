// 進入庭院之後的事：五項互動（祈福、求籤、靜心、補運、數學上神）、排隊與打氣。
// 連線在 online.ts，庭院畫面在 garden3d.js；這裡只把兩邊接起來。
import {$,modal,notice,show} from './ui';
import {Online,type Queue} from './online';
import {places,spawnPoint} from './ground.js';
import {fortunes} from './fortunes';
import {checkWish} from './moderation.js';
import {sageReply} from './sage.js';
import type {Garden3D} from './garden3d.js';

let scene:Garden3D,net:Online;
const pick=<T>(list:T[])=>list[crypto.getRandomValues(new Uint32Array(1))[0]%list.length];
function failed(e:unknown){
  console.error(e);
  notice(/permission/i.test(String(e))?'資料庫的安全規則還沒更新，這個動作暫時不能用；請老師依 README 發布規則。':'剛剛沒有成功，請再試一次。',12000);
}
const run=(job:()=>Promise<unknown>)=>void job().catch(failed);

/** 登入並走進庭院。登入失敗會丟出錯誤，讓歡迎畫面顯示。 */
export async function enter(garden:Garden3D,{name,style,color}:{name:string;style:string;color:string}){
  scene=garden;
  net=new Online(scene,{status:text=>{$('#status').textContent=text},error:failed,notice,others:settleSeat,queue:processQueue});
  const at=spawnPoint();
  await net.join(name,style,color,at);
  $('#garden').append(medPanel);
  scene.enter(net.uid,at.x,at.y,style);
  scene.moved=(x,y)=>{if(!medPanel.hidden)stopMeditation();net.put(net.me.state==='walking'?{x,y}:{x,y,state:'walking'},true)};
  scene.interact=openPlace;
  scene.cheer=cheer;
  // 靜心時關閉視窗仍維持打坐，直到自己走開；祈福則結束合十
  modal.addEventListener('close',()=>{if(net.me.state==='praying')state('walking')});
  document.querySelectorAll<HTMLElement>('[data-place]').forEach(b=>b.addEventListener('click',()=>{scene.stop();openPlace(Number(b.dataset.place))}));
}
function state(value:string){if(net.me.state!==value)net.put({state:value})}
/** 走到指定位置（坐上蒲團、排隊），並換成新的狀態。 */
function place(at:{x:number;y:number},value:string){scene.goTo(at.x,at.y);net.put({x:at.x,y:at.y,state:value})}

function openPlace(i:number){
  if(!net.connected){notice('正在連線，請再等一下。');return}
  [wish,fortune,meditate,blessing,sage][i]?.();
}

// ── 打氣：點同學送一句話，選完後選單自動關閉，那兩個字顯示在自己頭上 5 秒 ──
let cheerTimer:ReturnType<typeof setTimeout>|undefined;
function cheer(_to:string,words:string){
  if(!net.connected)return;
  net.put({emoji:words});clearTimeout(cheerTimer);cheerTimer=setTimeout(()=>net.put({emoji:null}),5000);
}

// ── 心願祈福樹 ──
function wish(){
  if(net.me.state==='walking')state('praying'); // 靜心或排隊中打開時維持原本的狀態
  show('<h2>🌸 心願祈福樹</h2><p>把希望寫下，也給努力一個方向。</p><div class="branch" id="branch" aria-hidden="true"></div><textarea id="wish" maxlength="120" rows="3" aria-label="心願" placeholder="120 字以內。請寫給自己或大家的祝福；不留姓名、聯絡方式，不告白"></textarea><fieldset class="who" aria-label="誰看得到"><label><input type="radio" name="who" value="private" checked><span><b>私密</b>只有自己看得到</span></label><label><input type="radio" name="who" value="public"><span><b>公開</b>讓小院陪你一起祝福，當天凌晨 0 點清空</span></label></fieldset><p id="wish-msg" role="alert"></p><button type="button" id="send">掛上心願卡</button><div id="wishes"></div>');
  const send=$<HTMLButtonElement>('#send');
  send.onclick=()=>run(async()=>{
    const field=$<HTMLTextAreaElement>('#wish'),text=field.value.trim(),open=$<HTMLInputElement>('.who [value=public]').checked;
    if(!approve(text))return;
    send.disabled=true;
    try{await net.addWish(text,open)}finally{send.disabled=false}
    const branch=$('#branch');
    if(branch){
      if(branch.children.length>=7)branch.firstElementChild!.remove();
      const card=document.createElement('span');card.className='hung';card.textContent=open?'願':'心';card.style.left=8+branch.children.length*13+'%';branch.append(card);
    }
    field.value='';scene.hangWish();notice('心願已掛上樹梢，願你帶著希望前進。');run(list);
  });
  const list=async()=>{
    const wishes=(await net.wishes()).filter(w=>checkWish(w.text).ok).slice(0,15),box=$('#wishes');if(!box)return;
    box.textContent='今天的公開心願與自己的私密心願（公開心願每天凌晨 0 點清空）';
    for(const w of wishes){const el=document.createElement('div');el.className='wish';el.textContent='✿ '+w.text;box.append(el)}
  };
  run(list);
}
/** 檢查留言是否合適；不合適就把原因顯示在視窗裡。 */
function approve(text:string,options?:{vent:boolean}){
  const verdict=checkWish(text,options),msg=$('#wish-msg');
  msg.textContent=verdict.ok?'':verdict.reason;msg.className=!verdict.ok&&verdict.care?'care':'';
  return verdict.ok;
}

// ── 暖心求籤 ──
function fortune(){
  show('<h2>🎋 暖心求籤</h2><div class="tube-wrap"><div id="tube" class="tube" aria-hidden="true"><i></i><i></i><i></i><i></i><b>籤</b></div></div><p>沒有好壞之分，每一支籤都是一份陪伴。</p><button type="button" id="draw">搖一支暖心籤</button><div id="result" aria-live="polite"></div>');
  const draw=$<HTMLButtonElement>('#draw'),tube=$('#tube');
  draw.onclick=()=>{
    draw.disabled=true;tube.classList.remove('drawn');tube.classList.add('shake');
    setTimeout(()=>{
      const result=$('#result');if(!result||!tube.isConnected)return;
      const f=pick(fortunes);tube.classList.remove('shake');tube.classList.add('drawn');draw.disabled=false;
      result.innerHTML=`<div class="card"><b>第 ${f.id} 籤・${f.title}</b><p>${f.poem}</p><p><b>白話解釋</b><br>${f.meaning}。</p><p><b>給你的鼓勵</b><br>${f.encourage}</p><b>今日小行動</b><br>${f.action}。</div>`;
    },900);
  };
}

// ── 靜心：選好時間後視窗自動關閉，回到庭院打坐；倒數與呼吸提示顯示在庭院上方的小面板 ──
const medPanel=document.createElement('div');
medPanel.className='g3-med';medPanel.hidden=true;
medPanel.innerHTML='<div class="breath"><span></span></div><div><b>🌿 靜心中</b><p id="clock"></p></div><button type="button" id="med-stop">結束</button>';
medPanel.querySelector('button')!.addEventListener('click',()=>finishMeditation('已結束靜心，慢慢走出亭子。'));
let breathing:ReturnType<typeof setInterval>|undefined;
function stopMeditation(){clearInterval(breathing);breathing=undefined;medPanel.hidden=true}
// 時間到或按「結束」：起身，自己走出靜心亭，把蒲團讓給下一位
function finishMeditation(message:string){stopMeditation();if(net.me.state==='meditating'){state('walking');scene.walkOut(2)}notice(message)}
function meditate(){
  if(net.me.state==='meditating'&&!medPanel.hidden)return;
  const seat=scene.findSeat();if(!seat){scene.toast('現在蒲團滿位，請排隊稍等。');return}
  stopMeditation();place(seat,'meditating');
  show('<h2>🌿 靜心修行</h2><p>吸氣四秒、吐氣四秒。選好時間後會回到庭院開始打坐，隨時可以按「結束」。</p><div class="actions">'+[30,60,180].map(n=>'<button type="button" data-time="'+n+'">'+(n<60?n+' 秒':n/60+' 分鐘')+'</button>').join('')+'</div>');
  modal.querySelectorAll<HTMLElement>('[data-time]').forEach(b=>b.addEventListener('click',()=>{modal.close();breathe(Number(b.dataset.time))}));
}
function breathe(seconds:number){
  const start=Date.now(),clock=medPanel.querySelector('#clock')!,ring=medPanel.querySelector('.breath')!,word=ring.firstElementChild!;
  // 重新開始動畫，讓圓圈的大小和「吸、吐」對上
  medPanel.hidden=true;void medPanel.offsetWidth;medPanel.hidden=false;
  const tick=()=>{
    const passed=(Date.now()-start)/1000,left=Math.ceil(seconds-passed);
    if(left<=0){finishMeditation('🌿 時間到了。謝謝你，給自己這段安靜的時間。');return}
    clock.textContent='剩餘 '+left+' 秒';word.textContent=passed%8<4?'吸':'吐';
  };
  clearInterval(breathing);breathing=setInterval(tick,250);tick();
}
/** 兩個人同時選到同一個蒲團時，代碼排在後面的人換一個；沒有空位就先走出來。 */
function settleSeat(){
  const me=net.me;if(me.state!=='meditating')return;
  const clash=Object.entries(scene.players).some(([id,p])=>id<net.uid&&p.state==='meditating'&&Math.abs(p.x-me.x)<=8&&Math.abs(p.y-me.y)<=6);
  if(!clash)return;
  const seat=scene.findSeat();if(seat){place(seat,'meditating');return}
  if(modal.open&&modal.querySelector('[data-time]'))modal.close();
  finishMeditation('');scene.toast('現在蒲團滿位，請排隊稍等。');
}

// ── 數學上神：留言不寫入資料庫，只在自己的瀏覽器處理 ──
let sageBusy=false;
function sage(){
  if(sageBusy)return;
  show('<h2>📐 數學上神解惑</h2><p>把卡住你的事說給上神聽（100 字以內）。留言只有你自己看得到，不會被儲存。</p><textarea id="ask" maxlength="100" rows="4" aria-label="想說的話" placeholder="例如：模擬考數學又考差了，覺得怎麼讀都沒用……"></textarea><p id="wish-msg" role="alert"></p><button type="button" id="ask-send">請上神指點</button>');
  $('#ask-send').onclick=()=>{
    const text=$<HTMLTextAreaElement>('#ask').value.trim();if(!approve(text,{vent:true}))return;
    const r=sageReply(text);sageBusy=true;modal.close();scene.toast('上神：「讓本上神幫你計算陰影面積。」');
    setTimeout(()=>void scene.sageWrite(r.board,5000).then(()=>{
      sageBusy=false;
      show('<h2>📐 數學上神</h2><p class="muted">'+r.opener+'</p><div class="card sage-'+{驚恐:'shock',嚴肅:'firm',安慰:'warm'}[r.tone]+'"><b>'+r.tone+'地說：</b><br>「'+r.reply+'」</div><p class="muted">上神的話是依你留言裡的字詞挑選的鼓勵，不是真人或 AI 的回覆。若心裡真的很難受，請找輔導老師聊聊，好嗎？</p>');
    }),1600);
  };
}

// ── 補運：依加入時間排隊，輪到時站上補運台、滑兩下接引聖光 ──
const blessings=['你不必完美，也能勇敢向前。今天試著肯定自己一次。','煩惱掃一掃，心裡就多出放勇氣的位置。慢慢來，你可以的。','星光記得你每一次的努力。累的時候，記得這裡有人陪你。','勇氣不是不害怕，而是帶著害怕也願意再試一次。','今天的你已經很努力了。回去好好吃飯、好好睡覺。','願你讀書時專心，休息時安心，面對考卷時有一顆平靜的心。'];
let queue:Queue={},lastPlace=-1,waitingSwipe=false,swipeTimer:ReturnType<typeof setTimeout>|undefined,lightTimer:ReturnType<typeof setTimeout>|undefined,stageTimer:ReturnType<typeof setInterval>|undefined;
function blessing(){
  show('<h2>✨ 排隊補運</h2><p>掃走一點煩惱，裝滿一點勇氣。</p><p id="queue-info"></p><div id="queue-line" class="queue-line" aria-label="排隊中的同學"></div><div class="actions"><button type="button" id="join">排隊補運</button><button type="button" id="leave" class="soft">離開隊伍</button></div><p class="muted">依加入的時間排隊，輪到你時會請你滑兩下接引聖光。</p>');
  $('#join').onclick=()=>run(()=>net.joinQueue());
  $('#leave').onclick=()=>run(()=>net.leaveQueue());
  processQueue(queue);
}
function processQueue(next:Queue){
  queue=next;
  const ordered=Object.entries(queue).sort((a,b)=>a[1].joinedAt-b[1].joinedAt||a[0].localeCompare(b[0])),pos=ordered.findIndex(([id])=>id===net.uid);
  const info=$('#queue-info'),line=$('#queue-line');
  if(info){$<HTMLButtonElement>('#join').disabled=pos>=0;$<HTMLButtonElement>('#leave').disabled=pos<0}
  if(info)info.textContent=pos<0?'目前 '+ordered.length+' 人等候':pos===0?'補運進行中，請看庭院裡的光苗。':'你的順位：'+(pos+1)+' / '+ordered.length;
  if(line)line.replaceChildren(...ordered.slice(0,8).map(([id],n)=>{const el=document.createElement('span');el.className='queue-person'+(id===net.uid?' me':'');el.textContent=n+1+'. '+(scene.players[id]?.name||'同學');return el}));
  const before=lastPlace;lastPlace=pos;
  if(pos>0&&pos!==before)place(places.queue(pos),'queue');      // 沿著步道排成一列，越前面越靠近光苗
  if(pos===0&&!lightTimer&&!waitingSwipe){
    // 輪到自己：關掉排隊視窗，站上補運台，在畫面上滑兩下接引聖光
    waitingSwipe=true;place(places.hutDoor,'queue');if(info)modal.close();
    scene.beginSwipe(2,startLight);
    // 25 秒內沒有滑動就自動開始，避免後面的同學一直等
    swipeTimer=setTimeout(()=>{scene.cancelSwipe();startLight()},25000);
  }
  if(pos!==0){
    if(waitingSwipe){waitingSwipe=false;clearTimeout(swipeTimer);scene.cancelSwipe()}
    if(lightTimer){clearTimeout(lightTimer);clearInterval(stageTimer);lightTimer=undefined}
  }
  if(pos<0&&before>=0&&(net.me.state==='queue'||net.me.state==='blessing'))state('walking');
}
function startLight(){
  if(!waitingSwipe)return;waitingSwipe=false;clearTimeout(swipeTimer);state('blessing');
  const start=Date.now(),stage=()=>{const t=Date.now()-start;notice(t<2400?'🧹 聖光灑下，正在掃走煩惱……':t<4800?'💪 正在補充勇氣……':'✨ 星光環繞中……')};
  stage();stageTimer=setInterval(stage,400);
  lightTimer=setTimeout(()=>{
    lightTimer=undefined;clearInterval(stageTimer);
    run(async()=>{
      await net.leaveQueue();state('walking');
      const card=pick(blessings);notice('✨ 祝福卡：'+card,12000);
      if(!modal.open)show('<h2>✨ 補運完成</h2><div class="card bless">💫 煩惱輕一點，勇氣多一點。'+card+'</div><p class="muted">帶著這份祝福，慢慢走回自己的路上。</p>');
    });
  },7000);
}
