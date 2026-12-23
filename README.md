# 輔導寺
有心誠則靈，努力自有光。

- 進入庭院：https://lrw-crypto.github.io/xinan-garden-2026/
- 3D 導覽（展示用，不必登入）：https://lrw-crypto.github.io/xinan-garden-2026/showcase.html

一座多人連線的 3D 庭院：祈福、求籤、靜心、補運、數學上神解惑。使用 Vite、TypeScript、three.js（r170，放在 src/vendor）與 Firebase（匿名登入、Realtime Database）。不收集真實姓名、Email 或密碼。

庭院裡的建築、植栽、錦鯉全部由程式畫出，沒有使用外部模型、圖片生成工具或其他網站的素材；人物是使用者提供的造型圖做成的立牌。招牌與標題的字取自思源宋體（Noto Serif TC，SIL 開放字型授權，條款在 src/fonts/OFL.txt）。

## 本機開發
需要 Node.js 22 以上、Java 21（Firebase 模擬器）。
```sh
npm ci
npm run build
npm test                          # 規則、連線與純函式的測試（自動啟動模擬器）
npx playwright install chromium
npm run test:browser              # 桌面與手機兩個瀏覽器把每一項互動走一遍
```
連到模擬器開發，不碰正式資料庫：
```sh
npx firebase emulators:start --only auth,database --project demo-garden
VITE_EMULATORS=true npm run dev
```
`VITE_EMULATORS=true` 不可以用在正式建置。

