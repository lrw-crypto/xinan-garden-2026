// 連線：匿名登入、自己的資料、其他同學、補運隊伍與心願。所有 Firebase 讀寫都在這裡。
// 走路只寫入「要走到哪裡」：每個人的畫面都用同一套走法（ground.js）自己走過去，
// 所以點一次地面只寫入一次，其他同學的腳步也不會一頓一頓。
import {signInAnonymously} from 'firebase/auth';
import {endAt,get,goOffline,goOnline,limitToLast,onChildAdded,onChildChanged,onChildRemoved,onDisconnect,onValue,orderByKey,push,query,ref,remove,runTransaction,serverTimestamp,set,startAt,update,type DataSnapshot} from 'firebase/database';
import {auth,database} from './firebase';
import {nameAllowed} from './nickname.js';
import {keyAt,taipeiMidnight} from './today.js';
import type {Garden3D,Player} from './garden3d.js';

const MOVE_GAP=250;       // 走路時連續改變目的地，最快每 250 毫秒寫入一次，只送最後的目的地
const AWAY=300000;        // 分頁放在背景超過 5 分鐘就先離線：免費方案同時只能 100 人連線，也省下載量
const CLOCK_SLIP=600000;  // 鍵值的時間來自同學的裝置，可能差幾分鐘；查詢時多抓一點，再用伺服器時間判斷

// 其他同學的暱稱在顯示前再檢查一次（舊分頁或改過的程式可能繞過登入檢查），不合適的一律顯示為「同學」
const names=new Map<string,string>();
const publicName=(name:string)=>{let shown=names.get(name);if(!shown)names.set(name,shown=nameAllowed(name)?name:'同學');return shown};

export type Queue=Record<string,{joinedAt:number}>;
export type Wish={text:string;createdAt:number};
type Events={status:(text:string)=>void;error:(e:unknown)=>void;notice:(text:string)=>void;others:()=>void;queue:(queue:Queue)=>void};

export class Online{
  uid='';me!:Player;connected=false;
  private code='';            // 寫進資料庫的造型代碼；規則還是舊版時改用最早的兩種
  private registered=false;private leaving=false;
  private pending?:Partial<Player>;private timer?:ReturnType<typeof setTimeout>;private sentAt=0;
  constructor(private scene:Garden3D,private on:Events){}

  /** 匿名登入並開始同步。登入失敗會丟出錯誤，可以再呼叫一次。 */
  async join(name:string,style:string,color:string,at:{x:number;y:number}){
    // 登入的同時就開始連線；等到連上（最多 6 秒）才算進場，一進去每個按鈕都能用
    const link=new Promise<void>(done=>{const stop=onValue(ref(database,'.info/connected'),s=>{if(s.val()===true){done();setTimeout(()=>stop())}});setTimeout(done,6000)});
    const {user}=await signInAnonymously(auth);
    this.uid=user.uid;this.code=style;
    this.me={name,style,color,x:at.x,y:at.y,state:'walking',updatedAt:Date.now()};
    this.scene.players={[this.uid]:this.me};
    const failed=this.on.error,players=ref(database,'players');let before=false;
    onValue(ref(database,'.info/connected'),s=>{
      this.connected=s.val()===true;
      if(this.connected){before=true;this.register().catch(failed);this.count()}
      else{this.registered=false;this.on.status(before?'連線中斷・正在重新連線':'正在連線…')}
    });
    // 自己的資料以這個分頁為準，不聽資料庫的；其他人只處理有變動的那一位
    const take=(s:DataSnapshot)=>{if(s.key===this.uid)return;const p=s.val() as Player;p.name=publicName(p.name);this.scene.players[s.key!]=p;this.count();this.on.others()};
    onChildAdded(players,take,failed);
    onChildChanged(players,take,failed);
    onChildRemoved(players,s=>{
      // 同一個瀏覽器開了兩個分頁、關掉其中一個時，自己的資料會被一起清掉，補寫回去
      if(s.key===this.uid){if(this.registered&&!this.leaving)this.register().catch(failed);return}
      delete this.scene.players[s.key!];this.count();this.on.others()},failed);
    onValue(ref(database,'queue'),s=>this.on.queue(s.val()||{}),failed);
    window.addEventListener('pagehide',()=>{this.leaving=true;void remove(this.at('players')).catch(()=>{});void remove(this.at('queue')).catch(()=>{})});
    window.addEventListener('pageshow',e=>{if(e.persisted){this.leaving=false;if(this.connected)this.register().catch(failed)}});
    let away:ReturnType<typeof setTimeout>|undefined;
    document.addEventListener('visibilitychange',()=>{clearTimeout(away);if(document.hidden)away=setTimeout(()=>goOffline(database),AWAY);else goOnline(database)});
    await link;
    void this.sweep().catch(()=>{});this.sweepAtMidnight();
  }
  private at(list:'players'|'queue'){return ref(database,list+'/'+this.uid)}
  private count(){if(this.connected)this.on.status('● '+Object.keys(this.scene.players).length+' 位同學在線')}

