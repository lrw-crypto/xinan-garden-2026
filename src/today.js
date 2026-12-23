// 公開心願只保留當天。這裡計算台灣時間的凌晨 0 點，以及它對應到資料庫的哪個鍵值。
const CHARS='-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
/** 台灣時間今天凌晨 0 點（毫秒）。 */
export const taipeiMidnight=(now=Date.now())=>now-((now+28800000)%86400000);
/** Firebase 的 push() 鍵值開頭是時間，依鍵值排序就是依時間排序；查詢時可以只拿某個時間之前或之後的資料。 */
export function keyAt(ms){let key='';for(let i=0;i<8;i++){key=CHARS[ms%64]+key;ms=Math.floor(ms/64)}return key}
