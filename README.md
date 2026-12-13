# BrewLab

**BrewLab 手沖咖啡實驗室**是一套繁體中文／英文、手機優先的手沖咖啡紀錄 Web App。它把咖啡豆資料、單次沖煮紀錄和可重用的沖煮模板分開管理，讓使用者能快速記錄、比較結果，並沿用熟悉的參數。

- **正式網站：** <https://trilobitexz.github.io/BrewLab/>
- **GitHub：** <https://github.com/Trilobitexz/BrewLab>
- **目前版本：** `1.0.0`（首次穩定版；版本規則見 [`docs/RELEASE-POLICY.md`](docs/RELEASE-POLICY.md)）
- **UI 設計規範：** [`docs/UI-GUIDELINES.md`](docs/UI-GUIDELINES.md)
- **開發者接手指南：** [`docs/AGENT-HANDOFF.md`](docs/AGENT-HANDOFF.md)
- **視覺方向：** 紙張與深焙色系、內容優先的版面；桌面與手機依各自操作情境設計，不以裝飾或重複卡片取代實際資料。
- **維護與錯誤紀錄：** [`docs/MAINTENANCE-LOG.md`](docs/MAINTENANCE-LOG.md)

## 功能一覽

### 沖煮紀錄

- 總覽以近 7 天 SVG 長條圖靜態呈現每日沖煮杯數，依個人時區統計，並附有圖表文字摘要；沒有近期紀錄時顯示空狀態，不增加資料欄位或第三方圖表套件。
- 總覽以近 7 天活動、沖煮紀錄與個人統計為主；四項統計以一致的資料格組呈現，桌面同列、中小螢幕改為兩欄，豆款與模板統計可直接前往管理頁。沖煮實驗室入口卡保留透明背景的滴濾咖啡動畫；頁首以標題、說明、主要操作、留白和底部分隔線維持簡潔，近期紀錄以沖煮參數和評分呈現。雲端資料載入中會顯示狀態指示，頁面切換有短暫淡入上移效果，並尊重系統減少動態偏好。手機頂欄往下捲時收合品牌與登入文字，保留品牌圖示及可操作的登入按鈕；手機首頁依閱讀順序單欄排列。
- 沖煮實驗室預設顯示紀錄清單，並以三個分段檢視整理「紀錄清單」、「比較與實驗」及「風味圖表」。雙杯快速比較和 2–20 杯已保存實驗放在同一視圖；感官評分趨勢、參數與個人喜好散佈圖集中在圖表視圖。分析可篩選豆款並顯示樣本數與平均值；圖表只描述個人紀錄的關聯線索，不宣稱參數造成風味或喜好變化。
- 記錄咖啡豆、粉量、水量、水溫、濾杯、總沖煮時間、磨豆機與研磨設定；時間以分、秒輸入並呈現，資料仍保存為總秒數。
- 可編輯沖煮紀錄的參數和品飲內容，也可在確認後刪除；編輯保留原沖煮日期與紀錄 ID，並同步更新同一筆雲端文件。
- 記錄個人喜好評分、酸度、甜度、苦度、醇厚度、風味描述與品飲筆記；單筆詳情以 SVG 雷達圖呈現四項感官強度自評，並可與同款豆前次紀錄比較。雷達圖記錄的是感受強弱，不是正式品質評分；粉水比會依粉量和水量自動計算。
- 新增紀錄時可套用模板、沿用同款豆上次的參數，或使用個人預設值。
- 沖煮實驗室的紀錄清單可搜尋豆名與筆記，並依濾杯、時間範圍篩選；日期和時分會依個人時區顯示。勾選兩筆即可並排比較沖煮參數、粉水比、喜好／感官評分與風味標籤，差異會醒目標示。總覽保留近七日活動、最近沖煮及前往實驗室的入口。
- 新增沖煮時可用環形分段注水計時器；清楚顯示計時狀態與經過時間，環圈每 60 秒轉完一圈，中央按鈕控制開始／暫停，總時間持續累計。選擇模板後，計時器會解析步驟中的時間與目標累計水量，於各段提示並以輕震動提醒（瀏覽器支援時），另顯示目前階段、下一段倒數和階段進度。明確時間照模板顯示；缺少時間的步驟會按模板總時長估算並標示「約」。計時結束後，實際時間填入尚未保存的紀錄草稿，並顯示與模板目標的時間差；支援重設及請求螢幕保持亮起。
- 實驗室可將同款豆 2–20 筆沖煮分成實驗組，指定基準杯和主要變因，並查看參與樣本數、已記錄的主要變因值、有效評分的平均差，以及逐杯參數、喜好、四項感官自評和風味標籤變化。回顧可連到對應的既有咖啡知識文章；所有統計僅描述個人資料，不表示因果或最佳配方。刪除實驗不會刪除沖煮紀錄；刪除參與紀錄時會調整或移除受影響的實驗分組。
- 沖煮詳情可用 Canvas 產生風味分享 PNG；支援 Web Share API 檔案分享的裝置會開啟分享面板，其他瀏覽器下載 PNG。

### 咖啡豆與沖煮模板

