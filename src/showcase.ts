// 3D 導覽頁：同一座庭院，沒有人物與登入，鏡頭自動環繞，可拖曳、縮放、點選景點
import {Garden3D} from './garden3d.js';
import figures from './figures.json';

const stage=document.querySelector<HTMLElement>('#stage')!,note=document.querySelector<HTMLElement>('.sc-note')!,help=note.textContent;
const notes=['把願望寫下來，掛上滿開的櫻花樹。','六十支只說好話的籤，每支附一件今天做得到的小事。','走進亭子坐上蒲團，跟著呼吸慢下來。','站到花苞下，滑兩下，讓聖光把勇氣補滿。','說出卡住你的事，上神轉身替你算算陰影面積。'];
const garden=new Garden3D(stage,{assetBase:import.meta.env.BASE_URL,figures,showcase:true});
function go(i:number){
  garden.tour(i);note.textContent=notes[i]??help;
  document.querySelectorAll<HTMLElement>('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.view)===i)));
}
document.querySelector('.sc-nav')!.addEventListener('click',e=>{const b=(e.target as Element).closest<HTMLElement>('[data-view]');if(b)go(Number(b.dataset.view))});
stage.addEventListener('click',e=>{const b=(e.target as Element).closest<HTMLElement>('[data-spot]');if(b)go(Number(b.dataset.spot))});
if(!garden.ok)note.textContent='這個瀏覽器無法顯示 3D 畫面，請改用較新的瀏覽器，或直接走進輔導寺。';