  private async register(){
    const mine=this.at('players'),row=()=>({...this.me,style:this.code,updatedAt:Date.now()});
    this.registered=false;this.pending=undefined;
    void onDisconnect(mine).remove().catch(()=>{});void onDisconnect(this.at('queue')).remove().catch(()=>{});
    try{await set(mine,row())}
    catch(e){
      if(this.code==='human'||this.code==='bear')throw e;
      this.code=/^(long|pony)/.test(this.me.style)?'bear':'human';await set(mine,row());
      this.on.notice('這個造型需要先更新資料庫規則；在那之前，其他同學會看到你是短髮或長髮同學。');
    }
    this.registered=true;
  }
  /** 更新自己的資料並寫入。soon 用在走路：短時間內連續改變時，只送出最後一次。 */
  put(change:Partial<Player>,soon=false){
    Object.assign(this.me,change);this.pending={...this.pending,...change};
    const wait=soon?this.sentAt+MOVE_GAP-Date.now():0;
    if(wait<=0)this.flush();else this.timer??=setTimeout(()=>this.flush(),wait);
  }
  private flush(){
    clearTimeout(this.timer);this.timer=undefined;const change=this.pending;this.pending=undefined;
    if(!change||!this.connected)return; // 斷線時不用記：重新連上會整筆重寫
    this.sentAt=Date.now();update(this.at('players'),change).catch(this.on.error);
  }

  joinQueue(){return runTransaction(this.at('queue'),current=>current||{joinedAt:serverTimestamp()})}
  leaveQueue(){return remove(this.at('queue'))}

  addWish(text:string,open:boolean){return set(push(ref(database,open?'publicWishes':'privateWishes/'+this.uid)),{uid:this.uid,text,createdAt:serverTimestamp()})}
  /** 今天的公開心願與自己的私密心願，新的在前。 */
  async wishes():Promise<Wish[]>{
    const midnight=taipeiMidnight(),out:Wish[]=[];
    const [open,own]=await Promise.all([
      get(query(ref(database,'publicWishes'),orderByKey(),startAt(keyAt(midnight-CLOCK_SLIP)),limitToLast(40))),
      get(query(ref(database,'privateWishes/'+this.uid),limitToLast(15)))]);
    open.forEach(w=>{const v=w.val();if(typeof v?.text==='string'&&v.createdAt>=midnight)out.push(v)});
    own.forEach(w=>{const v=w.val();if(typeof v?.text==='string')out.push(v)});
    return out.sort((a,b)=>b.createdAt-a.createdAt);
  }
  // 公開心願只保留到當天：台灣時間凌晨 0 點以前寫的一律不顯示，並從資料庫刪除。
  // 沒有後端排程，所以由午夜後第一個開著或打開網站的人代為清除；規則只允許刪除「今天 0 點以前」的公開心願。
  // 只查舊的那一段（以及鍵值不正常的），不必把今天的全部下載下來。
  private async sweep(){
    const all=ref(database,'publicWishes'),midnight=taipeiMidnight();
    const parts=await Promise.all([get(query(all,orderByKey(),endAt(keyAt(midnight+CLOCK_SLIP)))),get(query(all,orderByKey(),startAt(keyAt(Date.now()+86400000))))]);
    for(const part of parts)part.forEach(w=>{const t=w.child('createdAt').val();if(!(t>=midnight))void remove(w.ref).catch(()=>{})});
  }
  private sweepAtMidnight(){
    setTimeout(()=>{if(this.connected)void this.sweep().catch(()=>{});this.sweepAtMidnight()},taipeiMidnight()+86400000-Date.now()+5000+Math.random()*10000);
  }
}
