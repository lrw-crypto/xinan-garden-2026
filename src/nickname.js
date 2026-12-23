// 暱稱把關：按下「進入」時檢查一次，顯示其他同學的暱稱前再檢查一次。
// 不雅字眼、髒話、死／殺與太負面的字都不能用；中文、簡體、注音、拼音、英文，
// 以及夾空格、夾符號、用數字代替字母等常見寫法都算。
// 這是字詞規則，不是 AI 模型，換個諧音仍可能漏網；要增減時改下面的清單，並在 tests/nickname.test.mjs 補上例子。
// 不能使用 lookbehind（(?<=…)、(?<!…)）：舊款 iPhone、iPad 的 Safari 會讓整個網站打不開。
// 型別宣告在 nickname.d.ts；本檔是純 JavaScript，測試可以直接載入。
const list=text=>text.trim().split(/\s+/);

// ── 中文：出現就擋（只寫正體，簡體會先轉換） ──
const CHINESE=list(`
 幹 淦 肏 屌 屄 尻 洨 膣 婊 姦 淫 嫖 娼 妓 賤 屎 尿 糞 肛 艹
 靠北 靠杯 靠盃 靠悲 靠腰 靠么 靠邀 靠夭 靠妖 靠恁 靠ㄅ 哭北 哭夭 哭妖 哭腰 哭爸 哭杯 銬北
 我操 操你 操妳 操他 操她 臥槽 握草 窩草 草枝擺 趕羚羊 夭壽 仆街 撲街 冚家
 你娘 妳娘 您娘 恁娘 拎娘 恁爸 恁北 拎北 恁祖媽 拎祖媽 林祖媽 恁老師 拎老師 恁老母 你老母 妳老母 恁老爸 你媽 妳媽 他媽 她媽 媽的 媽ㄉ 去你的 去妳的 去他的
 機掰 雞掰 吉掰 激掰 機拜 雞拜 機歪 雞歪 機巴 雞巴 機八 雞八 懶叫 懶較 懶覺 懶趴 懶八 懶鳥 卵葩 菜逼 呷賽 破麻 騷貨 騷逼 發騷 蕩婦
 法克 發克 碧池 雪特 謝特 ㄍㄢ ㄍㄋㄋ ㄍㄋㄇ ㄘㄋㄇ ㄋㄇㄉ ㄇㄉ ㄎㄅ ㄐㄅ ㄑㄙ ㄙˇ ㄅㄔ ㄋㄟㄋㄟ

 強奸 輪奸 通奸 迷奸 顏射 潮吹 巨根 車震 謎片 偷拍
 色情 情色 好色 色狼 色鬼 色胚 色魔 裸 做愛 性愛 性交 性侵 性騷 性奴 上床 約炮 約砲 打炮 打砲 炮友 砲友 一夜情 援交 包養 啪啪啪
 叫床 口交 自慰 打手槍 打飛機 射精 精液 精子 勃起 高潮 陰莖 陰道 陰毛 陰蒂 陰部 睪丸 龜頭 包皮 老二 雞雞 肉棒 肉穴 小穴 肉便器
 胸部 奶子 奶頭 乳頭 乳房 巨乳 爆乳 胸罩 奶罩 內褲 保險套 安全套 避孕套 情趣用品 黃片 成人片 強暴 處女 處男 脫衣舞 脫光 露點 痴漢 癡漢 痴女 癡女
 屁股 屁眼 放屁 狗屁 屁啦 屁話 大便 小便 便便 春藥

 白目 白爛 白痴 白癡 智障 低能 弱智 腦殘 神經病 瘋子 瘋婆 瘋狗 笨蛋 蠢 傻逼 煞筆 裝逼 牛逼 臭逼 王八 混蛋 混帳 混賬 畜生 畜牲 禽獸 人渣 渣男 渣女 敗類
 雜種 雜碎 垃圾 勒色 廢物 廢柴 廢渣 廢人 爛 下流 無恥 不要臉 噁心 惡心 變態 醜八怪 醜女 醜男 殘廢 肥豬 母豬 滾開 滾蛋 滾出去 給我滾 滾啦 閉嘴 八婆 狗娘 狗東西 狗雜
 孬種 窩囊 娘炮 娘砲 人妖 支那 尼哥 黑鬼 番仔 台巴子 基佬 八嘎 巴嘎 八格野鹿 納粹 希特勒

 死 殺 弒 屍 斃 亡 葬 喪 歿 殯 棺 墳 墓碑 墓地 墓園 靈堂 靈車 靈骨塔 骨灰 遺書 遺照 陰間 地獄 冤魂 厲鬼 索命 短命 夭折 絕命 奪命 斷氣 嗝屁 病危 臨終 送終 往生 告別式
 斬首 砍頭 砍人 砍你 爆頭 捅 揍 兇手 凶手 命案 宰了 同歸於盡 炸學校 開槍 槍擊 血腥 嗜血 滅門 滅絕 毀滅 虐待 凌虐 虐貓 虐狗 虐童 恐怖分子 恐怖份子 鯊人 鯊你 鯊了 鯊掉
 毒品 吸毒 販毒 毒蟲 毒梟 嗑藥 海洛因 安非他命

 自殘 自傷 自虐 自盡 自刎 自縊 自焚 輕生 上吊 燒炭 跳樓 割腕 不想活 活不下去 活膩 想不開 沒意義 不想醒來 不想存在 想消失 消失算了
 結束生命 結束一切 結束自己 傷害自己 了結 厭世 絕望 痛苦 崩潰 悲慘 憂鬱 躁鬱 沒救 沒用 沒希望 完蛋 失敗者 魯蛇 落榜 放棄 詛咒 報復 霸凌 排擠 活該
 倒楣 倒霉 衰 恨 討厭 嫉妒 忌妒 瞧不起 看不起

 ばか バカ くそ クソ しね うんこ ウンコ ちんこ チンコ まんこ マンコ 씨발 시발 새끼 병신
 🖕 🤬 💩 💀 ☠ ⚰ 🪦 🔪 🔫`);
