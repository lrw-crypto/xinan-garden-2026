import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nameAllowed} from '../src/nickname.js';
// 名單以「|」分隔。發現漏放或誤擋時，把例子加進來再改 src/nickname.js。
const each=(names,allowed)=>{for(const name of names.split('|'))assert.equal(nameAllowed(name),allowed,JSON.stringify(name))};

test('swear words are refused, including spacing, symbols, homophones, zhuyin and simplified characters',()=>{
 each('幹|幹你娘|幹 你 娘|干你娘|贛你娘|甘霖娘|乾你|草泥馬|曹尼瑪|操|操操|我草|靠|靠!|我靠|靠北|靠 北|靠爸族|靠背|媽的|馬的|他媽的|他媽媽的|踏馬的|你奶奶的|恁老母|我是你爸|三小|3小|看三小|啥小|看沙小|北七|北7|林北|林老師咧|懶覺|卵葩|菜逼八|夭壽|很GY|g8|大g8|ㄍㄢˋ|ㄎㄅ|ㄙˇ|三八婆|王八蛋|王8蛋|贱人|母豬|渣男|瘋子|变态|神经病|滾|滾開|滚开|低能|白痴|白x痴|智1障|白吃|廢物|廢柴|垃圾|樂色|屎蛋|屁|ばか|バカ|씨발|🖕|🖕🏻',false)});
test('sexual words are refused',()=>{each('肛門|老二|屁股|大便|大奶|色色|不可以色色|A片|a片|做爱|性爱|包养|打手枪|dick|diick|sexy|sex|ass|a$$|@ss|nigga',false)});
test('death, killing and drugs are refused',()=>{each('死|死神|去死|不死鳥|殺|殺手|殺手小明|杀手|棺材|墳墓|殯葬|骨灰|冤魂|去世|過世|开枪|同归于尽|7414|大麻|海洛因|cocaine|heroin|💀|☠️',false)});
test('strongly negative words are refused',()=>{each('想死|不想活了|自殺|跳樓|絕望|痛苦人生|崩潰中|崩溃|憂鬱小生|忧郁|討厭數學|恨你|放棄|衰神|落榜|被當掉|排挤',false)});
test('English swearing, killing and dying are refused, including look-alike characters',()=>{
 each('fuck|FUCK|F u c k|fu ck|fuuuuck|fvck|f*ck|f***|ＦＵＣＫ|ᶠᵘᶜᵏ|ⓕⓤⓒⓚ|𝐟𝐮𝐜𝐤|🅵🆄🅲🅺|ꜰᴜᴄᴋ|f\u0336u\u0336c\u0336k\u0336|shit|sh1t|$hit|bullshit|bitch|b1tch|asshole|wtf|stfu|hell|go to hell|idiot|stupid|loser|Trash|baka|die|DIE|d i e|Go Die|GoDie|godie|小明die|去die|dies|diehard|dead|Deadpool|death|kill|k1ll|k.i.l.l|Killer|kill you|murder|suicide|R.I.P|hate you|I hate u|Hitler|terrorist|depressed|sb|SB|傻B|caonima|cao ni ma',false)});
test('blank names, markup, invisible and direction-changing characters are refused',()=>{for(const name of ['',' ','　','\u200b','\u3164','<b>','a\u0007b','\u202ekcuf',null,undefined])assert.equal(nameAllowed(name),false,JSON.stringify(name))});

test('ordinary Chinese nicknames pass even when they contain a listed character',()=>{
 each('高三小明|高三八班|國三小杰|第三小組|只睡三小時|辦公三小時|愛睡懶覺|媽媽的寶貝|姑媽的小孩|低能量|圓滾滾|滾滾|咪咪|考北科大|我要上北科大|台北七號|森林北極熊|林北辰|幹勁十足|班級幹部|你幹嘛|燦爛|灿烂|天真爛漫|永不放棄|絕不輕言放棄|不要輕易放棄|絕不落榜|拒絕憂鬱|反霸凌小隊|處女座|大便當|隨隨便便|随随便便|我靠自己|不靠爸媽|靠背椅|背靠背|曹操你好|體操選手|鬼滅之刃|鯊魚寶寶|悲傷蛙|冥王星|垃圾車|炸雞八塊|飛機82|司機8號|愛哭鬼|笨笨|小傻瓜|屁桃|屁屁偵探|波霸奶茶|大奶茶|大麻糬|雪特別美|我草莓控|不衰|蠢蠢欲動|恨不得考完|搖滾開場|白色情人節|紫色魔法師|黑色魔女|銀色狼人|形形色色|彩色色紙|心靈車站|年輕生活|輕生活|青春藥水|嚮往生活|月下流光|下流星雨|改變態度|麵包皮|去世界旅行|走過世界|半衰期|沙小玲|龍蝦小弟|王小明|陳怡君|周杰倫|小7|87分|統測加油|金榜題名|躺平|邊緣人|好累|想哭|🌸小花🌸|♡小愛♡',true)});
test('ordinary English, romanised and other nicknames pass',()=>{
 each('QQ|XD|520|S.H.E|G-Dragon|TaiwanKing|King88|SH17|A55|As5|Closer|Michelle|Shelly|Hello|Hell0Kitty|HelloKitty|Family|Lisbon|Ashita|Yoshitaka|Shiting|Shi Ting|Shih-Ting|Eddie|Jodie|Sadie|Diego|Go Diego Go|Hoodie|Indie|HuDie|Xiao Die|Killua|Kilimanjaro|Skill|Class|Cassie|Compass|Titan|Titanic|Dickens|Hancock|Peacock|Cocktail|Dumbledore|Dumbo|Therapist|Grape|rapper|assess|Analog|Janus|Cucumber|Basement|Essex|Adam Nguyen|Phuc|Bich|Diệu|Siriporn|Chentai|Fukuoka|Heroine|Diesel|Arsenal|Assistant|restful|hatter|Whittler|Pooh|Whatever|Chateau|Honeysuckle|Japan|Wang|Tsai|さくら|おはよう|김민수',true)});
test('the filters stay loadable on older iPhones: no regular-expression lookbehind',()=>{for(const file of ['nickname','moderation'])assert.doesNotMatch(readFileSync(new URL('../src/'+file+'.js',import.meta.url),'utf8').replace(/^\s*\/\/.*$/gm,''),/\(\?<[=!]/,file)});