- 咖啡豆資料和單次沖煮分開儲存；豆名必填，產區、處理法、烘焙度等資料可之後補上。更改豆名會更新豆款資料及依 `beanId` 關聯的模板顯示；既有沖煮紀錄保留當時的名稱、參數和品飲結果，不會被回寫。豆款頁可依養豆中、賞味期、建議優先品飲或日期未記錄／待確認篩選；天數是一般參考，實際風味變化受烘焙度、保存與包裝影響。
- 豆款可封存或恢復；封存豆不出現在新沖煮選單，既有歷史和相關模板仍保留，套用封存豆款模板時會提示改選目前使用的豆子。
- 模板可保存常用的粉水量、溫度、時間、濾杯和研磨設定，並可編輯、刪除或直接套用；可記錄分段注水步驟、來源連結及參數註記。內建模板與手沖模擬內容會隨介面切換繁體中文／英文；自訂模板與個人輸入保留原文。
- 模板可開啟互動式手沖模擬，逐段或自動預演注水；依模板辨識閥控浸泡、平底濾杯、4:6 比例或一般分段手沖，調整濾杯造型、水柱型態、注水節奏、濾杯暫存水位和分享壺液面。注水壺會隨注水傾斜，水面、注水量和分享壺液面逐幀平滑變化，並以水面漣漪和滴濾動畫補充細節；尊重系統減少動態設定。沒有步驟的模板以明確標示的三段示意注水播放。此視覺模擬不代表實際萃取或風味預測，也不寫入沖煮紀錄。
- 內建粕谷哲 4:6 法、Switch 惡魔手沖 2.0、AD Cafe 厚實甜感四段注水，以及伊藤篤臣深焙三段注水模板。參考值與推算值會在模板中分開註明；教學配方不是保證結果，應依豆子、研磨機和濾杯調整。
- 模板可關聯特定豆款，也可建立通用模板。

### 咖啡知識

- **快速解答：** 依酸、苦、淡、濃、流速過快／過慢或風味不穩等狀況，提供一次調整一個變因的參考方向。
- **主題瀏覽：** 搜尋與分類瀏覽沖煮、豆種、烘焙與處理、萃取品飲、水質與保存等內容；知識文章標示內容性質並附來源。
- **個人化推薦：** 依目前豆款和最近一次沖煮資料推薦相關文章。
- **學習路徑與術語：** 提供六步新手路徑、咖啡術語搜尋和概念比較。
- **收藏與進度：** 收藏文章及學習進度保存在目前瀏覽器的本機儲存，不會同步到 Firebase。

知識庫是靜態整理內容，快速解答是規則式提示；**目前沒有 Gemini 或其他 AI 服務整合**。

### 咖啡評鑑方式