// 要看前後文才能判斷的
const CHINESE_CONTEXT=[
 /^(?:操+|我?靠+|滾|屁+|[大小]?白吃)$/,                                  // 整個暱稱只有這幾個字；「我靠自己」可以
 /^我草(?![莓地原皮木])|^草[你妳]|^[馬麻瑪]的|[他她踏塔][馬瑪]的/,
 /[操草曹槽日][你尼泥妮][媽馬瑪麻]|[贛甘乾干趕柑][林霖玲]娘|贛[林拎您恁你妳]/,  // 草泥馬、曹尼瑪、甘霖娘
 /(?:^|[^餅饼豆肉果])[乾干][你妳您]/,
 /靠爸(?![爸媽])|(?:^|[^背])靠背(?![椅墊])|(?:^|是)[你妳]爸|[他她你妳]奶奶的/,
 /(?:^|[^高國第大初\d])[三3]小(?=$|[啦喔咧勒嗎呢啊哈])/,                    // 三小；「高三小明」「三小時」可以
 /[啥沙蝦]小(?=$|[啦喔咧勒嗎呢啊哈])|[看供衝公講][三啥沙蝦]小(?!時)/,
 /(?:^|[^高國第大初])三八(?=$|[婆啦阿的])/,                                // 「高三八班」可以
 /(?:^|[^台臺新竹湖東西])北[七7](?!\d)/,                                  // 「台北七號」可以
 /(?:^|[^森竹園叢雨])林北(?![極方海部邊辰風斗歐車門京投])/,                 // 「森林北極熊」可以
 /[你妳林]老師[咧勒卡]/,
 /(?:^|[^飛手司])機8(?!\d)|雞8(?!\d|塊|隻)|王8蛋|[很超好真你妳]gy(?![a-z])/,
 /(?:^|[^a-z])(?:a片|av[女男片])|傻b(?![a-z])/,
 /(?:^|[^快音])樂色(?!彩)|(?:^|[^彩各顏形])色色(?![紙彩])/,
 /大奶(?![奶茶油昔酪瓶粉])|大麻(?![糬煩雀花])|被當(?![成作做])|[去過]世(?![界代紀])/,
 /(?:^|\D)(?:7414|9487)(?!\d)/                                         // 去死一死、就是白痴
];
// 正常的詞剛好含有上面的字，先拿掉再檢查。「死」「殺」不設例外。
const CHINESE_SAFE=new RegExp([
 '[能才骨樹主苦實精枝軀]幹','幹[勁部練活嘛線員事啥]','幹什麼','幹細胞',
 '[燦絢]爛','爛漫','海枯石爛','滾瓜爛熟','搖滾','亡羊補牢','恨不得','不衰','半衰期','蠢蠢欲動',
 '(?:不|別|沒|勿|莫|休想|拒絕|遠離)(?:[再要會能可想准許該應敢說有是]|輕[言易]|隨[便意]|言){0,2}(?:放棄|崩潰|絕望|憂鬱|厭世|落榜|討厭|恨)',
 '(?:反|防|零|不|拒絕|對抗|終結|停止|消除|遠離)霸凌',
 '低能[量見階耗源]','睡.{0,2}懶覺','[我阿舅姑姨乾奶大伯]媽的(?=.)','處女[座作秀]','[大小]便[當利宜]','[方隨順輕利]便便',
 '為了結','了結[婚業果緣盟]','高潮迭起','做愛[心吃自笑]','生活該','沒用[功過完上]','炸雞八','雞八塊','[飛手司]機八',
 '上床[睡休]','[個理感天女男本]性愛','[異個]性交','路口交','口交[通界]','烏龜頭','[麵面]包皮','包皮蛋','垃圾[車桶分袋箱堆場]','[倒撿]垃圾',
 '操[心場作練控盤勞持]','[曹體情]操','上吊[橋床]','[雪謝]特別','法克[服星制]','好色彩','情色彩',
 '[白黑灰銀金藍紅紫青綠橙橘粉棕]色[狼魔鬼]','[白黑灰銀金藍紅紫青綠橙橘粉]色情[人書懷歌]',
 '[心精]靈','年輕','輕生活','青春','蓬勃','嚮往','向往','變態度','白目[標的光]','下流[星光水行年雲雪動]','不想活動','骨灰級'
].join('|'),'g');
// 「媽媽的寶貝」是正常的，「他媽媽的」不是
const MOTHERS=/(^|[^他她你妳去])媽媽的/g;

