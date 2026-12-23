export type Player={name:string;color:string;style:string;x:number;y:number;state:string;updatedAt:number;emoji?:string|null};
type Point={x:number;y:number};
type Part={w:number;h:number;legs?:Record<string,number>};
type Options={
  assetBase:string;
  /** 人物圖的尺寸與腿的切分位置（src/figures.json）。 */
  figures:{ref:number;styles:Record<string,Record<string,Part>>};
  /** 展示模式：沒有人物，鏡頭自動環繞。 */
  showcase?:boolean;
  /** 回傳 true 時背景放慢更新（例如視窗開著的時候），省電。 */
  quiet?:()=>boolean;
};
/** 3D 庭院。座標一律是資料庫座標（x 55–945、y 150–535），x、y 是人物的目的地，走過去的過程由畫面自己算。 */
export class Garden3D{
  constructor(host:HTMLElement,options:Options);
  /** false 表示瀏覽器無法建立 WebGL，庭院不顯示，但其餘介面仍可使用。 */
  ok:boolean;
  /** 庭院建好、可以開始畫的時候完成。 */
  ready:Promise<void>;
  /** 所有在線的人，含自己；直接增刪或替換即可，下一幀就會反映。 */
  players:Record<string,Player>;
  uid:string;
  /** 自己決定走到 (x, y)：點地面、按方向鍵或停下來時呼叫。 */
  moved:(x:number,y:number)=>void;
  /** 走到第 index 個景點，或按了「進入」。 */
  interact:(index:number)=>void;
  /** 點了某位同學並選了一句打氣的話。 */
  cheer:(toUid:string,emoji:string)=>void;
  /** 自己進場，站在 (x, y)。 */
  enter(uid:string,x:number,y:number,style:string):void;
  /** 走到 (x, y)，不會觸發互動也不會呼叫 moved；用在坐上蒲團、排隊。 */
  goTo(x:number,y:number):void;
  /** 走到第 index 個景點並開啟互動。 */
  goSpot(index:number):void;
  /** 停在原地。 */
  stop():void;
  /** 從第 index 個景點走到它前方的空地。 */
  walkOut(index:number):void;
  /** 找一個空的蒲團；坐滿時回傳 null。 */
  findSeat():Point|null;
  /** 在庭院上方跳出一則短訊息。 */
  toast(text:string):void;
  /** 顯示「滑動接引聖光」提示；滑滿 needed 下（或按按鈕）後呼叫 done。 */
  beginSwipe(needed:number,done:()=>void):void;
  cancelSwipe():void;
  /** 數學上神轉身在黑板上寫 lines，歷時 ms 毫秒後轉回來。 */
  sageWrite(lines:string[],ms:number):Promise<void>;
  /** 繪馬架掛上一塊新的繪馬。 */
  hangWish():void;
  /** 展示模式：把鏡頭帶到第 index 個景點，-1 為全景。 */
  tour(index:number):void;
}