四軸雷達圖追蹤個人感受到的酸、甜、苦、醇厚強度，星級代表個人喜好；兩者不等同正式杯測分數。設定的「品飲記錄模式」可切換簡易／進階。進階模式提供 BrewLab 自行整理的階層式風味描述選擇器，支援與自由文字標籤並用；實驗室會顯示標籤出現次數及對應紀錄的個人喜好均值。這些均值是個人資料的描述統計，不代表因果或客觀品質。選擇器不是 SCA 官方風味輪，也不是完整的 Coffee Value Assessment（CVA）表單或正式杯測流程。SCA CVA 將物理、描述性、喜好及外部資訊面向分開記錄，可參考 [SCA Coffee Value Assessment](https://sca.coffee/value-assessment/)；BrewLab 目前不宣稱實作該標準。

### 個人設定與帳號

- 外觀可跟隨裝置的淺／深色設定，或手動指定「溫潤紙張」淺色與「深焙炭黑」深色；手動選擇保存在目前瀏覽器，不同步至 Firebase。主題控制器獨立運作，首次套用時讀取系統偏好以避免淺色閃屏；介面文字和主要操作色依 WCAG 2.1 AA 對比要求設定並測試。設定內容採置中欄寬；深色介面另調整表單表面層次，以及雷達圖和趨勢圖的配色。
- 可切換簡易／進階品飲記錄模式，以及台北、東京、首爾、新加坡、香港、雪梨、倫敦、巴黎、洛杉磯、紐約或 UTC 時區；日期、時間和近七日活動圖會套用選擇結果。重量可選 g／oz，溫度可選 °C／°F，並套用到新沖煮、模板輸入、歷史、詳情、比較及分享卡；粉水比維持一致。感官模式偏好保存於本機設定及登入使用者的 Firestore 設定；舊設定沒有此欄位時沿用簡易模式。
- 個人預設為繁體中文、台北時區、g、°C、15 g 粉、240 g 水、92°C、165 秒、Hario V60，以及 Bodum Bistro 10903 磨豆機與 6/12 個人起始研磨位置。設定和沖煮表單以紅色機身為視覺參考，中央顯示個人研磨位置，外圈可拖曳、點選或以鍵盤調整 12 格記錄值；這不是原機數字刻度或校準值，也不控制實體磨豆機。套用使用其他磨豆機的模板時，系統帶入個人磨豆機與研磨預設，並顯示模板原研磨參考，不會跨機型換算刻度。歷史紀錄仍保存使用者當時選擇的磨豆機名稱與研磨設定。咖啡豆、模板、沖煮紀錄和雲端偏好仍以公克與攝氏保存；介面可切換繁體中文／英文，內建咖啡知識提供英文版，個人輸入保留原文。
- 首頁「豆款收藏」與「沖煮模板」統計卡可點擊或以鍵盤操作，直接前往對應管理頁面。
- 可下載包含豆款、模板、沖煮、實驗和偏好的 JSON 完整備份（schema v2，仍可讀取 v1），以及只含沖煮紀錄的 CSV；CSV 文字欄位會跳脫引號並防止試算表公式注入。匯出內容是當前已載入資料快照。
- 可從設定選擇 JSON 備份檔，先預覽新增數量、重複、ID 衝突和無效項目，再確認匯入本機或目前登入的雲端帳號。還原只新增資料、重複項目略過、識別碼衝突重新編號，並保留豆款、模板與實驗對沖煮紀錄的關聯；既有資料及偏好不會被覆寫。匯入前會逐筆驗證欄位、型別、範圍、長度與未知欄位；舊 schema v1 備份可還原，沒有實驗欄位時視為空集合。
- 資料管理卡會區分本機、載入中、雲端已載入、同步中、待同步、寫入失敗、衝突和離線狀態；登入後首頁在雲端資料載入期間顯示載入提示，不把尚未完成載入的空集合呈現成零筆。資料管理卡顯示最後確認雲端寫入時間。登入且雲端資料已載入後，修改會先寫入依 UID 隔離的本機待同步佇列，再依序上傳；同一文件的連續修改會合併成最新狀態。雲端文件以 `syncRevision` 做版本比較，交易只接受目前版本；若另一裝置已更新或刪除，待同步本機修改會保留並在設定頁提供「保留此裝置版本」或「採用雲端版本」的確認選項。逐筆刪除會以版本化最小 tombstone 取代雲端文件，清除咖啡內容，只保留 `createdAt`、`updatedAt`、`deletedAt` 和 `syncRevision` 等同步中繼資料；備份匯入可明確恢復同一筆資料並遞增版本。舊文件視為 revision 0，第一次新版本寫入時升為 1，不需批次遷移。連線恢復時自動重試，也可在設定手動重試。待同步內容只保存在目前瀏覽器，尚未同步前不會出現在其他裝置；若瀏覽器儲存不可用，服務會在目前分頁保留記憶體佇列、標示非持久狀態，並在離開頁面或登出前提醒。清除網站資料或瀏覽器儲存空間故障仍有資料遺失風險，重要資料請定期下載備份。
- 設定頁的「資料儲存與隱私」說明本機與雲端保存範圍、離線待同步佇列、匯出涵蓋內容，以及目前尚無整體 Firebase 帳號刪除流程的限制。這是產品內的資料使用說明，不取代正式法律隱私政策。
- 設定頁的「關於 BrewLab」顯示目前版本與更新摘要，可開啟資料儲存與隱私說明、瀏覽完整變更紀錄，或前往 GitHub 回報問題。
- 登入後若目前瀏覽器有可匯入的個人資料，可在「設定 → 資料管理與備份」檢視差異並匯入；本機原始資料會保留，重複資料略過，既有雲端資料不會被覆寫。
- 常用濾杯建議包含 V60、Kalita Wave、Origami、April、Melitta／三孔梯形濾杯及 Clever Dripper 聰明濾杯。
- 可用 Google 帳號登入 Firebase；瀏覽器封鎖或不支援登入 Popup 時會改用 Redirect，將咖啡豆、模板、沖煮紀錄和個人設定存到自己的 Firestore 路徑。
- 未登入時第一次開啟會載入本機範例資料並標示示範模式；登入後不會把範例自動上傳。新帳號的雲端豆款、模板和沖煮紀錄若全為空，總覽提供安全匯入按鈕。
- 支援將網站加入手機主畫面或桌面；Service Worker 對同源 App Shell 採網路優先、離線快取備援，更新時不會優先送出舊版 JavaScript／CSS；不攔截或快取 Firebase Auth／Firestore 請求。離線可開啟介面；已載入雲端資料的登入工作階段可先把修改保存到此裝置的待同步佇列，登入和雲端同步仍需網路。
- 登入後，帳號工作階段服務負責載入目前帳號資料、處理帳號切換、匯入與同步；切換帳號時先清除前一帳號的畫面資料，避免載入期間顯示舊內容。

## 系統架構

```mermaid
flowchart TD
  Browser[手機或桌面瀏覽器]
  UI[index.html + shared / feature CSS]
  App[src/app.js：依賴組裝入口]
  State[src/application/application-state-coordinator.mjs：資料集合、偏好與登入快照]
  Shell[src/features/app-shell-controller.js：導覽與跨頁 render 協調]
  SW[sw.js：靜態 App Shell 快取]
  Core[src/core：Firebase 設定、沖煮預設與模板規則]
  BrowserRepo[src/infrastructure/browser：本機資料 Repository]
  Data[src/data：示範資料、咖啡知識]
  Shared[src/shared：日期、比例、單位換算、偏好驗證與 HTML escaping]
  Domain[src/domain：純業務規則與狀態轉換]
  Application[src/application：帳號工作階段、匯入、豆款／模板管理與同步用例]
  Feature[src/features：頁面控制器、比較、計時、手沖模擬、圖表與匯出]
  Auth[src/features/auth + infrastructure/firebase/auth-service]
  Repo[Firestore User Data Repository]
  Local[(localStorage)]
  Firebase[Firebase Authentication + Cloud Firestore]
  Pages[GitHub Pages]

  Browser --> UI --> App
  App --> Shell
  Browser --> SW
  App --> Core
  App --> Data
  App --> Shared
  App --> Feature
  App --> Application
  App --> State
  Feature --> Application
  Feature --> Domain
  Application --> Core
  Application --> Domain
  Application --> Repo
  Application --> Auth
  Auth --> Firebase
  Repo --> Firebase
  App --> BrowserRepo --> Local
  Pages --> UI
```

BrewLab 採用**模組化單體前端**，以原生 JavaScript ES Modules 載入，不使用 bundler、執行階段 npm 套件或伺服端應用程式。pnpm 僅管理開發與測試工具。GitHub Pages 提供靜態網站；Firebase 是登入和雲端資料服務。`src/domain/` 放置不依賴瀏覽器、Firebase 或其他模組的純業務規則；`src/application/` 編排帳號生命週期、雲端載入、匯入、同步、目錄和沖煮／實驗用例。`application-state-coordinator.mjs` 集中管理資料集合、偏好、表單評分和示範狀態，並處理登入前快照與帳號資料替換。Firebase SDK 與 Firestore 欄位映射留在 infrastructure。雲端同步的儲存與網路狀態由 `src/app.js` 注入，application/core 不直接讀取瀏覽器全域物件。`src/features/` 的控制器管理頁面事件與操作；純 HTML 呈現由 view 模組負責。豆款與沖煮模板各有獨立的 view 和 controller，`catalog-controller.js`／`catalog-view.js` 保留協調與相容匯出入口；`recipe-localization.js` 只為內建模板提供翻譯檢視，自訂模板和個人輸入仍保留原文。咖啡知識控制器保存分類、收藏、學習進度與互動狀態，知識 view 專責渲染文章、建議、術語與比較畫面。英文介面字典依 UI、runtime、knowledge、guidance、recipe 和 feature-copy 資源分開維護，再由 `en-US.js` 組合。`app-shell-controller.js` 負責頁面導覽和跨頁 render 協調，`modal-controller.js` 封裝彈窗開關、表單單位限制與計時器／模擬／磨豆機互動的清理生命週期。共用基礎樣式留在 `src/styles.css`，總覽與沖煮實驗室的專屬樣式分別在 `src/features/dashboard.css` 和 `src/features/brew-lab.css`；`src/theme.css` 最後載入主題覆寫。`src/app.js` 負責依賴組裝，系統仍是漸進式分層的模組化單體，而非完整 Clean Architecture。

`graphify-out/` 保存可在 GitHub 檢視的程式碼架構快照；其 Graphify 版本、範圍、重建方式和判讀限制記錄在 [`docs/GRAPHIFY.md`](docs/GRAPHIFY.md)。Graphify 是開發分析工具，不是 BrewLab 建置／執行依賴；GitHub Pages workflow 不會部署此資料夾。

### Graphify 產品程式圖

下圖將 Graphify 產品視圖中的符號依程式層分組。點代表程式符號，線包含抽取與推論出的關係；推論線請回看原始碼確認。

![BrewLab Graphify 產品程式圖：依架構層分組的 83 個檔案、573 個符號與 1,578 條關係](docs/images/graphify-product-architecture.svg)

[下載 Graphify 產品互動圖 HTML](graphify-out/product/graph.html) · [查看圖譜摘要](graphify-out/product/PRODUCT_REPORT.md) · [Graphify 更新方式](docs/GRAPHIFY.md)

### 程式碼目錄

專案各類程式、靜態內容、測試與文件的用途見 [docs/README.md](docs/README.md)。

```text
.
├── index.html                         # SPA 畫面骨架、主要導覽與區塊
├── coffee-bean.jpg                    # 頂部品牌標記影像
├── coffee-bean.svg                    # 網站圖示與 PWA 圖示
├── manifest.json                      # PWA 名稱、圖示和安裝啟動設定
├── src/
│   ├── app.js                         # 組裝依賴與應用程式狀態
│   ├── styles.css                     # 共用元件與基礎樣式
│   ├── domain/
│   │   ├── brew-record.mjs            # 沖煮紀錄驗證、集合轉換與實驗關聯調整
│   │   ├── brew-experiment.mjs        # 實驗分組驗證、正規化與主要變因規則
│   ├── application/
│   │   ├── account-session-service.mjs # 登入狀態、雲端載入、匯入及同步用例協調
│   │   ├── cloud-sync-service.mjs     # 雲端待同步佇列、重試與狀態協調
│   │   ├── brew-record-service.mjs    # 紀錄驗證、集合更新、本機保存與雲端操作協調
│   │   ├── brew-experiment-service.mjs # 實驗分組驗證、基準杯正規化與保存／同步協調
│   │   ├── catalog-service.mjs        # 豆款／模板驗證、狀態更新、本機保存與雲端協調
│   │   └── update-bean.mjs            # 豆款欄位更新規則；歷史沖煮名稱保持快照
│   ├── core/
│   │   ├── brew-defaults.js           # 同豆最近一次參數及個人預設值解析
│   │   ├── cloud-outbox.mjs           # 依帳號隔離的本機待同步佇列及雲端資料覆蓋
│   │   ├── cloud-revision.mjs         # 雲端版本檢查與同步衝突錯誤
│   │   ├── recipe-library.mjs          # 將新增內建模板合併到舊版本機模板清單
│   │   ├── firebase-config.js         # Firebase Web App 公開用戶端設定
│   │   └── local-import.mjs           # 本機資料匯入預覽、去重及關聯重編號
│   ├── data/
│   │   ├── coffee-knowledge.js        # 靜態知識、來源、比較表和學習內容
│   │   └── demo-data.js               # 首次預覽用咖啡豆、模板和沖煮範例
│   ├── features/
│   │   ├── modal-controller.js        # 彈窗生命週期及動態互動元件清理
│   │   ├── brew-lab.css               # 實驗室、比較／實驗及滴濾動畫樣式
│   │   ├── dashboard.css              # 總覽 Bento Grid、玻璃導覽與淡入樣式
│   │   ├── catalog-view.js            # 豆款／模板 view 相容匯出入口
│   │   ├── bean-catalog-view.js       # 豆款卡片與表單欄位呈現
│   │   ├── recipe-catalog-view.js     # 沖煮模板卡片、表單與步驟呈現
│   │   ├── app-shell-controller.js    # 頁面導覽、跨頁呈現與連線事件協調
│   │   ├── catalog-controller.js      # 豆款／模板控制器組裝與事件協調
│   │   ├── bean-catalog-controller.js # 豆款搜尋、狀態篩選、封存與編輯操作
│   │   ├── recipe-catalog-controller.js # 模板新增、編輯、套用與刪除操作
│   │   ├── dashboard-controller.js     # 首頁統計、最近沖煮與模板捷徑
│   │   ├── settings-controller.js      # 偏好表單、單位換算與磨豆機轉盤
│   │   ├── account-status-controller.js # 登入狀態、同步提示與重試操作
│   │   ├── account-session-controller.js # 登入／登出、重試與示範資料匯入互動
│   │   ├── brew-record-controller.js # 沖煮表單、詳情、編輯／刪除與事件委派
│   │   ├── brew-experiment-controller.js # 實驗表單、紀錄選取、基準杯及刪除互動
│   │   ├── data-management-controller.js # 備份匯入／匯出與本機資料匯入
│   │   ├── brew-insights.js           # 感官評分雷達圖與烘焙天數提示
│   │   ├── brew-form-view.js          # 新增沖煮表單、計時器和輸入欄位呈現
│   │   ├── brew-history-view.js       # 歷史紀錄列及雙杯勾選呈現
│   │   ├── brew-history-controller.js # 歷史篩選、比較、分析與實驗清單互動
│   │   ├── brew-detail-view.js        # 沖煮詳情彈窗呈現
│   │   ├── brew-comparison.js         # 雙杯差異計算與比較表格
│   │   ├── brew-timer.js              # 分段注水計時、悶蒸提醒與時間回填
│   │   ├── brew-simulator.js          # 模板步驟預演、濾杯滴濾 SVG 動畫與水量進度
│   │   ├── recipe-localization.js     # 內建模板英文檢視；不改寫原始資料
│   │   ├── brew-activity-chart.js     # 總覽近七日每日沖煮杯數 SVG 圖表
│   │   ├── flavor-analysis.js         # 感官趨勢、樣本標示與參數／喜好散佈圖
│   │   ├── brew-experiments.js        # 同豆實驗分組及基準杯變化呈現
│   │   ├── flavor-share-card.js       # Canvas 風味分享 PNG 及原生分享
│   │   ├── i18n.js                     # 語系文字翻譯與動態內容更新
│   │   ├── knowledge-controller.js   # 咖啡知識分類、收藏、導覽和互動狀態
│   │   ├── knowledge-view.js         # 知識文章、推薦、術語和比較畫面呈現
│   │   ├── data-export.js             # JSON 備份、CSV 產生及下載
│   │   ├── accessibility.js           # 對話框焦點、Esc/Tab、導覽語意與背景 inert
│   │   └── auth/auth-controller.js    # 透過注入介面控制登入互動
│   ├── infrastructure/firebase/
│   │   ├── auth-service.js            # Google 登入、登出與登入狀態監聽
│   │   ├── client.js                  # Firebase App/Auth/Firestore 延遲初始化
│   │   └── user-data-repository.js    # Firestore 路徑、欄位映射與 CRUD
│   ├── infrastructure/browser/
│   │   └── local-data-repository.js   # localStorage、舊模板遷移與本機資料快照
│   ├── data/locales/                  # 英文介面、知識、範例、操作、配方與功能表單文案
│   └── shared/
│       ├── format.js                  # 日期、時間、粉水比與 HTML escaping
│       ├── locale.js                  # 支援語系與目前介面語系狀態
│       ├── units.js                   # 公克／盎司、攝氏／華氏換算與輸入限制
│       └── preferences.js             # 語言、感官模式、時區與單位偏好正規化
├── .github/workflows/deploy-pages.yml # PR 品質檢查與 GitHub Pages 靜態部署
├── firestore.rules                   # Firestore 使用者隔離和欄位驗證
├── firestore.indexes.json            # Firestore 複合索引
├── firebase.json                     # Firebase CLI、Firestore 與 Emulator 設定
├── sw.js                              # 靜態 App Shell 離線快取，不快取個人資料
├── package.json                       # 本機／CI 測試及 Graphify 工具命令
├── pnpm-lock.yaml                     # 開發測試工具鎖定版本
├── scripts/
│   ├── build-graphify-product-view.mjs # 從完整圖譜產生分層產品互動圖
│   └── build-graphify-readme-image.mjs # 產生 README 嵌入的 SVG 架構圖
├── playwright.config.mjs              # 桌面 Chromium 與 iPhone 16 WebKit E2E 設定
├── playwright.firebase.config.mjs     # Auth／Firestore Emulator 帳號整合測試設定
├── tests/
│   ├── domain.test.mjs                # 領域規則與純資料轉換測試
│   ├── i18n.test.mjs                   # 語系切換、翻譯覆蓋與使用者內容保護
│   ├── catalog-view.test.mjs          # 豆款／模板畫面呈現與輸出跳脫測試
│   ├── local-import.test.mjs          # 本機資料匯入規劃與識別碼檢查
│   ├── cloud-outbox.test.mjs          # 待同步佇列、帳號隔離及離線覆蓋測試
│   ├── cloud-revision.test.mjs        # 文件版本比較與衝突錯誤測試
│   ├── cloud-sync-service.test.mjs    # 同步服務與本機儲存失敗邊界測試
│   ├── account-session-service.test.mjs # 帳號生命週期、競態、匯入及重試測試
│   ├── architecture.test.mjs          # 全目錄依賴解析、分層邊界與循環檢查
│   ├── app-shell-controller.test.mjs   # 導覽、連線事件與跨頁 render 協調
│   ├── local-data-repository.test.mjs # 本機資料載入、遷移與相容性測試
│   ├── auth-controller.test.mjs       # 注入式 Firebase Auth 介面測試
│   ├── knowledge-controller.test.mjs  # 知識控制器互動與安全呈現測試
│   ├── brew-record-service.test.mjs    # 沖煮新增／更新／刪除及實驗關聯用例
│   ├── brew-experiment-service.test.mjs # 實驗儲存、驗證、刪除與舊資料正規化
│   ├── brew-history-controller.test.mjs # 歷史搜尋、濾杯與時間篩選
│   ├── features.test.mjs              # 比較資料、JSON 與 CSV 匯出測試
│   ├── dashboard.test.mjs             # 首頁統計、近期紀錄與近七日活動圖
│   ├── settings-controller.test.mjs   # 設定回填、單位換算與偏好保存
│   ├── recipe-library.test.mjs         # 內建模板增量補入測試
│   ├── firestore-rules.test.mjs       # Firestore Rules 欄位與隔離測試
│   ├── service-worker.test.mjs        # 離線快取與模組依賴完整性測試
│   └── e2e/
│       ├── brew-workflows.spec.mjs     # 桌面／手機主要使用流程瀏覽器測試
│       ├── firebase-account-session.spec.mjs # Auth／Firestore Emulator 帳號隔離流程
│       └── server.mjs                  # E2E 使用的本機靜態 HTTP 伺服器
├── VERSION                           # 版本號來源
├── CHANGELOG.md                      # 對使用者可見的版本變更
└── docs/
    ├── README.md                    # 專案程式、資料及文件分類導覽
    ├── AGENT-HANDOFF.md             # 架構邊界、接手方式、檢查與待辦
    ├── images/
    │   └── graphify-product-architecture.svg # README 使用的 Graphify 靜態圖
    ├── planning/
    │   ├── FINAL-SYSTEM-SPEC.md      # 目前系統需求、資料模型及驗收規格
    │   ├── 系統規劃書.md             # 原始需求來源
    │   ├── 系統架構決策.md           # 初期架構決策記錄
    │   └── 咖啡資料來源研究.md       # 配方來源與授權研究
    ├── UI-GUIDELINES.md             # 介面設計與響應式規範
    ├── GRAPHIFY.md                  # 架構圖譜更新方式與判讀限制
    ├── RELEASE-POLICY.md             # 版本號、遷移和發佈規則
    ├── DOMAIN-RULES.md               # 跨功能業務口徑與統一規則
    └── MAINTENANCE-LOG.md            # 每次修改的自我檢核及錯誤紀錄
```

## 資料儲存與同步

| 資料 | 主要欄位 | 未登入 | 登入 Firebase |
| --- | --- | --- | --- |
| 咖啡豆 | 名稱、烘豆商、產區、處理法、烘焙度、烘焙日、風味、備註 | 瀏覽器 `localStorage` | `users/{uid}/beans/{beanId}` |
| 沖煮模板 | 名稱、適用豆款、粉量、水量、水溫、濾杯、時間、研磨設定、分段步驟、來源與註記 | 瀏覽器 `localStorage` | `users/{uid}/recipes/{recipeId}` |
| 沖煮紀錄 | 豆款快照、時間、沖煮參數、評分、標籤、品飲筆記 | 瀏覽器 `localStorage` | `users/{uid}/brews/{brewId}` |
| 沖煮實驗 | 實驗名稱、主要變因、基準沖煮 ID、參與沖煮 ID、備註 | 瀏覽器 `localStorage` | `users/{uid}/experiments/{experimentId}` |
| 個人設定 | 語言、時區、單位及沖煮預設 | 瀏覽器 `localStorage` | `users/{uid}/settings/preferences` |
| 知識收藏／進度 | 文章收藏、學習步驟 | 瀏覽器 `localStorage` | 目前不做雲端同步 |

未登入時，主要資料以 `brewlab-` 前綴的 localStorage key 儲存，沖煮實驗新增 `brewlab-experiments` 集合。登入後 App 會載入該 UID 的 Firestore 資料；**不會自動把原有本機資料合併上傳**。設定的本機資料匯入和 JSON 備份還原都先預覽，再以新增方式匯入；重複資料略過、ID 衝突重新編號並保留豆款／模板／實驗對沖煮紀錄的關聯，雲端已有資料和偏好不會被覆寫。本機原始資料會保留，使用者確認後才新增至雲端。當雲端豆款、模板與沖煮紀錄都為空時，總覽另可選擇匯入示範資料。切換帳號或登出時，App 會還原登入前保留的本機快照。跨瀏覽器／裝置同步需要登入同一 Firebase 帳號。

`src/data/demo-data.js` 提供首次本機預覽用的範例豆款、沖煮和模板；範例不是使用者驗證過的個人配方。本機示範不會自動上傳。登入後個人豆款與沖煮紀錄依帳號從 Firestore 載入，尚未存在於帳號中的起始模板會在畫面中補上。當雲端豆款、模板與沖煮紀錄全部為空時，總覽可一鍵匯入範例集合；寫入前由 Firestore 交易再次檢查目標文件，避免覆蓋登入後才新增的資料。

Firestore Repository 將畫面欄位轉成雲端欄位（例如 `dose` → `doseGrams`），並在資料路徑中使用 Firebase UID。沖煮實驗使用獨立 `experiments` 集合，不更動既有沖煮紀錄文件；Rules 限制實驗變因、欄位、文字長度和每組 2–20 筆沖煮 ID。無需修改 indexes。JSON 備份 schema v2 新增 experiments 陣列；匯入器仍讀取 v1，沒有該欄位時視為空陣列。localStorage 舊資料不需遷移，新增實驗集合預設為空。

未登入的既有使用者會在第一次載入新版時，將缺少的內建來源模板附加到現有本機模板清單，已有自訂模板與同 ID 資料保留。此一次性新增由 localStorage 標記避免在刪除模板後反覆補回。雲端帳號會如既有起始模板模式載入尚未存在的內建模板；使用者可先查看，使用範例資料匯入或編輯儲存時才寫入 Firestore。

## 本機執行

專案沒有前端 bundler 或建置步驟。由專案根目錄啟動任一靜態 HTTP 伺服器即可預覽；不要以 `file://` 直接開啟 ES Modules。

```powershell
python -m http.server 43818
```

因為伺服器從專案根目錄啟動，請瀏覽 `http://localhost:43818/`。若改從專案的上一層目錄啟動，則瀏覽 `http://localhost:43818/BrewLab/`。停止伺服器按 `Ctrl+C`。純靜態預覽不保證 Google 登入可用；Firebase 登入還需要網路、正確 Firebase 設定，以及已授權的網域。

執行完整測試需 Node.js 24、pnpm 11.25.0、Java 21（Firestore Emulator），以及 Playwright Chromium 和 WebKit：

```powershell
pnpm install --frozen-lockfile
pnpm test:unit
pnpm test:rules
pnpm exec playwright install chromium webkit
pnpm test:firebase-session
pnpm test:e2e
```

`pnpm test` 依序執行單元測試、Firestore Rules Emulator 測試、桌面 Chromium 帳號工作階段整合測試，以及桌面 Chromium／iPhone 16 WebKit 瀏覽器流程。帳號整合測試使用一次性 Email/Password 測試帳號，透過明確啟用的 Firebase Emulator 模式連到隔離的 `demo-brewlab-rules` 專案，驗證帳號登入、Firestore 寫入、直接切換帳號、登出清除畫面，以及 Rules 阻止跨帳號讀取；不連正式 Firebase。此測試使用獨立的 `playwright.firebase.config.mjs`，不會被沒有 Emulator 的一般瀏覽器 E2E 重複執行。iPhone 設定模擬 Safari 的 WebKit、螢幕尺寸與觸控能力，不等同實體 iPhone。一般 E2E 涵蓋近七日活動圖、風味分析、實驗建立與刪除、手沖模擬、沖煮紀錄新增／查看／編輯／確認刪除、分秒輸入、雙杯比較、模板分段計時器、惡意記錄 ID 的安全渲染、JSON 備份預覽還原、分享卡下載、JSON／CSV 匯出、設定保存、首頁導覽和手機底部導覽。瀏覽器安裝只需執行一次；CI 會在 PR 和部署前執行品質檢查，僅非 PR 工作流程會部署 Pages。

Playwright 專用測試埠為 `43817`，設定會自行啟動 BrewLab E2E server，且不會重用任何已存在的服務，避免把其他專案誤當成測試網站。若該埠確實已被占用，可在 PowerShell 先設定另一個空閒埠，例如 `$env:PLAYWRIGHT_PORT = '43819'`，再執行 `pnpm test:e2e`。本機靜態預覽使用 `43818`，與 E2E 埠分開。

## Firebase 與安全

- Firebase 專案：`brewlab-trilobitexz-2026`；Firestore Standard，區域 `asia-east1`。
- Google 登入由 Firebase Authentication 提供；Firestore 規則與索引分別位於 `firestore.rules`、`firestore.indexes.json`。
- Web App config 位於 `src/core/firebase-config.js`。其中 Firebase Web API key 是瀏覽器識別設定，必須在 Google Cloud 設定 HTTP referrer/API 限制；**不要放入 Admin SDK 私密金鑰、服務帳號或伺服器 API secret**。
- 網站正式網域需加入 Firebase Authentication 的 Authorized domains。
- 開發者可用 `pnpm dev:emulators` 啟動本機 Auth 與 Firestore Emulator，再於另一個終端執行 `node tests/e2e/server.mjs`，並開啟 `http://127.0.0.1:43817/?firebaseEmulator=1`。該伺服器預設使用 BrewLab 專用 E2E 埠 `43817`，可用 `PORT` 環境變數覆寫。只有 `localhost`、`127.0.0.1` 或 `::1` 搭配精確參數 `firebaseEmulator=1` 才會連至 `demo-brewlab-rules` 與本機 Emulator；正式網域忽略該參數。Rules CI 測試仍是獨立測試流程。
- AI／Gemini 尚未整合，沒有前端 AI 金鑰或 Cloud Functions 部署流程。

文件分類、規格權責和原始需求來源見 [`docs/README.md`](docs/README.md)。

## 部署

`.github/workflows/deploy-pages.yml` 在 PR 和推送到 `main` 時先安裝鎖定的測試工具、Chromium 和 WebKit，執行單元測試、Firestore Rules Emulator、Auth／Firestore 帳號工作階段 Emulator 測試及桌面／iPhone 瀏覽器測試；只有非 PR 工作流程會部署 Pages。部署工作把 `index.html`、`manifest.json`、`coffee-bean.jpg`、`coffee-bean.svg`、`sw.js` 和 `src/` 放進 Pages artifact。部署完成後，workflow 會以 HTTP smoke check 確認正式站的首頁、manifest、Service Worker、主程式及本機資料 repository 都可取得。規劃書、維護紀錄、Firebase Rules 和其他根目錄文件不會放入網站 artifact。

`architecture.test.mjs` 會解析 `src/` 內的相對 import、檢查模組存在、限制 shared／core／application／features／infrastructure／data 的依賴方向，並拒絕循環依賴。每次推送後仍應確認 Actions 的 `Deploy BrewLab to GitHub Pages` 工作成功；部署工作本身會檢查正式站必要資產的 HTTP 回應。操作規則與故障處理請看 [`docs/RELEASE-POLICY.md`](docs/RELEASE-POLICY.md) 及 [`docs/MAINTENANCE-LOG.md`](docs/MAINTENANCE-LOG.md)。

## 開發者自我檢核

自動化測試涵蓋本機匯入規劃、近七日活動圖、Firestore Security Rules，以及桌面 Chromium 和 iPhone 16 WebKit 的主要流程；尚未加入 lint 或 build script。GitHub Actions 在部署前會執行單元、Rules Emulator 和瀏覽器測試。每批修改仍需檢查 Git diff、執行 `git diff --check`，對變更的 JavaScript 執行 `node --check <file>`，並在適用時檢視測試報告。Firebase 規則、索引或資料欄位變更，要另行記錄規則測試與實際部署狀態；不能只因靜態頁面載入成功就視為資料安全檢查通過。

版本號、變更摘要、錯誤原因、修正、檢查結果及部署結果應依 [`AGENTS.md`](AGENTS.md) 的規則同步記錄。自我檢核紀錄模板在 [`docs/MAINTENANCE-LOG.md`](docs/MAINTENANCE-LOG.md)。

首次接手時另請閱讀 [`docs/AGENT-HANDOFF.md`](docs/AGENT-HANDOFF.md)，確認資料邊界、不可誤刪的入口與相容模組，以及 Graphify 快照的日期；架構圖的更新方式見 [`docs/GRAPHIFY.md`](docs/GRAPHIFY.md)。