## 發布
- **網站**：開 Pull Request 會自動跑測試；合併到 main 後由 GitHub Actions 部署到 GitHub Pages。
- **資料庫規則**：不會自動發布。規則有改動時，先確認 `npm test` 通過，再到 [Firebase 主控台的規則頁](https://console.firebase.google.com/project/xinan-garden-2026/database/xinan-garden-2026-default-rtdb/rules) 貼上 [database.rules.json](https://github.com/lrw-crypto/xinan-garden-2026/blob/main/database.rules.json) 的全部內容，按「發布」。貼之前先備份目前的規則。
- 登入方式要開啟 [匿名登入](https://console.firebase.google.com/project/xinan-garden-2026/authentication/providers)，[授權網域](https://console.firebase.google.com/project/xinan-garden-2026/authentication/settings) 要有 lrw-crypto.github.io。

## 檔案
| 檔案 | 內容 |
|---|---|
| index.html、src/main.ts | 首頁外殼與歡迎畫面；3D 與連線程式在背後載入 |
| src/activities.ts | 五項互動、排隊、打氣 |
| src/online.ts、src/firebase.ts | 所有 Firebase 讀寫 |
| src/ui.ts、src/style.css | 共用視窗、短訊息、樣式 |
| src/garden3d.js | 3D 庭院的鏡頭、操作與每一幀的更新 |
| src/ground.js | 座標、景點位置、障礙物、尋路、走路 |
| src/scenery.js、src/clay.js | 建模；材質、紋理與合併零件的工具 |
| src/people.js | 人物立牌、腳步、名牌、點選 |
| src/pace.js | 量測每一幀的時間，自動調整畫質 |
| src/nickname.js、src/moderation.js、src/sage.js、src/fortunes.ts、src/today.js | 暱稱把關、心願把關、上神的回話、六十支籤、每日清空的時間 |
| showcase.html、src/showcase.ts | 3D 導覽頁 |
| database.rules.json | 資料庫規則：預設全部拒絕 |
| tests/ | 單元、規則與瀏覽器測試 |
| tools/build-figures.py、build-sage.py | 把造型表去背、切成各方向的圖，並產生 src/figures.json |
| tools/make-pictures.mjs | 重新產生載入時的庭院圖片與分享縮圖；庭院外觀改變後要重跑 |
| tools/build-font.py、make-qr.py | 重新產生標題字型、QR Code |
| reference/ | 使用者提供的造型表與風格參考圖，不會部署到網站 |

## 順暢與省流量的做法
- **繪製**：不會動的建築、石頭、樹幹合成一個網格，花、松針、石板各自一次畫完，整座庭院大約 30 次繪製。明暗在頂點算好；影子只在開始時畫一次，地面連同影子烘成一張圖。
- **自動調整**：連續偏慢時先降低解析度，仍然慢就關掉物件上的影子；鎖在每秒 30 幀的手機不會被誤判。沒有顯示卡的電腦一開始就用輕量設定。視窗開著、或 8 秒沒有人動也沒有操作時，畫面更新減半，手機比較省電。
- **載入**：歡迎畫面只需要約 20 KB 的程式，先看到庭院的圖片與造型預覽；3D 與 Firebase 在背後載入。不使用外部字型。
- **連線**：資料庫裡的 x、y 是「要走到哪裡」，不是目前位置。每個人的畫面用同一套尋路與走法自己走過去，所以點一次地面只寫入一次；用鍵盤走路時約兩秒才寫入一次。
- 分頁放在背景超過 5 分鐘會先離線，回來時自動重新連線；免費方案同時只能 100 人連線，也省下載量。
- 公開心願只查當天的部分，清除時只查過期的部分。

## 庭院與操作
- 走路：點地面會自動繞過池塘、建築與樹；路過景點時會繞開，不會誤開視窗。桌機可用 WASD 或方向鍵，空白鍵跳躍，E 進入附近的景點。跳躍只顯示在自己的畫面。
- 鏡頭：跟著自己。拖曳平移（可切換成旋轉），雙指縮放與旋轉，滾輪縮放，右鍵或 Shift 拖曳旋轉；「找自己」回到人物身上。
- 樹、屋頂或山門擋住自己時，會在自己四周溶出一個洞。鏡頭繞到圍牆外時，擋住視線的那面牆會收起。
- 走到祈福樹、求籤屋、補運台、數學上神附近，或走進靜心亭，會自動開啟對應的視窗；點景點標籤會走過去並開啟；右側（手機在下方）的按鈕可以直接開啟。
- 打氣：點任何一位同學，選「加油／謝謝／陪伴」，那兩個字會顯示在送出者自己頭上 5 秒，大家都看得到。
- 右側指南的 QR Code 點一下會放大，方便投影時讓同學掃描。網址若改變，重跑 `python3 tools/make-qr.py 新網址`。

### 五項互動
- **心願祈福樹**：私密心願只有自己看得到；公開心願大家看得到，台灣時間凌晨 0 點清空。網站沒有後端排程，清除由午夜後還開著或第一個打開網站的同學的瀏覽器執行；清除之前，過期的心願在畫面上也不會顯示。
- **暖心求籤**：六十支原創的籤，沒有壞籤，每支附白話解釋、鼓勵與今天做得到的小事。
- **靜心亭子**：四個蒲團，坐滿時走不進去。選好時間後回到庭院打坐，時間到會起身走出來。兩個人同時選到同一個蒲團時，其中一位會自動換位子。
- **補運光苗**：依加入時間排隊，輪到時滑兩下（或按「接引聖光」），聖光灑下後得到一張祝福卡。25 秒沒有動作會自動開始，後面的同學不必久等。
- **數學上神**：留言 100 字以內，上神轉身在黑板寫字 5 秒，再回頭說一段話。留言不寫入資料庫，其他同學看不到。

### 人物
- 共十一種造型，全部穿藍白運動服，胸口沒有徽章。往遠處走用背面圖，橫向走用側面圖，往鏡頭走用正面圖，打坐用坐姿圖。
- 走路時沿褲襠切成上半身與兩條腿擺動，步伐由實際走過的距離推動。手臂不會擺動。
- 換圖或加造型：把造型表放進 reference/sheets/，重跑 `python3 tools/build-figures.py .`（需要 opencv-python、numpy、Pillow）。新的造型代碼要一併加進 database.rules.json 並發布，否則其他同學會看到短髮或長髮同學。

## 內容把關
都是**字詞與格式規則，不是 AI**，換個說法或用諧音仍可能漏網，公開心願仍需要老師留意。
- **暱稱**：不雅字眼、髒話、死／殺與太負面的字（中文、英文與常見變形）一律擋下，只清空欄位，不顯示任何提醒文字。若有人從舊分頁或改過的程式寫入，其他同學看到的是「同學」。漏放或誤擋時，把例子加進 tests/nickname.test.mjs，再改 src/nickname.js。
- **心願**：送出前與顯示前都會檢查不雅、負面、攻擊、告白用語，以及電話、信箱、網址、社群帳號、班級座號、地址、生日等個資。
- **透露想傷害自己**：心願與上神留言都一樣，只顯示「請找輔導老師聊聊，好嗎？」，不會送出。

## 已知限制
- 規則只允許每個人改自己的資料，但沒有後端，無法防止有人改寫程式後佔住補運的隊首、開很多個匿名身分，或繞過前端的文字檢查（其他人的畫面在顯示前會再檢查一次）。上課使用時需要老師在場。
- 匿名身分存在瀏覽器裡，清除瀏覽資料後就是新的身分，看不到以前的私密心願。
- Firebase 免費方案同時最多 100 人連線，每月下載量 10 GB。
- 自動測試用的是電腦上的 Chromium（含模擬的手機畫面）與 Firebase 模擬器，不等於在真實手機和正式資料庫上測試過。
- 瀏覽器不支援 WebGL 2 時看不到 3D 庭院，但五項互動的按鈕仍可使用。
