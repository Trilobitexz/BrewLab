# 維護、自我檢核與錯誤紀錄

本檔是後續版本升級和修改的操作紀錄。每個可獨立辨識的變更／提交追加一筆；錯誤與警告要記錄發生階段、是否影響使用者、根因、處置、重驗結果和殘留風險。沒有錯誤時寫「無」。不可把推測寫成已確認根因；不可抄入 API key、token、使用者資料或其他秘密。

自我檢核規則見根目錄 [`AGENTS.md`](../AGENTS.md)，升版方式見 [`RELEASE-POLICY.md`](RELEASE-POLICY.md)。

## 紀錄格式

```text
### YYYY-MM-DD｜vX.Y.Z｜簡短變更名稱
- 變更範圍：檔案或功能
- 目的／行為變更：
- 自我檢查：列出實際執行的命令與手動檢查
- 錯誤／警告：無；或描述錯誤、階段、影響
- 根因與修正：確認結果；未知則標示待查
- 推送／部署：commit、分支、Actions run 狀態及連結
- 未解事項／回復方式：無；或記錄風險和回復步驟
```

## 變更紀錄

### 2026-11-30｜v0.6.0｜吧台操作與資料可攜功能

- **變更範圍：** 新增 `src/features` 下雙杯比較、表單／歷史／詳情呈現、注水計時、Canvas 分享卡、JSON／CSV 匯出模組；更新 `index.html`、`src/app.js`、`src/styles.css`、`sw.js`、單元與 E2E 測試、README、CHANGELOG、VERSION 及版本政策。`src/app.js` 由原約 71.9 KB 降至約 68.1 KB。
- **目的／行為變更：** 歷史頁最多勾選兩杯比較粉水量、粉水比、水溫、時間、濾杯、磨豆設定、喜好與感官評分、風味標籤；差異列高亮。新增計時支援開始／暫停／繼續／結束回填／重設，30 秒提醒悶蒸完成；詳情可輸出 PNG，支援 Web Share API 的裝置可直接分享，其他裝置下載；設定頁可下載含豆款、模板、紀錄與偏好的 JSON 備份或紀錄 CSV。CSV 欄位會跳脫雙引號並防止試算表公式注入。
- **資料相容與回復：** 未修改 localStorage 或 Firestore schema、Rules、indexes，也不需遷移。JSON 是當前已載入資料快照，不含 Firebase UID 或帳號識別；CSV 僅含沖煮紀錄。回復方式為 revert 本次應用程式提交；匯出的檔案由使用者自行保管。
- **自我檢查：** `node --check` 對 `src/app.js`、七個新增功能模組、`sw.js` 及兩個測試檔通過；`pnpm run test:unit` 10 項通過；`pnpm run test:e2e` 桌面 Chrome／Pixel 7 共 15 項通過、1 項桌面專屬測試依預期略過，涵蓋雙杯比較最多兩筆限制、30 秒悶蒸提示與時間回填、PNG 下載、JSON／CSV 下載及既有沖煮操作；`git diff --check` 通過。Firestore Rules Emulator 未執行，本次未改動 Firebase 資料路徑或規則。
- **錯誤／警告：** 初次在受限 sandbox 執行 E2E 時，本機測試伺服器無法綁定 `127.0.0.1:4173`；一次桌面計時器測試預期恰為 30 秒，但使用者互動期間真實計時經過 31 秒而失敗。GitHub CLI `gh` 未安裝。Node／Playwright 另提示 `NO_COLOR` 與 `FORCE_COLOR` 同時設定。無使用者資料或網站功能受影響。
- **根因與修正：** E2E 綁定失敗是執行環境限制，不是程式錯誤；依已授權的檢查流程以允許本機測試伺服器的方式重跑。計時器正常按實際經過時間回填；測試改驗證 30–31 秒範圍和回填一致性，避免在 30 秒提示後的互動延遲造成誤判，完整桌面／手機套件最終通過。因環境未安裝 GitHub CLI，改用 GitHub 公開 Actions API 和 Pages 網址核對。
- **推送／部署：** commit `9578e29` 已推送至 `main`；`HEAD`、`origin/main` 相同，工作樹乾淨。GitHub Actions [run #46421661366](https://github.com/Trilobitexz/BrewLab/actions/runs/46421661366) 的 `quality` 和 `deploy` jobs 均成功。正式首頁與 `sw.js` 回應 HTTP 200；確認頁面包含雙杯比較與資料匯出入口，Service Worker revision 為 `brewlab-shell-v0.6.0`。本次維護紀錄部署結果補記將以文件提交 `[skip ci]` 推送，避免重跑相同網站部署。
- **未解事項／回復方式：** 無 schema 遷移。原生分享能力依瀏覽器支援而異，不支援時會下載 PNG。若需回復功能，revert 本次應用程式提交即可。

### 2026-11-30｜v0.5.0｜有來源手沖模板庫

- **變更範圍：** `src/data/demo-data.js`、`src/app.js`、`src/core/recipe-library.mjs`、Firebase Repository、`firestore.rules`、桌面／手機 E2E 與單元測試、來源研究文件、README、CHANGELOG、VERSION、Service Worker。
- **目的／行為變更：** 新增粕谷哲 4:6 法、Switch 惡魔手沖 2.0、AD Cafe 厚實甜感四段注水，以及伊藤篤臣深焙三段注水模板。模板可展開步驟、來源及參數註記，也可編輯；舊版本機清單以一次性增量方式加入內建模板，不覆蓋自訂資料，刪除後不會再次自動補回。
- **資料相容與回復：** Recipe Firestore 文件新增選填 `brewSteps`、`sourceTitle`、`sourceUrl`、`relatedSourceTitle`、`relatedSourceUrl`、`sourceNote`；舊文件缺欄時 Repository 讀為空字串，沒有來源的模板仍只寫原有欄位。當來源資料全清空時更新會刪除雲端選填欄位。新版 Rules 限制字串長度、URL 為 HTTPS，建立與更新共用同一驗證器。localStorage 只新增版本標記 `brewlab-curated-recipes-v1` 並合併缺少的四筆固定 ID；既有同 ID／自訂模板不覆寫。沒有索引或沖煮紀錄欄位變更。回復程式可 revert 本次提交；已存在的選填雲端欄位不影響舊資料讀取。
- **自我檢查：** `git diff --check` 通過；`node --check` 對 `src/app.js`、`src/data/demo-data.js`、`src/core/recipe-library.mjs`、`src/infrastructure/firebase/user-data-repository.js`、`sw.js`、單元／Rules／Playwright 測試均通過；`pnpm run test:unit` 7 項通過；`pnpm run test:e2e` 桌面 Chrome／Pixel 7 共 9 項通過，1 個桌面專屬案例依預期跳過。瀏覽器驗證四份模板均顯示來源，步驟可展開，來源註記可編輯，舊本機模板合併與刪除不復活流程通過。推送後 GitHub Actions quality job 的完整單元、Rules Emulator、桌面／手機 E2E 測試成功。
- **錯誤／警告：** 本機 Rules Emulator 無法啟動，錯誤為無法執行 `java -version`；此環境沒有可用 Java。Firebase CLI 另印出 update-check 設定路徑權限警告，但 Emulator 的明確阻斷原因是 Java 缺失。Node／Playwright 印出 `NO_COLOR` 與 `FORCE_COLOR` 同時設定的無害警告；Git 提示 LF 可能轉為 CRLF，`git diff --check` 仍通過。YouTube 頁面未能擷取字幕，伊藤篤臣參數以使用者提供的筆記記錄並在模板中標示未核實限制。
- **根因與修正：** 本機 Rules Emulator 未到測例階段，原因是主機沒有 Java。GitHub Actions 配置 Java 後，同一批 Rules Emulator 測試成功，涵蓋舊模板、新來源欄位、建立／更新欄位驗證、網址／長度拒絕與未知欄位拒絕。來源無法從 YouTube 取回時，沒有補造參數，改在模板備註中保留資料來源與不確定性。
- **推送／部署：** commit `b4d2d28` 已推送到 `main`；GitHub Actions [run #46388845066](https://github.com/Trilobitexz/BrewLab/actions/runs/46388845066) quality、deploy 均成功。正式首頁與 `sw.js` 回應 HTTP 200；Service Worker revision 為 `brewlab-shell-v0.5.0`。依使用者核准執行 `pnpm exec firebase deploy --only firestore:rules --project brewlab-trilobitexz-2026 --non-interactive`，Firebase 編譯成功並回報 Rules 已 released 至 Cloud Firestore。
- **未解事項／回復方式：** Rules Emulator CI 通過，Rules 已部署；尚未用已登入的真實帳號手動驗證新來源欄位寫入。若需回復應用程式，revert `b4d2d28`；若需回復 Rules，從 Firebase Console／CLI 部署前一版規則；一次性 localStorage 標記可保留，以免未來再次載入時重新加入已刪除模板。

### 2026-11-30｜v0.4.2｜桌面與手機瀏覽器測試

- **變更範圍：** Playwright 桌面 Chrome／Pixel 7 Chromium 測試、測試伺服器、pnpm scripts、Pages workflow、README、CHANGELOG、VERSION、版本政策與本檔。
- **目的／行為變更：** 在 Pages 部署前執行本機資料匯入、Firestore Rules 和桌面／手機主要操作測試；操作案例涵蓋首頁導覽、沖煮紀錄新增／查看／編輯／確認刪除、分秒輸入、設定保存與手機底部導覽。失敗時保留 Playwright 報告。
- **資料相容與回復：** 未修改使用者資料、localStorage 格式、Firestore 欄位、Rules 或 indexes。只新增開發依賴與 CI 測試；回復時 revert 本次提交即可。
- **自我檢查：** `node --check playwright.config.mjs`、`node --check tests/e2e/server.mjs`、`node --check tests/e2e/brew-workflows.spec.mjs` 通過；`pnpm run test:unit` 5 項通過；`pnpm run test:e2e` 5 項通過、桌面專案的 1 個手機專屬案例依預期跳過；`git diff --check` 通過。完整 `pnpm test` 執行到 Firestore Rules Emulator 階段停止，沒有執行 E2E；之後獨立執行 E2E 通過。
- **錯誤／警告：** 首次 E2E 執行的桌面新增紀錄案例未新增列（預期 5、實際 4），失敗畫面顯示秒數欄位為空。後續單獨重跑桌面案例及完整桌面／手機 E2E 均通過。完整 `pnpm test` 無法啟動 Firestore Emulator，因本機找不到 Java。GitHub Actions 另有 Node.js 20 棄用警告，未阻擋 quality job。
- **根因與修正：** 秒數欄位首次失敗的根因尚未確認；在測試中加入分鐘與秒數填入後的明確值檢查，避免欄位未填時才從列表筆數錯誤發現。未確認應用程式缺陷。Firestore Emulator 的原因為本機未配置 Java；GitHub Actions 使用 Temurin Java 21，Rules Emulator 測試通過。首次部署的 artifact metadata 錯誤根因未能確認；後續同一 workflow 設定重跑成功，沒有程式或設定修正可證明根因，推測是暫時性 GitHub Actions／Pages artifact metadata 問題。
- **推送／部署：** commit `b4fc7e1` 已推送到 `main`。GitHub Actions [run #46362597654](https://github.com/Trilobitexz/BrewLab/actions/runs/46362597654) 的 `quality` 成功、`deploy` 因找不到 `github-pages` artifact metadata 失敗。維護紀錄追記 commit `37da1b9` 推送後觸發重跑，[run #46362950963](https://github.com/Trilobitexz/BrewLab/actions/runs/46362950963) 的 `quality`、`deploy` 均成功。正式首頁與 `sw.js` 均回應 HTTP 200；Service Worker 快取版本仍為 `brewlab-shell-v0.4.1`，因本批沒有更動網站執行檔。
- **未解事項／回復方式：** 完整本機 `pnpm test` 受 Java 缺失限制；GitHub Actions 已完整通過 unit、Rules Emulator 和 E2E。首次部署 metadata 失敗已由後續重跑成功，無目前部署阻塞。程式回復方式為 revert `b4fc7e1`。

### 2026-11-30｜v0.4.2｜部署結果補記

- **變更範圍：** 僅更新本檔，補記 v0.4.2 測試基礎設施的部署重試結果。
- **目的／行為變更：** 記錄首次 Pages deploy artifact metadata 失敗、後續重跑成功，以及正式網站驗證；不改變網站行為。
- **自我檢查：** `git diff --check` 通過；GitHub Actions run #46362950963 的 quality、deploy 均成功；正式首頁與 Service Worker 回應 HTTP 200，Service Worker cache revision 為 `brewlab-shell-v0.4.1`。
- **錯誤／警告：** 首次 run #46362597654 的 deploy job 找不到該 run 的 `github-pages` artifact metadata；同一程式與 workflow 的後續 run 成功。根因未能確認。
- **根因與修正：** 後續重跑成功，沒有程式碼或 workflow 設定修正可證實根因；以暫時性 GitHub Actions／Pages artifact metadata 問題記錄，保留不確定性。
- **推送／部署：** 功能提交 `b4fc7e1` 與部署重試觸發提交 `37da1b9` 均已推送至 `main`；兩次提交後 `origin/main` 與本機 HEAD 一致。紀錄補記使用 `[skip ci]`，不重跑相同網站部署。
- **未解事項／回復方式：** 無目前部署阻塞；本機 Firestore Emulator 仍因未配置 Java 無法執行，Actions 已通過 Rules 測試。本筆文件可獨立 revert。

### 2026-11-30｜v0.4.1｜部署結果補記

- **變更範圍：** 僅更新本檔，補記 v0.4.1 推送後的 CI 與 Pages 結果。
- **目的／行為變更：** 記錄版本政策同步提交的實際驗證狀態；不改變應用程式行為。
- **自我檢查：** `git diff --check` 通過；GitHub Actions `quality` 與 `deploy` jobs 均成功。正式首頁及 Service Worker 回應 HTTP 200，Service Worker 回傳 `brewlab-shell-v0.4.1`。
- **錯誤／警告：** 無。
- **根因與修正：** 無。
- **推送／部署：** 應用程式／版本資訊 commit `89d9918` 已推送到 `main`；GitHub Actions [run #46360062267](https://github.com/Trilobitexz/BrewLab/actions/runs/46360062267) 的 quality、deploy 均成功。此補記會另以 `[skip ci]` 提交，不會重跑相同網站部署。
- **未解事項／回復方式：** 無；本次僅補記部署狀態。

### 2026-11-30｜v0.4.1｜版本政策資訊同步

- **變更範圍：** `VERSION`、`README.md`、`docs/RELEASE-POLICY.md`、`CHANGELOG.md`、`sw.js` 與本檔。
- **目的／行為變更：** 修正版本政策仍指向 v0.3.0 的過期說明，統一目前版號 v0.4.1 及 PATCH／MINOR 範例；提升 Service Worker cache revision，確保 PWA 可更新。
- **資料相容與回復：** 沒有改變使用者資料、Firestore 欄位、Rules 或 indexes。回復時還原版本字串與 cache revision 即可。
- **自我檢查：** `git diff --check` 與 `node --check sw.js` 通過；比對 `VERSION`、README、版本政策及 Service Worker，均一致為 v0.4.1。
- **錯誤／警告：** 無。
- **根因與修正：** 盤點時發現版本政策文件的目前版本與實際 `VERSION` 不一致；已統一文件與版本來源。
- **推送／部署：** commit `89d9918` 已推送到 `main`，本機與 `origin/main` 相同。GitHub Actions [run #46360062267](https://github.com/Trilobitexz/BrewLab/actions/runs/46360062267) 的 quality、deploy 均成功；正式首頁及 Service Worker 均回應 HTTP 200。
- **未解事項／回復方式：** 無。

### 2026-11-30｜v0.4.0｜部署與自我檢查結果補記

- **變更範圍：** 僅更新本檔，記錄 v0.4.0 應用程式提交完成後的 GitHub Actions、Pages 與 Service Worker 驗證結果。
- **目的／行為變更：** 補記已推送提交的檢查和部署狀態；本次文件更新不改變應用程式行為。
- **自我檢查：** `git diff --check` 通過；沒有 JavaScript、資料模型或介面程式修改。GitHub Actions API 確認 quality、deploy jobs 均成功；正式 Pages 首頁與 Service Worker 回應 HTTP 200，Service Worker 回傳 `brewlab-shell-v0.4.0`。
- **錯誤／警告：** 首次查詢 Pages 狀態時，PowerShell 將 `$home` 視為唯讀內建變數，該次查詢中止；重命名為 `$pageResponse` 後查詢成功，無應用程式影響。
- **根因與修正：** PowerShell 變數名稱不區分大小寫，`$home` 與唯讀的 `$HOME` 衝突；改用專用變數名稱後重驗通過。
- **推送／部署：** v0.4.0 應用程式 commit `e21a8d0` 已推送到 `main`；GitHub Actions [run #46358894141](https://github.com/Trilobitexz/BrewLab/actions/runs/46358894141) quality、deploy 均成功。此文件補記會另以 `[skip ci]` 提交，不觸發新的網站部署。
- **未解事項／回復方式：** 本次文件補記無新增未解事項；前筆應用程式提交的桌面／手機實際操作檢查限制見上方紀錄。如需回復可 revert 本次文件提交。

### 2026-11-30｜v0.4.0｜沖煮紀錄編輯與分秒時間

- **變更範圍：** `index.html`、`src/app.js`、`src/features/brew-insights.js`、`src/styles.css`、`sw.js`、`README.md`、`CHANGELOG.md`、`VERSION` 與本檔。
- **目的／行為變更：** 沖煮詳情提供編輯與二次確認刪除；編輯保留原記錄 ID、沖煮日期和既有 Firestore 文件路徑。左上 BrewLab 標誌返回首頁。沖煮、模板和偏好時間改用分／秒輸入，列表、詳情及模板卡顯示 `分:秒`。星級標示為個人喜好，雷達圖標示為感官強度自評。Service Worker 快取名稱更新至 v0.4.0。
- **資料相容與回復：** localStorage 的 `time` 仍為總秒數；Firestore 沿用 `totalTimeSeconds` 與原文件 ID，Rules 已允許使用者刪除自己的沖煮文件，未更動 schema、Rules 或 indexes，無需遷移。回復程式可 revert 本次提交；資料本身沒有轉換。
- **自我檢查：** `git diff --check` 通過；`node --check src/app.js`、`node --check src/features/brew-insights.js`、`node --check sw.js` 通過；`pnpm run test:unit` 5 項通過。完整 `pnpm test` 的單元測試通過，但本機 Firestore Emulator 未啟動：Firebase CLI 無法執行 `java -version`。推送後 GitHub Actions 的 `quality` 與 `deploy` jobs 均成功，包含 Rules Emulator 檢查。以程式碼檢視確認編輯／刪除沿用既有 Repository 的 `upsertUserRecord`／`deleteUserRecord`，Rules 僅允許本人刪除。正式 Pages 首頁和 Service Worker 回應 HTTP 200，回傳快取版本 `brewlab-shell-v0.4.0`。桌面與手機瀏覽器實際操作檢查未執行，當前工具環境沒有可操作的瀏覽器。
- **錯誤／警告：** 本機 Rules Emulator 啟動失敗；沙箱首次建立 Git 提交被 `.git` 寫入權限阻擋；環境未安裝 `gh` CLI。未發現應用程式錯誤。
- **根因與修正：** 本機缺少 Java，故 Emulator 無法 spawn `java -version`；Git metadata 不在一般可寫範圍，依使用者已授權的推送流程取得執行核准後提交成功；`gh` CLI 不存在，改用唯讀 GitHub REST API 查核 Actions。GitHub Actions 的 Java 21 環境完成 Rules 測試與部署。桌面／手機 UI 點擊驗證仍待可用瀏覽器環境。
- **推送／部署：** commit `e21a8d0` 已推送至 `main`，`HEAD` 與 `origin/main` 相同且工作目錄乾淨。GitHub Actions [run #46358894141](https://github.com/Trilobitexz/BrewLab/actions/runs/46358894141) 的 `quality`、`deploy` 均成功；正式 Pages 首頁與 Service Worker 均回應 HTTP 200。
- **未解事項／回復方式：** 尚未人工檢視不同螢幕寬度。無資料遷移風險；如需回復，revert commit `e21a8d0` 即可。

### 2026-11-30｜v0.3.0｜本機資料保護與離線 App Shell

- **變更範圍：** 本機資料匯入規劃與 Firestore Repository、豆款封存／恢復、Firestore Rules、Service Worker、Pages 品質工作、測試、README、版本與變更紀錄。
- **目的／行為變更：** 登入後可預覽並確認新增本機資料至雲端；範例資料去重、重複資料略過、衝突識別碼重編並保留豆款／模板關聯，雲端既有文件不覆寫。本機資料不刪除。豆款以選填 `archivedAt` 時間戳封存，歷史資料保留。Service Worker 僅快取靜態 App Shell，不快取 Firebase 個人資料。Rules 新增向下相容的封存欄位驗證及感官分數範圍限制。
- **資料相容與回復：** 舊豆款文件未含 `archivedAt` 時仍符合 Rules，無既有文件批次遷移或索引變更。匯入採新增文件交易；每個 450 筆批次分別提交，若後續批次失敗，重新預覽會識別已匯入的相同資料，並可再試。還原封存豆款可清除封存標記；回復程式版本不需轉換既有文件。
- **自我檢查：** `pnpm install --frozen-lockfile` 通過；`pnpm run test:unit` 的 5 個本機匯入案例通過（含關聯保留與無效 Firestore ID 排除）；所有修改的 JavaScript 檔案 `node --check` 通過；JSON、YAML 解析及 `git diff --check` 通過。GitHub Actions run #15 的 `quality` job 通過本機匯入與 Firestore Rules Emulator 測試；`deploy` job 成功。正式 Pages 首頁與 `sw.js` 均回應 HTTP 200，`sw.js` 為 v0.3.0。Firebase CLI 成功編譯並部署 Rules。桌面／手機瀏覽器互動畫面檢查未完成：本機 localhost 預覽未能連線，Chrome headless 未產生畫面截圖。
- **錯誤／警告：** 初次在沙箱執行 pnpm 時，Windows 拒絕建立工作區 symlink（`EPERM`）；另一次測試安裝回報尚有套件 build scripts 未核准。這些是開發檢查環境／pnpm 設定問題，應用程式資料未受影響。
- **根因與修正：** 初次在沙箱執行 pnpm 時，Windows 拒絕建立工作區 symlink（`EPERM`）；提升權限後 `pnpm install --frozen-lockfile` 成功。pnpm 忽略套件 build scripts 的問題由 `pnpm-workspace.yaml` 明確設定：拒絕不需要的 `@firebase/util`、`protobufjs` build，並允許 Firebase CLI 所需的 `re2` 安裝腳本，取得相符的預編譯檔。本機 Rules Emulator 因未安裝 Java 而無法啟動；改由 Actions Temurin Java 21 執行，Rules 測試通過。localhost 畫面檢查仍受本機預覽連線限制，無已確認的應用程式錯誤。
- **推送／部署：** commit `809e611` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #15](https://github.com/Trilobitexz/BrewLab/actions/runs/46356546109) 的 `quality`、`deploy` jobs 均成功；正式 Pages 首頁及 Service Worker 回應 HTTP 200。Firestore Rules 已於 2026-11-30 編譯並部署至 `brewlab-trilobitexz-2026`。
- **未解事項／回復方式：** 尚未完成桌面／手機實際互動檢視。既有資料無需備份／遷移；如需回復程式改動可 revert 本次 commit，封存的豆款可在 App 內恢復。Rules 回復方式為部署回復版本內的 `firestore.rules`。

### 2026-11-30｜v0.3.0｜部署結果維護紀錄補記

- **變更範圍：** 僅更新本檔，補記 v0.3.0 實際推送、Actions、Pages 和 Firebase Rules 部署結果。
- **目的／行為變更：** 讓已推送版本的維護記錄反映實際完成狀態。
- **自我檢查：** 本次更新後執行 `git diff --check`；沒有 JavaScript、資料模型或介面程式修改。
- **錯誤／警告：** 無。
- **根因與修正：** 無。
- **推送／部署：** v0.3.0 應用程式提交的 GitHub Actions run #15 已通過 `quality` 與 `deploy`，Firebase Rules 已部署。此為維護紀錄補記，commit 使用 `[skip ci]`，不改變 Pages artifact。
- **未解事項／回復方式：** 無；回復本筆文件更新可 revert 文件提交。

### 2026-11-30｜v0.2.0｜風味洞察與行動版體驗

- **變更範圍：** `index.html`、`manifest.json`、`src/app.js`、`src/features/brew-insights.js`、`src/infrastructure/firebase/user-data-repository.js`、`src/styles.css`、Pages workflow、`README.md`、`CHANGELOG.md`、`VERSION` 與本檔。
- **目的／行為變更：** 新增四項感官分數與 SVG 風味雷達圖、同豆前次比較、烘焙天數提示、空雲端帳號的一鍵示範資料交易匯入、常見濾杯選項及 PWA manifest。未登入首頁會標示本機範例資料，登入不會自動上傳；資料 schema 和 Firestore Rules 未更動。
- **自我檢查：** `node --check src/app.js`、`node --check src/infrastructure/firebase/user-data-repository.js`、`node --check src/features/brew-insights.js`、`git diff --check` 通過；`manifest.json`、`firebase.json` 和 `firestore.indexes.json` 均可解析。對 `brew-insights.js` 的冒煙檢查驗證了第 3 天養豆標示、賞味期分類、無效日期降級、完整／不完整評分辨識，以及目前與前次雷達圖輸出，全部通過。人工瀏覽器畫面檢查未執行：CUA 核心啟動回報 `helper_unknown_error: setup refresh had errors`；Playwright 套件可用，但 Chromium 執行檔不存在。Firestore 交易尚未連接 Emulator 或實際資料庫驗證。
- **錯誤／警告：** 檢查環境無可用的自動化瀏覽器，因此無法確認實際桌面與手機畫面；這是檢查環境限制，未確認為應用程式錯誤。首次冒煙命令遇到 PowerShell 引號解析錯誤及 Node 不支援的旗標；改以 Node 原生 ESM 載入方式執行後通過。GitHub Actions 顯示 Node.js 20 棄用警告，尚未阻擋部署。
- **根因與修正：** 本機瀏覽器工具初始化失敗且缺少 Playwright Chromium，無法做視覺 QA。修正冒煙命令方式後，純邏輯檢查通過。剩餘風險是使用者實際裝置版面和 Firestore 交易尚未實測。
- **推送／部署：** commit `6bbcc6c` 已推送至 `main`；[GitHub Pages Actions #13](https://github.com/Trilobitexz/BrewLab/actions/runs/46345431117) 成功，約 20 秒，`deploy` job 成功並產生 `github-pages` artifact。該次仍顯示 Node.js 20 棄用警告。
- **未解事項／回復方式：** 先以 Chrome/Safari 在正式網址驗證桌面、手機及加入主畫面流程；再用 Firestore Emulator 驗證一鍵匯入與既有文件保護。資料 schema 未變更，不需資料遷移；回復時還原本次 commit。

### 2026-11-30｜v0.1.0｜專案架構文件與版本檢核規則

- **變更範圍：** `README.md`、`VERSION`、`CHANGELOG.md`、`AGENTS.md`、本檔與 `docs/RELEASE-POLICY.md`。
- **目的／行為變更：** 文件化目前實作架構、功能、資料路徑、開發方式和已知限制；定義版本號規則、版本遷移要求、每批修改紀錄與未來代理的自我檢核規範。`VERSION` 設為 `0.1.0` 開發基線，未建立 Git tag 或 GitHub Release。
- **自我檢查：** 通過 `git diff --check`；對 12 個 JavaScript 模組執行 `node --check`；解析 `firebase.json`、`firestore.indexes.json`；檢查所有 Markdown 本地連結；確認 `VERSION` 符合 `MAJOR.MINOR.PATCH`。全部通過。
- **錯誤／警告：** 本次文件與語法檢查無錯誤。推送後的 Pages 部署會由 Actions 自動觸發；如發生失敗，應在下方追加錯誤及重驗紀錄。
- **推送／部署：** 推送至 `main` 後，確認該提交對應的 Actions run 結果，並在此紀錄中補充失敗事件（若有）。
- **回復方式：** 回復本次文件／規則變更的 Git commit；如需回復版號，依 `VERSION` 與 `CHANGELOG.md` 一併調整。

### 2026-11-29｜v0.1.0｜無障礙介面與 Pages workflow

- **變更範圍：** `index.html`、`src/styles.css`、`src/features/accessibility.js`、`.github/workflows/deploy-pages.yml`。
- **目的／行為變更：** 對話框加上焦點移入／循環、Esc 關閉、背景 inert 和焦點返回；導覽目前頁面提供 `aria-current`；改善觸控區、焦點提示與減少動態效果；Pages artifact uploader 升級 v4。
- **自我檢查：** `node --check src/features/accessibility.js`、`node --check src/app.js` 與 `git diff --check` 通過。
- **錯誤／警告：** GitHub Actions run #10 曾在部署階段取 artifact metadata 失敗，但當次 run 顯示 `github-pages` artifact 已產生。錯誤輸出沒有足夠資訊確認根因，不能斷定是程式碼或廣泛服務事故。之後 #10 成功完成；更新 uploader v4 的 #11 artifact 產生正常，deploy job 成功。Node.js 20 棄用提示仍在，沒有阻擋部署。
- **本機工具錯誤：** 一般 Windows 命令環境曾在 shell 啟動前回報 `helper_unknown_error: setup refresh had errors`；較高權限執行後 Git、語法檢查和推送成功。這是 Codex 執行環境問題，非 BrewLab 應用錯誤。
- **推送／部署：** commit `8314e1d` 已推送至 `main`；GitHub Actions deploy job 成功，約 15 秒。檢查時 `HEAD` 與 `origin/main` 一致，工作目錄乾淨。
- **後續事項：** 評估相容的 GitHub Actions 版本以消除 Node.js 20 deprecation warning；升級前確認 GitHub Pages 支援與相容性。

## 待追加範例

新增功能、錯誤修正、依賴或部署調整，請複製上方紀錄格式並放在本節之前。失敗的檢查也要保留記錄，待修正後追加重驗結果，不要覆寫失敗歷史。