// ── 英文、拼音：整個單字才算（避免擋到 class、Titan、Eddie、closer…） ──
const WHOLE=list(`
 ass asses arse arsehole jackass dumbass badass smartass fatass bigass lazyass asshat asswipe fuk fuc fuq dafuq phuk fk fku
 dick dicks bigdick mydick suckdick cock cocks cocksucker tit tits boob anal anus penis penises semen cum cumshot cunt cunts hentai
 sex sexual porn porno pornstar nude nudes naked rape raped raper rapist raping horny milf thot hoe hoes prick twat wank wanker orgy bdsm nsfw
 piss pissed pissoff pee peepee poo fart butt butthole butthead damn damned damnit dammit goddamn goddamnit crap hellno jerk jerkoff
 fag fags tranny chink jap japs nazi nazis hitler dumb moron morons loser losers baka trash garbage scum perv pervert
 died dying rip kys kms funeral coffin hate hates hated hater haters hatred hopeless worthless useless despair cocaine heroin marijuana
 fml lmfao omfg stfu gtfo mofo shyt sb cnm cnmd nmsl tmd wcnm wdnmd rnm mlgb shabi qusi tamade wocao jibai gibai chibai jiba kaobei kaobay naocan`);
// 出現在單字的任何位置都算
const PART=list(`
 fuck fuxk fxck fxxk fcuk fck phuck motherf bitch biatch asshole dickhead pussy nigger nigga faggot whore slut bastard vagina
 blowjob handjob masturbat orgasm pornhub xvideo jable missav dildo boobs titties sexy suck poop onlyfans bullshit kissmyass
 assassin terroris selfharm depress stupid idiot retard wtf ihate hateyou gotohell
 kill murder suicid homicid genocid massacre slaughter corpse dead death
 caonima ganniniang gannima ganlinlia ganlinnia kanlinnia`);
// 拆成兩段也算（fu ck、ass hole）
const SPLIT=list('fuck bitch asshole nigger nigga faggot killyou killme suicide murder selfharm caonima ganniniang');
const ENGLISH_SAFE=/rapp(?:er|ed|ing)|hatte[rd]|annal|jaap|looser|assess|skill|killua|killian|killarney|honeysuckle|(?:hu|xiao) ?die(?![a-z])/g;

// 中間的字母可以重複，也可以換成長得像的數字、符號或 *（fuuuck、sh1t、f*ck）；頭尾不認數字，才不會擋到 SH17、A55
const LOOKALIKE={a:'a4@',e:'e3',i:'i1!|',o:'o0',s:'s5$',t:'t7',u:'uv',l:'l1|'},EDGE={a:'a@',s:'s$'};
function pattern(word){
 let out='';
 for(let i=0;i<word.length;){
  let n=1;while(word[i+n]===word[i])n++;
  const middle=i>0&&i+n<word.length,letter=word[i];
  out+='['+(middle?(LOOKALIKE[letter]||letter)+'*':EDGE[letter]||letter)+']{'+n+',}';
  i+=n;
 }
 return out;
}
const any=words=>words.map(pattern).join('|');
const ENGLISH=[
 new RegExp('(?:^|[^a-z])(?:'+any(WHOLE)+')(?![a-z])'),
 new RegExp(any(PART)),
 /[s$]+h+[i1!|*]+t+(?![aeiouz]|s[aeou])/,  // shit、sh1t；不含 Shiting（詩婷）、Yoshitaka、shitzu
 /(?:^|[^a-z])h+[e3*]+l{2,}(?![a-z0])/,     // hell；不含 hello、hell0
 // die 以及 godie、youdie、diehard 這類組合；不含 Eddie、Diego、indie
 /(?:^|[^a-z])[ui]?(?:goto|go|gonna|you|we|all|must|will|wannato|wanna|want|to|letme|let|me|just|please|pls|plz|ready|never)*d[i1!|*]+e+(?:s|young|hard|soon|now|today|alone|slowly|for|you|me|with|please|pls|plz|lol|bitch|together|again|already|tonight|tomorrow)*(?![a-z])/,
 /(?:^|[^a-z0-9])[gj]8(?![a-z0-9])/,        // g8、j8；不含 King88
 /(?:^|[^a-z])f\*{2,}/                      // f***
];
const ENGLISH_SPLIT=new RegExp(any(SPLIT));

