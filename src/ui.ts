// 全站共用的介面小工具：一個對話視窗（歡迎畫面與五項互動輪流使用）和庭院下方的短訊息。
export const $=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!;
export const modal=$<HTMLDialogElement>('#modal');

/** 換上內容並開啟視窗。closable 為 false 時沒有關閉按鈕（歡迎畫面）。 */
export function show(html:string,closable=true){
  modal.className='';
  modal.innerHTML=(closable?'<button type="button" class="close" aria-label="關閉">×</button>':'')+html;
  modal.querySelector('.close')?.addEventListener('click',()=>modal.close());
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}

let timer:ReturnType<typeof setTimeout>|undefined;
/** 在庭院下緣顯示一句話，過幾秒自動淡出。 */
export function notice(text:string,ms=8000){
  const el=$('#notice');
  if(el.textContent!==text)el.textContent=text;
  el.classList.toggle('on',text!=='');
  clearTimeout(timer);
  timer=setTimeout(()=>el.classList.remove('on'),ms);
}