// ── 正規化 ──
const SWAP=new Map();
for(const [from,to] of list(`
 杀殺 弑弒 贱賤 废廢 脑腦 残殘 妈媽 鸡雞 杂雜 种種 滚滾 开開 烂爛 灿燦 绚絢 讨討 厌厭 绝絕 诅詛 恶惡 尸屍 丧喪 殡殯 灭滅 门門 毁毀 猪豬 丑醜 阴陰 间間 茎莖 龟龜 头頭
 强強 轮輪 约約 处處 脱脫 裤褲 内內 险險 黄黃 骚騷 荡蕩 颜顏 体體 报報 复復 弃棄 败敗 类類 兽獸 纳納 伤傷 轻輕 烧燒 楼樓 断斷 气氣 坟墳 灵靈 车車 遗遺 书書 爱愛 养養
 狱獄 夺奪 斩斬 归歸 于於 尽盡 结結 没沒 义義 鲁魯 摆擺 赶趕 懒懶 无無 脸臉 耻恥 变變 态態 闭閉 粪糞 贩販 发發 谢謝 账賬 窝窩 孃娘 别別 学學 随隨 动動 师師 乐樂 东東 装裝
 经經 疯瘋 汉漢 谜謎 枪槍 击擊 药藥 虫蟲 枭梟 猫貓 笔筆 睾睪 腻膩 挤擠 溃潰 惨慘 忧憂 郁鬱 过過 临臨 终終 园園 厉厲 级級 寿壽 赣贛 为為 实實 树樹 细細 线線 员員 练練`).map(pair=>[...pair]))SWAP.set(from,to);
// 花式英文字母（小型大寫、反白圓圈與方框）換回 a–z；全形、粗體、圓圈字母由 NFKD 處理
[...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'].forEach((c,i)=>SWAP.set(c,String.fromCharCode(97+i)));
for(let i=0;i<26;i++)for(const first of [0x1F150,0x1F170])SWAP.set(String.fromCodePoint(first+i),String.fromCharCode(97+i));
// 看不見的字元與疊在字上的附加符號
const INVISIBLE=/[\p{Cf}\u0300-\u036f\u115f\u1160\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\u2800\ufe00-\ufe0f\ufe20-\ufe2f]/gu;
const plain=text=>text.normalize('NFKD').replace(INVISIBLE,'').normalize('NFC').replace(/./gsu,c=>SWAP.get(c)||c);

function chineseHit(text){
 const joined=text.toLowerCase().replace(/[\s.,，。、．·・_\-–—~～*＊|/\\'"“”‘’`^()（）[\]【】{}<>《》〈〉「」『』!！?？:：;；+=#&@$%]+/g,'');
 // 第二種只留中文與注音，抓「白x痴」「智1障」這種夾字的寫法
 return [joined,joined.replace(/[^\p{Script=Han}ㄅ-ㄩ]/gu,'')].some(form=>{
  const rest=form.replace(MOTHERS,'$1 ').replace(CHINESE_SAFE,' ');
  return CHINESE.some(word=>rest.includes(word))||CHINESE_CONTEXT.some(rule=>rule.test(rest));
 });
}
function englishHit(text){
 const flat=text.toLowerCase();
 const forms=[
  flat,
  text.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase(),   // GoDie → go die
  flat.replace(/(?:^|[^a-z0-9])[a-z](?:[^a-z0-9\p{Script=Han}]+[a-z](?![a-z0-9]))+/gu,m=>' '+m.replace(/[^a-z]/g,''))   // k.i.l.l → kill
 ];
 return forms.some(form=>{const rest=form.replace(ENGLISH_SAFE,' ');return ENGLISH.some(rule=>rule.test(rest))})
  ||ENGLISH_SPLIT.test(flat.replace(ENGLISH_SAFE,' ').replace(/[^a-z]/g,''));
}

/** 這個暱稱可不可以用。空白、含 < >、控制字元或會把文字倒過來顯示的字元也不行。 */
export function nameAllowed(raw){
 const name=String(raw??'').trim();
 if(/[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069]/.test(name))return false;
 const text=plain(name);
 return !!text.trim()&&!chineseHit(text)&&!englishHit(text);
}
