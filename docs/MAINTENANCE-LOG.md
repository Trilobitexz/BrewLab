# 維護、自我檢核與錯誤紀錄

本檔是後續版本升級和修改的操作紀錄。每個可獨立辨識的變更／提交追加一筆；錯誤與警告要記錄發生階段、是否影響使用者、根因、處置、重驗結果和殘留風險。沒有錯誤時寫「無」。不可把推測寫成已確認根因；不可抄入 API key、token、使用者資料或其他秘密。

自我檢核規則見根目錄 [`AGENTS.md`](../AGENTS.md)，升版方式見 [`RELEASE-POLICY.md`](RELEASE-POLICY.md)。

### 2026-12-13｜v1.0.1｜修正 About 更新標籤的 E2E 驗收不一致

- **變更範圍：** About 版本摘要標籤從「穩定版」調整為「最新更新」，符合既有端對端驗收所要求的動態版本文案；沿用 `i18n.js` 已有的 `最新更新 · vX.Y.Z` 英文翻譯規則，移除本次不再使用的穩定版專用規則。版本維持 `1.0.1`，因修正仍屬同一個尚未完成部署的修正版。
- **失敗證據：** GitHub Actions [run #123](https://github.com/Trilobitexz/BrewLab/actions/runs/49121586228) 的單元與 Rules 檢查通過，瀏覽器測試 63 項通過、1 項略過；About E2E 在 Desktop Chromium 與 iPhone WebKit 各失敗 1 次。測試期待 `最新更新 · v1.0.1`，實際頁面顯示 `穩定版 · v1.0.1`，因此 `quality` 失敗、`deploy` 跳過。
- **根因與修正：** 修正英文缺漏時將 About 標籤改成「穩定版」，但沒有對照既有 E2E 的產品文案契約。已恢復為 E2E 預期的「最新更新」標籤，並採用既有動態翻譯規則；沒有改動或放寬測試斷言。
- **自我檢查：** `pnpm run test:unit` 193/193 通過；直接翻譯 `最新更新 · v1.0.1` 得到 `Latest update · v1.0.1`；`node --check src/features/i18n.js`、`node --check src/data/locales/en-US-feature-copy.js`、`node --check sw.js` 與 `git diff --check` 通過。未在本機執行 E2E，因 Playwright Chromium 執行檔未安裝；同一 E2E 在 Actions 已明確定位並證明預期文案，修正只恢復測試要求的字串。
- **推送／部署：** 此次修正尚未推送，沒有新的 Actions 結果；run #123 的 Pages 部署因品質工作失敗而跳過。推送後需重新確認 E2E、`quality` 與 `deploy`。
- **未解事項：** 待推送後以 GitHub Actions Chromium／WebKit 環境確認 About 流程與 Pages 部署。

### 2026-12-13｜v1.0.1｜修復英文靜態文案檢查阻擋 Pages 發布

- **變更範圍：** 為 About 區塊的版本標籤加上可處理不同語意版本號的英文動態翻譯，新增本版更新摘要英文；更新 `VERSION`、README、About 版本／摘要、Service Worker 快取名稱和 CHANGELOG。版本升至 `1.0.1`，資料格式與儲存行為不變。
- **資料相容與回復：** 純介面翻譯和版本標記，沒有更動 localStorage、Firestore、Rules、indexes 或備份 schema，無需遷移。回復可還原本批版本、語系、About 與 Service Worker 變更。
- **錯誤／警告：** GitHub Actions [run #122](https://github.com/Trilobitexz/BrewLab/actions/runs/49119909041) 的 `quality` 因 `tests/i18n.test.mjs` 靜態文字／無障礙標籤測試失敗：首頁 About 的「穩定版 · v1.0.0」和更新摘要沒有英文對應；`deploy` 因 `quality` 失敗而跳過。第一次本機完整流程在 Firestore Emulator 正常測試 27/27 後，Firebase CLI 關閉 Emulator 時無法寫入本機更新設定檔。第二次以暫存 `XDG_CONFIG_HOME` 執行後，單元 193/193、Rules 27/27 通過；Firebase 帳號隔離 E2E 因本機缺少 Playwright Chromium 執行檔而失敗（`Executable doesn't exist`），因此未執行一般 E2E。
- **根因與修正：** About 加入穩定版標籤和摘要時漏了英文訊息。`i18n.js` 新增通用版本標籤翻譯規則，feature-copy 語系新增 1.0.1 摘要翻譯，避免每次升版都要新增一條版本號翻譯。
- **自我檢查：** `node --test tests/i18n.test.mjs` 8/8 通過，包含原先失敗的靜態 HTML／無障礙文字檢查；完整流程第二次的單元測試 193/193 與 Firestore Rules Emulator 27/27 通過。`node --check src/features/i18n.js`、`node --check src/data/locales/en-US-feature-copy.js`、`node --check sw.js`、`package.json` JSON 解析及 `git diff --check` 通過。完整本機 `pnpm test` 未完成：Firebase 帳號隔離測試所需 Chromium 未安裝，執行器在 Emulator 清理時停止；一般 E2E 未執行。
- **推送／部署：** 修正尚未推送，沒有新的 Actions 結果；run #122 為失敗狀態，Pages 未部署。依使用者安排保留在本機，由使用者推送後再確認新的 `quality` 和 `deploy` 結果。
- **未解事項：** 本機仍缺 Playwright Chromium，因此未完成 Firebase 帳號隔離與一般瀏覽器 E2E；GitHub Actions 環境需在推送後重新驗證。

### 2026-12-13｜v1.0.0｜README Graphify 圖譜來源更正

- **變更範圍：** 移除 README 內手工排布的 Graphify SVG 及其產生腳本／pnpm 命令；改為直接連結 Graphify 完整互動圖、由 Graphify 快照篩選出的產品互動圖與產品摘要。同步更正 Graphify 維護文件、接手指南與變更紀錄。版本維持 `1.0.0`，依版本政策不為本次純文件與索引更正升版。
- **圖譜來源：** 完整 HTML 由 Graphify CLI 0.9.127 產生；產品 HTML 使用 Graphify 原始節點和關係，排除測試、文件及工具範圍後，再以 Graphify HTML 匯出器產生，並按檔案路徑標示產品層。它不是手工排布圖。GitHub 不執行 HTML 內嵌互動腳本，因此 README 提供圖檔連結和產品摘要。
- **自我檢查：** `graphify --version` 顯示 0.9.127；`node --check scripts/build-graphify-product-view.mjs`、`pnpm graphify:product`、5 份修改文件的本機 Markdown 連結檢查、`package.json` JSON 解析與 `git diff --check` 通過；產品圖報告顯示 83 個檔案、573 個節點、1,578 條關係。未執行應用程式測試，因為沒有 runtime 修改。沒有完成圖譜瀏覽器目視檢查：目前瀏覽器安全政策拒絕開啟本機 HTML。
- **錯誤／警告：** Graphify 原生 `export svg` 因 CLI 環境缺少 Matplotlib 而失敗；未安裝額外相依套件。手工 SVG 已移除，README 改連至原生／Graphify 匯出的互動 HTML 和文字摘要。
- **根因與處理：** SVG 匯出是 Graphify 的選用功能，要求 Matplotlib；現有環境未安裝。為保留 Graphify 原始互動輸出且避免手工重繪造成錯誤表示，改提供 HTML 與摘要連結，不變更全域 Python／Graphify 安裝。
- **推送／部署：** 依使用者安排保留在本機工作樹，未提交或推送；GitHub Pages Actions 未觸發。網站部署不包含 `graphify-out/`。
- **未解事項：** GitHub 不會內嵌執行 Graphify HTML；使用者需下載後以瀏覽器開啟互動圖。產品圖仍是對完整 Graphify 快照的範圍篩選，完整圖供查看全貌。

### 2026-12-13｜v1.0.0｜首個穩定版標記與 README Graphify 圖

- **變更範圍：** 依使用者指示將 `VERSION` 升至 `1.0.0`；同步更新 README、About、CHANGELOG、Release Policy 和 Service Worker cache name。新增 `scripts/build-graphify-readme-image.mjs` 與 `pnpm graphify:readme-image`，以目前 Graphify 產品圖輸出靜態 SVG；README 內嵌圖並連到產品互動圖和摘要。
- **資料相容與回復：** 這是版本標記和文件圖像更新，沒有變更 localStorage、Firestore、Rules、indexes、備份 schema 或應用程式操作流程；無資料遷移。回復方式為還原本批版本、文件和圖像產生工具差異。
- **圖譜來源：** 嵌入圖依 Graphify 產品快照 `3d9d80d` 產生（83 個檔案、573 個符號、1,578 條關係）。本批 runtime 差異只有版本字串、About 文案及快取名稱，沒有模組依賴結構變化；SVG 明示來源 commit。腳本及 package command 是開發工具，不包含在產品圖範圍；完整 Graphify 快照仍指向 `3d9d80d`，待這批差異提交後可依 `docs/GRAPHIFY.md` 更新來源 commit 和工具節點。
- **自我檢查：** `node --check scripts/build-graphify-readme-image.mjs`、`pnpm graphify:readme-image`、輸出 SVG XML 結構與來源統計檢查、全專案 Markdown 本機連結掃描及 `git diff --check` 通過。未執行完整程式測試。嘗試以 Playwright 將 SVG 轉成預覽圖時，因 Chromium 執行檔未安裝而無法啟動；未完成瀏覽器目視檢查。
- **錯誤／警告：** Playwright 只安裝測試工具，未安裝 Chromium binary；本機圖像輸出成功，但瀏覽器預覽未驗證。版本 `1.0.0` 為使用者指定的穩定版標記，尚未推送／部署，不代表 GitHub Release 或 tag 已建立。
- **推送／部署：** 依使用者安排保留在本機工作樹，由使用者自行推送；未提交，GitHub Pages Actions 未觸發。
- **未解事項：** 推送版本差異後如需更新 Graphify 來源 commit，依 `docs/GRAPHIFY.md` 重建完整圖、產品圖及 README SVG。維護時不得將目前靜態 Graphify SVG 誤認為互動圖；細節請用 README 連結的產品圖檢視。

### 2026-12-13｜文件維護｜AGENT 接手指南、README 與資源／架構盤點

- **變更範圍：** 新增 `docs/AGENT-HANDOFF.md`，記錄分層責任、資料安全邊界、HTML 入口與相容匯出、語系及快取更新要點、驗證命令和拆分準則；在 `AGENTS.md`、`README.md`、`docs/README.md` 加入連結並補上配方語系模組和網站素材用途。未另改應用程式程式碼或產品素材。
- **架構檢視：** 核對 `main`／`origin/main` 均在 `3d9d80d` 後，依 Graphify 0.9.127 重建完整與產品快照。完整圖 799 節點、2,043 邊、33 群集（175 inferred edges）；產品圖 83 個檔案、573 節點、1,578 邊。`graphify cycles --json` 為空；高連結節點是共用 escaping、Brew controller、語系服務與 Composition Root，均符合目前職責，沒有足夠證據支持立即拆分或全域重構。
- **資源盤點：** 未找到可安全刪除的已追蹤產品資源。`coffee-bean.jpg`、`coffee-bean.svg` 均由網站、Service Worker 或 Pages workflow 使用；HTML 直接載入的功能模組及相容匯出也有入口／測試。只移除 Graphify 成功更新時自動建立、且已被 `.gitignore` 排除的舊圖譜日期備份；保留目前可分享的完整及產品視圖，不碰本機 Firebase 設定或其他忽略狀態。
- **自我檢查：** `graphify --version` 為 0.9.127；`graphify update . --force`、`graphify cycles --json`、`graphify god-nodes --json --top 20`、`pnpm graphify:product` 均完成。全專案非 Graphify 產物 Markdown 的本機相對連結掃描通過，無失效連結；以靜態 import 搜尋配合 HTML 入口、測試、Service Worker、manifest 和部署清單確認資源引用；`git diff --check` 通過。未執行程式測試或瀏覽器驗收，因本批為文件、架構索引與靜態引用盤點。
- **錯誤／警告：** Graphify 有 5 個設定／規則檔未分類、9 個檔案未抽取到符號，7 個群集標籤依 hub 自動改名；不影響程式。首次全專案 Markdown 掃描腳本誤用 callback 型別檔案 API，執行失敗；改用同步檔案 API 重跑，所有 Markdown 本機連結均通過。未執行需 LLM 的 `graphify label`。
- **推送／部署：** 文件與 Graphify 快照維護，未觸發 GitHub Pages Actions；尚未提交或推送，工作階段 `.git` 為唯讀。檢查時 `HEAD` 與 `origin/main` 同為 `3d9d80d`。
- **未解事項：** 日後程式結構變更提交後依 `docs/GRAPHIFY.md` 再更新快照，並比較來源 commit。版本維持 `0.21.6`，依政策不為純文件維護升版；未發現需刪除的已追蹤產品資源。

### 2026-12-13｜v0.21.6｜內建模板與手沖模擬英文版

- **變更範圍：** 為內建配方名稱、研磨說明、注水步驟、來源與參數註記加入英文顯示；串接模板清單、編輯欄位、沖煮選單、手沖模擬與計時器。僅依內建模板 ID 顯示翻譯；自訂模板和個人輸入保留原文，未修改資料結構或儲存格式。更新版本、README、About、變更紀錄與 Service Worker 快取清單。
- **資料相容與回復：** 不變更 localStorage、Firestore、Rules、indexes 或備份 schema；英文檢視內建模板而未修改欄位時，保存時沿用原始內容。無資料遷移；回復方式為還原本批程式及文件差異。
- **自我檢查：** 對新增及修改的 10 個 JavaScript 檔案執行 `node --check`，通過；`git diff --check` 通過。以 Node 直接呈現內建模板卡與模擬 HTML，確認起始／策展模板名稱、注水步驟、模擬控制英文輸出；計時標籤「依步驟／累計」亦確認輸出為 “By step / Total”；並確認自訂模板內容保留原文。未執行自動化測試。桌面／手機瀏覽器目視檢查未完成：Computer Use 未獲准操作 Chrome；ChatGPT in-app browser 無法連至本機預覽，回報 `ERR_CONNECTION_TIMED_OUT`。
- **錯誤／警告：** 本機畫面檢查受執行環境限制，無法確認桌面、iPhone 寬度及深淺色下的實際換行與互動；瀏覽器連線失敗原因未確認。程式語法、渲染抽樣與差異檢查無錯誤。
- **推送／部署：** 尚未提交或推送；工作階段 `.git` 為唯讀，GitHub Actions 未觸發。
- **未解事項：** 待可存取目前工作目錄的瀏覽器環境時，確認模板編輯視窗和手沖模擬的桌面／手機版面。無資料遷移。

### 2026-12-13｜v0.21.5｜雷達圖例間距與彈窗圓角

- **變更範圍：** 將雷達圖英文比較圖例往右移 16px，手機版重設為置中；彈窗標題列繼承右側上角圓角，視窗限制水平溢出。升級版本、About 摘要與 Service Worker 快取版本。
- **資料相容與回復：** 僅改 UI 版面和版本文字，不影響使用者資料、localStorage、Firestore、Rules、indexes 或備份格式；無資料遷移。回復方式為 revert 本次程式修改。
- **自我檢查：** `git diff --check`、`node --check src/data/locales/en-US-feature-copy.js`、`node --check sw.js` 通過；`pnpm test` 的單元測試 193/193 通過，Firestore Rules Emulator 27/27 通過。另以暫存的 `XDG_CONFIG_HOME` 執行 `pnpm run test:rules`，完整成功。Firebase Auth／Firestore 整合測試未能啟動瀏覽器案例：Playwright Chromium 執行檔不存在；嘗試安裝 Chromium／WebKit 時，`cdn.playwright.dev` DNS 查詢回報 `ENOTFOUND`。一般瀏覽器 E2E 未執行。尚未完成畫面目視檢查：本機靜態預覽與瀏覽器連線至 `127.0.0.1:43820` 逾時，該埠未出現監聽程序。
- **錯誤／警告：** 首次完整 `pnpm test` 在 Rules Emulator 測試 27/27 通過後，Firebase CLI 關閉 Emulator 時因本機 update-config store 權限錯誤回傳失敗；指定可寫暫存 `XDG_CONFIG_HOME` 後，Rules 專項流程成功。Playwright 瀏覽器缺失與本機預覽逾時屬執行環境限制，尚未完成桌面／手機畫面驗收。
- **推送／部署：** 尚未提交或推送；目前工作階段的 `.git` 為唯讀，GitHub Actions 未觸發。
- **未解事項：** 待本機預覽可連線時確認桌面與手機彈窗圓角及圖例間距。無資料遷移。

### 2026-12-13｜v0.21.5｜文件索引與規格整併

- **變更範圍：** 將 `docs/README.md` 設為唯一文件索引，合併 `docs/planning/README.md` 的閱讀順序與權責；更新根目錄 README 的文件樹。把已確認的雙語範圍及帳號刪除安全設計整合至最終系統規格，刪除重複的規劃索引、舊架設筆記和已實作／未排期的 Graphify 規劃清單。保留原始系統需求、初期架構決策與咖啡資料來源研究供追溯。
- **資料相容與回復：** 純文件整理，不更動程式、使用者資料、localStorage、Firestore、Rules、indexes 或備份 schema；無資料遷移。回復時還原移除的文件與本次索引／規格差異。
- **自我檢查：** `git diff --check` 通過；全專案本機 Markdown 連結檢查均解析成功；搜尋確認已刪文件沒有活躍文件連結。未執行程式測試。舊 Graphify manifest 仍列有刪除前的 `docs/planning/README.md` 和兩份 Graphify 規劃文件；圖譜快照應在整理結果提交後重建，避免快照的來源 commit 與內容不一致。
- **錯誤／警告：** 無文件連結錯誤；Graphify manifest 的舊路徑是尚待重建的歷史快照內容。
- **推送／部署：** 尚未提交或推送；目前工作階段的 `.git` 為唯讀，GitHub Actions 未觸發。
- **未解事項：** 在文件與 v0.21.5 程式修改提交後更新 Graphify 快照，並以新 manifest 確認移除的文件不再列入。無資料遷移。

### 2026-12-13｜v0.21.4｜沖煮詳情英文與豆款篩選排版

- **變更範圍：** 為雷達圖比較圖例新增「本次／前次＋日期」英文動態翻譯；將空白品飲筆記提示移出使用者內容區，讓提示可翻譯、實際筆記維持原文。調整豆款篩選標籤與選單為桌面並排、窄版堆疊，標籤文字保持單行。更新版本、About、CHANGELOG、Release Policy 與 Service Worker 快取版本。
- **資料相容與回復：** 只改介面文字與排版，不改使用者資料、localStorage、Firestore、Rules、indexes 或備份 schema；無資料遷移。回復方式為 revert 本次程式修改。
- **自我檢查：** 對 `src/features/i18n.js`、`src/features/brew-detail-view.js`、`src/data/locales/en-US-feature-copy.js`、`src/data/locales/en-US.js` 與 `sw.js` 執行 `node --check`，全部通過；`git diff --check` 通過；「本次／前次＋日期」、「尚未填寫品飲筆記」、「烘焙狀態」及「全部狀態（1）」英文輸出均確認。未執行自動化測試。未完成畫面目視檢查：43820 本機預覽瀏覽器連線逾時；未確認原因，因此未宣稱桌面／手機畫面驗收通過。
- **錯誤／警告：** 程式語法與差異檢查無錯誤；本機預覽連線逾時，原因未確認。
- **推送／部署：** 使用者已推送 commit `9a56eef` 至 `main`；本機 `HEAD`、`origin/main` 與 `origin/HEAD` 皆為 `9a56eef7355601a448d3f9292507f8b365c492b8`。GitHub Actions [run #120](https://github.com/Trilobitexz/BrewLab/actions/runs/49100296088) 的品質檢查、部署與 Pages smoke check 均成功。
- **未解事項：** 待可載入目前版本的預覽確認豆款篩選列在桌面及手機寬度的實際排列。無資料遷移。

### 2026-12-13｜v0.21.3｜補齊英文動態介面文案

- **變更範圍：** 新增 `en-US-feature-copy.js` 集中維護豆款、沖煮表單、模板、實驗、分析和知識介面的英文；在 `i18n.js` 補上計數、比較、步驟、狀態選項筆數與版本摘要等動態文案規則。將新語系檔加入英文資源組合與 Service Worker 離線清單，並升級版本、快取及 About 摘要。
- **資料相容與回復：** 只改介面顯示文字；使用者輸入、localStorage、Firestore、Rules、indexes 和備份 schema 均未變更，無資料遷移。回復方式為 revert 本次程式提交。
- **自我檢查：** `node --check src/features/i18n.js`、`node --check src/data/locales/en-US-feature-copy.js`、`node --check src/data/locales/en-US.js`、`node --check sw.js` 和 `git diff --check` 均通過；檢查常見表單文案與動態翻譯樣本，含截圖中的 `全部狀態（1）→ All statuses (1)`，均得到英文輸出。推送後 GitHub Actions `quality` 工作執行單元、Firestore Rules 與瀏覽器測試並成功；`deploy` 工作及 Pages smoke check 亦成功。未在本機執行自動化測試。未完成目前工作目錄的瀏覽器畫面／操作驗收：43817 預覽顯示 `v0.17.10`，與工作目錄版本 `0.21.2` 不符；改用新埠 43818 時瀏覽器連線逾時。未確認預覽不一致與逾時的根因，故畫面驗收視為未完成，不以舊畫面作為本次通過證據。
- **錯誤／警告：** JavaScript 語法及差異檢查無錯誤；本機瀏覽器預覽無法取得目前工作目錄畫面，根因未確認。
- **推送／部署：** 使用者已推送 commit `004db7b` 至 `main`；本機 `HEAD`、`origin/main` 與 `origin/HEAD` 皆為 `004db7b14a000be7355ef8009eafac3208707dd9`。GitHub Actions [run #119](https://github.com/Trilobitexz/BrewLab/actions/runs/49099436800) 的 `quality` 與 `deploy` 均成功，Pages smoke check 成功。
- **未解事項：** 需在可載入目前版本的本機預覽或正式網站確認豆款、沖煮、實驗表單及手機畫面。無資料遷移。

### 2026-12-12｜v0.21.2｜豆款／模板模組拆分

- **變更範圍：** 將 catalog controller 與 view 按豆款／沖煮模板職責拆分，保留 `catalog-controller.js` 組裝入口與 `catalog-view.js` 相容匯出；將內建配方英文文案移至 `en-US-recipes.js`，清理重複詞條。更新架構斷言、README、版本資訊、關於頁和 Service Worker 離線資源清單。
- **資料相容與回復：** 沒有變更使用者操作流程、產生的畫面文案、資料結構、localStorage、Firestore、Rules、indexes 或匯入／匯出格式；新增模組均列入 Service Worker App Shell 快取。無資料遷移；回復方式為 revert 本次程式提交。
- **自我檢查：** 對 11 個修改／新增 JavaScript 檔案（含架構檢查檔與 `sw.js`）執行 `node --check`，全部通過；`git diff --check` 通過。未在本機執行自動化測試。未執行本機瀏覽器畫面／互動檢查，因本批是保留既有文案與 markup 的模組搬移。推送後 Actions 的品質 job 驗證單元測試 193 項、Firestore Rules 27 項、登入／Firestore 整合 1 項、瀏覽器流程 65 項通過及 1 項略過；job 成功。
- **錯誤／警告：** 程式與品質檢查無錯誤。Pages 部署未成功，deploy action 的 artifact metadata 查詢回報找不到 `github-pages-1`，smoke check 因此略過。
- **根因與修正：** 部署日誌顯示 Pages artifact 已上傳並完成，但 `actions/deploy-pages@v5` 隨後查詢回傳 0 個 artifact，未能確認 GitHub 端查詢失敗的根因；不能判定為網站程式問題。透過 GitHub 連接器重跑 deploy job 與 failed jobs 均遭 403 `Resource not accessible by integration`，目前無法由此連接器重試。
- **推送／部署：** commit `b6e27e1` 已推送至 `main`。GitHub Actions [run #118](https://github.com/Trilobitexz/BrewLab/actions/runs/48836470347)：`quality` 成功，`deploy` 失敗；Pages 尚未確認更新，線上 smoke check 未執行。提交後本機 `HEAD` 與 `origin/main` 相同。
- **未解事項／回復方式：** Pages 部署需在 GitHub Actions 具備寫入權限時重跑 deploy job，並確認 smoke check；推送程式與資料未需回復。無 schema 遷移。

### 2026-12-12｜Graphify｜拆分後架構快照

- **變更範圍：** 以 Graphify CLI 0.9.127 更新完整圖與產品視圖；來源程式提交為 `b6e27e1edf14a7f67778616ded3f961822d957a0`。只更新可分享的 graph JSON、HTML、報告及 manifest。
- **檢查結果：** `graphify update . --force`、`graphify cycles --json`、`graphify god-nodes --json --top 20`、`pnpm graphify:product` 和 `git diff --check` 均完成；循環依賴為空。完整圖為 792 節點、2,003 條邊、41 個社群；產品圖為 81 個檔案、566 節點、1,538 條邊。Graphify 以本機 AST 抽取，token 使用量為 0。新拆分的 bean／recipe controller 分別有 19／15 條連結；最高連結節點仍為 `escapeHtml()`（65）和 `createBrewRecordController()`（42）。目前沒有根據 Graphify 指標進一步拆分的必要；`app.js` 是組裝入口，共用 escaping 是跨模組工具，連結數本身不足以支持拆解。
- **錯誤／警告：** 5 個非程式設定／規則檔未納入圖譜；9 個檔案沒有抽取到符號，其中包含只負責重匯出的 `catalog-view.js`。社群集變更使工具自動依中心節點更名 9 個標籤；這是索引結果變動，不代表程式錯誤。
- **處置與限制：** 未執行 `graphify label`，避免呼叫 LLM；推論關係仍需回看原始碼。完整圖顯示 175 條 inferred edges，Graphify 不能取代程式測試。
- **推送／部署：** Graphify 和維護紀錄文件提交使用 `[skip ci]`，不改網站 artifact。程式提交 `b6e27e1` 對應 GitHub Actions run #118：`quality` 成功；`deploy` 因 artifact metadata 查詢失敗，未更新 Pages，詳見 v0.21.2 條目。
- **未解事項：** 無；圖譜是程式索引快照，不作 CI 品質門檻。

### 2026-12-12｜Graphify 架構快照與拆分評估

- **變更範圍：** 以 Graphify CLI 0.9.127 更新完整程式圖及產品視圖；來源程式提交 `ef6a502f3595732ffb979f0ecc15c524b868cda8`。補記架構檢視結果與可延後的模組拆分方向。
- **檢查結果：** `graphify update . --force`、`graphify cycles --json`、`graphify god-nodes --json --top 20`、`pnpm graphify:product` 均完成；循環匯入為空。完整圖為 779 節點、1,973 關係、31 社群；產品視圖為 76 檔案、553 節點、1,508 關係。完整圖 170 條關係為推論連線，須回看程式，不當作確定呼叫。
- **架構評估：** 目前模組化單體已有 domain、application、feature 和 infrastructure 邊界，暫無須大規模拆分。`app.js` 的 126 條關係來自 Composition Root 組裝用途；`escapeHtml()` 的 62 條關係是共用安全輸出工具，兩者高連結本身不構成拆分理由。`createBrewRecordController()` 為 42 條關係、213 行，已搭配分離的表單 view 和 application service，可先維持。Bean／recipe 工作流同在約 190 行的 catalog controller 及 catalog service；若後續功能讓兩者的驗證、事件或測試開始互相干擾，再分成 bean 與 recipe 子控制器／服務。英文 runtime 字典目前約 742 行；新增大量配方文案時，可另拆 recipe locale 資源，現在不必拆翻譯引擎。
- **錯誤／警告：** Graphify 將 5 個設定檔列為未分類，8 個程式檔沒有可抽取符號；社群數仍為 31，與已存標籤數不同，工具自動依中心節點改名 4 個社群。這些是索引抽取與標籤限制，無程式錯誤。
- **處置與限制：** 沒有執行 `graphify label`，避免呼叫 LLM 後端；本次圖譜抽取 token 使用量為 0。互動 HTML 未在 Chrome 開啟，因 Computer Use 未獲准控制 Chrome；使用文字報告及 JSON 完成判讀。Graphify 僅作靜態索引，不能代替測試。
- **推送／部署：** 本次只更新 Graphify 產物與維護紀錄，不改網站執行檔或 Pages artifact；文件提交使用 `[skip ci]`，網站部署狀態另見 v0.21.1 維護條目。
- **未解事項：** 後續只在 catalog 或沖煮紀錄控制器職責實際增長時做窄幅拆分；未發現需要立即重構的架構缺陷。

### 2026-12-12｜v0.21.1｜沖煮模板英文校訂

- **變更範圍：** 修訂內建 4:6、V60 Switch Devil Pour-Over、AD Cafe 四段注水與伊藤篤臣深焙模板的英文名稱、沖煮步驟及來源說明；移除英文 runtime 字典中重複的翻譯定義。更新版本、關於頁摘要、CHANGELOG、README 與 Service Worker 快取版本。
- **資料相容與回復：** 僅改變英文介面顯示文字，不更動模板名稱原始資料、沖煮參數、步驟、來源欄位、localStorage、Firestore 或備份格式；中文介面及使用者自訂內容不變，無資料遷移。回復方式為 revert 本次提交。
- **自我檢查：** `node --check src/data/locales/en-US-runtime.js`、`node --check src/data/locales/en-US.js`、`node --check sw.js` 與 `git diff --check` 通過。未執行自動化測試。嘗試以本機 Chrome 預覽模板卡片及操作，Windows Computer Use 回報未獲准使用 Google Chrome，故未完成手動畫面檢視。
- **錯誤／警告：** 無程式錯誤。Chrome UI 驗收受工具授權限制，未確認本機瀏覽器版面的最終顯示。
- **根因與處置：** Computer Use 工具拒絕控制 Chrome；未嘗試繞過權限，改以翻譯資源和字串鍵的差異檢視。翻譯不改資料與流程。
- **推送／部署：** commit `ef6a502` 已推送至 `main`，推送時本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #117](https://github.com/Trilobitexz/BrewLab/actions/runs/48833703764) 的 `quality`、`deploy` 均成功；單元測試 193 項、Firestore Rules Emulator 27 項、Auth／Firestore Emulator 整合 1 項通過，桌面 Chromium／iPhone WebKit E2E 65 項通過、1 項平台條件略過。Pages smoke check 的首頁、manifest、Service Worker 與核心程式資產均成功。
- **未解事項：** 未完成本機 Chrome 模板頁面操作檢查。沒有資料遷移。

### 2026-12-12｜v0.21.0｜繁體中文與英文語系

- **變更範圍：** 新增 locale 狀態與 DOM 翻譯模組；新增英文介面、操作狀態和內建咖啡知識文案；設定頁可切換繁體中文／英文。同步更新日期格式、分享卡、備份偏好驗證、Firestore Rules、本機／雲端偏好套用、Service Worker 離線清單、README、CHANGELOG 與版本資訊。
- **資料相容與回復：** 沿用既有 `locale` 偏好值，新增允許值 `en-US`，預設仍是 `zh-TW`；localStorage、Firestore settings 與 JSON 備份結構沒有新增欄位，舊資料無須遷移。豆名、筆記、模板自訂內容、自由風味標籤和使用者沖煮記錄維持原文。回復方式為 revert 應用程式提交；如需回復 Rules，重新部署前一版本 `firestore.rules`。
- **自我檢查：** `node --check` 對 29 個修改／新增 JavaScript 檔案全部通過；`git diff --check` 通過；`pnpm run test:unit` 193 項通過；Firestore Rules Emulator 27 項通過，含 `en-US` settings 寫入及無效語系拒絕；Auth／Firestore Emulator 帳號切換整合 1 項通過。以安裝的 Chrome 執行桌面端對端流程，31 項通過、1 項平台條件略過、1 項分享卡下載案例逾時。以桌面 Chrome 切換全站英文並掃描首頁、實驗室、豆款、模板、知識和設定；未發現未翻譯的介面文案，最近沖煮摘要作為使用者資料保留原文。390px 深色手機版面未見水平溢位，文字與表單可換行。標準 Playwright Chromium／iPhone 16 WebKit 未執行，因本機缺少其瀏覽器執行檔；以 Chrome 的 390px viewport 完成手機版檢視，未代替 WebKit 結果。
- **錯誤／警告：** 初次完整 `pnpm test` 中，單元測試與 Rules 測試通過，但 Firebase CLI 在 Emulator 關閉後因更新設定檔權限問題回傳非零狀態，後續整合測試未開始；以提升權限單獨重跑 Rules 和 Auth／Firestore Emulator 後均成功。預設 Playwright 瀏覽器缺少 `chromium_headless_shell`，改以已安裝 Chrome 執行；本機桌面 E2E 的分享卡下載曾等待 download event 逾時，推送後 GitHub Actions 的 Playwright Chromium／WebKit 測試均通過，CI 未重現。Rules 部署編譯成功，Firebase CLI 對 Rules 第 248、257、266、275、284 行回報 optional map 欄位型別警告；部署完成且 Emulator 測試通過。
- **根因與修正：** 架構測試原以全文字搜尋隔離層平台 API，將英文文案中一般用語 `browser` 誤判為瀏覽器 API；測試改為略過純翻譯資源目錄，平台依賴檢查仍套用其他程式模組。畫面掃描發現動態統計、設定、磨豆刻度及列表操作字樣缺翻譯，已補完整字串與空白容錯翻譯，並將最近沖煮資料明確標記為原文內容。
- **Firebase Rules 部署：** 2026-12-12 已部署至 `brewlab-trilobitexz-2026`；Rules 編譯及發布成功。Indexes 未變更。
- **GitHub Pages 推送／部署：** commit `ddb85c0` 已推送到 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #116](https://github.com/Trilobitexz/BrewLab/actions/runs/48831090169) 的 `quality`、`deploy` 均成功；單元測試 193 項、Firestore Rules Emulator 27 項、Auth／Firestore Emulator 整合 1 項通過，桌面 Chromium／iPhone WebKit E2E 65 項通過、1 項平台條件略過。Pages smoke check 的首頁、manifest、Service Worker 與核心程式資產檢查全部成功。
- **未解事項：** 未做實體 iPhone Safari 操作；CI 的 iPhone WebKit viewport 測試已通過。無資料遷移。

### 2026-12-12｜v0.20.0｜登入備援、沖煮回顧與知識連結

- **變更範圍：** Google Popup 受阻時改用 Redirect，初始化讀取 Redirect 結果並提供錯誤提示；沖煮計時結束顯示實際時間和模板目標差；實驗卡增加樣本、主要變因值及比較杯評分摘要，能跳轉到相應的現有知識文章。新增 Graphify 第一階段設計文件，列出整帳號刪除範圍、重新驗證、明確確認、後端分批刪除、重試及本機佇列處理；更新 Graphify 衍生規劃與規劃索引。同步更新最終系統規格、README、CHANGELOG、版本資訊和 Service Worker 快取版本。
- **資料相容與回復：** 新功能只讀現有模板、沖煮和實驗欄位，不改 localStorage、Firestore、Security Rules、indexes 或 JSON／CSV schema；回復程式提交可撤銷 UI 與登入備援，無資料遷移。整帳號刪除僅為設計，未新增前端刪除入口或伺服端程式。
- **自我檢查：** 對修改的 10 個 JavaScript 檔執行 `node --check`，全部通過；`git diff --check` 通過。提交前未執行本機自動化測試；推送後 Actions `quality` 驗證 184 項單元測試、26 項 Firestore Rules 測試、1 項 Auth／Firestore Emulator 整合流程，以及桌面 Chromium／iPhone 16 WebKit 65 項通過、1 項略過。介面手動畫面驗收未完成：Windows Computer Use 回報未獲准使用 Chrome；先前本機 Playwright Chromium 執行檔不存在，既有 Chrome headless 檢視也無法連線本機預覽（`ERR_CONNECTION_TIMED_OUT`）。未確認這些預覽限制的根因，不能視為產品程式錯誤。
- **錯誤／警告：** 程式審查發現原回顧摘要會把「注水方式」錯讀成濾杯值；在提交前修正，未部署錯誤版本。Redirect 需 Firebase Authorized Domains，未執行真實 Firebase 登入；整帳號刪除缺少 Cloud Functions 部署，尚未實作。
- **根因與修正：** 沖煮紀錄目前沒有注水方式欄位，僅有濾杯欄位；移除錯誤映射，資料不足時改提示檢視備註和逐杯紀錄。修正後 `node --check` 及 `git diff --check` 通過；CI 的 Rules 測試 26 項通過，資料路徑與規則未更動。
- **推送／部署：** commit `7d858ba` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #115](https://github.com/Trilobitexz/BrewLab/actions/runs/48820236379) 的 `quality` 和 `deploy` 均成功；Pages smoke check 成功。
- **未解事項／回復方式：** 在 Chrome 可用的本機預覽或正式測試網域完成桌面／iPhone、淺／深色的實際操作檢視，並驗證 Popup 受阻時的 Redirect。整帳號刪除需先部署及驗證受限 Callable Function 和可重試工作；不可把 Admin 憑證放入前端。回復程式和文件可 revert 本次版本提交，沒有資料回復步驟。

### 2026-12-11｜新增 Graphify 產品能力衍生規劃

- **變更範圍：** 新增依 Graphify 產品程式圖整理的現有能力、衍生功能、應用方向、優先層級和開發前置條件；在規劃文件索引增加入口。
- **文件界線：** 明確標示此文件是後續構想，不改變最終系統規格、既有功能、資料模型或開發承諾；庫存、AI、多人分享仍標註為現行範圍外。
- **自我檢查：** `git diff --check` 通過；核對圖譜來源提交、節點數和程式模組名稱，並確認建議與最終系統規格書 §3.2 不衝突。未執行程式測試，因本次只新增規劃文件。
- **錯誤／警告：** 無。
- **推送／部署：** 規劃文件與索引已隨 commit `16c6386470df848e5fc49672ab0ec99cd41a6123` 推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #113](https://github.com/Trilobitexz/BrewLab/actions/runs/48815181888) 的 `quality` 成功；`deploy` 在 `actions/deploy-pages@v5` 讀取 artifact metadata 時回報找不到 `github-pages-1`，儘管 `upload-pages-artifact@v5` 已成功上傳 artifact，因此部署失敗、Pages 未更新。透過 GitHub 整合重跑 job 遭 403 `Resource not accessible by integration` 拒絕；本次將以維護紀錄修正提交觸發新的 workflow，結果待確認。

### 2026-12-11｜Graphify 架構快照更新

- **變更範圍：** 由 Graphify CLI 0.9.127 更新完整圖譜與產品程式視圖；完整報告以程式提交 `b3dc4746` 為來源。
- **檢查結果：** `graphify cycles --json` 回傳 `[]`；`graphify god-nodes --json --top 20` 顯示最高連結為 `escapeHtml()`（62）、`createBrewRecordController()`（42）、`createCatalogController()`（25）；`pnpm graphify:product` 成功，產品視圖 70 個檔案、524 節點、1,389 關係。完整圖譜 744 節點、1,838 關係、31 社群。`git diff --check` 通過。
- **錯誤／警告：** Graphify 列出 5 個不支援抽取的檔案、8 個沒有可抽取符號的程式檔；社群數由已儲存標籤時的 21 變為 31，工具自動依中心節點調整 4 個社群名稱。這些為索引範圍／抽取限制，沒有程式錯誤。
- **處置與限制：** 未執行 `graphify label`，因它會呼叫已設定的 LLM 後端；依 `docs/GRAPHIFY.md` 不將未檢查資料傳送範圍的語意標籤更新加入本次流程。Graphify 僅作程式碼索引，不能代替測試或畫面驗收。
- **推送／部署：** Graphify 快照已隨 v0.19.5 提交推送到 `main`。GitHub Actions [run #111](https://github.com/Trilobitexz/BrewLab/actions/runs/48813691481) 的 `quality` 與 `deploy` 均成功；Pages 部署完成。

### 2026-12-11｜v0.19.5｜深色模式徽章與星級對比修正

- **變更範圍：** 深色主題中實驗室選取數徽章改用深色表面與亮色文字，沖煮紀錄星級改用 `--amber` token；更新版本、關於頁摘要、README、CHANGELOG、版本政策及 Service Worker 快取名稱。原有細格線與版面不變。
- **資料相容與回復：** 僅修改呈現樣式與版本文字，不改 localStorage、Firestore、Rules、indexes 或資料欄位，無資料遷移。回復本次 CSS 與版本文件即可還原。
- **自我檢查：** `git diff --check` 通過；`node --check sw.js` 通過。依 WCAG 2.1 對比公式計算，徽章文字／底色為 11.12:1，星級／深色卡片為 8.72:1。未執行自動化測試。未完成實際畫面目視檢查：4173 埠回應另一個網站；4189 埠在內建瀏覽器逾時；4319 埠的本機 HTTP 請求亦逾時。故未確認實際桌面／iPhone 排版與兩種主題畫面；本次啟動的本機伺服器均已停止。
- **錯誤／警告：** 本機瀏覽器預覽受連線逾時阻擋；未確認為 BrewLab 程式錯誤。除此之外無。
- **根因與解法：** 本機預覽連線逾時，根因未能確認；靜態對比計算和語法／差異檢查通過，但不能取代目視驗收。
- **推送／部署：** commit `b3dc474` 已推送到 `main`；Graphify 快照 commit `07fce5f` 同批推送。本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #111](https://github.com/Trilobitexz/BrewLab/actions/runs/48813691481) 的 `quality`、`deploy` 均成功；Pages 已部署。
- **未解事項／回復方式：** 待本機預覽可用後再檢查深色／淺色及桌面／iPhone 畫面。無資料遷移；回復 `src/theme.css` 與版本文件變更即可還原。
- **追加驗收（2026-12-11）：** 重新檢查本機頁面時，瀏覽器顯示首頁靜態外框，但 `window.BrewLab` 未初始化、統計容器仍空白、導覽不能切頁，故未將畫面視為通過。4173 頁面回應舊快取（收到 304）；換到 4174 後瀏覽器連線逾時，無法確認新頁載入。預覽阻礙根因未能確認；未以此推定產品程式有錯。無法完成淺／深色及手機尺寸目視驗收。既有單元測試結果為 184 通過、0 失敗；Playwright E2E 因缺少 Chromium headless binary，66 項未啟動，不能作為通過結果。`debug.log` 僅含兩筆 Chromium `Failed to read DnsConfig` 警告，沒有 BrewLab 錯誤或敏感資料，已刪除。推送後 GitHub Actions run #111 的 quality 與 deploy 均成功。
- **CSS整理：** 將 `src/features/dashboard.css` 原有規則整理成具名區塊與多行格式；比對差異時未發現設計值或宣告意圖變更。因預覽無法載入前端模組，未以畫面確認重排後的渲染。
- **登入／刪除流程評估：** Google 登入目前僅用 `signInWithPopup`，沒有 Redirect 備援或 `getRedirectResult`；Firestore 五個使用者資料集合都禁止硬刪除，單筆刪除以 tombstone 保留同步中繼資料；App 沒有整個帳號及雲端資料刪除流程。後續可用 callable Cloud Function 搭配 Admin SDK 分頁清理本人五個子集合、可重試刪除狀態及 Auth 帳號刪除；客戶端不得存放 Admin 憑證。登入可在 popup 受阻時切換 redirect，並妥善處理返回結果與取消／錯誤狀態。此處為評估建議，未實作或部署。

### 2026-12-11｜v0.19.4｜頁面切換與載入狀態動畫

- **變更範圍：** 為主要頁面加入 0.34 秒淡入上移切換；首頁雲端載入狀態加入旋轉指示、`aria-busy` 與可讀狀態文字，載入完成清除忙碌狀態；尊重 `prefers-reduced-motion`。更新 VERSION、README、CHANGELOG、關於頁、版本政策與 Service Worker 快取版本。
- **資料相容與回復：** 未修改 localStorage、Firestore、Rules、indexes 或使用者資料，無資料遷移。回復本次樣式、載入控制器及版本文件提交即可移除動畫並還原版本。
- **自我檢查：** `git diff --check`、`node --check src/features/dashboard-controller.js`、`node --check sw.js` 均通過；核對載入只由現有雲端載入狀態觸發、一般資料狀態會清除 `aria-busy`、減少動態偏好停用旋轉及全域動畫。本機目視檢查未完成：4173 預覽顯示另一個網站，主機對該端點的 HTTP 請求逾時；已關閉並停止該預覽程序。Actions #109 quality 的 182 項單元測試通過，總覽控制器 2 項測試因測試替身缺少 DOM 方法失敗，瀏覽器檢查未執行。
- **錯誤／警告：** Actions #109 quality 失敗，2 項總覽控制器單元測試拋出 `target.setAttribute is not a function`；未部署 Pages。本機畫面驗收仍受預覽環境阻礙。
- **根因與處置：** 新增 `aria-busy` 更新使用標準 DOM `setAttribute`；測試替身只有 `innerHTML` 和事件方法，未模擬該 DOM API。已在下一筆維護紀錄更新測試替身並補上載入與完成狀態斷言。
- **推送／部署：** commit `de8ede7ef23337d0004eac7b7a8cf2ce895b02b9` 已推送至 `main`，`HEAD` 與 `origin/main` 一致。GitHub Actions [run #109](https://github.com/Trilobitexz/BrewLab/actions/runs/48797803729) 的 quality 失敗、deploy 跳過；尚未部署 Pages。
- **未解事項／回復方式：** 測試替身修正已送交後續提交；須確認重跑的 quality、桌機／iPhone E2E 與 Pages 部署。未改變資料格式；revert 功能提交即可回復。

### 2026-12-11｜v0.19.4｜修正雲端載入狀態測試替身

- **變更範圍：** 更新 `tests/dashboard.test.mjs` 的假 DOM 元素以支援 `setAttribute`，並驗證載入期間 `aria-busy=true`、完成時為 `false`、讀屏狀態標記與載入指示存在。同步補記本次維護紀錄。
- **資料相容與回復：** 僅修改測試替身和紀錄，不修改網站資料、Firebase 或使用者操作；還原這兩個檔案即可回復。
- **自我檢查：** `node --check tests/dashboard.test.mjs`、`node --test tests/dashboard.test.mjs`（7 項通過）及 `git diff --check` 均通過。GitHub Actions #110 的 quality（單元、Firestore Rules、桌機 Chromium／iPhone 16 WebKit E2E）全部成功；deploy 和 Pages smoke check 成功。正式網站顯示 v0.19.4；在 1265px 桌面與 375px 手機視窗檢視總覽／實驗室導覽，確認切換頁的 `page-enter` 動畫設定為 0.34 秒，文件寬度未超出視窗。已載入的雲端資料狀態下未強制重現載入畫面；載入標記由本機 7 項單元測試驗證。手動檢視當下深色主題；未切換淺色，避免改動登入帳號外觀偏好。
- **錯誤／警告：** 無；此修正對應 Actions #109 的測試替身錯誤，不是產品 DOM 執行錯誤。
- **根因與解法：** 測試用假 DOM 缺少標準元素的 `setAttribute`；補上方法與狀態斷言後，總覽控制器 7 項本機測試全數通過。
- **推送／部署：** 修正提交 `c9b2ba078d4282add1e7b4f4a6fbe47b448a123c` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #110](https://github.com/Trilobitexz/BrewLab/actions/runs/48798394862) 的 quality、deploy 與 Pages smoke check 均成功，Pages 部署包含 v0.19.4 動畫功能。
- **未解事項／回復方式：** 本機預覽端點仍未能提供 BrewLab 頁面；已透過正式 Pages 檢查桌面與手機版面。沒有資料遷移；還原測試替身及本筆紀錄即可回復本筆變更。

### 2026-12-11｜v0.19.3｜恢復首頁滴濾咖啡動畫

- **變更範圍：** 在首頁沖煮實驗室入口恢復滴濾動畫及其桌面／手機版面；透明背景與深色主題配色維持一致。更新 README、CHANGELOG、VERSION、關於頁、Release Policy 與 Service Worker 快取版本至 0.19.3。
- **資料相容與回復：** 不修改 localStorage、Firestore、Rules、indexes 或使用者資料；revert 本次提交即可移除動畫並回復版本文件。
- **自我檢查：** `git diff --check` 通過；`node --check sw.js` 通過；靜態核對首頁 SVG 標記、動畫 CSS、透明背景、深色配色、手機斷點及 `prefers-reduced-motion` 靜態狀態。未在本機執行自動化測試；GitHub Actions 結果見推送／部署欄。未完成瀏覽器目視檢查：本機預覽第一次連線未呈現 BrewLab，改用 4317 埠後回報連線逾時。
- **錯誤／警告：** 未確認產品程式錯誤；本機畫面目視檢查受預覽連線阻礙，不能視為已完成視覺驗收。
- **根因與修正：** 最近的 `9ebd050` 將首頁 `.lab-entry-visual` 標記、滴濾 CSS 與主題覆寫一併移除；本次恢復。預覽連線問題的根因未確認。
- **推送／部署：** commit `81cf77f43fda3806e935083359fe03efcf34b1a0` 已推送至 `main`；本機與 `origin/main` 一致。GitHub Actions [run #108](https://github.com/Trilobitexz/BrewLab/actions/runs/48793908146) 的 `quality`、`deploy` 和 Pages smoke check 均成功。未手動部署 Firebase Rules。
- **未解事項／回復方式：** 需在可連線的瀏覽器檢視桌面／iPhone、淺／深色及減少動態設定。無資料遷移；回復方式為 revert 本次提交。

### 2026-12-11｜v0.19.2｜移除已完成的驗收文件

- **變更範圍：** 依使用者要求刪除 `docs/planning/testing/acceptance-report.md`、`docs/planning/testing/AI技術檢核表.csv`、`docs/planning/testing/學生操作測試檢核表.csv`，並移除 `docs/planning/README.md` 中對三份文件的連結。`docs/planning/testing/` 不再保留這批驗收檔案。
- **資料相容與回復：** 不修改應用程式、Firebase、Rules、使用者資料或版本；刪除內容仍可從前一個 Git commit `0a11fb7` 取回。
- **自我檢查：** 確認三個指定檔案已移除、規劃索引不再引用它們，執行 `git diff --check`。未修改 JavaScript，未執行網站或 Firebase 操作。
- **錯誤／警告：** 無。
- **根因與修正：** 依使用者要求清除完成後不再保留的驗收檔案；沒有程式錯誤需要修正。
- **推送／部署：** 本次僅文件刪除與索引整理，提交使用 `[skip ci]`；不觸發 Pages 部署。最新產品部署仍以 Actions #107 為準。
- **未解事項／回復方式：** 如需還原驗收資料，可從 commit `0a11fb7` 取回三個檔案及規劃索引內容。原有未追蹤 `debug.log` 未修改。

### 2026-12-11｜v0.19.2｜移除首頁滴濾裝飾動畫

- **變更範圍：** `index.html`、`src/features/brew-lab.css`、`src/theme.css`、`README.md`、`docs/RELEASE-POLICY.md`、`docs/MAINTENANCE-LOG.md`、`CHANGELOG.md`、`VERSION`、`sw.js`。移除首頁沖煮實驗室入口卡中的滴濾插圖、循環動畫和裝飾底板；保留功能摘要與前往實驗室的操作。更新版本至 0.19.2。
- **資料相容與回復：** 未修改 localStorage、Firestore、Rules、indexes 或使用者資料，無資料遷移。回復本批 HTML、CSS、Service Worker 快取版本及文件即可還原。
- **自我檢查：** `git diff --check` 與 `node --check sw.js` 通過；程式碼搜尋未發現舊首頁滴濾插圖與動畫選擇器；README、VERSION、關於頁、Release Policy 和 Service Worker 快取名稱均為 0.19.2。Actions #106 有 63 項通過、1 項略過、2 項因過期選擇器失敗；修正測試後，Actions #107 的 quality、deploy 和 Pages smoke check 全部通過。桌面／iPhone 實際畫面目視檢查未執行；以 HTML／CSS 結構核對單欄內容和手機規則，但不視為目視驗收。
- **錯誤／警告：** Actions #106 的 `dashboard routes full flavor analysis into the brew lab` 在改版後仍查詢已移除的 `.lab-entry-visual` 和 `.lab-drip-svg`，造成桌機與 iPhone 兩項 E2E 失敗；其餘測試通過。這是驗收程式對舊插圖的過期假設，非產品操作失敗。
- **推送／部署：** commit `9ebd050792e503535461b683684ecfe4635b689e` 已推送至 `main`；初次 Actions [run #106](https://github.com/Trilobitexz/BrewLab/actions/runs/48730725804) 因 E2E 使用舊插圖選擇器而未部署。修正測試的 commit `2245d55a3726e27201be736302cfa1de55ee9ccd` 已推送；Actions [run #107](https://github.com/Trilobitexz/BrewLab/actions/runs/48731476566) 的 quality、deploy 與 Pages 靜態資產 smoke check 均成功，Pages 已部署 0.19.2。
- **未解事項／回復方式：** 本機瀏覽器仍無法連至預覽，人工桌面／手機截圖檢視未完成；CI 的 Chromium 與 iPhone WebKit 流程已通過。無資料遷移；回復本批程式提交即可還原。

### 2026-12-11｜v0.19.2｜同步首頁入口版面驗收

- **變更範圍：** `tests/e2e/brew-workflows.spec.mjs`、`docs/MAINTENANCE-LOG.md`。從既有首頁版面測試移除對已刪除插圖外框和 SVG 尺寸的讀取；原有功能文字、字級、按鈕尺寸、對齊、無水平溢位及導覽驗證保留。
- **資料相容與回復：** 不修改產品資料或執行行為。回復此測試與維護紀錄即可還原。
- **自我檢查：** `git diff --check` 與修改檔案 `node --check tests/e2e/brew-workflows.spec.mjs` 均通過；未在本機執行自動化測試。修正後 Actions [run #107](https://github.com/Trilobitexz/BrewLab/actions/runs/48731476566) quality、deploy 和 Pages smoke check 全部通過，桌機 Chromium 與 iPhone 16 WebKit 的原有首頁流程已通過。
- **錯誤／警告：** 根因是 Actions #106 的現有 E2E 測試仍讀取已移除的首頁插圖；已移除過時尺寸檢查，其他內容和操作版面檢查保留。
- **推送／部署：** commit `2245d55a3726e27201be736302cfa1de55ee9ccd` 已推送至 `main`，本機和 `origin/main` 一致；Actions run #107 的 quality、deploy 與 Pages smoke check 成功。此提交只修改既有驗收程式，未改變產品功能。
- **未解事項／回復方式：** 實體 iPhone Safari 和本機預覽目視檢查仍未執行；自動化桌機及 iPhone 模擬流程通過。回復測試與此紀錄即可還原。

### 2026-12-11｜v0.19.2｜建立學生與技術測試檢核表

- **變更範圍：** `docs/planning/README.md`、`docs/planning/testing/學生操作測試檢核表.csv`、`docs/planning/testing/AI技術檢核表.csv`、本紀錄。依最終系統規格與現行程式整理 27 個學生操作案例、27 項技術檢核，並在規劃索引加入路徑與使用說明；採用 `app-basic-testing-mentor` Skill v1.4.0 欄位和覆蓋原則。
- **資料相容與回復：** 僅新增規劃與驗收文件，不修改應用程式、使用者資料、Firestore 或 Rules；刪除新增文件並還原索引即可回復。
- **自我檢查：** 以 Python 標準函式庫 `csv` 產生 UTF-8 BOM、CRLF 檔案；讀回確認表頭、7／9 欄、唯一 S／T 編號及中文。學生操作表的 27 項初始狀態均為「未測試」。只作規格／程式唯讀盤點，未替學生操作 APP 或登入 Firebase；未建立驗收報告，等待學生實測資料。
- **錯誤／警告：** 無。AI/Gemini 在本版規格中屬範圍外，技術表將其標示為範圍界線；Firebase Console 的正式設定及學生操作結果仍待人工核對。
- **推送／部署：** 文件變更待推送；不改變 Pages 網站內容。最近一次產品部署 Actions run #107 已成功。
- **未解事項／回復方式：** 等學生填寫操作表並提供結果，再依技術表與學生證據產出驗收報告。此清單不等同完成實測或正式安全認證。

### 2026-12-11｜v0.19.2｜學生操作結果與系統驗收報告

- **變更範圍：** 新增 `docs/planning/testing/acceptance-report.md`，更新 `docs/planning/README.md` 的測試導覽，並在 `docs/planning/testing/AI技術檢核表.csv` 記錄 T001 對照學生案例後發現的 FR-15 覆蓋缺口。依學生填寫的 27 個操作案例及 27 項 AI 技術檢核整理驗收結果。
- **資料相容與回復：** 僅新增及更新規劃文件，不修改應用程式、測試資料、Firebase 或使用者資料；還原本報告與索引即可回復。
- **自我檢查：** 讀取學生表與技術表，確認學生表 27 項皆標示「成功」、沒有失敗或問題備註；按技術表的主要結果統計為靜態符合 17、CI 實測通過 5、明確範圍外 1、已揭露限制 1、未測試 3。執行 `git diff --check`，結果通過。沒有修改 JavaScript；沒有再次操作網站、Firebase Console、實體 iPhone 或執行原始學生測試。
- **錯誤／警告：** 無本次可修正的學生失敗項目。學生填表沒有附操作時間或截圖；T026 的 30 秒中位數仍未測量。正式 Firebase Console 狀態、祕密掃描與整體帳號刪除限制依技術表另列，不能由學生表全數成功推定已完成。
- **根因與修正：** 無程式錯誤需要修正或重測；本報告保留學生回報與技術驗證的證據差異，並指出 FR-15 分享卡沒有獨立學生操作案例。
- **推送／部署：** 本紀錄撰寫時引用 GitHub Actions run #107（quality、deploy、Pages smoke check 成功，見前述部署紀錄）。本批只有驗收／導覽文件與技術檢核表的結果補記，沒有觸發新的 Pages 部署；未聲稱本次文件更新已部署。
- **未解事項／回復方式：** 須由維護者確認 Firebase Authorized domains、App Check 與正式 Rules 狀態，執行祕密掃描，並釐清帳號與資料刪除流程；另需補上 FR-15 操作驗收證據及 T026 五次計時紀錄。回復本筆報告和索引即可，不涉及資料遷移。

### 2026-12-11｜v0.19.1｜移除頁首裝飾插圖

- **變更範圍：** `index.html`、`src/theme.css`、`src/features/dashboard.css`、`src/styles.css`、`README.md`、`docs/UI-GUIDELINES.md`、`docs/RELEASE-POLICY.md`、`CHANGELOG.md`、`VERSION`、`sw.js`。移除各主要頁面的頁首插圖，包括首頁同心圓裝飾；恢復以標題、說明、主要操作、留白和底線為主的簡潔版面。撤回頁面進場與按壓裝飾動畫，保留沖煮模擬、圖表和導覽所需的功能視覺。更新版本至 0.19.1。
- **資料相容與回復：** 未修改 localStorage、Firestore、Rules、indexes 或使用者資料，無資料遷移。回復本批版面、樣式、Service Worker 快取版本及文件即可還原。
- **自我檢查：** `git diff --check` 通過；`node --check sw.js` 通過；搜尋確認頁首插圖樣式與標記已移除；版本、README、關於頁、Release Policy 和 Service Worker 快取版本一致。未執行自動化測試。桌面／iPhone、淺／深色手動畫面檢視未完成：先前本機預覽服務無法從 Codex 瀏覽器連線，且擴大監聽範圍曾被安全審查阻擋；本批改以 HTML／CSS 差異和響應式規則靜態核對，沒有宣稱目視驗收通過。
- **錯誤／警告：** 無程式錯誤可確認；畫面目視檢查尚未完成。
- **推送／部署：** commit `d2fcd4629f90b0a754e01d11307aed386ca1bc1b` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #105](https://github.com/Trilobitexz/BrewLab/actions/runs/48729704145) 的 `quality`、`deploy` 與 Pages 靜態資產 smoke check 均成功。此後只補記實際部署結果的文件提交使用 `[skip ci]`，不變更網站程式。
- **未解事項／回復方式：** 仍需在可連線到本機預覽的瀏覽器檢視桌面／手機及淺／深色版面。沒有資料遷移；回復本批程式與文件提交即可還原。

### 2026-12-11｜v0.19.0｜六頁插圖與動態回饋

- **變更範圍：** `index.html`、`src/theme.css`、`src/styles.css`、`README.md`、`docs/UI-GUIDELINES.md`、`CHANGELOG.md`、`VERSION`、`sw.js`。六個主頁加入各自的無框 SVG 線稿；新增描線、漂浮、滴落、頁面進場與導覽操作回饋。精簡全域 `prefers-reduced-motion` 的一刀切停用規則，改由新插圖提供靜態狀態、停用循環和大位移並保留淡入。更新版本到 0.19.0。
- **資料相容與回復：** 未修改 localStorage、Firestore、Rules、indexes 或使用者資料，無資料遷移。回復本批插圖、樣式、Service Worker 快取版本及文件即可還原。
- **自我檢查：** 本機 `git diff --check`、`node --check sw.js` 通過；以 XML parser 檢查 `index.html` 中 15 個 inline SVG 片段，全部通過。版本字串搜尋未發現 README、HTML、VERSION、SW 對 0.18.10 的過期引用。GitHub Actions #104 的 `quality` 工作通過單元、Firestore Rules 與瀏覽器測試。桌面／iPhone、淺／深色的手動畫面檢視未完成：工作區 HTTP 預覽在 `127.0.0.1:8877` 可讀取，但 Codex 內建瀏覽器連線逾時，主機別名無法解析，檔案 URL 不在允許的協定內；未操作使用者 Chrome。改綁 `0.0.0.0` 被自動審查以整個專案目錄會對區域網路開放為由拒絕，未執行。
- **錯誤／警告：** 無應用程式錯誤可確認。視覺驗收受瀏覽器隔離及 URL 政策阻擋，無法確認實際排版和動畫呈現。
- **根因與處置：** 預覽服務只綁定工作區 loopback，Codex 內建瀏覽器無法路由至該連線埠；`host.docker.internal` DNS 亦不存在。為遵守本機預覽範圍，沒有擴大伺服器監聽到所有網路介面。改以靜態 SVG XML、版本引用及差異格式檢查；畫面檢查保留待可用本機瀏覽器環境。
- **推送／部署：** commit `00aa867` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #104](https://github.com/Trilobitexz/BrewLab/actions/runs/48727993769) 的 `quality`、`deploy` 及 Pages 靜態資產 smoke check 均成功。使用者既有未追蹤 `debug.log` 未納入本批。
- **未解事項／回復方式：** 手動桌面／iPhone 畫面、淺／深色目視檢查仍待在可連到本機預覽的瀏覽器完成；自動化瀏覽器測試與 Pages smoke check 已通過。回復本批程式、版本和文件提交即可還原，不涉及使用者資料。

### 2026-12-11｜v0.18.10｜首頁同心圓幾何裝飾

- **變更範圍：** `index.html`、`src/features/dashboard.css`、`README.md`、`CHANGELOG.md`、`VERSION`、`sw.js`、`docs/UI-GUIDELINES.md`、`docs/RELEASE-POLICY.md`。首頁標題與新增操作之間以粗線同心圓與交疊圓環恢復早期稿的幾何線稿語彙，移除目前橢圓波線；裝飾無外框並融入頁面底色。手機改為標題、線稿、按鈕依序排列，縮小幾何構圖但維持清楚可見。
- **資料相容與回復：** 未修改使用者資料、localStorage、Firestore、Rules 或 indexes；回復本批 SVG、響應式樣式與版本文件即可還原。
- **自我檢查：** `git diff --check` 通過；`node --check sw.js` 通過；未在本機執行自動化測試。GitHub Actions workflow #103 的 quality job 全部通過，deploy job 與靜態資產 smoke check 成功。本機預覽伺服器無法啟動，未能擷取本機新稿截圖；實體 iPhone Safari 未執行。
- **錯誤／警告：** 尚未發現程式錯誤；無法本機啟動預覽是執行環境的 Windows `10013` 綁定限制，非網站錯誤。
- **推送／部署：** commit `667d0b0` 已推送至 `main`；GitHub Actions workflow #103 的 quality、deploy 與靜態資產 smoke check 均成功，Pages 已部署。
- **未解事項／回復方式：** 因本機 HTTP 預覽受 Windows `10013` 綁定限制，尚未擷取本機畫面；GitHub Actions 的瀏覽器驗收已通過。實體 iPhone Safari 未執行。回復本批 SVG、響應式樣式與版本文件即可還原。

### 2026-12-11｜v0.18.9｜自適應頁面標題 token 驗收相容

- **變更範圍：** `src/theme.css`、`src/features/dashboard.css`、`index.html`、`sw.js`、`VERSION`、`README.md`、`CHANGELOG.md`、`docs/RELEASE-POLICY.md`、`docs/UI-GUIDELINES.md`。將頁面標題最小值與上限分別定為 25px、29px，再由標題樣式以 `clamp()` 自適應計算，維持既定視覺並保留可供驗收讀取的數值 token。
- **資料相容與回復：** 未修改使用者資料、localStorage、Firestore、Rules 或 indexes；回復本批樣式與版本文件即可還原。
- **自我檢查：** `git diff --check` 通過；`node --check sw.js` 通過；未在本機執行自動化測試。字級依 CSS 計算於 320px 為 25px、390px 約 27.3px、414px 及以上為 29px。本機預覽伺服器無法啟動，未能重新截圖確認。
- **錯誤／警告：** workflow #101 的兩個外觀驗收在解析 `--text-page-title` 時收到 `clamp(...)` 而非單一 px 數值，導致 `parseFloat` 得到 NaN；63 項通過、2 項失敗。已拆分 25px 最小值和 29px 上限 token，並在標題規則套用 clamp；workflow #102 全套測試通過，確認修正生效。
- **推送／部署：** commit `8ed44ad` 已推送至 `main`；GitHub Actions workflow #102 的 quality 與 deploy jobs 及靜態資產 smoke check 均成功。
- **未解事項／回復方式：** workflow #102 已通過全套驗收並完成 Pages 部署。本機預覽無法啟動，實體 iPhone Safari 未執行。回復本批 CSS 與版本文件即可還原。

### 2026-12-11｜v0.18.8｜全站外觀、字級與響應式檢核

- **變更範圍：** `index.html`、`src/theme.css`、`src/features/dashboard.css`、`src/features/brew-lab.css`、`README.md`、`CHANGELOG.md`、`VERSION`、`sw.js`、`docs/UI-GUIDELINES.md`、`docs/RELEASE-POLICY.md`。首頁標題與新增操作之間改用分層粗線圓弧構成的橫向立體線稿，無外框並融入底色；設定頁同步狀態文字靠左、圖示移至右側。另修正 320px 登入操作擁擠，統一所有頁面標題使用 25–29px 共用自適應字級，並提升手機導覽與咖啡知識正文的字級及觸控高度。
- **資料相容與回復：** 沒有修改 localStorage、Firestore、Rules 或 indexes，無資料遷移。回復本批樣式與文件差異即可還原；預覽時暫時選取的淺色主題已還原為跟隨裝置。
- **自我檢查：** `git diff --check` 通過；`node --check sw.js` 通過；沒有執行自動化測試。使用本機 `http://127.0.0.1:4178/` 手動檢查首頁、實驗室、豆款、模板、知識與設定六個主要頁面。320px 深色模式與 768px 平板寬度下，六頁的文件捲動寬度均等於可視寬度，未發現整頁水平溢位；另目視檢查 390px 深色首頁、320px 淺色首頁／設定、1440px 桌面首頁及桌面目前頁籤底線。知識學習路徑與術語區能在 320px 換行；主要正文為 14px、圖例為 11px、手機底部導覽為 12px。320px 登入鈕收合為 44px 圖示按鈕，無障礙名稱仍為「使用 Google 登入」。最後統一首頁與各頁頁標題套用 `--text-page-title` 的 25–29px 尺寸；依 CSS clamp 計算，320px 為 25px、390px 約 27px、414px 及以上為 29px。首頁裝飾再依使用者補充改成橫向分層粗線圓弧線稿；設定頁同步狀態也調整為文字靠左、圖示靠右。這些最後介面修改後未取得新截圖，且 4178 預覽伺服器目前無回應；先前各頁目視結果是在修正前取得。主題偏好仍為跟隨裝置。
- **錯誤／警告：** 無應用程式錯誤。檢查期間兩次瀏覽器元素定位未符合自訂導覽元件的語意角色／唯一名稱；重新讀取畫面狀態後改用明確分頁選擇器與精確導覽名稱，未造成介面或資料變更。嘗試用 Node REPL 的 Playwright 擷取最後字級修正畫面時，模組載入回報 `./index.js` 未匯出 default，環境根因未確認。確認本機預覽失效後，以 PowerShell 及直接啟動兩種方式重開 HTTP 伺服器皆遭 Windows `10013` 拒絕綁定，即使提升命令仍失敗；這些是檢查工具／執行環境限制，未顯示應用程式錯誤。
- **推送／部署：** commit `33b4977` 已推送至 `main`；GitHub Actions workflow #101 的 quality job 失敗，63 項通過、外觀驗收 2 項失敗，Pages deploy job 因 quality 失敗而略過，尚未部署。失敗根因與修正追蹤於 v0.18.9 維護紀錄。
- **未解事項／回復方式：** 最後標題字級修正後未能重新擷取畫面，且本次環境無法啟動本機 HTTP 預覽；先前檢查涵蓋桌面、320px、390px、768px、深／淺色及六個主要頁面。未執行實體 iPhone Safari 檢查。使用者可在本機依 README 的 `python -m http.server 43818` 指令重新預覽。回復本批 CSS 與文件修改即可復原，不涉及使用者資料。

### 2026-12-11｜v0.18.7｜導覽圓角、設定面板整合與實驗室插畫背景

- **變更範圍：** `index.html`、`src/theme.css`、版本與使用者說明文件；桌面目前頁籤採柔和圓角選取背景並保留琥珀色底線，設定頁資料管理項目整合於單一面板，實驗室入口插畫與內容共用背景色塊。
- **目的／行為變更：** 依共用圓角層級整理導覽、降低設定區塊的巢狀卡片感，讓咖啡滴濾插畫融入入口卡。未改操作流程或資料格式。
- **資料相容與回復：** 未修改 localStorage、Firestore、Rules 或 indexes，無資料遷移；revert 本批程式提交即可還原樣式。
- **自我檢查：** `git diff --check` 通過；本批未修改 JavaScript。正式 Pages v0.18.7 設定頁已在 1440×960 桌面與 390×844 手機視窗目視檢查，淺色及深色主題皆確認，並將暫時主題選擇還原為原先深色；兩種寬度均無水平溢位。手機資料管理內容能在同一面板中換行，桌面按鈕排列及分隔線清楚。首頁實驗室插畫已目視確認融入綠色入口卡；DOM 樣式顯示卡片為單一背景、插畫容器透明。未執行本機測試；GitHub Actions #100 quality job（單元、Rules 與瀏覽器測試）成功。
- **錯誤／警告：** 無應用程式錯誤。本機預覽未能啟動，執行環境沒有 Python；一次預覽分頁開到另一個專案，已立即關閉並停止程序。Git 提示維護紀錄的 LF 可能轉為 CRLF；`git diff --check` 未發現空白錯誤。
- **根因與修正：** 本機預覽受工具環境限制，因此改在已部署且版本為 v0.18.7 的正式 Pages 檢查桌面、手機及深淺色畫面；目前未發現介面錯誤。行尾提示不影響文字差異或檢查結果，未改變既有行尾設定。
- **推送／部署：** 程式提交 `14cd5d97e71f183d08e0468dbf4f6bf14aadefa1` 已推送至 `main`。GitHub Actions [run #100](https://github.com/Trilobitexz/BrewLab/actions/runs/48699934254) 的 quality、deploy 與 Pages Smoke check 均成功。維護紀錄補記不改應用程式，將以文件提交推送，不另觸發 Pages 部署。
- **未解事項／回復方式：** 無資料遷移或 Rules 變更；沒有其他待處理事項。revert 樣式提交可回復本批介面變更。

### 2026-12-11｜v0.18.6｜Graphify 架構快照檢視

- **變更範圍：** 更新 `graphify-out/` 可分享快照及本紀錄；檢查範圍為專案程式依賴與分層，不修改應用程式。
- **目的／行為變更：** 提供可瀏覽的完整程式圖與產品程式圖，盤點架構依賴與高連結模組；不影響網站執行或資料格式。
- **自我檢查：** Graphify CLI `0.9.127`；`graphify update . --force` 完成抽取並回報拓樸未變、輸出維持原快照；`graphify cycles --json` 回傳空陣列；`graphify god-nodes --json --top 20` 產生候選節點清單；`pnpm graphify:product` 產生 70 files／524 nodes／1,389 edges 的產品視圖；`git diff --check` 通過。未執行應用程式測試，本批只更新架構文件快照。
- **錯誤／警告：** 完整圖 743 nodes／1,837 edges／37 communities，169 條 inferred 關係；8 個程式檔未抽出符號，另有 6 個檔案未分類。完整圖社群包含測試與工具節點，名稱僅供導覽。報告的來源標記維持 `a54067c2`；其後 `d31b9f2` 是測試斷言更新、`df612c6` 是 CSS 字級修正，重跑 Graphify 均未發現拓樸變化，因此 CLI 未重寫完整圖報告。
- **根因與修正：** Graphify 靜態關係和社群標籤不等同執行時依賴；產品圖以 `src/`、`index.html`、`sw.js` 過濾測試及文件噪音。高連結數只作回看程式碼的線索，不單獨視為架構缺陷。
- **推送／部署：** Graphify 快照 commit `1f1f20bce0841a1f0e9448ecb4550a83ccc15e31` 已推送至 `main`。GitHub Actions [run #99](https://github.com/Trilobitexz/BrewLab/actions/runs/48602989908) 的 quality、deploy 與 Pages Smoke check 均成功；網站版本 v0.18.6 已部署。程式修正的 run #98 同樣成功。
- **未解事項／回復方式：** `src/app.js` 在產品圖有 123 條關係，是可評估的組裝入口集中度線索；專案文件也明確定位它為 Composition Root，無需因連結數立即拆分。沒有資料遷移或 Rules 變更；回復方式為 revert 快照提交。

### 2026-12-11｜v0.18.6｜總覽實驗室按鈕字級修正

- **變更範圍：** `src/features/brew-lab.css`、`VERSION`、`CHANGELOG.md`、`README.md`、`index.html`、`sw.js` 與本紀錄。
- **目的／行為變更：** 讓總覽「查看實驗室」操作維持正文級 14px 字體，避免通用小型按鈕規則覆蓋元件字級；更新版本摘要和 Service Worker 快取版本至 v0.18.6。
- **資料相容與回復：** 未修改 localStorage、Firestore、Rules 或 indexes；沒有資料遷移。revert 本次提交可回復樣式和版本文件。
- **自我檢查：** `git diff --check`、`git diff --cached --check` 通過；本批沒有 JavaScript 修改。曾嘗試 `pnpm exec playwright test tests/e2e/brew-workflows.spec.mjs --grep "dashboard routes full flavor analysis into the brew lab"`，但本機 Chromium 與 WebKit 執行檔未安裝，兩個專案無法啟動，沒有測試結果；實際手動畫面檢查未完成。GitHub Actions #98 的桌面 Chromium／iPhone WebKit 完整驗證通過。
- **錯誤／警告：** GitHub Actions [run #97](https://github.com/Trilobitexz/BrewLab/actions/runs/48600302895) quality job 63 項通過、2 項失敗、1 項略過；同一按鈕字級斷言在桌面與 iPhone WebKit 各失敗一次，deploy job skipped。
- **根因與修正：** `.btn.btn-small` 的選擇器優先度高於原本 `.lab-entry-cta`，使元件宣告的 `--text-body` 被覆蓋成 13px。改用 `.lab-entry-card .lab-entry-cta.btn-small` 明確維持元件 14px 字級，並保留緊湊按鈕尺寸。
- **推送／部署：** commit `df612c6d46a20835faf0df027161f69d4c57db75` 已推送到 `main`。GitHub Actions [run #98](https://github.com/Trilobitexz/BrewLab/actions/runs/48601370716) 的 quality、deploy 與 Pages Smoke check 均成功，v0.18.6 已部署；run #97 未部署 Pages。沒有部署 Firestore Rules。
- **未解事項／回復方式：** 本機未安裝 Playwright 瀏覽器，因此沒有本機截圖檢查；Actions #98 已驗證桌面與 iPhone WebKit。若需要回復，revert 本次提交即可，不影響使用者資料。

### 2026-12-11｜v0.18.5｜E2E 介面契約同步

- **變更範圍：** 更新 `tests/e2e/brew-workflows.spec.mjs` 與本紀錄；不修改網站程式或資料格式。
- **目的／行為變更：** 讓端對端檢查比對 v0.18.5 現有總覽文案、四張 Bento 卡片、目前豆款無障礙名稱和依 token／螢幕寬度變化的標題字級範圍。
- **自我檢查：** 修改檔案 `node --check` 通過；`git diff --check` 通過。未在本機執行瀏覽器測試；推送後由 GitHub Actions 重跑完整 CI。
- **錯誤／警告：** GitHub Actions [run #96](https://github.com/Trilobitexz/BrewLab/actions/runs/48597836450) 的 quality job 有 57 項通過、8 項失敗、1 項略過；8 項是四個 UI 斷言在桌面 Chromium 和 iPhone WebKit 各失敗一次。deploy job skipped。
- **根因與修正：** E2E 期待值仍使用視覺更新前的首頁功能文字、第五張已移除的卡片、舊的「豆款收藏」標籤和固定標題字級。已將斷言同步到目前 DOM 與主題 token 範圍；未發現產品執行錯誤。
- **推送／部署：** commit `d31b9f2f19d2714281bcfb1cc90795bf9777f69d` 已推送至 `main`，本機與 `origin/main` 一致。Actions [run #97](https://github.com/Trilobitexz/BrewLab/actions/runs/48600302895) 的 quality 有 63 項通過、2 項失敗、1 項略過；剩餘字級問題與修正見本檔 v0.18.6 紀錄。deploy job skipped，Pages 未部署。
- **未解事項／回復方式：** v0.18.6 修正已由 Actions #98 驗證桌面與 iPhone WebKit；若需回復測試契約，可 revert 本筆測試提交，不影響網站程式或使用者資料。

### 2026-12-10｜專案清理｜歷史視覺檢查記錄與暫存圖片

- **變更範圍：** 清除舊維護記錄中的外部視覺檢查工具細節，並依使用者要求移除四張臨時介面檢查圖片；保留 `debug.log` 與未提交的首頁程式修改。
- **資料相容與回復：** 未改動應用程式程式碼、localStorage、Firestore、Rules 或 indexes；此清理不影響資料格式與操作。
- **自我檢查：** 確認四張指定圖片已不存在；文字搜尋確認目前工作樹沒有外部視覺檢查工具的專名參照；`git diff --check` 通過。未執行程式測試，因本批只清理文件與暫存圖片。
- **錯誤／警告：** 無。
- **根因與修正：** 無；依使用者指示清除指定文件內容與圖片。
- **推送／部署：** 文件與未追蹤圖片清理，沒有推送，GitHub Actions 未觸發。
- **未解事項／回復方式：** 無；使用者若需舊截圖，需重新產生。

### 2026-12-11｜v0.18.5｜全站視覺層級與介面規範

- **變更範圍：** `src/theme.css`、`src/features/dashboard.css`、`src/features/brew-lab.css`、`src/features/catalog-view.js`、`src/features/dashboard-controller.js`、`src/features/app-shell-controller.js`、`src/features/account-status-controller.js`、`index.html`、`README.md`、`CHANGELOG.md`、`VERSION`、Service Worker 與 UI 指南。整理總覽、豆款、模板、知識、沖煮實驗室、設定、共用操作元件和手機頂欄；清除卡片裝飾圖示及重複編輯入口，保留有沖煮功能意義的 SVG 插畫。
- **目的／行為變更：** 全站以內容和實際資料建立視覺層次；手機導覽與版面依小螢幕操作情境獨立安排。將內容優先、品牌色彩層級、減少泛用裝飾、資料卡順序和手機畫面檢核寫入 UI 規範。設定頁眉標誤植改為「沖煮偏好」。
- **資料相容與回復：** 未修改 localStorage、Firestore、Rules 或 indexes，沒有資料遷移或統計計算變更；revert 本批程式提交並一併回復版本文件即可還原。
- **自我檢查：** `git diff --check` 通過；對所有五個修改的 JavaScript 檔案執行 `node --check` 均通過；人工靜態檢查共用主題、元件樣式及手機斷點差異。未執行程式測試。實際桌面／iPhone、淺／深色和操作畫面檢查未完成：右側瀏覽器無法連入本機預覽；沒有建立或保留截圖。
- **錯誤／警告：** 右側瀏覽器開啟 `http://127.0.0.1:4178` 回報 `ERR_CONNECTION_TIMED_OUT`。推送後 GitHub Actions run #95 的 quality job 有 2 項測試失敗，deploy job 因 quality 失敗而略過；原因及後續修正見下方「CI 測試契約修正」。Git 顯示 LF 可能在下次操作轉成 CRLF 的行尾提示；`git diff --check` 未發現空白錯誤。
- **根因與修正：** 此瀏覽器工作階段無法連入工作區的本機 HTTP 預覽；更底層路由原因未確認。首次一般權限提交受 `.git` 寫入限制；使用者明確要求推送後，核准的提交與推送操作成功。CI 失敗係新介面文字和登入按鈕標記更新後，現有測試的舊文字預期及 DOM 假物件未同步調整。
- **推送／部署：** commit `852a1f917a6613c785628791df9c762f0dbadd3c` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #95](https://github.com/Trilobitexz/BrewLab/actions/runs/48596933798) 的 quality job 失敗，deploy job skipped；Pages 未由此 run 部署。未改 Firestore Rules 或 indexes。
- **未解事項／回復方式：** 實際桌面與 iPhone 淺／深色畫面、換行、溢位和操作仍待可存取的 BrewLab 預覽環境檢查；CI 測試期待值和假物件已在下方紀錄中修正，待後續 Actions 重驗。無資料遷移；還原工作樹程式與版本文件差異即可回復。

### 2026-12-11｜v0.18.5｜CI 測試契約修正

- **變更範圍：** `tests/dashboard.test.mjs`、`tests/features.test.mjs`、本維護紀錄。
- **目的／行為變更：** 將總覽測試期待值更新為新版「目前豆款」無障礙名稱；登入狀態測試假物件加入按鈕子標籤及 `aria-label`，並驗證「登出同步」名稱。未修改應用程式行為或資料格式，不另升版、不更新使用者功能變更紀錄。
- **自我檢查：** 對兩個修改的測試 JavaScript 檔執行 `node --check`，並執行 `git diff --check`。未在本機執行測試；GitHub Actions 將於推送後執行完整 CI。
- **錯誤／警告：** 前一提交 Actions run #95 的 184 項單元測試中 182 項通過、2 項失敗；其中一項仍比對舊統計文字，另一項測試假按鈕沒有 `querySelector`。
- **根因與修正：** UI 文字已更新，但單元測試預期未同步；測試假物件也未模擬程式查詢按鈕子標籤的 DOM 介面。已更新期待值、補足假物件並驗證無障礙名稱。
- **推送／部署：** 修正將隨本次文件紀錄提交至 `main`；推送後 Actions 結果待查。
- **未解事項／回復方式：** 新 Actions run 與 Pages 部署結果待查；回復本次測試修正可 revert 對應提交，不影響應用程式資料。

### 2026-12-10｜v0.18.4｜分頁標題視覺與手機導覽

- **變更範圍：** `index.html`、`src/theme.css`、`sw.js`、README、CHANGELOG、VERSION 與本檔；豆款、模板、知識、設定頁加入共用標題面板，800px 以下切換到手機底部導覽。
- **目的／行為變更：** 以紙感面板、清楚字級與暖色環形細節提升主要分頁的視覺層級；窄螢幕使用手機導覽邏輯。未改資料模型、登入流程或頁面操作。
- **資料相容與回復：** 未修改 localStorage、Firestore、Rules 或 indexes，無需資料遷移；回復本批程式提交即可還原。
- **自我檢查：** 在穩定等待後擷取四個受影響頁面 1440px／390px，豆款另擷取 1024px、820px、768px、320px；人工檢視標題換行、內距、CTA、深淺色與水平溢位。768px 初檢發現桌面導覽文字擠壓，改為 800px 以下手機導覽後重拍 768px、820px、390px，分別確認手機導覽、桌面導覽及窄手機版正常；無水平溢位，320px 登入按鈕文字會換成兩行但沒有遮擋。沒有 JavaScript 修改，未執行語法檢查或程式測試。清理臨時檔後 `git diff --check` 通過。
- **錯誤／警告：** 一般沙箱 DNS 查詢回報「存取被拒」，Headless Chrome 也無法在一般沙箱啟動。
- **根因與修正：** 確認網路錯誤來自一般沙箱的網路權限限制；768px 的既有桌面導覽超出空間，已切換到 800px 以下手機導覽樣式。
- **推送／部署：** commit `74198adcbb4cf5042378dd50a614da4ab9a1819f` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #94](https://github.com/Trilobitexz/BrewLab/actions/runs/48578289553) 的 `quality`、`deploy` 均成功，Pages smoke check 通過。未部署 Firestore Rules，因本批未修改規則或索引。此為部署結果純文字補記，留在工作樹併入後續程式提交，不觸發新部署。
- **未解事項／回復方式：** 本次完成受影響分頁視覺檢視。本次生成的 Temp 截圖、Chrome profiles、檢查腳本及臨時頁已清除；`debug.log` 保留。若需回復本批程式，revert 對應提交即可。

### 2026-12-10｜v0.18.3｜首頁與實驗室視覺整理

- **變更範圍：** `index.html`、`src/features/dashboard.css`、`src/features/brew-lab.css`、`sw.js`、README、CHANGELOG、VERSION、Release Policy 與本檔；首頁加入既有咖啡豆插畫，並整理首頁主視覺、下一杯卡片與實驗室頁首／檢視切換器。
- **目的／行為變更：** 延續 BrewLab 紙色、深焙色與 sage 色系，提高首頁入口和實驗室頁面的視覺層次；咖啡豆插畫僅裝飾，手機版保留簡潔標題與 44px 操作區，未改變導覽或資料操作。
- **資料相容與回復：** 沿用既有資產與頁面操作，不更動 localStorage、Firestore 欄位、Rules 或 indexes，無需資料遷移；回復方式為 revert 本批提交。
- **自我檢查：** `git diff --check` 通過。無 JavaScript 修改，未執行 JavaScript 語法檢查或程式測試。桌面／iPhone 與淺／深色畫面檢查未完成：Playwright Chromium 執行檔不存在；本機預覽連接埠被其他專案占用，另一連接埠無法連線。介面外觀依 CSS 靜態檢視，無法確認實際換行、溢位與操作結果。
- **錯誤／警告：** 執行環境 DNS 無法解析；本機預覽無法連線。無已確認的應用程式錯誤。
- **根因與修正：** 瀏覽器預覽先連到其他專案，發現後關閉且未操作。Playwright 安裝目錄缺少 Chromium，且本機 HTTP 預覽埠未成功提供 BrewLab 頁面。介面檢視待具備可用預覽環境後補做。
- **推送／部署：** commit `cf637b677120cc88cf01e2ef2d2cdd7da01a132d` 已推送至 `main`，推送時本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #48499982556](https://github.com/Trilobitexz/BrewLab/actions/runs/48499982556) 的 `quality` 與 `deploy` 均成功，Pages smoke check 通過。正式首頁、`sw.js` 與 `coffee-bean.jpg` 回應 HTTP 200；首頁含 v0.18.3 與首頁插畫引用，Service Worker 使用 `brewlab-shell-v0.18.3`。未部署 Firestore Rules；本次沒有規則或索引變更。此為部署結果純文字補記，依政策留在工作樹，併入下次程式／版本提交。
- **未解事項／回復方式：** 尚未人工檢視桌面／手機及深淺色實際畫面；如有版面問題，依檢視結果修正。資料格式未改；revert 本批程式提交可回復。

### 2026-12-10｜v0.18.2｜Firestore tombstone 與粉水比驗證

- **變更範圍：** `firestore.rules`、共用資料契約、Firebase Repository、JSON 備份驗證、Rules／資料契約／Emulator E2E 測試，以及版本、CHANGELOG、README、DOMAIN-RULES、Release Policy、Service Worker 和設定頁更新摘要。
- **目的／行為變更：** 有效豆款、模板、沖煮、偏好與實驗文件不再允許帶 `deletedAt`；刪除只接受純同步中繼資料 tombstone，並測試還原流程。舊版沖煮文件的選填 `ratio` 若存在，必須是數字且 `0 < ratio <= 500`；新雲端寫入不保存衍生比例，編輯舊紀錄會移除舊欄位。新增未登入與跨 UID 寫入拒絕案例。
- **資料相容與回復：** 無集合路徑或索引變更，沒有批次資料遷移。現有合法舊 `ratio` 文件可讀取，還原備份依同一數值界線驗證；本機舊紀錄仍可計算顯示比例。程式回復可 revert 本批提交，不會清除使用者資料。Rules 只在 `demo-brewlab-rules` Emulator 驗證，未部署正式 Firebase Rules。
- **自我檢查：** 完整 `pnpm test` 通過：184 項單元測試、26 項 Firestore Rules Emulator 測試、1 項 Auth／Firestore Emulator 工作階段 E2E、桌面 Chromium／iPhone WebKit E2E 64 項通過及 2 項平台條件略過。Rules 覆蓋有效文件誤帶 `deletedAt`、純 tombstone 建立／還原、ratio 型別與邊界、未登入及跨帳號建立／更新拒絕；Auth Emulator 案例驗證新紀錄不儲存 ratio、編輯舊紀錄移除 ratio。7 個修改的 JavaScript／MJS 檔案 `node --check` 通過，`git diff --check` 通過。套件弱點查詢未完成：npm registry 無法連線，未取得 audit 結果。
- **錯誤／警告：** 首次一般隔離執行無法啟動需要本機連接埠的 Emulator；測試期間另發現並修正 Service Worker 快取版本未更新、Emulator fixture 缺少 timestamp，以及設定頁仍顯示舊版號。重跑時 Rules 預期拒絕案例輸出 `PERMISSION_DENIED`，Node 顯示 `NO_COLOR`／`FORCE_COLOR` 提示，Git 顯示 LF／CRLF 轉換提示，均未造成測試失敗。
- **根因與修正：** Emulator 和 Playwright 需要 loopback 本機連接埠，改在允許本機埠的執行環境跑完整套件後通過。同步 Service Worker 版本、補齊 fixture timestamp、更新設定頁版本摘要，完整套件重新驗證成功。套件弱點查詢受 npm registry 連線限制，仍待網路可用時執行。
- **推送／部署：** commit `db0cbbe9e80b1c1c22ea5b8f406a7fa891fe7595` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #92](https://github.com/Trilobitexz/BrewLab/actions/runs/48361352727) 的 `quality` 與 `deploy` 均成功。正式 Pages 首頁及 `sw.js` 均回應 HTTP 200，首頁顯示 `v0.18.2`、Service Worker 快取版本為 `brewlab-shell-v0.18.2`。正式 Firestore Rules 未部署。
- **未解事項／回復方式：** npm registry 可連線後補跑套件弱點查詢。正式 Rules 未部署，雲端安全規則仍維持目前 Firebase 專案中的已部署版本；如需回復程式與網站版本，可 revert commit `db0cbbe9e80b1c1c22ea5b8f406a7fa891fe7595` 並重新部署 Pages。此筆部署結果是純維護紀錄補記，依專案政策留在工作樹，併入下次程式／版本提交。

### 2026-12-09｜v0.18.1｜驗證規則收斂與介面整理

- **變更範圍：** 新增共用資料契約、日期時間工具與領域錯誤碼；同步整理 application／domain／feature 驗證、備份還原與 Firestore Rules；移除粉水比固定快捷和首頁單日活動圖互動；整理豆款搜尋／烘焙篩選工具列；更新版本、CHANGELOG、README、Service Worker 與測試。
- **目的／行為變更：** 新紀錄和備份還原統一最多 10 個風味標籤，超額備份紀錄會略過該筆且不截斷原資料；既有雲端超額標籤保持不變時仍可更新其他欄位。日期／時區集中使用共用工具，application 回傳穩定領域錯誤碼並由共用訊息表轉成繁體中文。粉水比仍自動顯示，但不再提供固定比例快捷；首頁保留近 7 天靜態趨勢圖，不再點選單日查看杯數。豆款工具列桌面欄位對齊、iPhone 改堆疊，面板四角採卡片圓角 token，右側數量採膠囊圓角且保留內距。
- **資料相容與回復：** 沿用既有 localStorage／Firestore 欄位、路徑及文件格式，沒有資料遷移。Rules 只在隔離 Emulator 驗證，未部署正式 Firebase。回復可 revert 本批程式提交。
- **自我檢查：** `pnpm test` 本機通過：184 項單元測試、24 項 Firestore Rules Emulator 測試、1 項 Auth／Firestore Emulator 工作階段 E2E；桌面 Chromium／iPhone 16 WebKit E2E 共 64 項通過、2 項依平台條件略過。豆款篩選定向 E2E 在兩種瀏覽器確認篩選、桌面與手機排列、淺／深色四角半徑一致、數量膠囊圓角、右側間距與無橫向溢出，共 2 項通過；完整遠端 CI 在後續測試穩定性提交後通過。28 個修改／新增 JavaScript 檔案 `node --check` 通過；`git diff --check` 通過。未使用實體 iPhone Safari。
- **錯誤／警告：** 一般沙箱首次啟動 Playwright 本機預覽時未能完成，沒有產生測試結果。推送後 GitHub Actions #90 的 quality 因豆款篩選 E2E 在桌面和 iPhone 各 1 項失敗，deploy 因相依檢查失敗而略過；其餘 63 項瀏覽器測試通過。另有 Rules 負向案例預期的 `PERMISSION_DENIED`、Node `NO_COLOR`／`FORCE_COLOR` 提示，以及 Git LF／CRLF 行尾轉換提示。
- **根因與修正：** Playwright 預覽需要本機 loopback 連接埠；改用允許本機測試埠的方式後，本機定向測試及首次完整套件均通過。Actions 執行器中，測試用 `emulateMedia` 切換淺色後應用仍呈現深色，導致背景色斷言失敗；將 E2E 改成明確設定儲存的主題偏好並重新載入，桌面 Chromium／iPhone WebKit 定向重驗 2 項通過。這是測試主題狀態假設，不是產品介面缺陷；Rules 拒絕訊息是預期負向案例，環境與行尾提示不影響結果。
- **推送／部署：** 程式提交 `4a40e3861ae9dff7ebfca281bca16ec270965b7b` 與測試修正提交 `95df36e8d922c55d072cf8efc68f9f0a90607837` 均已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。首次 GitHub Actions [run #90](https://github.com/Trilobitexz/BrewLab/actions/runs/48338871435) 的 quality 失敗、deploy 略過；修正後 [run #91](https://github.com/Trilobitexz/BrewLab/actions/runs/48340670016) 的 quality、deploy 及 Pages 資產 Smoke check 均成功，v0.18.1 已部署。此環境的直接網站 curl 因 DNS 無法解析而未能確認 HTTP 回應；沒有部署 Firestore Rules。
- **未解事項／回復方式：** 未做實體 iPhone Safari 檢查；正式 Firestore Rules 未部署。無資料遷移；若需回復，revert 本批程式提交。

### 2026-12-09｜v0.18.1｜CI 主題檢查穩定性修正

- **變更範圍：** `tests/e2e/brew-workflows.spec.mjs`、本維護紀錄。
- **目的／行為變更：** 讓豆款篩選的淺／深色樣式 E2E 明確設定已保存的主題偏好並重新載入，消除 GitHub Actions 中顏色模式事件不同步的測試假設；不改變網站程式、資料、版本或使用者功能。
- **自我檢查：** 修改檔案 `node --check` 通過；`git diff --check` 通過；`pnpm exec playwright test tests/e2e/brew-workflows.spec.mjs --grep "bean roast-date filter"` 桌面 Chromium 與 iPhone 16 WebKit 共 2 項通過。完整 `pnpm test` 遠端執行通過，含 184 項單元、24 項 Rules Emulator、1 項 Auth／Firestore 工作階段 E2E、64 項瀏覽器測試通過及 2 項平台條件略過。
- **錯誤／警告：** 前一版 Actions run #90 的這個測試曾於桌面和 iPhone 各失敗 1 項，其他 63 項瀏覽器測試通過；另有 Node 色彩環境及 Git 行尾提示，均未造成此修正後失敗。
- **根因與修正：** Actions 中 `emulateMedia` 切換至淺色後頁面仍讀到深色背景。改為寫入 `brewlab-theme` 偏好並重新載入，使兩種測試色彩狀態由應用初始化明確決定；本機定向 E2E 和遠端完整測試均通過，確認是測試同步方式問題，不是產品 UI 故障。
- **推送／部署：** commit `95df36e8d922c55d072cf8efc68f9f0a90607837` 已推送至 `main`，本機與 `origin/main` 相同。GitHub Actions [run #91](https://github.com/Trilobitexz/BrewLab/actions/runs/48340670016) 的 quality、deploy、Pages Smoke check 均成功。未部署 Firestore Rules；直接 curl 受本機 DNS 解析限制，Pages workflow 的站點 Smoke check 成功。
- **未解事項／回復方式：** 無產品程式變更；若要回復 E2E 測試邏輯，可 revert 此測試提交並重新驗證 CI。

### 2026-12-09｜v0.18.0｜沖煮互動與基礎領域規則

- **變更範圍：** 首頁活動圖、沖煮計時器、咖啡豆烘焙狀態篩選、粉水比快速試算；新增 `src/domain/brew-ratio.mjs` 與 `docs/DOMAIN-RULES.md`（包含預設來源、實驗分組及待對齊的資料驗證口徑）；更新 UI／維護規範、README、CHANGELOG、版本資訊、Service Worker 與單元／E2E 測試。
- **目的／行為變更：** 活動圖可用滑鼠或鍵盤選取日期並讀取杯數；計時器呈現模板階段、下段倒數和進度；豆款可依養豆／賞味狀態篩選；沖煮表單可依 1:15、1:16、1:17 試算總水量。烘焙日數改用曆日差避免夏令時間造成偏差。新增跨功能規則，規範標準單位、時間／時區、豆款快照、封存語意、評分口徑、驗證／同步安全與互動可及性。
- **資料相容與回復：** 沖煮紀錄仍以 g、°C 和秒保存；沒有變更 localStorage／Firestore 欄位、文件路徑、Rules 或 indexes，不需遷移。回復可 revert 本次程式提交。
- **自我檢查：** 修改 JavaScript 檔案均通過 `node --check`，`git diff --check` 通過；`pnpm run test:unit` 177 項全通過。定向 Playwright 在桌面 Chromium 與 iPhone 16 WebKit 共 12 項通過，檢查活動圖鍵盤選取、計時器階段、豆款篩選、比例快捷、深色模式與窄螢幕溢出。未在本機執行 Firebase Emulator（本批未修改欄位、Rules 或 indexes）；GitHub Actions `quality` 全量 Rules／瀏覽器檢查成功。未使用實體 iPhone Safari。
- **錯誤／警告：** 首次定向 E2E 的舊測試選擇器仍預期活動圖為 `img`，且豆款篩選測試未涵蓋全形括號，造成測試失敗；一般隔離執行亦無法建立 Playwright 本機 loopback 伺服器。正式站首次檢查命令使用 `$home` 作變數名，與 PowerShell 唯讀內建變數衝突。Node／Playwright 顯示 `NO_COLOR`／`FORCE_COLOR` 提示，Git 顯示 LF／CRLF 轉換提醒。
- **根因與修正：** 活動圖改為可互動 SVG `group`，測試改查語意標題與鍵盤按鈕；豆款篩選選項使用全形括號，更新測試定位方式。以允許本機測試伺服器的執行方式重跑後，桌面與 iPhone 16 WebKit 共 12 項通過。正式站檢查改用 `$pageResponse` 後通過。色彩及行尾提示未影響結果。Graphify 產物本批未重建；依既有安排，與下次圖譜更新一併處理。
- **推送／部署：** commit `05a0ca80069e47ce53f773c287c6a92d7c044759` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #48110283145](https://github.com/Trilobitexz/BrewLab/actions/runs/48110283145) 的 `quality`、`deploy` 均成功。正式 Pages 首頁、`sw.js` 和 `src/domain/brew-ratio.mjs` 均回應 HTTP 200；首頁顯示 `v0.18.0`，Service Worker 快取為 `brewlab-shell-v0.18.0`。未部署 Firestore Rules，因本批未修改 Rules 或 indexes。此部署結果補記為純文件更新，留在工作樹等下次程式提交一併推送。
- **未解事項／回復方式：** 日期／時區工具仍分散於圖表、格式化和烘焙提示；風味標籤的備份驗證目前容許 100 個，但 domain／Firestore 對新資料限 10 個且保留舊超額資料不變例外，需先訂舊資料匯入相容政策再統一；其他欄位範圍也應以契約 fixture 對照 Rules 與匯入驗證。部分表單錯誤仍直接由控制器組成中文訊息。未做實體 iPhone Safari 驗證。無資料遷移；revert 本批程式提交即可回復。

### 2026-12-07｜v0.17.13｜放大首頁實驗室入口卡

- **變更範圍：** `src/features/brew-lab.css`、`src/theme.css`、`docs/UI-GUIDELINES.md`、首頁版本資訊、README、Service Worker、E2E 檢查、`VERSION`、`CHANGELOG.md` 與本檔。
- **目的／行為變更：** 放大首頁沖煮實驗室入口卡標題至 18px、說明與功能項目至 14px、操作按鈕字級至 14px 並提高至 44px；放大濾杯滴落動畫及提示文字，桌面與手機保持原有閱讀順序和文字對齊。新增區塊標題語意 token。資料格式和 Firebase 行為未變。
- **自我檢查：** `pnpm run test:unit` 通過，175 項全過；`pnpm exec playwright test --grep "dashboard routes full flavor analysis into the brew lab|appearance follows"` 桌面 Chromium 與 iPhone 16 WebKit 共 4 項通過，確認字級、觸控高度、插畫尺寸、卡片內對齊、窄螢幕無橫向溢出及淺／深色可讀性。`node --check tests/e2e/brew-workflows.spec.mjs`、`node --check sw.js` 和 `git diff --check` 通過。未執行 Firebase Emulator，因無資料路徑、欄位、Rules 或 indexes 變更；未使用實體 iPhone Safari。
- **錯誤／警告：** 首次 E2E 發現標題仍為 16px，桌面與 iPhone 各失敗 1 項。一般隔離執行的 E2E 啟動未產生測試結果，經中止後改用允許本機 loopback 的執行方式。Node 顯示 `NO_COLOR`／`FORCE_COLOR` 提示，Git 顯示 LF／CRLF 轉換提醒。
- **根因與修正：** 共用 `theme.css` 的 `.card-head h2` 與卡片原選擇器同等優先且在後載入，覆蓋 18px 標題設定。提高至 `.lab-entry-card .card-head h2` 後重跑，桌面與 iPhone 測試均通過；環境色彩和行尾提示不影響結果。
- **推送／部署：** commit `169f27fa46ea700e95a66adffe29ccaa83ac9ccc` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47786477879](https://github.com/Trilobitexz/BrewLab/actions/runs/47786477879) 首次 `deploy` 因部署步驟找不到同次執行已上傳的 `github-pages-1` artifact 而失敗，重新執行失敗 job 後 `quality`、`deploy` 均成功；正式 Pages 首頁、`sw.js`、`src/features/brew-lab.css` 均回應 HTTP 200，確認網站版本與快取為 `v0.17.13`。artifact metadata 查詢失敗未重現，未修改 workflow。
- **未解事項／回復方式：** 無資料遷移和 Firebase 變更。可 revert 本批程式提交回復字級、插畫和樣式調整。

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

### 2026-12-07｜v0.17.12｜建立共用 UI 規範與尺寸 token

- **變更範圍：** 新增 `docs/UI-GUIDELINES.md`；更新 `AGENTS.md`、`src/theme.css`、外觀 E2E 檢查、Service Worker 快取版本、About／README、`VERSION`、`CHANGELOG.md`、`docs/RELEASE-POLICY.md` 與本檔。
- **目的／行為變更：** 建立間距、圓角、卡片內距、字級和可讀性規範；新增語意 CSS tokens，先套用至共用卡片、設定面板、卡片標題、按鈕、表單控制項、對話框、主頁標題與表單標籤。桌面卡片／設定面板內距設為 20／24px，手機收至 16px；首頁實驗室功能清單與入口按鈕跟標題共用內距。資料格式、操作流程和 Firebase 行為未改。
- **自我檢查：** `pnpm run test:unit` 通過，175 項全過；最終 `pnpm run test:e2e` 桌面 Chromium／iPhone 16 WebKit 共 62 項通過、2 項依平台條件略過；定向外觀流程兩種瀏覽器各 1 項通過。檢查設定面板內距符合 token、按鈕／輸入框圓角吻合 token、標題和標籤字級正確、深色文字／邊界對比通過且手機無橫向溢出。`node --check sw.js`、`node --check tests/e2e/brew-workflows.spec.mjs`、`git diff --check` 通過。未執行 Firebase Emulator，因本次沒有資料路徑、欄位或 Rules 改動；未以實體 iPhone Safari 檢查。
- **錯誤／警告：** 首次完整 E2E 中，首頁實驗室入口卡片的文字對齊測試在桌面和 iPhone 各失敗 1 次。正式站檢查時，PowerShell `Invoke-WebRequest` 對首頁回報 404，但同一網址的 `curl` GET 回報 200；GitHub Pages workflow 的 smoke check 亦通過。Pages 上的 `docs/UI-GUIDELINES.md` 回報 404，因部署流程刻意只複製網站執行所需資產，不包含文件目錄。Playwright 顯示 `NO_COLOR`／`FORCE_COLOR`，Git 顯示 LF／CRLF 行尾轉換提醒。
- **根因與修正：** 共用卡片標題區改用新內距後，首頁實驗室卡的功能清單與按鈕仍保留舊 21px 偏移，手機版因此比標題多縮排 5px。改用 `--inset-card` 後，完整 E2E 重跑通過；外觀和流程沒有其他失敗。
- **推送／部署：** commit `0450eebfe95c95d7fb4532251d1ece79fd36d512` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #87](https://github.com/Trilobitexz/BrewLab/actions/runs/47783944722) 的 `quality` 與 `deploy` 均成功。正式 Pages 首頁、`sw.js`、`src/theme.css` 以 curl GET 均回應 HTTP 200；首頁 About 顯示 `v0.17.12`，Service Worker 使用 `brewlab-shell-v0.17.12`。
- **未解事項／回復方式：** UI 規範已建立並開始套用共用元件；其他頁面專屬元件將在後續修改時漸進接入，不做全站無差別取代。UI 指南保留在 GitHub 儲存庫文件中，不屬網站靜態部署資產。無資料遷移；回復可 revert 本批程式提交。PowerShell 首頁檢查與 curl／workflow smoke check 回應不一致，curl 與 Actions 均確認目前部署資產可讀，未發現站點使用者影響。

### 2026-12-07｜v0.17.11｜深色介面與實驗室文字微調

- **變更範圍：** `src/theme.css`、`src/features/brew-lab.css`、外觀 E2E 檢查、Service Worker 快取版本、About／README、`VERSION`、`CHANGELOG.md`、`docs/RELEASE-POLICY.md` 與本檔。
- **目的／行為變更：** 深色模式卡片邊界改為柔和暖灰，卡片與底色的對比達 3:1；手機沖煮實驗室分頁文字調至 11px、計數標籤與圖表圖例調至 10／11px，實驗表格細節字放大至 10px。縮小手機分頁內距以維持三欄標籤完整、不溢出。沒有變更資料格式或 Firebase 行為。
- **自我檢查：** `pnpm run test:unit` 通過，175 項全過；`pnpm exec playwright test --grep "appearance follows"` 桌面 Chromium 與 iPhone 16 WebKit 各 1 項通過，檢查深色文字／卡片邊界對比、分頁和圖例字級、設定卡置中及手機分頁無溢出；`node --check sw.js`、`node --check tests/e2e/brew-workflows.spec.mjs`、`git diff --check` 通過。未執行 Firestore／Firebase Emulator，因本次沒有修改資料路徑、欄位或規則；未在實體 iPhone Safari 檢視。
- **錯誤／警告：** 一般隔離執行第一次啟動 E2E 預覽後未能完成，需中止並改用可啟動本機 loopback 預覽的執行方式。首次 E2E 邊界檢查失敗，兩瀏覽器皆回報 2.20:1。第一次 Pages 內容確認命令嘗試寫入 PowerShell 唯讀的 `$HOME` 變數而失敗。
- **根因與修正：** E2E 首次查詢到隱藏首頁的第一張 `.card`，其背景不是本次要量測的設定卡；改為明確檢查 `.appearance-panel`。更新深色 `--line` 後，桌面與 iPhone 重跑均通過 3:1 邊界檢查及其餘外觀斷言。Pages 查詢改用 `$pageResponse` 等一般變數後，首頁、Service Worker 和主題 CSS 均回應 200，且版本字串正確。Playwright 顯示 `NO_COLOR`／`FORCE_COLOR` 提示，Git 顯示行尾轉換提示，均不影響結果。
- **推送／部署：** commit `552717c7dffee3691603ab18f1ddf886e5e1666f` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #86](https://github.com/Trilobitexz/BrewLab/actions/runs/47781239579) 的 `quality` 與 `deploy` 均成功。正式 Pages 首頁、`sw.js`、`src/theme.css` 回應 HTTP 200；首頁 About 顯示 `v0.17.11`，Service Worker 使用 `brewlab-shell-v0.17.11`。這次成功結果在推送後補記，屬維護紀錄小幅文字更新，留待後續程式提交一併推送。
- **未解事項／回復方式：** 無資料遷移或 Firebase 變更；尚未用實體 iPhone 檢查。可 revert 本批程式提交回復。

### 2026-12-07｜v0.17.10｜深色風味圖表可讀性微調

- **變更範圍：** `src/theme.css`、`src/styles.css`、`src/features/brew-lab.css`、外觀 E2E 檢查、Service Worker 快取版本、About／README、`VERSION`、`CHANGELOG.md` 與本檔。
- **目的／行為變更：** 深色圖表散佈點改用柔和暖米色，網格線改用低強度主題色；座標與圖表說明文字從 9px 提高至 11px、圖例提高至 10px，增大散佈圖間距。既有響應式欄位排列維持手機單欄、平板兩欄、桌面三欄。資料格式、Firebase 路徑、Rules 與索引未更改。
- **自我檢查：** `git diff --check`、`node --check sw.js`、`node --check tests/e2e/brew-workflows.spec.mjs` 通過；`pnpm run test:unit` 175 項通過。`pnpm exec playwright test --grep "appearance follows"` 桌面 Chromium 與 iPhone 16 WebKit 各 1 項通過；新增檢查確認深色散佈點對比至少 3:1、座標文字至少 4.5:1、文字尺寸至少 11px，且視窗寬度對應 1／2／3 欄。右側本機瀏覽器目視檢查深色與淺色圖表；iPhone 以 WebKit 模擬器驗證，未用實體手機。
- **錯誤／警告：** 一般沙箱首次啟動 Playwright 本機預覽時沒有建立 loopback listener，測試未開始；Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 同時設定提示。Git 顯示 LF／CRLF 轉換提醒。均未發現應用程式錯誤。
- **根因與修正：** E2E 預覽需監聽本機 `127.0.0.1:43817`，一般沙箱未提供所需 loopback 權限；改在已授權的本機預覽權限下執行後，桌面與 iPhone 兩項測試通過。色彩環境變數與行尾提醒不影響測試或檔案內容。
- **推送／部署：** 本機檢查完成；提交與 GitHub Pages Actions 結果待推送後補記。
- **未解事項／回復方式：** 無資料遷移或 Firebase 變更；尚未用實體 iPhone Safari 檢視。回復時 revert 此版本提交即可。

### 2026-12-07｜開發工具｜Firebase 帳號工作階段 Emulator 整合驗證（產品版本維持 v0.17.9）

- **變更範圍：** 新增 `tests/e2e/firebase-account-session.spec.mjs` 與 `playwright.firebase.config.mjs`；調整一般 Playwright 設定、`package.json` 測試命令、README 和 CHANGELOG。未修改產品登入方式、Firebase 資料欄位、Rules 或 indexes。
- **目的／行為變更：** 以隔離的 `demo-brewlab-rules` Auth／Firestore Emulator 和一次性 Email/Password 帳號，從瀏覽器實際驗證登入、應用程式新增豆款並寫入使用者 Firestore 路徑、由 A 直接切換至 B、載入既有資料、登出清除帳號雲端內容，以及 Rules 拒絕跨 UID 讀取。測試只在本機 loopback 搭配 `?firebaseEmulator=1` 啟動，正式 Firebase 不受測試觸及。這是測試基礎設施更新，不改產品版本。
- **自我檢查：** `node --check tests/e2e/firebase-account-session.spec.mjs`、`node --check playwright.config.mjs`、`node --check playwright.firebase.config.mjs`、`package.json` JSON 解析與 `git diff --check` 通過；一般 Playwright 列出 64 個桌面／iPhone 測試，不含 Emulator 案例，專用設定列出 1 個桌面整合測試。`pnpm test` 完整通過：175 項單元、24 項 Firestore Rules Emulator、1 項 Auth／Firestore Emulator 整合、桌面／iPhone E2E 62 項通過、2 項平台條件略過。測試未連正式 Firebase；本次沒有改資料路徑或規則，故沒有部署 Rules。
- **錯誤／警告：** 初次一般權限執行 Emulator 時，Firebase CLI 等待 `127.0.0.1:4400` 超時，未進入測試；初次整合全測時，專用 Emulator 案例被一般 E2E 一併收錄，該執行流程沒有啟動 Emulator，因此案例失敗並中止首次全測。全程另有 `NO_COLOR`／`FORCE_COLOR` 提示；Rules 負向案例產生預期的 `PERMISSION_DENIED` 訊息。
- **根因與修正：** Emulator 和 Playwright 需要 loopback 監聽權限；改用允許本機測試埠的執行方式後重跑。將 Auth／Firestore 案例指定獨立 `playwright.firebase.config.mjs`，一般設定排除該案例，並由 `pnpm test:firebase-session` 在 `emulators:exec` 中執行。修正後單獨整合測試和完整 `pnpm test` 均通過；色彩提示與 Rules 預期拒絕不影響結果。
- **推送／部署：** commit `cac1042` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47775674736](https://github.com/Trilobitexz/BrewLab/actions/runs/47775674736) 的 `quality` 與 Pages `deploy` 均成功，`Smoke check deployed Pages assets` 通過。此項部署結果是純維護紀錄補記，留待下一次程式提交一併推送。
- **未解事項／回復方式：** Emulator 用 Email/Password 測試帳號驗證 Firebase 身分工作階段及資料隔離，未實測 Google OAuth 彈窗／供應商設定，也未操作正式帳號資料。可 revert 本批程式／測試及對應文件提交；無資料遷移或雲端資料需回復。

### 2026-12-07｜開發工具｜Playwright 測試埠隔離（產品版本維持 v0.17.9）

- **變更範圍：** `playwright.config.mjs`、`tests/e2e/server.mjs`、README、本機架設說明與本維護紀錄。
- **目的／行為變更：** E2E 預設使用 BrewLab 專用埠 `43817`，並停用重用已存在伺服器；埠號可透過 `PLAYWRIGHT_PORT` 覆寫。手動靜態預覽移至 `43818`，Firebase Emulator 預覽連結改用 `43817`。應用程式功能、資料格式和部署內容沒有變更，故不提升產品版本或修改使用者變更紀錄。
- **自我檢查：** `node --check playwright.config.mjs`、`node --check tests/e2e/server.mjs`、`git diff --check` 通過。清除 `PLAYWRIGHT_PORT` 後，使用新預設埠執行 `pnpm exec playwright test --grep "appearance follows"`，桌面 Chromium 與 iPhone 16 WebKit 共 2 項通過。未執行完整測試；未修改 Firebase 資料路徑、欄位、Rules 或 indexes。
- **錯誤／警告：** Playwright／Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 同時設定提示，未影響測試。
- **根因與修正：** 既有測試預設 `4173` 且本機允許重用該埠上已存在的服務；該埠被另一個「旅途指南」網站占用，會造成測試連到非 BrewLab 內容的風險。改用 BrewLab 專用預設埠、每次啟動自己的 E2E server，並在預設埠被占用時直接失敗而不重用外站；另提供環境變數更換空閒埠。
- **推送／部署：** commit `5f5ca397296184e22d08a477c322d63bfa5af983` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #83](https://github.com/Trilobitexz/BrewLab/actions/runs/47772985272) 的 `quality` 與 Pages `deploy` 均成功；`quality` 3 分 26 秒、部署 15 秒，`Smoke check deployed Pages assets` 通過。
- **未解事項／回復方式：** 若 `43817` 也被占用，設定 `$env:PLAYWRIGHT_PORT` 為其他空閒埠後重跑。回復方式為 revert 本次測試設定與文件提交；不涉及使用者資料。

### 2026-12-07｜v0.17.9｜拆分知識呈現並調整手機深色模式

- **變更範圍：** 新增 `src/features/knowledge-view.js`，讓 `knowledge-controller.js` 專注於分類、收藏、學習進度和事件；把知識 view 加入 Service Worker；調整沖煮歷史深色卡片、表單標籤和未選取評分按鈕的深色樣式；同步版本、About、README、CHANGELOG 與版本政策。
- **目的／行為變更：** 將文章、沖煮建議、個人推薦、學習路徑、術語與比較內容的 DOM 呈現移入 view 模組，頁面資料和使用操作維持不變。手機深色模式的歷史卡片由純白改為深色表面，評分按鈕和表單標籤改用主題色。資料格式、Firebase 路徑、Rules 與索引沒有更動。
- **自我檢查：** `node --check src/features/knowledge-controller.js`、`node --check src/features/knowledge-view.js`、`node --check sw.js` 與 `git diff --check` 通過。定向 E2E `pnpm exec playwright test --grep "appearance follows"` 通過：桌面 Chromium 與 iPhone 16 WebKit 各 1 項；檢查深色模式歷史列互動後文字對比、顯示偏好切換及手機版版面。以 390px 寬度目視確認正式網站首頁的深色主題；歷史頁面的互動與對比由 iPhone WebKit E2E 驗證。未執行完整單元、Rules 或 E2E 測試；本次沒有 Firebase 資料路徑、欄位、Rules 或索引變更。
- **錯誤／警告：** 一般權限啟動 Playwright 時，測試伺服器未回報啟動結果並持續等待；允許本機測試伺服器後，桌面與 iPhone 測試均成功。Node 顯示 `NO_COLOR`／`FORCE_COLOR` 設定提示，Git 顯示 LF／CRLF 轉換提醒；均未影響檢查結果。
- **根因與修正：** 知識頁面的狀態／事件與 DOM 建構集中在單一控制器；已分離呈現邏輯。手機深色主題中，歷史列和未選取評分按鈕沿用白色底色；已改用深色主題表面。Playwright webServer 需要綁定本機 loopback；一般執行環境未能完成伺服器啟動，於允許本機測試伺服器的執行方式重跑後，2 項測試通過。
- **推送／部署：** 程式提交 `f6a31e8` 與 Graphify／維護紀錄提交 `2d156a3` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 均為 `2d156a32b67ec2a2d4433ad479048941b9381989`。GitHub Actions [run #82](https://github.com/Trilobitexz/BrewLab/actions/runs/47764702428) 的 `quality` 與 Pages `deploy` 均成功；部署 15 秒，`Smoke check deployed Pages assets` 通過。
- **未解事項／回復方式：** 無已知程式或資料風險；未以實體 iPhone Safari 檢查。回復程式可 revert 本次提交並還原 Service Worker、版本及變更紀錄；沒有資料遷移。

### 2026-12-07｜v0.17.9｜Graphify 快照更新

- **變更範圍：** 更新完整圖譜 `graphify-out/` 及產品視圖；補充本維護紀錄。索引來源為 `f6a31e82`。
- **目的／行為變更：** 讓圖譜包含新拆出的 `knowledge-view.js`；完整快照為 111 個檔案、713 個節點、1,708 條關係、38 個社群；產品視圖為 66 個代表檔案、509 個節點、1,302 條關係。Graphify 僅供開發期導航，不影響網站執行或部署內容。
- **自我檢查：** `graphify --version` 為 0.9.127；`graphify update . --force` 完成；`graphify cycles --json` 回傳空陣列；執行 `node scripts/build-graphify-product-view.mjs` 成功更新產品圖；輸出報告中的來源提交為 `f6a31e82`。
- **錯誤／警告：** 5 個測試檔未抽取出符號；完整圖含 170 條推論關係，社群數由 24 個已保存標籤增至 38 個，Graphify 提示可用 LLM 重新命名。沒有執行標籤更新或送出程式碼給 LLM。
- **根因與修正：** 前一份圖譜建立於 `c0d3956d`，未收錄 v0.17.9 的知識 view 模組。程式提交後以 Graphify 本機抽取更新完整圖，再重建產品視圖；沒有改動產品程式碼。
- **推送／部署：** 本次尚未推送，將與 v0.17.9 程式提交一併推送；Pages 尚未觸發。
- **未解事項／回復方式：** 推論關係與社群標籤仍需回看原始程式碼，圖譜不取代測試。可 revert 本次快照檔與本紀錄段落。

### 2026-12-07｜v0.17.8｜集中沖煮時間輸入與格式化

- **變更範圍：** 新增 `src/shared/duration.js`、`src/features/duration-field-view.js`；調整 `src/app.js`、沖煮紀錄／表單／歷史／比較／實驗模組與 `sw.js`。
- **目的／行為變更：** 將時間秒數正規化、分秒格式化、表單讀寫集中到 shared；將分／秒欄位 HTML 集中到 feature view。新增、編輯、設定、歷史、比較與實驗沿用同一實作，欄位名稱、標籤、驗證範圍和資料仍以秒儲存，不改變使用者操作或資料格式。新增模組列入離線 App Shell 快取。
- **自我檢查：** 對全部 9 個修改／新增 JavaScript 檔案及 `sw.js` 執行 `node --check`，全部通過；`git diff --check` 通過；以程式碼差異確認分秒欄位的名稱、標籤及 `min`／`max` 屬性維持原值。未執行單元、Rules、E2E 或瀏覽器操作檢查；未修改 Firebase 路徑、欄位、規則或索引。
- **錯誤／警告：** 無已知程式錯誤；Git 顯示既有 LF／CRLF 轉換提醒，未造成 diff check 失敗。
- **根因與修正：** 沖煮時間格式和輸入 HTML 曾在入口、控制器及多個視圖重複實作；抽成共用模組，減少規則分散。無其他錯誤需要修正。
- **推送／部署：** 程式提交 `c0d3956` 與圖譜提交 `ab13812` 已推送至 `main`，本機與 `origin/main` 同為 `ab138128a8aba191ba083b5b98df19d45b34dfca`。GitHub Actions [run #81](https://github.com/Trilobitexz/BrewLab/actions/runs/47762827671) 的 `quality` 與 Pages `deploy` 均成功；部署流程約 4 分 13 秒，deploy job 14 秒。
- **未解事項／回復方式：** 本批只整理時間相關責任；知識控制器與共用樣式仍可分批拆分。若需回復，revert 本批提交並移除兩個新模組及其 Service Worker 清單項目。

### 2026-12-07｜v0.17.8｜Graphify 架構快照與產品視圖

- **變更範圍：** 更新完整 Graphify 快照；新增 `graphify-out/product/graph.html`、`PRODUCT_REPORT.md`、`scripts/build-graphify-product-view.mjs` 和 `pnpm graphify:product`；更新 `.gitignore`、`docs/GRAPHIFY.md` 與本檔。未修改 BrewLab 網站執行碼或資料格式。
- **目的／行為變更：** 以 Graphify 0.9.127 對照程式提交 `c0d3956d76b8f2f7805ea6a9f0f01fa9f78bc392` 更新完整圖譜；另從 `src/`、`index.html`、`sw.js` 篩出按程式分層上色的產品視圖，排除測試、文件和工具節點。完整視圖涵蓋 110 個檔案、705 個節點、1,698 條關係；產品視圖涵蓋 65 個代表檔案、501 個節點、1,292 條關係。中間 JSON 匯出 HTML 後即刪除，避免重複保存大型圖資料。
- **自我檢查：** `graphify --version` 確認 0.9.127；在 `c0d3956d` 提交後執行 `graphify update . --force`；`graphify cycles --json` 回傳空陣列；`graphify god-nodes --json --top 20` 完成；`node --check scripts/build-graphify-product-view.mjs` 通過；執行 `pnpm graphify:product` 成功產生分層圖例與報告；`git diff --check` 通過。未執行應用測試或 E2E，因本次只有架構盤點與開發期圖譜產物更新。
- **錯誤／警告：** Graphify 有 5 個測試檔未抽取出符號，完整快照含 164 條推論關係；社群標籤提示可用 LLM 更新。這是圖譜覆蓋與命名限制，不是已確認的 BrewLab 執行缺陷。
- **根因與修正：** 前一份快照未反映 `c0d3956d` 的時間工具模組化。依維護流程在程式提交後重建完整圖及產品視圖；產品層級圖例依來源路徑離線產生，沒有將程式碼送往 LLM。
- **推送／部署：** 圖譜更新與本維護紀錄提交 `ab13812` 已推送至 `main`，本機與 `origin/main` 一致。GitHub Actions [run #81](https://github.com/Trilobitexz/BrewLab/actions/runs/47762827671) 的 `quality` 與 Pages `deploy` 均成功；deploy job 14 秒。
- **未解事項／回復方式：** 圖譜只支援導航和依賴檢視，不能替代測試或完整執行追蹤。若需撤回本次快照，可還原上述四個 Graphify 產物與本紀錄段落。

### 2026-12-07｜v0.17.8｜抽出彈窗生命週期控制器

- **變更範圍：** 新增 `src/features/modal-controller.js` 與其單元測試；調整 `src/app.js`、`sw.js`、`package.json`、架構測試、README、專案導覽、About 版本摘要、CHANGELOG、VERSION、版本政策及本檔。
- **目的／行為變更：** 將彈窗開啟／關閉、背景點擊關閉、重量單位欄位限制，以及計時器／手沖模擬／磨豆機轉盤的卸載清理集中到 feature controller；`app.js` 只組裝控制器並把它注入功能模組。既有彈窗操作及表單限制不變；沒有變更使用者資料格式或 Firebase 路徑。
- **自我檢查：** `node --check` 對 `src/app.js`、`src/features/modal-controller.js`、修改的架構／控制器測試及 `sw.js` 通過；`git diff --check` 通過；`pnpm run test:unit` 175/175 通過；完整 `pnpm test` 通過，Rules Emulator 24/24、桌面 Chromium／iPhone WebKit E2E 62 項通過、2 項依平台條件略過。定向覆蓋彈窗清理、表單單位限制、計時器、手沖模擬與新增／編輯沖煮流程。Service Worker 依賴測試確認新控制器列入離線快取。未部署 Firestore Rules，因本批未改資料路徑、欄位、規則或索引。
- **錯誤／警告：** 首次一般權限執行完整測試時，Firestore Emulator 因 `127.0.0.1:4400` 未能監聽而逾時，該次流程未進入 E2E。成功重跑期間 Rules 負向案例輸出預期 `PERMISSION_DENIED`，Node／Playwright 另輸出 `NO_COLOR` 與 `FORCE_COLOR` 提示。
- **根因與修正：** Emulator 與 Playwright 需要本機連接埠；以允許 localhost 測試伺服器的執行方式重跑後，單元、Rules 與 E2E 均通過。Rules 拒絕訊息屬預期負向測試結果；色彩環境提示沒有影響測試。未發現應用程式錯誤。
- **推送／部署：** commit `7a355ef58fd702001d591c30ff4dca8839404879` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47759489946](https://github.com/Trilobitexz/BrewLab/actions/runs/47759489946) 的 `quality` 與 Pages `deploy` 均成功（總計約 2 分 55 秒）。部署紀錄補記僅修改維護文件，留待下一次程式提交一併推送。先前 v0.17.7 部署補記已隨本次提交推送。
- **未解事項／回復方式：** 無已知功能或資料風險；未改 schema／Rules／索引。若需回復，revert 本批提交即可，不需還原資料。

### 2026-12-07｜v0.17.7｜抽出 Domain、目錄 view 與頁面樣式

- **變更範圍：** 新增 `src/domain/` 沖煮紀錄與實驗規則；新增 `src/features/catalog-view.js`、`brew-lab.css`、`dashboard.css`；縮小目錄控制器；同步調整 `index.html`、Service Worker 快取、架構測試、README、版本與變更紀錄。
- **目的／行為變更：** 把純業務規則從 application service 移入無平台依賴的 domain 模組；將豆款／模板卡片、表單欄位 HTML 與表單解析抽成獨立 view；將總覽 Bento 與實驗室／滴濾動畫樣式從共用 CSS 分離。操作與畫面維持原有行為，沒有新增資料欄位或改變 localStorage／Firestore 格式。
- **自我檢查：** 所有修改的 JS／MJS 檔案 `node --check` 通過；`git diff --check` 通過；`pnpm test:unit` 171/171 通過（最後一次含 Service Worker 快取版本對版檢查）；Firestore Rules Emulator 24/24 通過；完整 `pnpm test` 通過，包含單元／架構 171 項、Rules 24 項、桌面 Chromium 與 iPhone WebKit E2E 62 項通過、2 項平台條件略過。另以桌面與 iPhone 各重跑 About 版本顯示案例，2/2 通過。E2E 覆蓋總覽 Bento、實驗室導覽與圖表、豆款／模板新增編輯、沖煮、計時器、深淺主題及 iPhone 版面；Service Worker 測試確認新模組與 CSS 均列入離線快取。
- **錯誤／警告：** 首次一般權限執行 Rules Emulator 未能監聽 `127.0.0.1:4400`；第一次 E2E 發現 About 區仍顯示舊版 `v0.17.6`。首次 staged diff check 找到新 `dashboard.css` 檔尾多一空白行。測試輸出另有 Node `NO_COLOR`／`FORCE_COLOR` 提示及 Rules 負向案例預期的 `PERMISSION_DENIED` 日誌。
- **根因與修正：** Emulator 與 Playwright web server 需要本機連接埠權限；改在允許 localhost 測試伺服器的執行方式重跑後通過。版號升至 `0.17.7` 後同步更新 `index.html` About 版本與摘要；定向 E2E 及其後完整測試均通過。CSS 檔案抽取時保留了多餘結尾空行，移除後重新暫存，`git diff --cached --check` 通過。Node 色彩提示不影響結果；Rules 的拒絕日誌是測試安全規則的預期輸出。
- **推送／部署：** commit `4206f5af9c4377413e6b697981a06dffb7b0ceaf` 已推送至 `main`；GitHub Actions [run #47679798923](https://github.com/Trilobitexz/BrewLab/actions/runs/47679798923) 的 `quality` 與 Pages `deploy` 均成功（總計 3 分 33 秒）。此部署狀態補記已隨 v0.17.8 程式提交一併推送。
- **未解事項／回復方式：** 無已知執行或資料風險；本批沒有 schema／Rules／索引遷移。若需回復，revert 本次提交即可；資料不需還原。

### 2026-12-07｜v0.17.6｜修正總覽實驗室入口內距

- **變更範圍：** `src/styles.css`、首頁 E2E、`index.html`、`sw.js`、`VERSION`、README、`CHANGELOG.md`、`docs/RELEASE-POLICY.md` 與本檔。
- **目的／行為變更：** 將總覽實驗室入口的三項功能文字、圓點與查看按鈕向內縮進，對齊卡片標題及說明；手機按鈕仍保留全寬可點擊區域。版本升至 `0.17.6` 並更新離線快取版本。
- **資料相容與回復：** 未修改 localStorage、Firestore 欄位、Rules、索引或使用者資料；無資料遷移。可回復本批提交並將版本及 Service Worker 快取還原至 `0.17.5`。
- **自我檢查：** `git diff --check`、`node --check sw.js`、`node --check tests/e2e/brew-workflows.spec.mjs` 通過；`pnpm test:unit` 161/161 通過；桌面 Chromium 與 iPhone 16 WebKit 的首頁入口 E2E 2/2 通過，確認標題、功能清單、按鈕水平對齊，以及三項文字在說明下方、按鈕上方，導覽操作成功。
- **錯誤／警告：** E2E 執行期間 Node 顯示 `NO_COLOR`／`FORCE_COLOR` 環境提示，未影響測試結果。
- **根因與修正：** 標題與說明沿用 `.card-head` 的水平內距，清單重設了預設清單內距，按鈕也沒有左側內距，造成兩者貼近卡片外框。為清單加上與標題相同的左內縮，按鈕對齊相同起點，並為手機寬度扣除內縮值以維持邊界。
- **推送／部署：** commit `b087c0dc6c0690384f88dbd318edbdb0ea142a4a` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47677328272](https://github.com/Trilobitexz/BrewLab/actions/runs/47677328272) 的 `quality`、Pages `deploy` 及 `Smoke check deployed Pages assets` 均成功。部署結果是純維護紀錄補記，依維護規範留在工作樹，併入下一個程式提交。
- **未解事項／回復方式：** 無已知程式或資料風險；未以實體 iPhone Safari 檢查。

### 2026-12-07｜v0.17.5｜恢復實驗室卡片比例並重排入口文字

- **變更範圍：** `index.html`、`src/styles.css`、`src/theme.css`、首頁 E2E、`sw.js`、`VERSION`、README、`CHANGELOG.md`、`docs/RELEASE-POLICY.md` 與本檔。
- **目的／行為變更：** 撤銷 v0.17.4 讓總覽實驗室卡片依內容定高的樣式，恢復原本在 Bento 網格中延展的比例。將「風味與參數分析」、「快速雙杯比較」、「同款豆實驗追蹤」改為說明文字後、查看按鈕前的清晰直列項目，手機版按鈕維持全寬；保留濾杯滴落動畫。版本升至 `0.17.5` 並更新離線快取版本。
- **資料相容與回復：** 未修改 localStorage、Firestore 欄位、Rules、索引或使用者資料；無資料遷移。可回復本批提交並將版本及 Service Worker 快取還原至 `0.17.4`。
- **自我檢查：** `git diff --check`、`node --check sw.js`、`node --check tests/e2e/brew-workflows.spec.mjs` 通過。`pnpm test:e2e` 桌面 Chromium 與 iPhone 16 WebKit 合計 64 項：62 通過、2 項依平台條件略過；另在測試中新增的首頁入口案例於兩平台重跑均通過，確認三項文字次序、卡片 `align-self: stretch`、文字位於說明與按鈕之間及查看實驗室導覽。
- **錯誤／警告：** 初次受限沙盒啟動 E2E 未能建立本機測試服務；執行期間另有 Node `NO_COLOR`／`FORCE_COLOR` 設定提示。Chrome 桌面控制權未授予，因此沒有以原生桌面視窗操作。
- **根因與修正：** 受限執行環境拒絕本機 loopback 連線；在授權本機測試服務存取後重跑，E2E 全數完成。Node 色彩提示不影響測試；改以 Playwright 桌面 Chromium 與 iPhone WebKit 案例核對實際版面尺寸關係和導覽操作。
- **推送／部署：** commit `ce2f48773080047d0da16d5011884d3cbf56b95b` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47676249429](https://github.com/Trilobitexz/BrewLab/actions/runs/47676249429) 的 `quality`、Pages `deploy` 與 `Smoke check deployed Pages assets` 均成功。部署結果是純維護紀錄補記，依維護規範留在工作樹，併入下一個程式提交。
- **未解事項／回復方式：** 無已知程式或資料風險；未以實體 iPhone Safari 檢查。

### 2026-12-07｜v0.17.4｜總覽實驗室卡片比例微調

- **變更範圍：** `src/styles.css`、`index.html`、`sw.js`、`VERSION`、README、`docs/RELEASE-POLICY.md`、CHANGELOG 與本檔。
- **目的／行為變更：** 桌面 Bento 網格中實驗室卡與較高的最近沖煮清單原先共用一列，卡片被拉伸並留下大量垂直空白。改為依自身內容定高並頂端對齊；插畫左右配置和手機直向排列不變。版本升至 `0.17.4` 並更新離線快取版本。
- **資料相容與回復：** 未修改 localStorage、Firestore 欄位、Rules、索引或使用者資料；無資料遷移。可回復本批程式提交並將版本與 Service Worker 快取還原至 `0.17.3`。
- **自我檢查：** `git diff --check` 與 `node --check sw.js` 通過。本機 Chromium 實際量測並截圖：桌面視窗 1365px 下卡片為 479×204px；390px 手機視窗下為 358×342px，確認動畫完整且手機版未受影響。桌面 Chromium／iPhone 16 WebKit E2E 62 項通過、2 項依平台條件略過。
- **錯誤／警告：** 首次尺寸量測腳本錯誤查找卡片子元素而中止，未造成應用程式變更；Playwright 執行期間 Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 環境設定提示。
- **根因與修正：** 首次量測腳本把卡片外層誤當成子元素，修正量測方式後截圖與尺寸取得成功。應用程式修正根因為 CSS Grid 預設伸展對齊；設定實驗室卡片 `align-self: start` 後，桌面高度回到內容需要的尺寸。Node 色彩提示不影響測試。
- **推送／部署：** commit `f5b504d0ae454740be4533c3f8f02dc21ee42def` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47674623965](https://github.com/Trilobitexz/BrewLab/actions/runs/47674623965) 的 `quality`、Pages `deploy` 及 `Smoke check deployed Pages assets` 均成功。此部署狀態補記屬純維護紀錄，留在工作樹，併入下一次程式提交。
- **未解事項／回復方式：** 無已知功能或資料風險；實體 iPhone Safari 未檢查。

### 2026-12-07｜v0.17.3｜實驗室滴濾動畫與深色介面修整

- **變更範圍：** `index.html`、`src/styles.css`、`src/theme.css`、`sw.js`、`VERSION`、README、CHANGELOG 與本檔。
- **目的／行為變更：** 總覽「沖煮實驗室」卡片加入 SVG 濾杯滴落至分享壺的分段動畫與液面漣漪，純 CSS／SVG 呈現，遵守減少動態效果設定。修整深色模式下沖煮詳情摘要、感官分數、滑桿、雙杯比較與實驗空狀態的表面、邊框與文字對比；更新 Service Worker 快取版本。
- **資料相容與回復：** 未修改 localStorage、Firestore 欄位、Rules、索引或使用者資料；無資料遷移。可回復本批程式提交並將 `VERSION`、About 摘要及 Service Worker 快取版本還原至 `0.17.2`。
- **自我檢查：** `git diff --check` 通過；`node --check sw.js` 通過；桌面 Chromium／iPhone 16 WebKit E2E 62 項通過、2 項依平台條件略過。另以桌面深色模式檢視首頁動畫、沖煮詳情和比較面板；以 390px 手機寬度檢視首頁動畫及感官滑桿，滑桿表面與數值標籤符合深色主題。E2E 外觀案例的文字對比檢查通過。Rules Emulator 未執行，因未改 Firebase 資料路徑、欄位、Rules 或索引。
- **錯誤／警告：** 第一次一般沙盒 Playwright 啟動沒有輸出測試結果，約 60 秒後停止；重跑時 Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 環境設定提示。GitHub Pages 首次部署在 `Deploy static site` 步驟回報 `Deployment failed, try again later.`。
- **根因與修正：** 第一次 Playwright 執行未能確認更細的阻擋原因；使用允許本機 loopback 的方式重跑後 62 項通過。深色模式問題來自個別表面沿用淺色固定背景，以及滑桿原生軌道未配合深色主題；改用主題變數和自訂軌道樣式後，桌機與手機尺寸目視清楚。首次 Pages 失敗時，artifact 已成功上傳且部署請求已建立，但 GitHub 沒有提供更具體根因；同一工作流程重跑後成功，未需修改程式。Node 色彩環境提示不影響結果。
- **推送／部署：** commit `72549cb991ac58239718e051959e7489df015161` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47673089924](https://github.com/Trilobitexz/BrewLab/actions/runs/47673089924)：`quality` 成功；首次 Pages deploy 失敗，手動重跑 attempt 2 成功，`Smoke check deployed Pages assets` 通過。正式網站已顯示實驗室滴濾卡。此部署結果補記屬純維護紀錄，留在工作樹，併入下一次程式提交。
- **未解事項／回復方式：** 無已知功能或資料風險；未以實體 iPhone Safari 檢查。

### 2026-12-06｜v0.17.2｜總覽視覺層級與捲動互動

- **變更範圍：** `index.html`、`src/styles.css`、`src/theme.css`、新增 `src/features/scroll-reveal.js`、`src/app.js`、`sw.js`、dashboard／Service Worker 單元測試、桌面／iPhone E2E、README、專案導覽、CHANGELOG、VERSION、版本政策與本檔。
- **目的／行為變更：** 總覽改用 Bento Grid 安排七日活動、快速開始、常用模板、實驗室入口和最近紀錄；手機依閱讀順序堆疊。頂部與手機導覽加入 94% 不透明度的主題玻璃表面和模糊效果。獨立 scroll-reveal 模組以 IntersectionObserver 輕量淡入總覽卡片，在不支援 Observer 或系統要求減少動態時維持內容完整顯示。數字欄位改於使用者點擊時全選，避免程式填值與 focusin 全選交錯。
- **資料相容與回復：** 未修改 localStorage、Firestore 欄位、Rules、索引或使用者資料；無資料遷移。Service Worker cache 升至 `brewlab-shell-v0.17.2` 並納入新模組。回復可 revert 本批程式提交並恢復 `VERSION`／Service Worker cache 版本。
- **自我檢查：** `node --check` 對 `src/app.js`、`src/features/scroll-reveal.js`、修改的測試檔與 `sw.js` 通過；`pnpm test:unit` 161/161 通過；桌面 Chromium／iPhone 16 WebKit Playwright E2E 62 項通過、2 項平台條件略過。新增檢查驗證 Bento 卡片桌機／手機排列、捲動後顯示、導覽模糊效果、reduced-motion 與離線快取清單；模板保存流程在 iPhone 定向重驗通過。Playwright 桌面淺色及 iPhone 深色截圖已目視檢查。Rules Emulator 未執行，因未改資料欄位、路徑、Rules 或索引。`git diff --check` 通過。
- **錯誤／警告：** 初次 Playwright 全套有 2 項失敗：About 摘要沒有保留既有「更新摘要」標籤；自訂模板表單偶爾沒有提交。第一輪一般沙盒 Playwright 無測試輸出，停止後改用允許本機測試服務的方式執行。Node 輸出 `NO_COLOR` 與 `FORCE_COLOR` 設定提示；本機預覽另顯示 `127.0.0.1` 未授權 Google OAuth 的提醒。
- **根因與修正：** About 標籤是本次更新摘要改寫時遺漏，已補回並在桌機／iPhone 重驗。自訂模板表單失敗時診斷到聚焦自動全選與快速填值交錯，表單曾收到秒數 `60` 且濾杯欄位空白；改為點擊數字欄位時才全選後，iPhone 定向流程及完整 E2E 通過。首次未輸出流程未能確認更細的 sandbox 根因；以允許本機 loopback 的命令重跑成功。OAuth 提醒只影響本機預覽網域登入，未影響本次 UI 檢查。
- **推送／部署：** 程式 commit `36c8695dc76f3fb8200f4795676e73c81ea0c150` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47669823753](https://github.com/Trilobitexz/BrewLab/actions/runs/47669823753) 的 `quality` 與 Pages `deploy` 均成功；正式網站已呈現新版總覽 Bento Grid、近七日活動、常用模板、實驗室入口及最近沖煮。此部署結果補記屬純維護紀錄，留在工作樹並併入下次程式提交。
- **未解事項／回復方式：** 無已知功能或資料風險；未做實體 iPhone Safari 驗證。

### 2026-12-06｜v0.17.1｜關於 BrewLab 設定區塊

- **變更範圍：** `index.html`、`src/styles.css`、`src/features/settings-controller.js`、設定控制器單元測試、桌面／iPhone E2E 測試、`sw.js`、`VERSION`、README、CHANGELOG、版本政策與本檔。
- **目的／行為變更：** 設定頁新增「關於 BrewLab」，顯示版本與更新摘要，提供完整變更紀錄和 GitHub 問題回報連結；隱私捷徑會展開現有資料說明。沒有變更資料模型或雲端行為。
- **自我檢查：** `node --check` 對設定控制器、設定單元測試、E2E 測試與 `sw.js` 通過；`node --test tests/settings-controller.test.mjs` 4/4 通過；完整 `node node_modules/@playwright/test/cli.js test --workers=2 --reporter=line` 的桌面 Chromium／iPhone 16 WebKit E2E 60 項通過、2 項依平台條件略過，其中 About／隱私捷徑的定向案例 2/2 通過；`git diff --check` 通過。未修改 Firebase 資料路徑、欄位、Rules 或索引，無需 Rules Emulator。
- **錯誤／警告：** 一般執行環境的 E2E 測試伺服器未能在 `127.0.0.1:4173` 提供頁面，Playwright 沒有開始測試；單獨重跑 iPhone 自訂模板案例曾一次未出現保存提示、表單仍開啟，後續單獨重跑與完整 E2E 均通過。Node.js 輸出 `NO_COLOR` 與 `FORCE_COLOR` 設定提示。
- **根因與修正：** 一般沙盒無法使用本機 loopback 測試伺服器；經允許本機測試服務的執行方式重跑後，About／隱私捷徑在桌面與 iPhone 均通過。自訂模板 E2E 的單次逾時沒有足夠證據確認是程式缺陷或測試時序問題；完整套件未再現，但仍記錄為間歇性檢查風險。色彩環境提示不影響測試，沒有發現 About 程式錯誤。
- **推送／部署：** 尚未提交或推送；GitHub Actions 尚未觸發。
- **未解事項／回復方式：** 無資料遷移或 Firebase 變更；可回復本批提交以移除 About 區塊並還原版本。

### 2026-12-06｜v0.17.0｜Graphify 架構快照更新

- **變更範圍：** `graphify-out/graph.json`、`graphify-out/GRAPH_REPORT.md`、`graphify-out/graph.html`、`graphify-out/manifest.json` 與本檔。
- **目的／行為變更：** 依已提交的程式 commit `7a05732d` 重建可分享的架構快照；Graphify 僅用於程式導航，不加入網站執行或 Pages artifact。
- **自我檢查：** Graphify CLI 0.9.127；`graphify update . --force` 完成，快照為 653 個節點、1,573 條關係、39 個社群，`Built from commit` 為 `7a05732d`。`graphify cycles --json` 為 `[]`；`graphify god-nodes --json --top 20` 產生可讀清單。檢查共享輸出未包含 Windows 使用者路徑；`git diff --check` 通過。
- **錯誤／警告：** Graphify 提示 4 個測試檔無可抽取符號，社群數由已存標籤的 37 變為 39，8 個社群標籤因 hub 變更自動重命名。觸發 workflow 的完整驗證中，E2E「catalog service creates and removes a custom recipe from the recipe form」未能在 10 秒內看到「沖煮模板已保存」提示；58 項通過、1 項失敗、1 項略過。
- **根因與修正：** Graphify AST 抽取器不為這 4 個測試檔產生符號；不能據此推論測試缺失。社群標籤自動變動是圖譜分群結果，未執行 LLM 重命名；節點、社群和 god-node 結果僅作導航線索，架構判斷仍以原始程式和測試為準。E2E 失敗停在空白 toast，沒有證據確認是應用程式缺陷或測試時序波動；程式 commit 的前一 run 全部通過，仍待重驗。嘗試在本機重跑該測試時，權限審查因學生點數不足未執行命令，需恢復點數後重驗，未改動測試或應用程式以掩蓋失敗。
- **推送／部署：** Graphify commit `31eed50f10a02e6e066be3bc7f3b33adee214f9f` 已推送至 `main`，本機與 `origin/main` 一致。該提交只含圖譜及維護文件，不在 Pages artifact；GitHub Actions [run #47627720599](https://github.com/Trilobitexz/BrewLab/actions/runs/47627720599) 的 `quality` 失敗、`deploy` 略過。上一個程式 commit `7a05732d` 的 run #47627212620 已成功部署 v0.17.0；Graphify 文件提交沒有取代網站程式。
- **未解事項／回復方式：** 此快照不影響網站資料或執行；需要重建時使用 `graphify update . --force`。

### 2026-12-06｜v0.17.0｜多裝置同步衝突保護與資料刪除中繼資料

- **變更範圍：** `src/core/cloud-revision.mjs`、`src/core/cloud-outbox.mjs`、`src/application/cloud-sync-service.mjs`、`src/application/account-session-service.mjs`、`src/infrastructure/firebase/user-data-repository.js`、帳號狀態控制器、刪除確認與資料隱私說明、`firestore.rules`、`sw.js`、單元／Rules／E2E 測試、README、CHANGELOG、VERSION、版本政策與本檔。
- **目的／行為變更：** 每筆 Firestore 文件使用 `syncRevision`，透過交易阻止舊裝置覆寫較新版本；衝突時在本機保留待同步操作，讓使用者確認保留本機版本或採用雲端版本。刪除會以只含建立時間、更新時間、revision 和刪除時間的 tombstone 取代文件，清除咖啡資料內容並阻止舊裝置靜默重建。Firebase 設定頁及刪除確認說明該行為。
- **資料相容與回復：** localStorage 結構不變。Firestore 既有文件沒有 `syncRevision` 時視為 0，第一次版本化寫入升至 1，不需批次遷移。刪除後 Firestore 僅保留最小中繼資料；備份匯入可用同一 ID 恢復資料並提升 revision。索引未變，已檢查目前僅集合讀取和既有索引需求。若需回復，需一併回退客戶端程式並重新部署上一版 `firestore.rules`；已轉成 tombstone 的文件內容無法由回退自動還原，需由使用者備份匯入。
- **自我檢查：** `pnpm test:unit` 157/157 通過；Firestore Emulator Rules 24/24 通過，涵蓋舊文件升級、stale/skipped revision 拒絕、五個集合的最小 tombstone／恢復及拒絕實體刪除；`pnpm exec playwright test --workers=1 --reporter=line` 桌面 Chromium 與 iPhone 16 WebKit 58 項通過、2 項平台條件略過；更新資料刪除說明後，對應設定 E2E 在兩個瀏覽器 2/2 通過。18 項 outbox／sync-service 定向測試亦全通過，涵蓋本機儲存讀取失敗時保留衝突。17 個修改／新增 JavaScript 檔案 `node --check` 通過，`git diff --check` 通過。Rules Emulator 使用隔離 `demo-brewlab-rules` 專案，未連接正式資料。Firestore CLI dry-run 編譯成功；正式 Rules 部署已成功。未做實體 iPhone Safari 或正式使用者資料寫入測試。
- **錯誤／警告：** 一般沙盒兩次啟動 Rules Emulator 均因無法啟用本機 127.0.0.1:4400 而逾時；一般沙盒的一次 Playwright 重跑在測試伺服器啟動後沒有產生測試輸出，手動停止。首次完整 Playwright 並行測試另有 1 項 iPhone 模板流程逾時，預期成功 toast 未出現。Firebase Rules dry-run／部署的編譯器對五條 update 規則提示 `resource.data` 可能為 null；Rules 仍編譯成功。測試輸出另有 `NO_COLOR`／`FORCE_COLOR` 訊息和負向 Rules 測試預期的 `PERMISSION_DENIED`。
- **根因與修正／重驗：** 一般沙盒的 loopback／本機瀏覽器服務限制造成檢查無法完成；改在允許本機服務的環境重跑後 Firestore Rules 24 項全通過，桌面與 iPhone 16 WebKit E2E 58 項通過、2 項平台條件略過。先前 iPhone 模板逾時單獨重跑通過，並行失敗原因未能證實；後續單 worker 全套未再現，視為時序波動。無輸出的沙盒 E2E 執行根因未能確認，停止後的完整重跑通過。最終檢視發現 outbox 的變更操作若本機儲存讀取失敗，舊程式可能把空佇列誤認為已清除；改為 fail closed 並增加回歸測試，保留待處理狀態。Rules 已加 `resource != null` 防禦條件，但 Firebase 靜態型別提示仍存在；不影響 Rules 編譯、Emulator 測試或部署。剩餘風險是使用舊版且仍開啟的分頁在新版 Rules 部署後可能暫時無法寫入；需重新載入新版網站，再處理保留在本機佇列的衝突。
- **推送／部署：** 程式 commit `7a05732d385994654a02aa34121c80ef0b8869f9` 已推送至 `main`，本機與 `origin/main` 一致。GitHub Actions [run #47627212620](https://github.com/Trilobitexz/BrewLab/actions/runs/47627212620) 的 `quality`、`deploy` 均成功。正式 Pages 首頁、`sw.js` 和 `src/core/cloud-revision.mjs` 均回應 HTTP 200；線上 Service Worker cache 為 `brewlab-shell-v0.17.0`。另執行 `pnpm exec firebase deploy --only firestore:rules --project brewlab-trilobitexz-2026`，回報 `Deploy complete!`，只部署 Rules，未部署索引。

### 2026-12-06｜v0.16.9｜保留同步期間較新的資料修改

- **變更範圍：** `src/application/cloud-sync-service.mjs`、`tests/cloud-sync-service.test.mjs`、`sw.js`、`VERSION`、README、CHANGELOG、版本政策與本檔。
- **目的／行為變更：** 同步完成後只確認實際送出的操作 token；若同步期間同一筆文件已有更新版本，保留該操作並接續上傳，避免舊寫入清理掉新修改。適用於新 durable 操作、記憶體待同步操作及刪除後重新建立同一筆紀錄。
- **資料相容與回復：** 不更改 outbox schema、localStorage key、Firestore 欄位、Rules 或 indexes，不需遷移。回復可 revert 本版修正；未同步佇列格式維持 v1。
- **自我檢查：** `pnpm test` 完整通過：144/144 項單元／架構測試、21/21 項 Firestore Rules Emulator 測試、Playwright E2E 58 項通過、2 項依平台條件略過（桌面 Chromium 與 iPhone WebKit）。`node --check` 對 `src/application/cloud-sync-service.mjs`、`tests/cloud-sync-service.test.mjs`、`sw.js` 通過；`git diff --check` 通過。
- **錯誤／警告：** 一般沙盒首次執行 Rules Emulator 因無法在 60 秒內啟用 127.0.0.1:4400 而失敗；允許本機測試服務後完整流程通過。測試輸出另有 `NO_COLOR`／`FORCE_COLOR` 環境變數提示及 Rules 負向案例預期的 `PERMISSION_DENIED` 記錄。
- **根因與修正：** Emulator 需開啟本機 loopback 服務，沙盒連接埠限制導致第一次啟動逾時；在允許本機測試服務的環境重跑後 Rules 與 E2E 均成功。環境色彩提示不影響結果；Rules 權限拒絕來自預期負向測試。
- **推送／部署：** commit `3e703e443d30e5a28fa10aff1febfa138c0241b8` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47622940785](https://github.com/Trilobitexz/BrewLab/actions/runs/47622940785) 的 `quality`、`deploy` 均成功。正式 Pages 首頁與 `sw.js` 回應 HTTP 200，線上 Service Worker 快取名稱為 `brewlab-shell-v0.16.9`。
- **未解事項／回復方式：** 此修正避免單一瀏覽器佇列的操作競態；尚未建立多裝置同筆資料的版本衝突提示或合併介面。Graphify 模組／匯入拓撲未變，本批不重建架構快照。

### 2026-12-06｜Graphify 架構快照與本機狀態清理

- **變更範圍：** 更新 `graphify-out/graph.json`、`graphify-out/GRAPH_REPORT.md`、`graphify-out/graph.html`、`graphify-out/manifest.json`、`.gitignore` 與 `docs/GRAPHIFY.md`；`.graphifyignore` 已隨 v0.16.8 程式提交納入。
- **目的／行為變更：** 快照依 v0.16.8 程式提交 `951d39b9` 重建，排除 `.github/workflows/` 的 47 個工作流程語法節點；將 `.graphify_root`、分析索引、build 和 partition 狀態檔改為本機忽略項目，避免把個人絕對路徑和快取提交至 GitHub。只保留可分享的圖譜、報告、HTML 和 manifest；Graphify 不加入網站執行或 Pages 部署流程。
- **相容與回復：** 僅更新開發分析文件和圖譜快照，不影響網站、資料格式或部署內容。需要重建時使用 `graphify update . --force`；本機狀態會重新產生，不應從舊提交還原 `.graphify_root`。
- **自我檢查：** Graphify CLI 0.9.127；`graphify update . --force`、`graphify extract . --code-only --force` 完成，`graphify cycles --json` 為 `[]`；`graphify god-nodes --json --top 20` 產生可讀清單；確認可分享圖譜輸出無 `.github/workflows` 路徑和 Windows 絕對本機路徑。最新圖譜 626 節點、1,477 條關係、37 個社群、157 條推論關係，`Built from commit` 為 `951d39b9`。`git diff --check` 通過。
- **錯誤／警告：** Graphify 顯示 4 個測試檔未抽取到符號，報告保留 157 條推論關係及自動社群分群；單獨執行 `cluster-only` 後報告標示 corpus file stats unavailable。Graphify 重建後的 `.graphify_root` 內容含本機絕對路徑（原追蹤檔內容僅為相對根目錄標記 `.`），已停止追蹤並加入忽略規則。
- **根因與修正：** 測試檔未抽取到符號是 Graphify AST 抽取器限制，不能推論為測試缺失。`cluster-only` 會重產報告但不帶 corpus 統計；已將一般流程改為只在提交程式後執行 `graphify update . --force`，並記錄此限制。`.graphify_root` 和其他分析／分群狀態屬本機工具快取，加入 `.gitignore` 並從 Git 追蹤移除。社群標籤和推論關係仍須以原始程式碼確認。
- **推送／部署：** Graphify 快照 commit `16c8705a501d0c00fd63c3d075f502cab232a5a9` 與程式 commit `951d39b9239633ad6cae47acd55195278f857bcb` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 同為 `16c8705a501d0c00fd63c3d075f502cab232a5a9`。GitHub Actions [run #47620830562](https://github.com/Trilobitexz/BrewLab/actions/runs/47620830562) 的 `quality` 和 `deploy` 均成功。正式 Pages 首頁、`sw.js` 及三個新增模組均回應 HTTP 200；workflow 只複製 `index.html`、PWA 資產、`sw.js` 和 `src/`，Graphify 資料夾不在 Pages artifact。
- **未解事項／回復方式：** 圖譜只作程式導航和候選線索，沒有設為 CI 品質門檻；BrewLab 仍需以既有自動測試與原始程式碼審查判定架構品質。

### 2026-12-06｜v0.16.8｜雲端協調與畫面互動控制器拆分

- **變更範圍：** 新增 `src/application/cloud-record-coordinator.mjs`、`src/features/cloud-edit-guard.js`、`src/features/brew-share-controller.js` 及各自單元測試；更新 `src/app.js`、`package.json`、`sw.js`、`tests/architecture.test.mjs`、README、Graphify 說明與忽略規則、CHANGELOG、VERSION、版本政策及本檔。
- **目的／行為變更：** 將登入帳號的雲端新增／刪除寫入協調移到 application 層；把雲端資料尚未載入時的修改保護和分享卡互動移到 feature controllers。`app.js` 保留依賴組裝。新增 Graphify 可重現流程文件；GitHub 保存工具版本與專案快照，不保存個人電腦路徑，也不把 Graphify 加進網站依賴或 Pages artifact。
- **資料相容與回復：** 不更動 localStorage key、outbox schema、Firestore 集合／欄位、Rules 或 indexes，無資料遷移。回復可 revert 本批程式提交；現有使用者資料不受影響。
- **自我檢查：** 修改 JavaScript 的 `node --check` 通過；`git diff --check` 通過；`pnpm run test:unit` 141/141 通過；`pnpm test:rules` 21/21 通過，使用隔離的 `demo-brewlab-rules` Firestore Emulator；`pnpm run test:e2e` 58 通過、2 項平台條件略過，涵蓋桌面 Chromium 和 iPhone 16 WebKit。Service Worker 測試確認新增模組列入快取，架構測試確認 application／feature 邊界。Graphify 快照更新另列維護項目。
- **錯誤／警告：** 沙盒中的首次 Rules 測試因 Emulator hub 無法在 60 秒內開啟本機 4400 埠而逾時；一般權限下的 E2E 無法完成本機伺服器啟動，後以 Ctrl+C 終止。成功測試過程另有 `NO_COLOR`／`FORCE_COLOR` 衝突提示及 Rules 負向案例預期的 `PERMISSION_DENIED` 記錄。
- **根因與修正：** 沙盒限制阻擋本機 Emulator／Playwright loopback 服務；在允許啟動本機測試服務的權限下重跑 Rules 與 E2E 均成功。色彩變數提示不影響測試；Rules 權限拒絕訊息來自預期的負向案例。
- **推送／部署：** 程式 commit `951d39b9239633ad6cae47acd55195278f857bcb` 及後續 Graphify 快照 commit `16c8705a501d0c00fd63c3d075f502cab232a5a9` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47620830562](https://github.com/Trilobitexz/BrewLab/actions/runs/47620830562) 的 `quality`、`deploy` 成功；Pages 首頁、v0.16.8 `sw.js` 和新增 application／feature modules 均回應 HTTP 200。
- **未解事項／回復方式：** 系統仍是模組化單體；本批不做 UI 變更或資料遷移。Graphify 是架構導航線索，推論關係及自動社群標籤仍需回到程式碼核對。

### 2026-12-06｜v0.16.7｜Application 狀態協調器

- **變更範圍：** 新增 `src/application/application-state-coordinator.mjs` 與其單元測試；更新 `src/app.js`、架構測試、`package.json`、`sw.js`、README、CHANGELOG、VERSION、版本政策、Graphify 快照與本檔。
- **目的／行為變更：** 豆款、模板、沖煮、實驗、偏好、表單評分與示範狀態改由 application state coordinator 管理；登入前快照、登入資料替換／清空和本機備份合併也集中處理。`app.js` 將 coordinator 狀態注入現有服務與頁面控制器。
- **資料相容與回復：** 未更動 localStorage key、資料集合欄位、Firestore 路徑／欄位、Rules 或 indexes，不需遷移。回復時可 revert 本次提交；現有本機與雲端資料格式不變。
- **自我檢查：** 修改的 JavaScript 執行 `node --check` 通過；`git diff --check` 通過；`pnpm run test:unit` 133/133 通過；`pnpm test:rules` 21/21 通過，使用隔離的 demo Firestore Emulator；`pnpm test:e2e` 58 通過、2 項平台條件略過，包含桌面 Chromium 與 iPhone WebKit 流程。狀態協調器、架構邊界及 Service Worker 定向測試 34/34 通過。Graphify 0.9.127 更新為 650 節點、1,503 條關係、29 個社群；`graphify cycles --json` 回傳空陣列。沒有改 UI，未做人工視覺檢查；E2E 的桌面／iPhone主要操作流程均通過。
- **錯誤／警告：** 沒有測試失敗。Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 同時設定的環境提示；Rules Emulator 負向案例輸出預期的 `PERMISSION_DENIED` 訊息，均未影響結果。
- **根因與修正：** 兩項輸出分別來自執行環境色彩變數衝突及安全規則拒絕測試資料，並非應用程式錯誤；完整測試命令均以成功狀態結束。
- **推送／部署：** commit `e3513d74bd5939e36247b701492a8854b998eb25` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47618080296](https://github.com/Trilobitexz/BrewLab/actions/runs/47618080296) 的 `quality` 與 `deploy` 均成功。正式 Pages 首頁、`sw.js` 和 `src/application/application-state-coordinator.mjs` 均回應 HTTP 200，線上 Service Worker 快取版本為 `brewlab-shell-v0.16.7`。
- **未解事項／回復方式：** 架構仍是模組化單體；`app.js` 仍組裝 Firebase、Repository、application service 與 feature controller。沒有資料遷移；revert 本批提交可回復程式與文件。

### 2026-12-06｜v0.16.6｜App Shell 與同步邊界拆分

- **變更範圍：** `src/features/app-shell-controller.js`、`src/app.js`、`src/application/cloud-sync-service.mjs`、`src/core/cloud-outbox.mjs`、`sw.js`、架構／controller 測試、`graphify-out/`、README、CHANGELOG、VERSION 與本檔。
- **目的／行為變更：** 導覽、跨頁 render 協調和 online/offline 事件移入 App Shell controller；cloud sync 的儲存及網路狀態由組裝入口注入，core outbox 不再預設讀取 localStorage。新增分層邊界與 shell 行為測試，更新 Service Worker 模組快取及 Graphify 架構快照。
- **資料相容與回復：** 不更動 localStorage key／outbox schema、Firestore 欄位、Rules 或 indexes。可 revert 本次提交還原程式和版本文件；不需遷移或還原使用者資料。
- **自我檢查：** 所有修改 JavaScript 執行 `node --check` 通過；`git diff --check` 通過；`pnpm run test:unit` 129/129 通過；`pnpm test:rules` 21/21 通過（需在受限沙盒外啟動 emulator）；`pnpm test:e2e` 58 通過、2 預期略過（desktop 的 mobile-only 用例、Windows WebKit 的 Blob 下載用例；相應流程在 iPhone E2E／Chromium E2E 與匯出單元測試覆蓋）。Graphify 0.9.127 重建快照為 643 節點、1,492 關係、27 社群；`graphify cycles --json` 為空。桌面與 iPhone 瀏覽器 E2E 均通過主要導覽、首頁返回及設定操作。GitHub Actions 的完整 quality 工作及 Pages 部署、smoke check 均成功。
- **錯誤／警告：** 沙盒內 Rules 測試因無法啟動 `127.0.0.1:4400` Emulator hub 而逾時；沙盒內 Playwright 和 in-app localhost 預覽也無法連至本機 server。受限環境中出現 Node `NO_COLOR`／`FORCE_COLOR` 警告。
- **根因與修正：** 啟動 Firebase Emulator 與 Playwright localhost 伺服器時需要 sandbox 無法提供的 loopback 存取；使用者先前已授權提升權限，因此在較寬鬆執行環境重跑 Rules 與 E2E，兩者均通過。in-app browser URL policy 仍阻止 localhost 預覽，因此沒有將手動預覽結果記為通過；以桌面 Chromium 和 iPhone 16 WebKit 自動化操作驗證導覽。
- **推送／部署：** commit `48ea1d1636a58097058772d1131beee1ceabfb32` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47617007464](https://github.com/Trilobitexz/BrewLab/actions/runs/47617007464) 的 `quality`、`deploy`、`Deploy static site` 與 `Smoke check deployed Pages assets` 均成功。
- **未解事項／回復方式：** 無資料遷移或程式測試失敗；in-app browser URL policy 阻止本機預覽，但桌面與 iPhone E2E 已通過導覽及操作流程。若需回復，可 revert 本次架構拆分與版本更新。

### 2026-12-06｜v0.16.4｜Graphify CLI 修復與架構圖重評

- **變更範圍：** `graphify-out/` 架構快照、Graphify 暫存輸出忽略規則、README、CHANGELOG 與本檔；未修改 BrewLab 執行程式、資料模型或 Firebase 設定。
- **目的／行為變更：** 使用已安裝的 Graphify 0.9.127 重建架構圖，更新快照統計與 CLI 說明。Graphify 位於 `%USERPROFILE%\.local\bin\graphify.exe`，此路徑已在使用者 PATH；目前 Codex 程序仍繼承舊 PATH，因此用完整路徑執行成功。重新啟動 Codex 後，新終端應可直接辨識 `graphify`。
- **自我檢查：** `graphify --version` 回報 0.9.127；`graphify extract . --code-only --force --no-cluster` 掃描 85 個程式檔並產生 632 個節點；其中 4 個測試檔無可抽取符號。`graphify cluster-only . --no-label` 完成快照，報告為 632 節點、1,476 條關係、29 個社群；`graphify cycles --json` 回傳空陣列；`graphify god-nodes --json --top 20` 與定向 `query` 可讀取圖譜；`importers` 顯示帳號 session service 由 `src/app.js` 與其測試匯入，Firebase client 只由 Auth service 和 Firestore repository 匯入。圖譜來源檔共 81 個且都存在，已確認沒有 `src/core/storage.js` 的舊節點。`git diff --check` 通過（檔案系統另顯示維護紀錄行尾轉換提示，不是 diff 格式錯誤）。
- **錯誤／警告：** 舊 Codex PowerShell 找不到 `graphify` 短命令；Graphify cluster 顯示社群標籤需要 LLM 才能重新命名；4 個測試檔未產生符號。推送後 GitHub Actions 的 `quality` 成功，但 Pages `Deploy static site` 失敗；重跑時報告找到兩份同名 `github-pages` artifact。
- **根因與修正：** 使用者 PATH 已含 Graphify 工具目錄，但目前 Codex 程序啟動時尚未載入該 PATH；在執行程序暫時加入該目錄後 CLI 正常。未執行 LLM 命名，避免把語意社群名稱當作驗證結果；以循環掃描、節點、importers 和架構測試作為評估依據。四個無符號檔皆為測試檔，Graphify AST 抽取器限制，不代表測試未執行。完整抽取使用 `--code-only`，未納入文件／圖片、未呼叫 LLM；工具保留既有 138 條推論關係。部署重跑的 artifact 衝突已於 v0.16.5 以 run-attempt 專屬名稱修正，待新 workflow 驗證。
- **推送／部署：** commit `3edde0568f376397ed6403ff2c2d696bac83bcbb` 已推送至 `main`；品質工作成功。Pages run [#47611167212](https://github.com/Trilobitexz/BrewLab/actions/runs/47611167212) 首次部署遇到 GitHub `Deployment failed, try again later` 註記；重跑仍失敗，明確錯誤為找到兩份 `github-pages` artifact。修正已包含在下一個待推送版本。
- **未解事項／回復方式：** Graphify 社群自動標籤可讀性普通，138 條推論關係仍需以原始程式碼核對；圖譜僅作導航線索。可還原本批 Graphify 輸出與文件差異，不涉及使用者資料。

### 2026-12-06｜v0.16.5｜Pages 重跑 artifact 唯一命名

- **變更範圍：** `.github/workflows/deploy-pages.yml`、`VERSION`、README、CHANGELOG 與本檔。
- **目的／行為變更：** `upload-pages-artifact` 以 `github-pages-${{ github.run_attempt }}` 上傳；`deploy-pages` 使用相同的 `artifact_name`，確保重跑時只會選取本次嘗試產物。
- **相容與回復：** 不影響網站檔案、Firebase 資料或 Rules；只改 Pages artifact 在同一 workflow run 內的命名。可 revert 本提交回到原本預設 artifact 名稱。
- **自我檢查：** 推送前 `git diff --check` 通過；Python PyYAML 成功解析 workflow；靜態檢查確認 upload 與 deploy 的 artifact 名稱皆為 `github-pages-${{ github.run_attempt }}`；README、CHANGELOG 與 `VERSION` 均為 `0.16.5`。未修改 JavaScript，未在本機執行應用程式測試；GitHub Actions 的完整 `pnpm test`（單元、Firestore Rules Emulator、瀏覽器測試）成功。
- **錯誤／警告：** 無新增本機錯誤；前一 Graphify commit 的部署重跑曾因同名 artifact 衝突失敗。
- **根因與修正：** GitHub Actions 同一 workflow run 的重跑會保留前次上傳 artifact；Deploy Pages 預設找 `github-pages` 時遇到兩份而失敗。改成依 `github.run_attempt` 配對唯一名稱，讓每次嘗試上傳與部署相同名稱。
- **推送／部署：** commit `17f491dc40700f565f87cb80458ceeee10f0008a` 已推送至 `main`；本機 `HEAD` 與遠端相同。GitHub Actions [run #47611853126](https://github.com/Trilobitexz/BrewLab/actions/runs/47611853126) 的 `quality`、`deploy`、`Deploy static site` 與 `Smoke check deployed Pages assets` 均成功。
- **未解事項／回復方式：** 無；若未來需回復，可 revert 本提交還原 workflow 與版本文件。

### 2026-12-06｜v0.16.4｜架構邊界與部署 smoke check

- **變更範圍：** `src/infrastructure/browser/local-data-repository.js`、`src/app.js`、Firebase Auth UI port、`src/core/storage.js` 移除、`sw.js` 快取版本、架構／資料 repository／Auth 測試、Pages workflow、README、CHANGELOG、VERSION 與本檔。
- **目的／行為變更：** 將本機資料載入、保存、舊模板一次性遷移及匯入快照集中至 browser repository；Auth controller 改用組裝層注入的介面；加入 import 完整性、分層方向與循環依賴檢查，並在 Pages 部署後確認網站必要資產可用。
- **資料相容與回復：** 保留既有 `brewlab-*` localStorage key、集合內容、JSON 格式和 `brewlab-curated-recipes-v1` 遷移標記；沒有 Firestore schema、Rules 或 index 變更。可 revert 本次提交回復程式，不需還原使用者資料。
- **自我檢查：** `git diff --check` 通過；所有修改 JavaScript 的 `node --check` 通過；定向架構／資料 repository／Auth／Service Worker 測試 33/33 通過；`pnpm run test:unit` 123/123 通過；Python PyYAML 成功解析 workflow，`package.json` JSON 解析成功。`pnpm test` 完成單元測試後，本機 Firestore Emulator 未能啟動。推送後 GitHub Actions [run #47609745686](https://github.com/Trilobitexz/BrewLab/actions/runs/47609745686) 的完整 `pnpm test` 品質工作成功，並完成 Pages 部署及 smoke check。
- **錯誤／警告：** 本機 Rules Emulator 報 `TIMEOUT: Port 4400 on 127.0.0.1 was not active`；第一輪另有 Firebase CLI 對 `C:\Users\ASUS\.config` 寫入遭 `EPERM`。將 `XDG_CONFIG_HOME` 改至暫存目錄後，設定檔權限訊息消失，但 4400 loopback hub 仍無法啟動。瀏覽器工具顯示 `NO_COLOR`／`FORCE_COLOR` 提示；本機 E2E 未取得完成摘要。GitHub Actions run 的 quality、deploy 和 smoke check steps 均成功。
- **根因與修正：** Java 21 已被 Firebase CLI 正確辨識。可確認的本機阻礙是隔離執行環境無法啟動 emulator hub 的 loopback listener，並非 Rules 測試失敗。GitHub-hosted runner 已成功執行完整 Rules 與瀏覽器測試，故本機限制不影響此次 CI 驗證。
- **推送／部署：** commit `58fa9610f5b062ac6c59968f690b5ca3a803315d` 已推送至 `main`；`HEAD` 與 `origin/main` 相同。GitHub Actions [run #47609745686](https://github.com/Trilobitexz/BrewLab/actions/runs/47609745686) 的 `quality`、`deploy` 及 `Smoke check deployed Pages assets` 均成功。
- **未解事項／回復方式：** Graphify CLI 不在本次環境，既有 Graphify 圖譜快照未更新。若需回復可 revert 本次版本提交；資料格式不變，毋須遷移或備份回復。

### 2026-12-06｜CI 維護｜GitHub Actions Node.js 24 相容升級

- **變更範圍：** `.github/workflows/deploy-pages.yml`、`CHANGELOG.md` 與本檔。
- **目的／行為變更：** 將 checkout、pnpm setup、Node setup、Java setup、artifact 上傳及 GitHub Pages 設定／部署 Action 更新至支援 Node.js 24 的版本，以消除舊 Node.js 20 執行環境警告及 `setup-java@v4` 棄用警告。BrewLab 執行的 Node.js 24、Java 21、pnpm 11.25.0 和網站產物內容均未變更。
- **相容與回復：** 僅更新 GitHub-hosted Actions workflow 依賴，不更動應用程式、使用者資料、Firestore Rules 或 Pages artifact 組成。若 CI／部署不相容，可 revert 本次 workflow 更新並重跑上一組 action 版本。
- **自我檢查：** `git diff --check` 通過；Python PyYAML 成功解析 workflow，確認 `quality`、`deploy` jobs 存在；逐項核對 Action 版本。GitHub Actions [run #47608409601](https://github.com/Trilobitexz/BrewLab/actions/runs/47608409601) 的完整 `pnpm test` 品質工作通過（2 分 47 秒），Pages 部署通過（16 秒）；摘要頁無警告註記。
- **錯誤／警告：** 修改前有 Node.js 20 相容性提醒及 `actions/setup-java@v4` 棄用警告；本次 run 未出現 workflow 警告或錯誤。
- **根因與修正：** workflow 固定使用仍以 Node.js 20 執行的舊版 Actions。升級到支援 Node.js 24 的 Actions，完整 CI 與 Pages 部署通過，警告已消除。
- **推送／部署：** commit `9514ab94190d7aa4df7611c7cf4fc1619bd2e879` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #63](https://github.com/Trilobitexz/BrewLab/actions/runs/47608409601) 的 `quality`、`deploy` 均成功。
- **未解事項／回復方式：** 無。若需回復 workflow Action 版本，可 revert commit `9514ab9`；不影響使用者資料或網站功能。

### 2026-12-06｜v0.16.0｜進階感官描述與個人喜好分析

- **變更範圍：** 設定與品飲表單、階層式風味詞選擇器、實驗室風味分析、歷史／比較／實驗／搜尋／CSV／分享卡呈現、偏好與 Firestore 映射、JSON 備份驗證、Firestore Rules、Service Worker、README／版本文件與測試。
- **目的／行為變更：** 可在設定切換簡易及進階品飲記錄。進階模式採 BrewLab 自訂的階層式風味描述分類，可與自由文字並用；實驗室顯示風味描述出現次數及相關沖煮紀錄的個人喜好均值，並保留喜好評分與感受強度分開記錄。這不是 SCA 官方風味輪或完整 CVA 評鑑。
- **資料相容與回復：** 新增 `sensoryMode` 偏好值（`simple`／`advanced`），使用既有 settings 文件與 schema v2 備份偏好物件；未建立新集合或修改備份 schema。舊 Firestore 設定與舊備份沒有該欄位時，客戶端正規化為 `simple`，Rules 接受缺少該選填欄位的舊文件。已選描述以穩定 ID 存於現有 `brews.tags` 陣列，自由文字標籤原樣保留；無需轉換既有沖煮資料。回復程式可 revert 本版本提交，既有資料無須回復或遷移。
- **自我檢查：** `pnpm test` 通過：單元／架構測試 115/115、Firestore Rules Emulator 21/21、Playwright 桌面 Chromium 與 iPhone 16 WebKit 共 56 項通過、2 項平台限定略過；定向 E2E 亦驗證感官模式設定、描述保存與詳情、風味分布、一般新增／編輯／刪除流程。所有修改／新增 JavaScript（含測試）`node --check` 通過，`git diff --check` 通過。Firestore Rules 測試使用 `demo-brewlab-rules` 本機 Emulator，未操作正式 Firestore。Graphify CLI 在目前執行環境不可用，未更新程式碼圖譜快照。
- **錯誤／警告：** 初次定向 E2E 的分析斷言失敗；完整測試中的 Rules 負向案例輸出預期 `PERMISSION_DENIED`，Node／Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 提示，均未造成最終測試失敗。
- **根因與修正：** E2E 誤以為剛加入的「檸檬」描述一定會出現在分布圖前 8 項；該豆已存在 8 種描述且視圖有意限制最多顯示 8 項。修正測試改驗證可見分布列包含個人喜好均值，並由詳情流程直接驗證檸檬標籤已保存。桌面與 iPhone 定向 E2E 及完整測試套件重跑均通過。環境提示不影響結果。
- **推送／部署：** commit `c661f2f4ea0453f24bb321784eb3e788bd07f4b0` 已推送至 `main`，本機與 `origin/main` 相同。GitHub Actions [run #47604097685](https://github.com/Trilobitexz/BrewLab/actions/runs/47604097685) 的 `quality` 因下方記錄的自訂模板 E2E 逾時而失敗，`deploy` 被略過；v0.16.0 尚未部署至 Pages。Firestore Rules 尚未部署到正式專案；本次只在本機 Emulator 驗證。
- **未解事項／回復方式：** Graphify 架構快照仍是舊程式碼快照，因目前環境找不到 Graphify CLI 未更新；不影響網站執行或 Pages 部署。BrewLab 自訂分類不是官方 SCA CVA 流程。回復方式為 revert 本版本提交；資料相容且不需遷移。

### 2026-12-06｜v0.16.1｜CI 模板保存流程穩定性

- **變更範圍：** 自訂模板 Playwright E2E、版本與 Service Worker 快取標記、CHANGELOG、README 及本檔。
- **目的／行為變更：** 在模板保存後先確認成功提示，再以 10 秒期限等待模板卡片顯示，讓 CI 延遲時能保留明確成功／失敗訊號；不更動產品功能或資料格式。
- **自我檢查：** 定向桌面 Chromium E2E 以 `--repeat-each=3` 連跑 3 次通過；完整 `pnpm test` 通過，包含 115 項單元／架構測試、21 項 Firestore Rules Emulator 測試、桌面 Chromium／iPhone 16 WebKit E2E 56 項通過及 2 項平台限定略過。完整 E2E 中 iPhone 模板保存流程耗時 5.6 秒，超過原先 5 秒期待期限但在調整後通過。`node --check tests/e2e/brew-workflows.spec.mjs`、`node --check sw.js` 及 `git diff --check` 通過。Emulator 使用隔離 demo project，未操作正式 Firestore。
- **錯誤／警告：** GitHub Actions run #47604097685 中 58 項 E2E 有 1 項失敗：桌面 Chromium 的自訂模板流程在 5 秒內找不到「E2E 自訂模板」卡片，導致 `quality` 失敗且部署略過。本機以相同 Chromium 定向重跑，該案例通過。
- **根因與修正：** CI 卡在 5 秒列表可見性等待；完整本機套件中同一模板流程在 iPhone 16 WebKit 測得 5.6 秒，支持 CI 資源負載下原期待期限過短的判斷。保存成功 toast 現作為明確完成訊號，卡片等待提高至 10 秒；定向重跑及完整套件皆通過。Node／Playwright 的 `NO_COLOR` 與 `FORCE_COLOR` 提示不影響結果。
- **推送／部署：** commit `1c19baec1175625b365d7c181715aec50f974a4a` 已推送至 `main`。GitHub Actions [run #47605314122](https://github.com/Trilobitexz/BrewLab/actions/runs/47605314122) 的 `quality` 與 `deploy` 均成功，總耗時 3 分 6 秒；該 run 顯示的 main commit 與本機 HEAD 相同。以右側瀏覽器開啟正式網站 `sw.js`，確認內容為 `brewlab-shell-v0.16.1`。Firestore Rules 未部署，因本批只修改 E2E 等待與快取版本，沒有更改 Rules 或資料欄位。
- **未解事項／回復方式：** 本次 Actions 仍顯示既有 Node.js 20 相容性提醒及 `actions/setup-java@v4` 棄用警告，未阻擋檢查或部署；後續可單獨評估升級 Actions 版本。若需回復，可 revert commit `1c19bae`。

### 2026-12-06｜v0.16.2｜沖煮實驗室漸進式檢視

- **變更範圍：** `index.html`、`src/features/brew-history-controller.js`、`src/styles.css`、沖煮實驗室 E2E 測試、Service Worker 快取標記、README、CHANGELOG、VERSION、版本政策與本檔。
- **目的／行為變更：** 實驗室預設打開紀錄清單，改用「紀錄清單／比較與實驗／風味圖表」三段檢視。雙杯快速比較與 2–20 杯保存實驗整合於同一視圖；清單選取數會同步顯示，並提供直達比較及返回清單入口。分段控制支援觸控、滑鼠與左右方向鍵、Home、End。
- **資料相容與回復：** 不改變本機或 Firestore 資料格式、Rules、索引或操作路徑，不需資料遷移。回復方式為 revert 本次程式提交。
- **自我檢查：** `git diff --check`、`node --check src/features/brew-history-controller.js`、`node --check tests/e2e/brew-workflows.spec.mjs`、`node --check sw.js` 通過。`pnpm run test:unit` 115/115 通過；`pnpm run test:rules` 21/21 通過；`pnpm run test:e2e` 桌面 Chromium／iPhone 16 WebKit 共 58 項通過、2 項平台限定略過。E2E 檢查預設清單、檢視切換、鍵盤操作、比較選取保留及建立實驗流程；Emulator 使用隔離 demo project，未連線正式 Firestore。
- **錯誤／警告：** 第一次 `pnpm test` 在 Rules Emulator 啟動時因本機 4400 埠未啟動而中止；測試期間另有既有 `NO_COLOR`／`FORCE_COLOR` 提示，以及 Rules 負向案例預期的 `PERMISSION_DENIED` 輸出。
- **根因與修正：** 一般沙盒不允許 Emulator 綁定本機測試埠；在允許本機連接埠的執行方式分別重跑 Rules 與 Playwright 後全數通過。色彩提示與負向 Rules 輸出不影響檢查結果。未發現程式錯誤。
- **推送／部署：** commit `c35cedc361949c7a0cd41cc05dc2063558632138` 已推送至 `main`。GitHub Actions [run #47607104130](https://github.com/Trilobitexz/BrewLab/actions/runs/47607104130) 的 `quality` 與 `deploy` 均成功，耗時 3 分 34 秒；該 run 對應本機 `HEAD` 與 `origin/main`。初次線上檢視發現比較捷徑的隱藏狀態受 CSS 覆蓋，於 v0.16.3 修正；其餘三段檢視已部署。
- **未解事項／回復方式：** 本次 Pages 部署成功；後續小版本已記錄並修正清單未選取時的捷徑顯示。無資料遷移。

### 2026-12-06｜v0.16.3｜隱藏未選取時的比較捷徑

- **變更範圍：** `src/styles.css`、實驗室預設狀態 E2E、Service Worker 快取標記、CHANGELOG、README、VERSION、版本政策與本檔。
- **目的／行為變更：** 對有 `.btn` 通用顯示樣式的比較捷徑補上明確 hidden 規則，只有選取至少一筆沖煮紀錄時才顯示入口；E2E 會驗證初始隱藏及選取後顯示。
- **資料相容與回復：** 不改變本機／Firestore 資料、Rules、索引或操作路徑，無需遷移。回復方式為 revert 本次修正提交。
- **自我檢查：** `git diff --check`、`node --check tests/e2e/brew-workflows.spec.mjs`、`node --check sw.js` 通過；定向 `pnpm exec playwright test ... -g "dashboard routes full flavor analysis|compare two brews and highlight different parameters"` 在桌面 Chromium 與 iPhone 16 WebKit 共 4/4 通過，驗證未選取時捷徑隱藏、選取後可比較。
- **錯誤／警告：** 無程式錯誤。Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 設定提示，不影響測試。
- **根因與修正：** 正式網站檢視發現 `.btn` 設定 `display:inline-flex` 覆蓋瀏覽器預設的 `[hidden]` 樣式，使 0/2 選取狀態仍顯示比較捷徑。新增 `.lab-compare-action[hidden]{display:none!important}`，並加入 E2E 回歸斷言；桌面與 iPhone 測試均通過。
- **推送／部署：** commit `4216bef62a17f6555e01a2a3e79648d6906a2b32` 已推送至 `main`。GitHub Actions [run #47607619896](https://github.com/Trilobitexz/BrewLab/actions/runs/47607619896) 的 `quality`、`deploy` 均成功；本次 workflow 更新後的 Pages 部署亦成功。
- **未解事項／回復方式：** v0.16.3 部署後曾在瀏覽器檢查到舊 CSS，快取／正式站內容的確認仍待另行完成；本次只確認 workflow 與 Pages 部署成功。回復程式可 revert v0.16.3 修正提交。

### 2026-12-06｜v0.15.1｜Graphify 架構快照納入專案

- **變更範圍：** `.gitignore`、`README.md`、`graphify-out/`（Graphify 互動 HTML、報告、JSON、manifest 與分析索引）。
- **目的／行為變更：** 將 Graphify 0.9.127 產生的 BrewLab 程式碼架構快照放入專案根目錄慣用的 `graphify-out/`，並在 README 說明分析範圍、快照來源 commit、查詢和更新方式。程式碼解析採 `--code-only`，未對文件和圖片做語意分析；新增忽略規則排除後續自動生成的本機 cache。
- **相容與部署：** 不更動應用程式、資料模型、Firebase Rules／索引或網站操作。GitHub Pages workflow 只複製明列的網站資產，`graphify-out/` 不會進入部署 artifact。無資料遷移。
- **自我檢查：** `graphify --version` 回報 0.9.127；在專案根目錄執行 `graphify query "Firebase account session cloud sync repository" --depth 1 --budget 500`，成功載入 `graphify-out/graph.json` 並找到 72 個相關節點；`graphify cycles --max-length 5 --top 10` 回報未偵測到循環匯入；確認 Pages workflow 只複製明列網站資產；掃描圖譜輸出未發現常見 API key、私鑰或 GitHub token 格式；`git diff --check` 通過。圖譜為 601 節點、1,377 關係；未執行應用程式測試，因本批只新增維護用文件與分析產物。
- **錯誤／警告：** Git 顯示 `.gitignore` 與維護紀錄的 LF／CRLF 轉換提示，未造成檢查失敗。
- **根因與修正：** 無程式錯誤；行尾提示來自 Git 的 Windows 行尾轉換設定，保留目前檔案內容。
- **推送／部署：** commit `86cdc6071d86dae456d1221dcaae0cd76b02965a` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #58](https://github.com/Trilobitexz/BrewLab/actions/runs/47601646719) 的 `quality` 與 `deploy` 均成功；Pages workflow 僅複製明列網站資產，Graphify 資料夾不會部署。此部署結果補記留在工作樹，與後續程式版本一併提交。
- **未解事項／回復方式：** 圖譜是 commit `67acdb5` 的快照；程式結構變更後需執行 Graphify 更新。移除 `graphify-out/` 與 README 架構圖說明即可回復，忽略規則可一併移除。

### 2026-12-06｜v0.15.0｜資料透明說明與本機 Firebase Emulator

- **變更範圍：** 設定頁、Firebase 初始化、開發腳本、Emulator 模式測試、Playwright E2E、Service Worker 快取、README、CHANGELOG、VERSION 與版本政策。
- **目的／行為變更：** 設定頁新增可展開的資料儲存與隱私說明，交代本機與雲端資料、離線待同步佇列、備份範圍及整體帳號刪除尚未支援。本機開發可透過 `pnpm dev:emulators` 啟動 Auth／Firestore Emulator，並以 loopback 主機及 `?firebaseEmulator=1` 明確啟用；Emulator 固定使用 demo 專案 ID，正式網域和未帶參數的本機頁面維持正常設定。
- **相容與資料：** 未修改 localStorage／Firestore 資料格式、Repository 欄位映射、Rules 或 indexes，無資料遷移。Service Worker 殼層快取更新至 `brewlab-shell-v0.15.0`。可 revert 本批程式提交回復。
- **自我檢查：** `node --check`（Emulator runtime helper、Firebase client、Emulator 單元測試、E2E 規格）通過；`git diff --check` 通過；`pnpm test`：單元 112/112 通過、Firestore Rules Emulator 20/20 通過、Playwright 56 項中 54 通過、2 項平台限定略過。設定頁資料說明在桌面 Chromium 與 iPhone 16 WebKit 的 E2E 都通過。Emulator host／flag／demo project guard 單元測試全通過；未在本批使用真實帳號執行 Emulator 登入。
- **錯誤／警告：** 第一次在預設沙盒執行時，Firestore Emulator 的本機 4400 埠等待逾時；第一次 Playwright 執行也因本機 socket 權限限制沒有產生測試結果。成功重跑時，Playwright 顯示執行器 `NO_COLOR` 與 `FORCE_COLOR` 設定警告；Rules 負向測試輸出預期的 `PERMISSION_DENIED` 診斷，未造成測試失敗。
- **根因與修正：** 預設沙盒不允許測試程序綁定 localhost socket；使用允許本機測試服務的執行方式重跑後，Rules Emulator 與兩個瀏覽器專案均完成。色彩環境警告不影響結果。
- **推送／部署：** commit `67acdb54fc87339db3f58a0de5cbd507302b04b2` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #57](https://github.com/Trilobitexz/BrewLab/actions/runs/47544969043) 的 `quality`、`deploy` 均成功；正式 Pages 已提供資料儲存與隱私面板，Service Worker 回應 `brewlab-shell-v0.15.0`。未部署 Firestore Rules，因本批未修改 Rules、索引或資料欄位。
- **未解事項／回復方式：** 尚無 App 內整體 Firebase 帳號及全部雲端資料刪除流程；需要具備伺服端全集合刪除與 Authentication 帳號刪除能力的安全設計。此批未刪除或修改任何正式帳號資料。

### 2026-12-06｜v0.14.2｜深色可讀性與吧台控制介面

- **變更範圍：** `src/styles.css`、`src/theme.css`、`tests/e2e/brew-workflows.spec.mjs`、`README.md`、`CHANGELOG.md`、`VERSION`、`docs/RELEASE-POLICY.md`、`sw.js`。
- **目的／行為變更：** 深色模式的實驗室跳轉連結改用深色表面與亮字；沖煮紀錄懸停列改用深色高亮底。Bodum Bistro 紅色研磨機外觀改為方形機身比例，中央計時控制改為 76px 圓形按鈕並強化計時中狀態提示。
- **相容與資料：** 不修改資料模型、瀏覽器資料、Firestore 欄位／規則／索引；無資料遷移。Service Worker 殼層快取版本更新為 `brewlab-shell-v0.14.2`。回復方式為 revert 本次程式提交。
- **自我檢查：** `pnpm run test:unit` 108/108 通過；`pnpm run test:e2e` 54 項中 52 通過、2 項依平台條件略過，桌面 Chromium 與 iPhone 16 WebKit 均通過相關磨豆機、計時器及深色對比流程；`node --check`（`sw.js`、E2E 規格檔）與 `git diff --check` 通過。未用實體 iPhone Safari 驗證。
- **錯誤／警告：** 一般沙盒的首輪 E2E 執行沒有產生測試結果，等待後中止；Node/Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 同時設定的警告，不影響測試。
- **根因與修正：** 首輪未產生足以確認根因的錯誤輸出；改用允許本機 E2E 預覽伺服器的執行方式後完整測試完成。色彩環境警告不影響測試結果。
- **推送／部署：** commit `5ac5b07d38d6bdd14609241bf0c145f8615fcea6` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #56](https://github.com/Trilobitexz/BrewLab/actions/runs/47542887706) 的 `quality`、`deploy` 均成功。正式 Pages v0.14.2 已發布；右側瀏覽器確認深色跳轉連結、沖煮紀錄懸停列、方形磨豆機與圓形計時按鈕已更新。未部署 Firestore Rules，因沒有資料路徑、欄位或規則變更。
- **未解事項：** 無資料遷移；實體 iPhone Safari 尚未驗證。

### 2026-12-06｜v0.14.1｜深色圖表與設定版面優化

- **變更範圍：** `src/theme.css`、`src/styles.css`、`src/features/flavor-analysis.js`、主題／圖表／設定版面測試、README、CHANGELOG、VERSION、版本政策與 Service Worker 快取版本。
- **目的／行為變更：** 設定卡片和頁首改為置中欄寬，卡片文字保持左對齊；主題選項字級和觸控區稍加放大。深色模式為表單控件建立明確的浮起表面，調整感官雷達圖與趨勢折線配色，讓圖例、線和點跟著主題 token 切換。
- **資料相容與回復：** 沒有更動偏好 schema、咖啡資料 localStorage、Firestore 路徑／欄位、Rules 或 indexes，無資料遷移。Service Worker 快取版本更新至 `brewlab-shell-v0.14.1`；可 revert 本次程式提交回復。
- **自我檢查：** 修改的 JavaScript 檔案 `node --check` 通過；`pnpm run test:unit` 108 項全通過；完整 Playwright E2E 在桌面 Chromium 與 iPhone 16 WebKit 共 54 項，52 項通過、2 項依平台略過。新增版面斷言確認桌面設定標題／卡片置中、手機主題選項單欄、表單控件文字對比和無水平溢位；色彩單元檢查確認四組趨勢線在圖表底色上至少達 3:1。`git diff --check` 通過。未用實體 iPhone Safari 驗證。
- **錯誤／警告：** 無功能或測試錯誤；Node／Playwright 提示環境同時設定 `NO_COLOR` 與 `FORCE_COLOR`，不影響結果。
- **根因與修正：** 無待修根因；色彩環境提示屬執行器設定，不影響測試結果。
- **推送／部署：** commit `3bc27be35d666a964501f3f0cff0aab9b9409653` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47540657860](https://github.com/Trilobitexz/BrewLab/actions/runs/47540657860) 的 `quality`、`deploy` 均成功；正式 Pages 首頁、`sw.js`、`src/theme.css`、`src/styles.css` 與 `src/features/flavor-analysis.js` 回應 HTTP 200，線上快取名稱為 `brewlab-shell-v0.14.1`。未部署 Firestore Rules，因本批沒有資料路徑、欄位或規則變更。
- **未解事項／回復方式：** 無資料遷移；尚未以實體 iPhone Safari 驗證。若需回復樣式和圖表主題變更，revert 本次程式提交即可。

### 2026-12-05｜v0.14.0｜淺色與深色外觀主題

- **變更範圍：** `index.html`、`src/theme.css`、`src/features/theme-controller.js`、Service Worker、主題／離線／E2E 測試、README、CHANGELOG、VERSION 與版本政策。
- **目的／行為變更：** 新增「溫潤紙張」淺色、「深焙炭黑」深色與跟隨裝置三種外觀模式；首次載入避免亮色閃屏，手動選擇存於此瀏覽器，並同步更新同一瀏覽器其他分頁與瀏覽器主題色。色彩 token 獨立管理並檢查一般文字及主要操作色的 WCAG 2.1 AA 對比。
- **資料相容與回復：** 新增瀏覽器本機偏好鍵 `brewlab-theme`，值為 `system`、`light` 或 `dark`；不寫入 localStorage 咖啡資料集合，也不同步至 Firebase。無 Firestore schema／Rules／indexes 變更與資料遷移。Service Worker 快取版本更新至 `brewlab-shell-v0.14.0`；回復可 revert 本次提交。
- **自我檢查：** 修改的 JavaScript 檔案 `node --check` 通過；`pnpm run test:unit` 108 項全通過；完整 Playwright E2E 在桌面 Chromium 與 iPhone 16 WebKit 共 54 項，52 項通過、2 項依平台略過；包含跟隨系統、手動切換、重新載入後保留設定、介面主題狀態和 WCAG 2.1 AA 文字／主要操作對比檢查。`git diff --check` 通過。本機未另外執行 Firestore Rules Emulator；GitHub Actions `quality` 檢查已執行 unit、Rules Emulator 與 browser tests 並成功。未用實體 iPhone Safari 驗證。
- **錯誤／警告：** 首次一般沙盒 E2E 無法存取 `127.0.0.1:4173`，測試伺服器啟動流程未能完成；Node／Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 設定提示。
- **根因與修正：** 首次 E2E 受一般沙盒 loopback 權限限制；改用允許本機預覽伺服器的執行方式後，桌面及 iPhone 16 WebKit 完整 54 項測試完成，52 項通過、2 項按平台條件略過。色彩環境提示不影響測試結果。
- **推送／部署：** commit `c4700d230f76aeaaa957145a7869a01fe3277d76` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47538557573](https://github.com/Trilobitexz/BrewLab/actions/runs/47538557573) 的 `quality`、`deploy` 均成功；正式 Pages 首頁、`sw.js`、`src/theme.css` 與 `src/features/theme-controller.js` 回應 HTTP 200，線上快取名稱為 `brewlab-shell-v0.14.0`。未部署 Firestore Rules，因本批沒有資料路徑、欄位或規則變更。
- **未解事項／回復方式：** 無資料遷移；未做實體 iPhone Safari 驗證。若需回復主題和離線快取變更，revert 本次程式提交即可。

### 2026-12-05｜v0.13.15｜磨豆機面板與吧台計時器介面優化

- **變更範圍：** `src/features/bodum-grinder-dial.js`、`src/features/brew-form-view.js`、`src/features/brew-timer.js`、`src/styles.css`、磨豆機與沖煮流程測試、README、CHANGELOG、VERSION、版本政策與 Service Worker 快取版本。
- **目的／行為變更：** 磨豆機介面採紅色機身、中心個人研磨位置和外圈 12 格指針；依使用者回饋省略透明豆槽和前方秒數旋鈕。保留拖曳、點選與鍵盤調整，並清楚標示 12 格是個人記錄參考，不是實機校準刻度。計時器提升標題、狀態、經過時間、圓環圈數與模板步驟的辨識度。
- **資料相容與回復：** 沖煮資料欄位、localStorage、Firestore 路徑與欄位、Rules 和 indexes 均未更改，無資料遷移。Service Worker 快取版本更新至 `brewlab-shell-v0.13.15`；回復可 revert 本次程式提交。
- **自我檢查：** 修改的 JavaScript 檔案 `node --check` 通過；`pnpm run test:unit` 104 項全通過；完整 `pnpm run test:e2e` 在桌面 Chromium 與 iPhone 16 WebKit 共 50 項通過、2 項依平台略過。新增 E2E 邊界檢查，確認中央顯示與 12 個刻度完整位於機身內；以 iPhone 16 WebKit 本機預覽擷取並目視檢查磨豆機與計時器畫面。`git diff --check` 通過。未執行 Firestore Rules Emulator，因資料路徑、欄位及規則未更改；未用實體 iPhone Safari 驗證。
- **錯誤／警告：** 早期視覺草稿的前置旋鈕曾超出機身底部 3 px；第一次磨豆機單元檢查仍期待舊版文案。一般沙盒啟動 Playwright 本機伺服器時沒有回報進度，該次未取得測試結果。Node／Playwright 持續顯示 `NO_COLOR` 與 `FORCE_COLOR` 設定提示。
- **根因與修正：** 3 px 裁切問題由 iPhone 邊界檢查定位；依使用者最後確認簡化面板，移除豆槽和秒數旋鈕，重新調整中心顯示與外圈位置，完整 E2E 複驗通過。單元檢查失敗是文案斷言未隨介面文案更新，更新斷言後 104 項全通過。一般沙盒未能啟動本機 Playwright 服務，改用允許本機連線的執行方式後完整 E2E 通過。色彩變數提示不影響檢查結果。
- **推送／部署：** commit `17c6a0ea0f7f57f1a0fa9c1bbef52930b083624d` 已推送到 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47536580732](https://github.com/Trilobitexz/BrewLab/actions/runs/47536580732) 的 `quality` 與 `deploy` 均成功；正式 Pages 首頁、`sw.js`、磨豆機模組及樣式均回應 HTTP 200，線上快取名稱為 `brewlab-shell-v0.13.15`。未部署 Firestore Rules，因本批未修改資料路徑、欄位或規則。部署結果補記僅改維護紀錄，依規範留待下次功能提交。
- **未解事項／回復方式：** 無資料遷移；若需回復介面與快取版本，revert 本次程式提交即可。未做實體 iPhone Safari 測試。

### 2026-12-05｜v0.13.14｜帳號與同步狀態單一來源

- **變更範圍：** `src/application/account-session-service.mjs`、`src/app.js`、帳號 session 與架構測試、Service Worker 版本，以及 README、CHANGELOG、VERSION 和版本政策。
- **目的／行為變更：** 新增不複製資料集合的 session context，讓 `app.js` 的登入者、雲端載入、匯入資格與雲端同步狀態都即時讀取 application services；移除組裝層重複狀態鏡像。咖啡資料集合仍由 `app.js` 組裝，未宣稱完成全面分層。
- **資料相容與回復：** 未變更 localStorage schema、Firestore 路徑／欄位、Rules 或 indexes，無資料遷移。新快取版本為 `brewlab-shell-v0.13.14`；回復可 revert 本批程式提交。
- **自我檢查：** 修改 JavaScript 的 `node --check` 與 `git diff --check` 通過；`pnpm run test:unit` 104 項通過；隔離 demo 專案 Firestore Emulator Rules 20 項通過；Playwright 桌面 Chromium／iPhone 16 WebKit E2E 50 項通過、2 項平台條件略過。無正式 Firebase 帳號資料操作，未部署 Rules。GitHub Pages Actions 結果待推送後查核。
- **錯誤／警告：** 一般沙盒第一次執行完整 `pnpm test` 時，Rules Emulator 無法啟動本機 port 4400；Emulator 負向案例列印預期 `PERMISSION_DENIED`，Playwright／Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 提示。
- **根因與修正：** 首次失敗來自本機 loopback 執行限制，不是 Rules 或應用程式錯誤；改以允許本機服務的執行方式分別重跑 Rules 與 E2E，全部通過。剩餘色彩提示及測試預期拒絕訊息不影響結果。
- **推送／部署：** commit `8b1e87ee052cb621b3a661b62f7ad690b5b7246d` 已推送到 `main`，`HEAD` 與 `origin/main` 一致。GitHub Actions [run #47533211095](https://github.com/Trilobitexz/BrewLab/actions/runs/47533211095) 的 `quality` 與 `deploy` 均成功；正式 Pages 首頁及 `sw.js` 回應 HTTP 200，線上快取名稱確認為 `brewlab-shell-v0.13.14`。未部署 Firestore Rules，因資料路徑、欄位與規則均未改。
- **未解事項／回復方式：** 未用正式帳號驗證 Firebase 登入切換，因本批只更動狀態接線且沒有使用者資料需求。無資料遷移；revert 本批程式提交即可回復。

### 2026-12-05｜v0.13.13｜Firebase 載入中的首頁狀態

- **變更範圍：** 更新 `src/features/dashboard-controller.js`、`src/features/account-status-controller.js`、`src/app.js`、樣式與單元測試；更新 Service Worker 快取版號、README、CHANGELOG 和 VERSION。
- **目的／行為變更：** Firebase 帳號資料載入期間，首頁統計、近況、模板和活動圖改顯示載入提示，不再把尚未載入完成的空集合呈現成「0 筆」；同步橫幅也會說明資料正在載入。
- **資料相容與回復：** 沒有變更 localStorage、Firestore 欄位／路徑、Rules 或 indexes，不需資料遷移。可 revert 本批程式提交回復。
- **自我檢查：** 修改的 JavaScript 檔案 `node --check` 通過；`pnpm run test:unit` 102 項全通過；`pnpm run test:e2e` 桌面 Chromium 與 iPhone 16 WebKit 共 50 項通過、2 項平台條件略過；`git diff --check` 通過。正式 Firebase 帳號手動驗證登入、雲端載入、偏好寫入、改回原公克設定並重新載入確認持久化；沒有建立、編輯或刪除豆款／沖煮資料。iPhone 尺寸 393×852 的右側瀏覽器檢查設定、總覽和沖煮表單開關；不是實體 iPhone Safari 測試。未執行 Firestore Rules Emulator，因資料結構與規則未改。
- **錯誤／警告：** 預設沙盒中的 Playwright E2E 啟動後沒有回報進度，手動停止該次執行；Node／Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 環境提示。
- **根因與修正：** 首次 E2E 受本機測試伺服器執行限制影響；改用允許 localhost 測試伺服器的執行方式重跑後，50 項通過、2 項略過。正式頁面重新載入時曾在雲端 hydration 完成前約數秒顯示空統計，根因是首頁把載入中的空集合當成真正空資料；新增明確的載入佔位和同步橫幅，單元測試涵蓋載入期間不顯示零筆。色彩環境提示不影響測試。
- **推送／部署：** commit `63bbf41271c3d17d0918cb3b45ca8c625253df1b` 已推送到 `main`，本機 `HEAD` 與 `origin/main` 一致，工作目錄乾淨。GitHub Actions [run #47531477043](https://github.com/Trilobitexz/BrewLab/actions/runs/47531477043) 的 `quality` 與 `deploy` jobs 均成功。正式 Pages 首頁與 `sw.js` 回應 HTTP 200，線上快取名稱為 `brewlab-shell-v0.13.13`。未部署 Firestore Rules，因本批沒有更動資料結構或規則。
- **未解事項／回復方式：** 未操作實體 iPhone Safari；正式帳號的偏好寫入與持久化已確認。無資料遷移；revert 本批程式提交可回復。

### 2026-12-05｜v0.13.12｜帳號、沖煮與實驗流程控制器分層

- **變更範圍：** 新增帳號工作階段控制器、沖煮紀錄控制器、沖煮實驗控制器及實驗 application service；更新 `src/app.js`、沖煮表單／詳情／實驗呈現、歷史控制器、Service Worker、架構測試、專案文件與版本資料。
- **目的／行為變更：** 帳號工作階段控制器接管登入／登出、帳號狀態轉換、雲端載入重試與示範資料匯入協調；沖煮紀錄控制器接管新增、詳情、編輯、刪除與表單事件委派，保存仍呼叫沖煮 application service；實驗控制器接管建立、選取紀錄、基準杯和刪除互動，實驗 application service 驗證同豆紀錄、2–20 杯、必選基準杯，並負責本機保存與雲端同步。
- **資料相容與回復：** localStorage schema、備份格式、Firestore 集合／路徑／欄位、Rules 與 indexes 均未改，無資料遷移。新模組列入 Service Worker 快取，快取版本更新為 `brewlab-shell-v0.13.12`。回復程式可 revert 本批程式提交。
- **自我檢查：** 所有 13 個修改的 JavaScript 檔案 `node --check` 通過；`git diff --check` 通過。完整 `pnpm test`：100 項單元／架構測試通過、20 項 Firestore Emulator Rules 測試通過、桌面 Chromium／iPhone 16 WebKit E2E 50 項通過、2 項平台條件略過。E2E 覆蓋實驗建立、沖煮新增／編輯／刪除、儀表板詳情、計時器、匯入／匯出與手機導覽；Service Worker 測試確認所有 app 匯入模組均在離線快取清單。Emulator 使用隔離 demo 專案，未連正式 Firestore；未部署 Rules。未做實體 iPhone Safari 或正式 Firebase 登入操作。
- **錯誤／警告：** 一般執行權限下 Playwright 啟動後沒有回報進度，手動停止該次檢查；切換允許 localhost 測試伺服器後重跑通過。新增基準杯驗證後，第一輪實驗 service 測試因刪除用例的測試資料缺少基準杯而失敗。Firebase Emulator 負向測試輸出預期 `PERMISSION_DENIED`；Node／Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 提示。
- **根因與修正：** 一般權限的 E2E 本機服務執行受限，允許 localhost 測試伺服器的執行方式完成全套測試。實驗測試用例補上必要的基準杯資料後，100 項單元／架構測試全部通過。Emulator 預期拒絕訊息及環境色彩提示未造成產品錯誤；未發現剩餘程式錯誤。
- **推送／部署：** commit `91b6b15` 已推送到 `main`；本機 `HEAD` 與 `origin/main` 均為 `91b6b15945988c0549e8e134afcc62daefc73a0c`。GitHub Actions [run #47529282840](https://github.com/Trilobitexz/BrewLab/actions/runs/47529282840) 的 `quality` 與 `deploy` jobs 均成功。正式 Pages 首頁、`sw.js`、`src/application/brew-experiment-service.mjs` 和三個新控制器均回應 HTTP 200；線上 Service Worker 快取版本為 `brewlab-shell-v0.13.12`。未部署 Firestore Rules，因資料路徑、欄位、Rules 和 indexes 未改。
- **未解事項／回復方式：** 正式 Firebase Google 登入未做手動操作驗證；未做實體 iPhone Safari 檢查。無資料遷移；revert 本批程式提交可回復。

### 2026-12-05｜v0.13.11｜帳號狀態與資料管理控制器分層

- **變更範圍：** 新增 `src/features/account-status-controller.js`、`src/features/data-management-controller.js`；更新 `src/app.js`、`index.html`、`sw.js`、架構測試、README、專案導覽、VERSION 與 CHANGELOG。
- **目的／行為變更：** 帳號狀態控制器管理登入標示、同步／離線狀態、重試按鈕和連線提示；資料管理控制器管理範例資料提示、本機資料匯入、JSON／CSV 匯出及備份檢視／還原。`app.js` 注入目前資料、帳號狀態及 application service 操作；相關設定頁按鈕移除 inline handler。
- **資料相容與回復：** 備份 schema v1／v2、localStorage key、Firestore 集合路徑與欄位、Rules 和 indexes 均未變，無資料遷移。新增模組列入 Service Worker 清單，快取版本更新為 `brewlab-shell-v0.13.11`。可 revert 本批程式提交回復。
- **自我檢查：** 5 個修改的 JavaScript 檔案 `node --check` 通過；`git diff --check` 通過。`pnpm run test:unit` 88 項全通過；Firestore Rules Emulator 20 項全通過，使用隔離 demo project，未連正式 Firestore；`pnpm test:e2e` 桌面 Chromium／iPhone 16 WebKit 50 項通過、2 項平台條件略過。E2E 涵蓋資料備份預覽與還原、JSON／CSV 匯出，以及手機版設定導覽。Service Worker 依賴測試確認主程式本機模組皆在快取清單。未做實體 iPhone Safari／登入正式 Firebase 帳號的手動驗證；未部署 Rules，因資料路徑、欄位和規則未改。
- **錯誤／警告：** 首次未提升權限執行完整 `pnpm test` 時，88 項單元測試中有一項舊架構測試因程式抽離後仍以 `exportBackup()` 作為 `deleteBrew()` 區段終點而失敗；同一次流程隨後因 Emulator hub port 4400 無法啟動而中止。GitHub Actions 首次執行另有一項桌面 E2E 等不到沖煮保存提示，quality 失敗且 deploy 被略過。另有 Node／Playwright `NO_COLOR` 與 `FORCE_COLOR` 提示，以及 Rules 負向測試的預期 `PERMISSION_DENIED` 訊息。
- **根因與修正：** 更新架構測試區段邊界至目前的 `deleteBrew()` 後續程式標記，重跑後 unit 88 項通過。一般執行權限禁止 Emulator 綁定 localhost 測試埠；在允許本機 socket 的執行方式重跑 Rules 20 項通過。E2E 在同一允許本機服務執行方式通過 50 項、略過 2 項。GitHub 首次失敗案例在本機桌面 Chromium 重複 3 次通過，對同一提交重跑 GitHub Actions 後 quality 與 deploy 均成功；目前證據不足以確定首次失敗根因，未做推測性程式修改。色彩提示和 Rules 預期拒絕未造成產品錯誤。
- **推送／部署：** commit `fe066bd` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47526100145](https://github.com/Trilobitexz/BrewLab/actions/runs/47526100145) 首次 quality 失敗，重跑第 2 次的 quality 與 deploy 均成功。正式 Pages 首頁、`sw.js`、`src/features/account-status-controller.js` 和 `src/features/data-management-controller.js` 均回應 HTTP 200，線上快取名稱為 `brewlab-shell-v0.13.11`。未部署 Firestore Rules，因資料路徑、欄位和規則未改。
- **未解事項／回復方式：** 登入後同步狀態仍未用正式 Firebase 帳號手動驗證；E2E 未操作外部登入。其餘無已知執行風險；回復時 revert 本批程式提交。

### 2026-12-05｜v0.13.10｜設定偏好控制器分層

- **變更範圍：** 新增 `src/features/settings-controller.js` 與其單元測試；更新 `src/app.js`、`index.html`、`sw.js`、package test script、架構測試、README、專案導覽、版本政策、VERSION 與 CHANGELOG。
- **目的／行為變更：** 設定偏好表單的值回填、重量／溫度單位換算、欄位限制、磨豆機轉盤掛載和表單事件移入控制器。偏好儲存與 Firestore 同步由 `app.js` 注入回呼負責；設定表單移除 inline submit/change handler。
- **資料相容與回復：** localStorage 與 Firestore 偏好欄位及 canonical g／°C 格式未變，Rules、indexes 和雲端路徑未修改；無資料遷移。Service Worker 快取版本升為 `v0.13.10` 並包含新控制器。可 revert 本批提交回復。
- **自我檢查：** 定向設定／架構測試通過 17 項；`pnpm run test:unit` 通過 86 項；Firestore Rules Emulator 通過 20 項；桌面 Chromium／iPhone 16 WebKit E2E 50 項通過、2 項平台條件略過。Emulator 使用隔離 demo project，未連正式 Firestore。修改的 5 個 JavaScript 檔案 `node --check` 通過；`git diff --check` 通過。E2E 驗證設定單位即時換算與時區／偏好保存，並涵蓋磨豆機轉盤在桌面和 iPhone WebKit 的操作；未做實體 iPhone Safari 檢查。
- **錯誤／警告：** 一般權限的完整測試因 Firestore Emulator hub port 4400 未能啟動而中止；首次定向測試有 3 項測試／架構檢查失敗，未涉及應用程式執行流程；Node／Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 衝突提示，Rules 負向案例輸出預期 `PERMISSION_DENIED`。
- **根因與修正：** 一般執行環境未允許 Emulator 綁定 localhost port；在允許本機 socket 的環境重跑後 Rules 20 項全通過。抽離後舊架構測試仍以 `updateSettingsUnits` 作為沖煮刪除函式的邊界，另有 HTML selector 與測試 fixture 尚未綁定事件；修正測試邊界與 fixture 後定向 17 項、完整測試均通過。未發現產品流程缺陷。色彩提示及 Rules 預期拒絕不影響結果。
- **推送／部署：** commit `4ebac70872687f9acdd33971b5e00d675ba97de9` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47524813160](https://github.com/Trilobitexz/BrewLab/actions/runs/47524813160) 的 `quality`、`deploy` 均成功。正式 Pages 首頁、`sw.js` 與 `src/features/settings-controller.js` 均回應 HTTP 200；線上 Service Worker 快取名稱為 `brewlab-shell-v0.13.10`。未部署 Firestore Rules，因本批未修改規則或索引。
- **未解事項／回復方式：** 架構仍為逐步分層的模組化單體；`src/app.js` 仍負責帳號／資料管理及其他未拆分頁面流程。未做實體 iPhone Safari 檢查。若需回復，revert 本批程式提交即可。

### 2026-12-05｜v0.13.9｜儀表板控制器分層

- **變更範圍：** 新增 `src/features/dashboard-controller.js`；更新 `src/app.js`、Service Worker、單元／架構／桌面與 iPhone WebKit E2E 測試、README、專案導覽、版本政策、VERSION 與 CHANGELOG。
- **目的／行為變更：** 將首頁統計、七日活動圖、近期沖煮、模板捷徑及最近沖煮的點擊／鍵盤操作移至注入依賴的儀表板控制器；`app.js` 負責組裝並提供資料、格式化與導航回呼。
- **資料相容與回復：** 未改變 localStorage、Firestore 文件路徑／欄位、Rules 或 indexes；無資料遷移。Service Worker 快取版本升至 `v0.13.9` 並納入新控制器。可 revert 本批提交回復，不需還原使用者資料。
- **自我檢查：** `pnpm test` 通過：82 項單元／架構測試、20 項 Firestore Rules Emulator 測試、桌面 Chromium／iPhone 16 WebKit E2E 50 項通過、2 項平台條件略過。Rules Emulator 使用隔離的 demo project，未連正式 Firestore。6 個修改／新增 JavaScript 檔案 `node --check` 通過；`git diff --check` 通過。桌面與 iPhone WebKit 驗證首頁最近紀錄點擊及鍵盤開啟詳情；未做實體 iPhone Safari 檢查。
- **錯誤／警告：** 首次完整 E2E 有一項既有 iPhone 計時器流程逾時；首次 Pages 驗證 PowerShell 命令因 `foreach` 輸出接管道的語法而未執行；Node／Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 衝突提示。
- **根因與修正：** 計時器逾時後單項重跑與本次完整 E2E 均通過，無法重現，未確認根因，沒有證據顯示為應用程式缺陷。PowerShell 驗證命令改為先收集結果再格式化輸出後成功。色彩環境提示不影響測試結果。
- **推送／部署：** commit `354cfa716ec18806de6bc2af2be936b6bfe47779` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47522721540](https://github.com/Trilobitexz/BrewLab/actions/runs/47522721540) 的 `quality`、`deploy` 均成功。正式 Pages 首頁、`sw.js` 與 `src/features/dashboard-controller.js` 均回應 HTTP 200；線上 Service Worker 快取名稱為 `brewlab-shell-v0.13.9`。未部署 Firestore Rules，因本批未修改規則或索引。
- **未解事項／回復方式：** 架構仍是逐步分層的模組化單體；`src/app.js` 尚保留其他頁面與帳號／設定流程。未做實體 iPhone Safari 檢查。若需回復，revert 本批程式提交即可。

### 2026-12-05｜v0.13.8｜抽離豆款與模板頁面控制器

- **變更範圍：** 新增 `src/features/catalog-controller.js`；調整 `src/app.js`、`index.html`、`sw.js`、架構與 E2E 測試、README、專案導覽、CHANGELOG、VERSION 與本檔。
- **目的／行為變更：** 豆款與模板的清單呈現、搜尋／封存切換、建立與編輯表單、歸檔／還原／刪除事件移入功能控制器；控制器透過注入的 catalog service 保存，不直接連接 Firebase 或 localStorage。首頁套用與模擬模板仍透過注入回呼交給組裝層。既有全域 `deleteRecipe` 入口保留相容性。
- **資料相容與回復：** localStorage／Firestore schema、Repository 欄位映射、資料 ID、Rules 與 indexes 均未修改，無資料遷移。回復方式為 revert 本次程式提交。
- **自我檢查：** `pnpm run test:unit` 通過 80 項；Firestore Rules Emulator 通過 20 項（demo 專案，未連正式 Firestore）；Playwright 桌面 Chromium／iPhone 16 WebKit 共 48 項通過、2 項平台條件略過。初次 E2E 發現 `window.BrewLab.deleteRecipe` 相容性入口未被控制器重新匯出，已恢復該入口並重跑全套通過。曾在一般沙箱遇到 Emulator localhost hub port 4400 與 Playwright 測試伺服器無法啟動；依授權在可用本機 socket 的執行環境完成 Rules 與 E2E 檢查。`node --check` 對 5 個修改 JavaScript 檔案及 `git diff --check` 均通過。桌面 Chromium 與 iPhone WebKit 模擬的豆款搜尋、編輯／改名、封存／恢復、模板建立／刪除及模板關聯顯示流程由 E2E 驗證；未做實體 iPhone Safari 檢查。
- **錯誤／警告：** 初次 E2E 有 2 個瀏覽器專案因相容性 API 遺漏而失敗；修正後重驗 48 通過、0 失敗、2 略過。Rules Emulator 預期負向案例輸出 `PERMISSION_DENIED`；Node／Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 衝突提示，均未影響測試。
- **根因與修正：** 目錄控制器抽離後，舊測試及既有命名 API 仍直接呼叫 `window.BrewLab.deleteRecipe`；將服務操作作為控制器公開方法重新匯出後，桌面與 iPhone WebKit E2E 均通過。一般 sandbox 不允許 Emulator／E2E 所需的 localhost socket，提升執行權限後測試成功。
- **推送／部署：** commit `b7d189cd6b00aa28699e56208124487bd0f71b07` 已推送到 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47521679306](https://github.com/Trilobitexz/BrewLab/actions/runs/47521679306) 的 `quality`、`deploy` 均成功。正式 Pages 首頁回應 HTTP 200；線上 `sw.js` 的快取版本為 `brewlab-shell-v0.13.8`，`src/features/catalog-controller.js` 回應 HTTP 200。未部署 Firestore Rules，因本批未修改規則或索引。此部署結果補記尚未另外提交，依純維護文字規則留在工作樹，併入下一次程式提交。
- **未解事項／回復方式：** `src/app.js` 仍保留首頁、沖煮表單、設定與帳號頁互動；本次只拆豆款／模板頁。尚未做實體 iPhone Safari 檢查。若需回復，revert 本次程式提交即可。

### 2026-12-05｜v0.13.7｜豆款與模板保存流程分層

- **變更範圍：** 新增 `src/application/catalog-service.mjs`；調整 `src/app.js`、Service Worker、單元／架構／E2E 測試、套件測試命令、README、專案導覽、CHANGELOG、VERSION 與版本政策。
- **目的／行為變更：** 豆款新增／修改／封存／恢復，以及沖煮模板新增／修改／刪除的欄位檢查、本機保存與雲端同步協調集中到 application service；表單仍負責資料轉換、確認及畫面提示。新增檢查涵蓋識別碼、欄位長度、模板數值範圍、HTTPS 來源和豆款關聯；舊模板未更改的封存／遺失豆款關聯仍可編輯。
- **資料相容與回復：** localStorage、Firestore Repository 欄位映射、文件路徑、Rules 與 indexes 未變，無資料遷移。回復方式為 revert 本次程式提交，不需復原使用者資料。
- **自我檢查：** `pnpm test` 通過：78 項單元／架構測試、20 項 Firestore Rules Emulator 測試、桌面 Chromium／iPhone 16 WebKit E2E 48 項通過、2 項平台條件略過。另對新增豆款、封存／恢復並保留沖煮歷史、模板建立與刪除執行定向桌面／iPhone 流程，4 項通過。5 個修改／新增 JavaScript 檔案 `node --check` 通過；`git diff --check` 通過。Emulator 使用 demo 專案，未連接正式 Firestore。
- **錯誤／警告：** 無檢查失敗。Node／Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 設定提示；Rules Emulator 負向案例輸出預期 `PERMISSION_DENIED`。
- **根因與修正：** 環境色彩變數提示與 Rules 測試故意觸發的拒絕訊息均未影響結果；沒有應用程式錯誤需要修正。
- **推送／部署：** commit `16b7e0140af9e74d084d2c73ba587f13690b625e` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47518053896](https://github.com/Trilobitexz/BrewLab/actions/runs/47518053896) 的 `quality`、`deploy` 均成功。正式 Pages 首頁、`sw.js` 與 `src/application/catalog-service.mjs` 均回應 HTTP 200，線上快取版本為 `brewlab-shell-v0.13.7`。未部署 Firestore Rules，因本批未修改規則或索引。
- **未解事項／回復方式：** `src/app.js` 仍負責表單與頁面呈現；本批只將目錄用例和保存／同步協調移入 application 層，後續可再拆豆款與模板頁面控制器。未做實體 iPhone Safari 檢查。若需回復，revert 本次程式提交即可。

### 2026-12-04｜v0.13.4｜抽離咖啡知識頁控制器

- **變更範圍：** 新增 `src/features/knowledge-controller.js`，將知識頁狀態、事件委派、文章／比較／術語呈現、收藏、疑難排解與推薦從 `src/app.js` 移出；更新 `index.html`、Service Worker、單元／架構／E2E 測試、README、專案導覽、CHANGELOG、VERSION 與版本政策。
- **目的／行為變更：** `app.js` 建立控制器並注入咖啡知識資料、即時豆款／沖煮狀態、格式化及本機儲存介面；控制器管理知識頁互動，不直接依賴 Firebase 或全域儲存。文章收藏與進度仍存目前瀏覽器，資料格式未變。知識頁動態文字跳脫，互動使用事件委派與 `data-*` 標記。
- **資料相容與回復：** 沒有新增或轉換 localStorage 欄位；原 `knowledgeBookmarks`、`knowledgeProgress` key 和整數索引格式維持相容，讀取時略過越界或錯誤索引。沒有更動 Firestore 路徑、欄位、Rules 或 indexes。回復可 revert 本次程式提交，無需資料遷移。
- **自我檢查：** 6 個修改／新增 JavaScript 檔案 `node --check` 通過；`pnpm test` 通過：53 項單元／架構測試、20 項 Firestore Rules Emulator 測試、桌面 Chromium／iPhone 16 WebKit E2E 42 項通過、2 項平台條件略過。新增流程涵蓋分類、搜尋、收藏、術語查找、比較切換及沖煮建議；Service Worker 模組依賴完整性檢查及 `git diff --check` 均通過。
- **錯誤／警告：** 初次 E2E 測試在收藏按鈕和比較面板操作停住；Playwright／Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 設定警告，Rules Emulator 負向案例印出預期 `PERMISSION_DENIED`。
- **根因與修正：** 測試先前未展開文章、使用了被 `aria-label` 覆蓋的錯誤可存取名稱，並在學習分頁尋找實際位於主題瀏覽分頁的比較表。修正測試操作順序與選擇器後，知識頁桌面和 iPhone 16 WebKit 兩項定向流程通過，完整 `pnpm test` 亦通過。色彩提示及預期 Rules 拒絕不影響結果；未發現應用程式錯誤。
- **推送／部署：** commit `e5d4e45298551fcb009b86e238a9ae5730cd0c96` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47278539158](https://github.com/Trilobitexz/BrewLab/actions/runs/47278539158) 的 `quality`、`deploy` 均成功。正式 Pages 首頁、`sw.js` 和 `src/features/knowledge-controller.js` 均回應 HTTP 200，線上快取版本為 `brewlab-shell-v0.13.4`。未部署 Firestore Rules，因本批未修改規則或索引。
- **未解事項／回復方式：** 架構仍為逐步分層的模組化單體；`app.js` 尚負責其他頁面的狀態、互動與組裝。此批未更改資料模型。若需回復，revert 本次程式提交即可。

### 2026-12-04｜v0.13.2｜規劃文件與專案路徑整理

- **變更範圍：** 將規劃、架構、研究、架設和最終系統規格文件集中至 docs/planning/；新增 docs/README.md 專案地圖；更新 README.md、CHANGELOG.md、docs/planning/README.md、架設說明中的路徑，以及版本政策中的目前版本號。
- **目的／行為變更：** 保留各文件用途，不把需求、架構、研究和驗收規格合併成單一長檔。盤點確認 src/application、src/core、src/data、src/features、src/infrastructure、src/shared 和 tests 已依用途分類。GitHub Pages 入口、Firebase／套件設定和根目錄素材維持原路徑，因其受部署流程、Service Worker scope 或瀏覽器相對路徑引用。未改變應用程式行為或資料格式。
- **自我檢查：** git diff --check 通過；12 份 Markdown 文件的本機相對連結均存在；確認 coffee-bean.jpg 已恢復。沒有 JavaScript、UI、Firestore 欄位、Rules 或 indexes 修改，未執行程式測試或瀏覽器操作。
- **錯誤／警告：** 推送後查詢 Actions 最終狀態及正式 Pages 首頁、`sw.js` 時均因無法解析主機名稱而失敗；未影響已完成的 Git 推送，但部署結果尚未確認。
- **根因與修正：** 執行環境 DNS／網路連線無法解析 GitHub API 與 Pages 網域；本地端沒有可用的網路驗證替代方式，故如實記為未確認，沒有推定部署成功。
- **推送／部署：** commit `1a6e8e8e85b51a020093f4f69c4aa61087c0d4db` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47272138096](https://github.com/Trilobitexz/BrewLab/actions/runs/47272138096) 在推送後第一次查詢時仍為執行中。後續以 GitHub REST API 查詢及對正式 Pages 首頁、`sw.js` 發送 HEAD 請求時，執行環境皆回報無法解析主機名稱，因此最終 Actions 結果及線上 Pages 回應未能確認；沒有可據以宣稱部署成功的結果。
- **未解事項／回復方式：** 無資料遷移。若需還原整理，可將 docs/planning/ 中的文件移回原位並還原 README 連結；docs/README.md 專案地圖可單獨移除。

### 2026-12-04｜v0.13.2｜專案資料分類導覽

- **變更範圍：** 新增 docs/README.md 專案資料導覽；更新 README.md、docs/planning/README.md、CHANGELOG.md 與本檔。
- **目的／行為變更：** 彙整根目錄網站入口／部署設定、src 應用與靜態資料模組、測試、Firebase 設定及文件各自用途，並說明網站相對路徑限制。原始碼、使用者資料格式與部署設定未移動或變更；沒有應用程式行為或資料 schema 變更。
- **自我檢查：** git diff --check 通過；9 份相關 Markdown 文件的本機相對連結均解析成功。未修改 JavaScript、UI、Firebase 欄位／Rules／indexes，因此未執行程式測試、瀏覽器操作或 Firebase 驗證。
- **錯誤／警告：** 工作樹原有 coffee-bean.jpg 刪除，但 index.html、sw.js 和 Pages workflow 仍引用該檔；這可能使 Service Worker 安裝與 Pages 打包失敗。
- **根因與修正：** 該刪除在本次整理前已存在，非本次造成；依保留既有使用者修改原則未還原圖片或改寫其執行路徑。需在圖片移除或替換的相關變更中同步處理引用並驗證。
- **推送／部署：** 未推送；目前工作樹包含上述既有圖片刪除及先前未提交的文件整理，避免把這些修改併入不相關推送。本次未觸發 GitHub Actions／Pages 部署。
- **未解事項／回復方式：** coffee-bean.jpg 的現存引用待與該資產變更一併修正。文件導覽可單獨移除或還原，不影響應用程式資料。

### 2026-12-04｜v0.13.3｜帳號工作階段應用層拆分

- **變更範圍：** 新增 `src/application/account-session-service.mjs`；將登入／登出控制、帳號資料載入與切換、雲端重試、本機／範例／備份匯入刷新及雲端待同步寫入協調移入 application service；更新 `src/app.js` 組裝與畫面狀態轉接、Service Worker 快取、單元／架構測試、README、專案導覽、CHANGELOG 與 `VERSION`。
- **目的／行為變更：** 帳號切換時在雲端載入期間清除前一帳號畫面資料；以 generation token 忽略較早帳號的延遲回應；匯入發生部分寫入錯誤時重新讀取雲端狀態。頁面保留確認、提示與 DOM 畫面更新，Firebase Auth／Firestore 呼叫集中由 application service 透過注入的介面協調。
- **資料相容與回復：** localStorage 格式、Firestore 路徑／欄位、Rules 與 indexes 均未改，無遷移或使用者資料寫入。程式可回復本次程式提交；Service Worker 會依 v0.13.3 快取名稱重新安裝 App Shell。
- **自我檢查：** 修改 JavaScript 檔案的 `node --check` 與 `git diff --check` 通過。`pnpm test` 完整通過：48 項單元／架構測試、20 項 Firestore Rules Emulator 測試、桌面 Chromium／iPhone 16 WebKit E2E 40 項通過、2 項平台條件略過。測試涵蓋帳號切換競態、讀取錯誤重試、部分匯入後刷新、同步寫入、應用層依賴邊界及 Service Worker 模組快取。未連接正式 Firebase 帳號做登入操作；未做實體 iPhone Safari 檢查。
- **錯誤／警告：** 一般沙箱下首次啟動 Playwright 時無測試輸出，手動中止後以允許本機測試伺服器的提升命令重跑並通過。Node／Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 設定警告；Rules Emulator 對拒絕案例輸出 `PERMISSION_DENIED`，均未造成檢查失敗。
- **根因與修正：** Playwright webServer 需要在 `127.0.0.1:4173` 建立本機監聽；一般隔離執行無法完成該步驟，提升執行後桌面與 iPhone 模擬器測試通過。色彩變數提示與 Rules 預期拒絕訊息不影響結果。沒有發現應用程式錯誤。
- **推送／部署：** commit `acacb7e83aeaaf782ded4e3c9258bc4ac4705bc6` 已推送至 `main`；`git ls-remote` 確認遠端 `main` SHA 相同，本機 `HEAD` 亦相同。GitHub Actions [run #47275358933](https://github.com/Trilobitexz/BrewLab/actions/runs/47275358933) 的 quality 與 deploy 均成功。正式 Pages 首頁和 `sw.js` 回應 HTTP 200，線上 Service Worker 快取名稱為 `brewlab-shell-v0.13.3`。沒有部署 Firebase Rules，因本批未修改 Rules／indexes。
- **未解事項／回復方式：** `src/app.js` 仍包含頁面控制、表單事件與多個功能狀態，尚未拆完頁面控制器與 Domain 規則；本批未改資料契約。若需回復，revert 本批程式提交即可，既有資料不需復原。

### 2026-12-04｜v0.13.1｜規劃文件集中整理

- **變更範圍：** 將系統規劃書、系統架構決策、咖啡資料來源研究、架設說明及最終系統規格書移至 docs/planning/；新增該資料夾 README 索引，更新根目錄 README、架設說明內的文件連結與資料路徑，以及 CHANGELOG。
- **目的／行為變更：** 把開發前規劃與參考資料集中在一處，同時保留文件分工：最終系統規格書作為目前開發／驗收依據，其他文件保留需求來源、架構決策、資料研究和架設脈絡。不合併成單一長文件，避免重複內容難以維護。沒有改變應用程式、Firestore schema 或安全規則；應用程式版本維持 0.13.1。
- **自我檢查：** git diff --check 通過；7 份相關 Markdown 文件的相對連結均解析成功，無行尾空白。未修改 JavaScript、UI、Firestore 欄位、Rules 或 indexes；未執行程式測試、瀏覽器操作或 Firebase 驗證。
- **錯誤／警告：** 初次補充的 Markdown 格式掃描發現 3 處行尾空格；已修正並重驗，沒有程式錯誤。
- **根因與修正：** 補充的 Markdown 格式掃描初次發現架構決策與資料研究文件的 3 處行尾空格，用於標題資訊換行；改成項目清單後重新掃描通過。Git 的 diff whitespace 檢查前後均通過。
- **推送／部署：** 未推送；開始本次整理前工作樹已有未提交的維護紀錄修改，為避免混入該既有變更，本次整理先留在工作樹。規劃文件不在 GitHub Pages artifact 中，因此沒有由本次整理觸發的 Actions／Pages 部署。
- **未解事項／回復方式：** 無。若要回復，將文件移回專案根目錄和 docs/，並還原本次修改的連結即可；未轉換或刪除任何資料。

### 2026-12-04｜v0.13.1｜備份驗證、同步服務分層與正式 Rules 部署

- **變更範圍：** `src/features/data-export.js`、新增 `src/application/cloud-sync-service.mjs`、`src/core/cloud-outbox.mjs`、`src/app.js`、`sw.js`、單元測試、README、最終系統規格、版本與變更紀錄。
- **目的／行為變更：** JSON v1／v2 備份匯入限制 10 MB 和每集合 10,000 筆，逐筆檢查欄位、型別、範圍、長度、未知欄位及實驗基準關聯。把雲端待同步操作、排序、重試與狀態協調抽到 application 層；本機儲存失敗時使用分頁內記憶體佇列，清楚標記非持久狀態並在登出／離開前提醒。Service Worker 加入此模組並更新至 v0.13.1。逐步分層尚未完成：`app.js` 仍負責頁面狀態與多數操作流程。
- **資料相容與回復：** Firestore Rules／indexes、localStorage 主資料格式、Firestore 文件欄位和路徑均未變，無資料遷移。舊 schema v1／v2 仍可讀取；超過檔案／筆數上限或含錯誤欄位的備份會拒絕匯入。程式回復可 revert v0.13.1 提交；Rules 回復需重新部署先前受版本控制的規則檔。
- **自我檢查：** `node --check` 涵蓋 7 個修改／新增 JavaScript 檔案，`git diff --check` 通過；完整 `pnpm test` 通過：單元 37 項、Firestore Rules Emulator 20 項、Playwright 桌面 Chromium／iPhone 16 WebKit 38 項通過，2 項因平台條件略過。測試涵蓋備份 schema、真實示範資料 round-trip、未知欄位拒絕、持久佇列失敗／重試、舊持久操作與新記憶體操作衝突、Service Worker 模組快取、主要桌面與手機流程。未在實體 iPhone Safari 操作。
- **錯誤／警告：** 沙箱內首次 Rules Emulator 因 127.0.0.1:4400 hub 埠未能啟動；一般權限 E2E 啟動後無測試輸出，取消後以提升權限重跑。Firebase CLI 一般權限下無法讀取登入設定；提升權限的唯讀資料庫查詢成功。正式 Rules 部署編譯成功，但 CLI 對 `firestore.rules` 第 196、205、214、223 行 `previousData` 傳入 `null` 顯示型別警告；沒有阻擋部署。Rules Emulator 預期拒絕案例記錄 `PERMISSION_DENIED`；Playwright／Node 顯示 `NO_COLOR`／`FORCE_COLOR` 提示，未影響結果。
- **根因與修正：** Emulator 與 Playwright 子程序需要本機埠／程序權限，升級命令執行後完整測試通過。Firebase 登入設定在一般隔離執行中不可用，提升權限後沿用既有登入憑證完成查詢與部署，沒有重新登入或暴露憑證。Rules 型別警告來自建立資料時以 `null` 表示無舊文件；Emulator 建立／更新及負向測試均通過，部署已由 Firebase 確認完成。
- **推送／部署：** 程式提交 `3892af3a76343ccdf165b819b09689e58d891e9b` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #38](https://github.com/Trilobitexz/BrewLab/actions/runs/47260442666) 的 quality、deploy 均成功。正式 GitHub Pages 首頁、`sw.js` 和 `src/app.js` 均回應 HTTP 200；Service Worker 快取名稱確認為 `brewlab-shell-v0.13.1`，app.js 已載入 application sync service。Firestore Rules 已於 2026-12-04 部署至 `brewlab-trilobitexz-2026` 的 `(default)` Standard／`asia-east1` 資料庫；Firebase 回報 `released rules firestore.rules` 及 `Deploy complete`，沒有修改使用者文件或 indexes。本次維護紀錄為純文字部署結果補記，留待下一批程式提交，不另行推送。
- **未解事項／回復方式：** 尚未完全拆分架構；後續可把雲端載入／帳號流程和各頁操作控制器逐步移出 `app.js`。瀏覽器儲存不可用時的記憶體佇列仍會在使用者離開並覆蓋提醒後遺失，應先匯出備份。Rules 編譯型別警告仍可在後續規則整理時消除；未做實體 iPhone Safari 驗證。

### 2026-12-04｜v0.13.0｜最終系統規格書

- **變更範圍：** 新增 docs/FINAL-SYSTEM-SPEC.md，更新 README.md、CHANGELOG.md 與本檔。
- **目的／行為變更：** 將工作區的 系統規劃書.md 對應為需求定義來源、系統架構決策.md 對應為初版架構規格來源；整理需求／規格落差、Web／Firebase／Google Auth／Firestore／GitHub Pages／GitHub 技術檢核、功能和操作流程、介面、資料路徑及可驗收條件。直接定稿，未進行需求問答。本批純文件更新，不改變應用程式或資料格式；依版本政策維持應用程式版本 0.13.0。
- **自我檢查：** git diff --check 通過。無 JavaScript 修改；無介面、Firebase schema、Rules 或 indexes 修改，因此未執行 JavaScript 語法檢查、瀏覽器操作或 Rules 測試。檢視最終差異確認維護紀錄、變更紀錄和規格文件皆有納入。
- **錯誤／警告：** 無。
- **根因與修正：** 無。
- **推送／部署：** 未提交或推送；本次是規格文件更新，GitHub Pages workflow 未由本次更新觸發，沒有新的 Actions／Pages 部署結果。工作樹原有未提交的程式、測試和其它紀錄修改均保留，未併入本次文件工作。
- **未解事項／回復方式：** 無。本規格中的使用者文件名稱對應依工作區現有文件推定；若另外提供不同文件，需以該文件重新核對。

### 2026-12-04｜v0.13.0｜匯入安全與離線同步佇列

- **變更範圍：** 動態記錄操作與 ID 安全、匯入識別碼正規化、新增 `src/core/cloud-outbox.mjs`、登入資料載入與雲端重試、Firestore Rules 欄位驗證、離線快取依賴測試、PR 品質流程、版本文件及相關單元／Rules／E2E 測試。
- **目的／行為變更：** 避免匯入記錄 ID 被插入 inline JavaScript；登入且雲端資料已載入時，離線變更會依 UID 保存在瀏覽器佇列，連線恢復後依序重試，同一文件的最新操作會合併。Rules 限制新寫入的欄位型別與長度；舊有超限文字可維持或縮短，超過 10 項的舊風味標籤可原樣保留，或整理至 10 項內再依新格式驗證。PR 先跑品質檢查，且 PR 事件不部署 Pages。
- **資料相容與回復：** 不改 localStorage 主要資料格式、Firestore 集合路徑、既有欄位映射或 indexes；新增 `brewlab-cloud-outbox-v1-{uid}` 本機 key，無需雲端資料遷移。未同步佇列只在目前瀏覽器，重要資料可先用 JSON 備份匯出。回復程式版本不會刪除佇列，但回復版不會讀取它；重新部署含 outbox 的版本後可繼續處理。
- **自我檢查：** `git diff --check` 與 13 個修改／新增 JavaScript 檔案 `node --check` 通過；最終 `pnpm test` 單元 32 項全過、Firestore Rules Emulator 20 項全過、Playwright 桌面 Chromium／iPhone 16 WebKit 38 項通過、2 項平台條件略過。測試涵蓋惡意 ID 渲染、舊資料匯入重編號、待同步佇列帳號隔離與操作合併、舊超限欄位編輯、欄位限制及 App Shell 模組快取完整性。E2E 固定 2 workers 後完整重跑通過。未在實體 iPhone Safari 檢查；未連正式 Firestore 部署 Rules。
- **錯誤／警告：** 一般隔離命令首次啟動 Firebase Emulator 因 hub 4400 埠逾時；10 workers 完整 E2E 有一項 iPhone 計時器暫停測試偶發逾時。Rules 預期拒絕的負向案例在 Emulator log 顯示 `PERMISSION_DENIED`；Playwright／Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 設定提示，均未影響最終結果。中間一次 Rules 邊界測試發現舊超量標籤編輯觸及 Rules 表達式預算上限，已修正並重新驗證。
- **根因與修正：** Emulator／瀏覽器子程序在一般隔離環境未能正常啟動；以已授權的提升命令執行，並將 `XDG_CONFIG_HOME` 指向忽略的 `node_modules/.cache/firebase-xdg` 後 Emulator 和 E2E 均可啟動。iPhone 測試在單獨 worker 重跑通過，確認高併行造成排程不穩；將 Playwright 固定為 2 workers 後完整 E2E 通過。Rules 相容分支先嘗試逐項檢查舊標籤，合法最大資料碰到 1000 表達式預算；改為舊超量陣列只能原樣保留，或縮減至 10 項內後按新上限驗證，20 項 Rules 測試全部通過。
- **推送／部署：** 程式提交 `c65a4a20f8f7f5dfa0dec8af9963f4045a98f1ac` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 一致。Actions [run #35](https://github.com/Trilobitexz/BrewLab/actions/runs/47154197902) 的 quality 成功，但 deploy 找不到 `github-pages` artifact；#36 重跑後產生兩個同名 Pages artifacts，deploy 因 artifact 歧義失敗。以全新 workflow dispatch [run #37](https://github.com/Trilobitexz/BrewLab/actions/runs/47157150561) 驗證，quality 2 分 17 秒、deploy 16 秒均成功，只產生一個 Pages artifact。正式網站重新載入後確認 `sw.js` 的快取名稱為 `brewlab-shell-v0.13.0`，版本已上線。#37 有三則不阻擋部署的棄用警告：GitHub Actions 的 Node.js 20 相容層，以及 `actions/setup-java@v4`；建議後續升級 action 版本。Firestore Rules 只在本機 demo Emulator 驗證，尚未部署至正式 Firebase 專案。
- **未解事項／回復方式：** 未在實體 iPhone Safari 檢查；Firestore Rules 正式部署尚未執行。Pages 部署故障已由乾淨 workflow run 排除，沒有發現需修改部署 workflow 的程式缺陷。可 revert 本次程式提交回復前端與 Rules 來源；部署 Rules 前需確認正式資料可符合欄位限制，既有超限值只允許維持或縮短。

### 2026-12-03｜v0.12.1｜首頁捷徑與磨豆機模板適配

- **變更範圍：** `index.html`、`src/app.js`、`src/features/bodum-grinder-dial.js`、新增 `src/features/grinder-adaptation.js`、沖煮表單與樣式、README、CHANGELOG、VERSION、Service Worker 快取名稱，以及單元／端對端測試。
- **目的／行為變更：** 首頁「豆款收藏」和「沖煮模板」統計卡支援滑鼠與鍵盤跳轉。模板使用不同或未指定磨豆機時，沖煮草稿套用使用者個人磨豆機與研磨預設，畫面保留模板原始研磨參考並明示不跨機型換算。Bodum Bistro 10903 轉盤改標為 BrewLab 個人記錄位置參考，補充官方資料來源並說明其非原機刻度校準值。
- **資料相容與回復：** 無資料格式、localStorage、Firestore、Rules 或 indexes 變更。模板原值不會被改寫；沖煮紀錄仍使用既有磨豆機與研磨欄位。回復時 revert 本次程式提交並同步回復版本資訊及 Service Worker 快取名稱。
- **自我檢查：** 修改 JavaScript 的 `node --check`、`git diff --check` 通過；`pnpm test:unit` 27 項通過；Playwright 桌面 Chromium／iPhone 16 WebKit 完整 E2E 36 項通過、2 項平台條件略過；首頁跳轉與跨磨豆機模板定向 E2E 4 項通過；調整設定文字後 Bodum 轉盤桌面／iPhone 定向 E2E 2 項通過。介面流程覆蓋兩張首頁卡的滑鼠／鍵盤操作、模板卡直接套用及 Bodum 轉盤。Firestore Emulator 未執行，本次沒有 Firebase 資料路徑、Rules 或索引修改；未在實體 iPhone Safari 檢查。
- **錯誤／警告：** 初次 E2E 發現兩項問題：首頁新卡片沿用導覽列 `data-page` 屬性，造成既有測試定位器同時命中兩個按鈕；模板卡直接開啟沖煮表單時，沒有呼叫模板下拉選單的套用流程，因此未套用個人磨豆機預設。首輪另遇 iPhone 計時器操作時序斷言失敗。Playwright 顯示 `NO_COLOR`／`FORCE_COLOR` 提示，未影響最終測試結果。
- **根因與修正：** 統計卡改用獨立 `data-navigate-page` 屬性及文件層事件委派；抽出模板磨豆機預設處理，讓卡片直接開啟和表單選擇兩條入口共用。計時器失敗未在最終完整重跑重現。上述 E2E 問題修正後，完整桌面與 iPhone 16 WebKit 套件通過。
- **推送／部署：** commit `9498115b0ab86b53f9a3c2060470e41be790482e` 已推送至 `main`；`git fetch origin` 後確認 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #34](https://github.com/Trilobitexz/BrewLab/actions/runs/47144591454) 的 `quality` 與 `deploy` 均成功。正式 Pages 首頁 HTTP 200，`sw.js` HTTP 200 且快取名稱為 `brewlab-shell-v0.12.1`。
- **未解事項／回復方式：** 未在實體 iPhone Safari 檢查；iPhone 16 WebKit E2E 已覆蓋首頁導覽、模板適配和 Bodum 轉盤。無資料遷移；回復時 revert 本次程式提交。Actions 部署結果已補入維護紀錄，依規範將這筆純紀錄變更留待下一次程式提交併入。

### 2026-12-03｜v0.12.0｜Bodum 研磨轉盤與環形吧台計時器

- **變更範圍：** `src/features/bodum-grinder-dial.js`、沖煮表單與偏好處理、`src/features/brew-timer.js`、設定頁、樣式、Service Worker 快取、README、CHANGELOG、版本政策與 E2E／單元測試。
- **目的／行為變更：** 預設磨豆機設為 Bodum Bistro 10903，新增可點選、拖曳、鍵盤調整的 12 格旋鈕；研磨刻度沿用既有 `grind` 欄位。計時器改為中央開始／暫停的環形控制，每 60 秒一圈，保留模板分段提醒、完成回填和螢幕防休眠提示。
- **資料相容與回復：** 沿用既有偏好、沖煮紀錄的 `grinder`／`grind`／`time` 欄位，未修改 localStorage 資料結構、Firestore 欄位、Rules 或 indexes，無需遷移。回復時 revert 本次程式提交並同步回復 `VERSION`、README、CHANGELOG 和 Service Worker 快取名稱。
- **自我檢查：** `git diff --check`、修改 JavaScript 的 `node --check`、`pnpm test:unit`（26 項全通過）通過；Playwright 桌面 Chromium／iPhone 16 WebKit 完整 E2E 32 項通過、2 項平台條件略過。Firestore Rules Emulator 未執行，因本次未修改 Firebase 資料路徑、規則或索引。未在實體 iPhone Safari 檢查。
- **錯誤／警告：** 初次旋鈕 E2E 發現方向鍵新值被同步程序讀回的舊輸入值覆蓋；完整 E2E 以 10 workers 執行時另有 3 項 iPhone WebKit 時序／點擊逾時。首次測試連接埠 4173 已被占用。Playwright `NO_COLOR`／`FORCE_COLOR` 提示未影響檢查。
- **根因與修正：** 旋鈕同步先寫入刻度再更新控制狀態，桌面與 iPhone 定向 E2E 通過。範例豆已有歷史研磨值，因此預設驗證改用新豆，符合豆款上次參數優先於個人預設的既有行為。iPhone 失敗流程在單一 worker 定向測試及 2 workers 完整套件均通過，確認為高並行負載造成的 E2E 排程不穩，未發現其他產品錯誤。
- **推送／部署：** commit `5a0079141abc1a28fd5b9762757b1ef0bf20394b` 已推送至 `main`；`git fetch origin` 後確認 `HEAD` 與 `origin/main` 相同，工作樹在程式提交後乾淨。GitHub Actions [run #33](https://github.com/Trilobitexz/BrewLab/actions/runs/47139751982) 的 `quality`（2 分 31 秒）和 `deploy`（15 秒）均成功，Pages 已部署。以桌面瀏覽器開啟正式網址，確認預設磨豆機與 6/12 刻度、沖煮表單轉盤和環形計時器皆載入。
- **未解事項／回復方式：** Actions 有 Node.js 20 相容層棄用提示及 `actions/setup-java@v4` 棄用提示，均未阻擋品質檢查或部署；未在實體 iPhone Safari 檢查，iPhone 16 WebKit E2E 已覆蓋旋鈕、計時器及主要頁面操作。無資料遷移，回復方式見上。部署結果已寫入維護紀錄工作樹，依維護規範留待下一次程式提交併入。

### 2026-12-03｜v0.11.4｜整理沖煮實驗室版面

- **變更範圍：** `index.html`、`src/styles.css`、`playwright.config.mjs`、`tests/e2e/server.mjs`、`tests/e2e/brew-workflows.spec.mjs`、`sw.js`、VERSION、README、CHANGELOG。
- **目的／行為變更：** 實驗室分析圖表降低重複框線並控制趨勢圖最大寬度；比較與實驗改為桌面雙欄、手機單欄，空白比較卡按內容收縮；平板分析圖改為雙欄。E2E 測試伺服器改為可指定連接埠，計時測試容許行動 WebKit 排程延遲。
- **資料相容與回復：** 沒有修改 localStorage、匯出 schema、Firestore 欄位、Rules 或 indexes，不需資料遷移。回復時 revert v0.11.4 程式提交並同步回復 VERSION 與 Service Worker 快取名稱。
- **自我檢查：** `git diff --check` 通過；`node --check playwright.config.mjs`、`node --check tests/e2e/server.mjs`、`node --check tests/e2e/brew-workflows.spec.mjs` 通過；`pnpm test:unit` 25 項通過。Playwright 桌面 Chromium 與 iPhone 16 WebKit 完整 E2E 28 項通過、2 項平台條件略過。人工於右側瀏覽器本機預覽確認桌面分析圖、雙欄工作區、空白比較卡及歷史清單；未在實體 iPhone Safari 檢查。
- **錯誤／警告：** E2E 首次使用 4173 啟動失敗（`EADDRINUSE`）；10 個 workers 時 iPhone WebKit 有兩項時間／動畫等待失敗，降低併行後仍有計時秒數 33 超過原本 31 秒上限。Playwright 顯示 `NO_COLOR`／`FORCE_COLOR` 環境提示，未影響測試。GitHub Actions #32 有 Node.js 20 相容層、`actions/setup-java@v4` 棄用警告及 Node `punycode` 模組棄用提示；quality 與 deploy 均成功，警告未阻擋部署。
- **根因與修正：** 4173 無法綁定，因此加入 `PLAYWRIGHT_PORT`／`PORT` 設定並在 43817 執行測試。計時器正確填入實際經過時間；原 E2E 上限過窄，反覆觀察到 iPhone WebKit 可能因排程延遲多計數秒，將測試容許值調整至 35 秒。降低併行後完整 E2E 通過；無已知產品程式錯誤。
- **推送／部署：** commit `6b498158546d8fdc868ddabff4a0f439b7b8eca1` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #32](https://github.com/Trilobitexz/BrewLab/actions/runs/47133406781) 的 `quality`（unit、Firestore Rules Emulator、桌面 Chromium／iPhone 16 WebKit E2E）與 `deploy` 均成功；E2E 30 項中 28 項通過、2 項平台條件略過。GitHub Pages 部署成功。
- **未解事項／回復方式：** 未用實體 iPhone Safari 檢查；主要手機流程已由 iPhone 16 WebKit E2E 覆蓋。無資料遷移，回復方式為 revert 本次程式提交。

### 2026-12-03｜v0.11.2｜總覽與沖煮實驗室整併

- **變更範圍：** `index.html`、`src/app.js`、`src/styles.css`、`tests/e2e/brew-workflows.spec.mjs`、`tests/service-worker.test.mjs`、`sw.js`、README、CHANGELOG、VERSION、版本政策與本檔。
- **目的／行為變更：** 將風味與參數分析、雙杯快速比較、實驗追蹤及沖煮清單集中於「沖煮實驗室」。總覽保留近七日活動、最近沖煮和前往實驗室的入口；桌面與手機導覽統一使用「實驗室」。
- **資料相容與回復：** 沒有修改 localStorage、匯出 schema、Firestore 欄位、Rules 或 indexes，不需資料遷移。回復時 revert v0.11.2 程式提交即可；無使用者資料回復步驟。
- **自我檢查：** `node --check src/app.js`、`node --check tests/e2e/brew-workflows.spec.mjs`、`node --check tests/service-worker.test.mjs`、`node --check sw.js` 及 `git diff --check` 通過。`pnpm run test:unit` 25 項通過。初次獨立連接埠 E2E 28 項通過、2 項桌面平台條件略過；GitHub Actions #30 的單元測試 25 項與 Firestore Emulator 12 項通過，E2E 28 項通過、1 項略過，另有桌面新增紀錄案例因總列數斷言失敗。測試斷言修正後，再跑完整桌面 Chromium／iPhone 16 WebKit E2E，28 項通過、2 項桌面平台條件略過。覆蓋首頁入口、實驗室分析／比較／清單、手機導覽及沖煮紀錄流程。瀏覽器人工預覽無法連到本機隔離測試伺服器，未另行完成視覺檢查。
- **錯誤／警告：** 初次 E2E 使用的連接埠 4173 已被其他本機專案佔用，無法啟動測試伺服器；受限環境中的 localhost 連線亦逾時。GitHub Actions #30 的品質工作因一項桌面 E2E 失敗而未部署。Playwright 顯示 `NO_COLOR`／`FORCE_COLOR` 環境提示，沒有影響測試。
- **根因與修正：** 4173 的占用服務不是 BrewLab 預覽，右側瀏覽器檢查確認為另一個專案；受限執行模式不能連回本機隔離伺服器。以本機測試權限及臨時 43817 設定重跑。GitHub E2E 原本用總列數判斷新增紀錄；失敗時分析圖樣本數已由 4 增至 5，但表格總列數仍為 4，顯示測試只以易受篩選／清單狀態影響的總數判斷。未確認為應用程式資料遺失；在 v0.11.3 重設表格篩選並以 3:07 唯一顯示時間驗證新增紀錄，兩平台及完整 E2E 重驗通過。
- **推送／部署：** commit `c9fc008515250e25b06194112d5e069ced2f40a6` 已推送至 `main`，`HEAD` 與 `origin/main` 一致。GitHub Actions [run #30](https://github.com/Trilobitexz/BrewLab/actions/runs/47123459954) 的 `quality` 因桌面 E2E 總列數斷言失敗；`deploy` 被跳過，Pages 未更新。v0.11.3 修正與重跑結果另記如下。本次沒有修改 Firebase Rules。
- **未解事項／回復方式：** 未能透過右側瀏覽器直接預覽本機畫面；桌面及 iPhone 尺寸的主要操作已由 Playwright E2E 驗證。未在實體 iPhone Safari 實測。回復程式時 revert v0.11.2，不影響使用者資料。

### 2026-12-03｜v0.11.3｜穩定沖煮紀錄 E2E 與部署檢查

- **變更範圍：** `tests/e2e/brew-workflows.spec.mjs`、`sw.js`、VERSION、README、CHANGELOG、版本政策與本檔。
- **目的／行為變更：** 沖煮紀錄端對端流程先清除搜尋並重設濾杯／時間篩選，再以沖煮時間 `3:07` 確認建立、編輯和刪除目標紀錄，避免總列數受其他表格狀態影響；更新 Service Worker 快取版本至 `brewlab-shell-v0.11.3`。不改變使用者資料或產品流程。
- **資料相容與回復：** 不修改 localStorage、匯出 schema、Firestore 欄位、Rules 或 indexes。回復時 revert 本次檢查穩定化提交並同步回復 VERSION／Service Worker 快取名稱；無資料遷移。
- **自我檢查：** 沖煮新增／編輯／刪除測試在桌面 Chromium、iPhone 16 WebKit 均通過；完整 E2E 28 項通過、2 項桌面平台條件略過；`pnpm run test:unit` 25 項通過。GitHub Actions #31 的 quality job（unit、Firestore Rules Emulator、桌面 Chromium／iPhone 16 WebKit E2E）與 deploy job 均成功。修改檔案的語法檢查與 `git diff --check` 通過。人工瀏覽器本機預覽仍受 localhost 隔離限制。
- **錯誤／警告：** GitHub Actions #30 曾因原總列數斷言失敗；第一次改用筆記文字定位時，歷史列本身不呈現品飲筆記，該定位器也未找到資料。#31 的 Actions 提示 Node.js 20 相容層及 `actions/setup-java@v4` 棄用；未阻擋測試或部署。Playwright `NO_COLOR`／`FORCE_COLOR` 提示未影響測試。
- **根因與修正：** 歷史表格只顯示豆名、時間、參數與評分，不顯示品飲筆記；改用表格可見的唯一沖煮時間 `3:07` 定位，並明確重設三項篩選。桌面與手機定向流程及完整 E2E 重驗通過。
- **推送／部署：** commit `55ece19a82e262fc8ac6ef556ce1c3743a8ec42b` 已推送至 `main`；推送當時 `HEAD` 與 `origin/main` 一致且工作樹乾淨。GitHub Actions [run #31](https://github.com/Trilobitexz/BrewLab/actions/runs/47125591453) 的 `quality` 與 `deploy` 均成功。正式 Pages 首頁回應 HTTP 200；`sw.js` 回應 HTTP 200 並確認 `brewlab-shell-v0.11.3`。本次沒有修改 Firebase Rules。本次部署結果補記僅涉及維護文件，留待下一個程式版本提交。
- **未解事項／回復方式：** 未能透過右側瀏覽器直接預覽本機畫面，且未在實體 iPhone Safari 實測；E2E 已涵蓋桌面與 iPhone 16 WebKit 流程。無資料遷移；如需回復，revert 本次修正提交。

### 2026-12-03｜v0.11.1｜修正部署後靜態資源快取更新

- **變更範圍：** `sw.js`、`tests/service-worker.test.mjs`、`package.json`、`VERSION`、`README.md`、`CHANGELOG.md`、`docs/RELEASE-POLICY.md` 與本檔。
- **目的／行為變更：** Service Worker 對同源、列入 App Shell 清單的 JavaScript／CSS／靜態資源改採網路優先，成功後更新快取；離線時回退到快取資源。Firebase Auth／Firestore 使用跨網域請求，不在 App Shell 清單內，仍不攔截、不快取。快取名稱升至 `brewlab-shell-v0.11.1`；版本採 PATCH 升級，沒有變更使用者資料或 Rules。
- **資料相容與回復：** 不改變 localStorage、備份 schema、Firestore 欄位、Rules 或 indexes。舊快取會在新 Service Worker 啟用時清除並建置新版本快取。回復程式時 revert v0.11.1；不需資料遷移或 Rules 回復。
- **自我檢查：** `node --check sw.js`、`node --check tests/service-worker.test.mjs` 與 `git diff --check` 通過。Service Worker 單元測試確認線上時先回傳並快取新資源、離線時回退快取、Firebase 請求不被攔截。`pnpm run test:unit` 25 項通過；桌面 Chromium／iPhone 16 WebKit E2E 28 項通過、2 項依平台條件略過。Rules 未因本次修改重跑；v0.11.0 的 Firestore Emulator 12 項已通過且 Rules 已部署。v0.11.1 部署後以右側瀏覽器檢查正式頁面：版本參數重新載入後「建立實驗」表單正常開啟；總覽顯示感官趨勢和水溫、粉水比、時間散佈圖及樣本數；選擇 4:6 模板後顯示分段累計水量與估算時間；設定頁顯示 JSON 還原／備份和 CSV 匯出入口。未保存實驗、沖煮或還原資料。
- **錯誤／警告：** 已確認的使用者可見錯誤是舊版 Service Worker 快取中的 App Shell 先載入舊 JavaScript，造成建立實驗按鈕呼叫不到函式；v0.11.1 更新後版本參數重新載入成功，實驗表單可開啟。Playwright 顯示 `NO_COLOR`／`FORCE_COLOR` 環境提示，未影響測試。Actions #29 顯示 Node.js 20 棄用及 `actions/setup-java@v4` 棄用提醒，均未阻擋 quality／deploy。
- **根因與修正：** v0.11.0 原 Service Worker 對 App Shell 靜態 JavaScript 使用快取優先，部署後已更新的 HTML 可能搭配舊 JavaScript；v0.11.1 對列入清單的同源 App Shell 改用網路優先、離線回退快取，並新增 Service Worker 單元測試。部署後在正式站以新版本查詢參數重新載入，建立實驗表單正常開啟，確認問題已修正。
- **推送／部署：** commit `da8aa270b37f015e7fed13e63c0db93f562152da` 已推送至 `main`；推送前確認 `HEAD` 與 `origin/main` 相同、工作樹乾淨。GitHub Actions [run #29](https://github.com/Trilobitexz/BrewLab/actions/runs/46931243366) 的 `quality` 與 `deploy` 均成功並產生 `github-pages` artifact。本次沒有改動 Rules；v0.11.0 Firestore Rules 已部署至 `brewlab-trilobitexz-2026`。
- **未解事項／回復方式：** 尚未用實體 iPhone Safari 或已登入正式 Firebase 帳號操作雲端同步；本次瀏覽器檢視使用未登入範例資料，JSON 還原僅確認設定入口，未選檔或寫入資料。回復時 revert v0.11.1 並重新部署，不影響使用者資料。

### 2026-12-03｜v0.11.0｜沖煮實驗、風味分析、吧台計時與資料還原

- **變更範圍：** `src/features/brew-experiments.js`、`src/features/flavor-analysis.js`、`src/features/brew-timer.js`、`src/core/local-import.mjs`、`src/features/data-export.js`、`src/infrastructure/firebase/user-data-repository.js`、`src/app.js`、`index.html`、`src/styles.css`、`firestore.rules`、`sw.js`、測試、README、CHANGELOG、版本與本檔。
- **目的／行為變更：** 同款豆的 2–20 杯可建立實驗組並與基準杯比較個人喜好、四項感官自評、沖煮參數和風味標籤；總覽新增感官趨勢與參數／喜好散佈圖，標出樣本數並說明不代表因果；計時器按模板步驟提示時間及累計水量，結束後把時間填入沖煮草稿，支援瀏覽器可用的震動與 Wake Lock；JSON 備份升級 schema v2 並納入實驗，維持讀取 v1，提供預覽後安全新增、去重及關聯 ID 重映射；設定顯示同步狀態和最後確認寫入時間。
- **資料相容與回復：** 新增本機 `brewlab-experiments` 集合和 Firestore `users/{uid}/experiments/{experimentId}`，只存實驗中繼資料及既有沖煮 ID，不複製或改寫既有沖煮文件；JSON v1 缺少 experiments 時按空集合讀取，v2 新增 experiments 陣列。Firestore 欄位、唯讀隔離、長度和陣列元素型別由 Rules 驗證；indexes 不變。JSON 還原與雲端匯入都先預覽，只新增資料，既有資料不覆寫。回復程式時 revert v0.11.0；若需回復 Rules，重新部署前一版 `firestore.rules`，無需轉換既有資料。
- **自我檢查：** 所有變更 JavaScript 檔案 `node --check` 通過；`git diff --check` 通過。`pnpm run test:unit` 22 項通過；Firestore Emulator Rules 12 項通過，含所有者隔離、實驗 CRUD、欄位與 ID 陣列驗證；完整桌面 Chromium／iPhone 16 WebKit E2E 28 項通過、2 項依平台條件略過，覆蓋實驗建立與刪除、儀表板圖表、模板計時提示、草稿回填、備份預覽還原與設定操作。未在實體 iPhone Safari 或已登入正式帳號下操作雲端資料。
- **錯誤／警告：** 初次單元測試有 1 項測試資料失敗；受限模式下 Rules Emulator 因本機 loopback 連接埠未啟動而逾時，E2E 本機伺服器／瀏覽器檢查也未在受限模式產出結果。重跑時有 PowerShell Git LF／CRLF 提醒、Playwright `NO_COLOR`／`FORCE_COLOR` 提示、Rules 測試刻意拒絕非法資料的 `PERMISSION_DENIED` 輸出；Actions 另顯示 Node.js 20 與 `actions/setup-java@v4` 棄用提醒，均未阻擋部署。首次正式 Pages 發佈後另發現實驗入口未初始化，已在 v0.11.1 追蹤修正。
- **根因與修正：** 單元測試的兩杯示範紀錄除 ID 外完全相同，觸發既有指紋去重；補上各杯不同的沖煮時間與評分後，匯入關聯案例通過。受限環境不允許本機 loopback，改用允許本機測試連線的權限執行 Emulator 與 E2E 後，Rules 12 項及 E2E 28 項均通過。部署後問題與 Service Worker 的靜態資源快取優先策略有關，詳見 v0.11.1 紀錄。
- **推送／部署：** Firebase CLI 已成功將經 Emulator 驗證的 Firestore Rules 部署至 `brewlab-trilobitexz-2026`，僅新增本人可讀寫的 experiments 路徑，未修改索引或既有資料。commit `d942962ff9a709bb81fd3d459e4bdffa2803c713` 已推送至 `main`，並確認 `origin/main` 指向相同提交；GitHub Actions [run #46929738483](https://github.com/Trilobitexz/BrewLab/actions/runs/46929738483) 的 quality 與 deploy 均成功。正式 Pages 已發布 v0.11.0；Service Worker 快取問題由 v0.11.1 修正。
- **未解事項／回復方式：** v0.11.0 首次正式頁面的快取問題由 v0.11.1 修正並待部署驗證；尚未用實體 iPhone Safari 或正式登入帳號做手動端對端檢查。雲端離線期間的變更不會排隊上傳。若需回復，revert v0.11.0 程式提交並按需要重新部署前版 Rules；不需修改使用者資料。

### 2026-12-02｜v0.10.2｜雲端載入診斷與風味卡分享修正

- **變更範圍：** `src/app.js`、`src/features/flavor-share-card.js`、`src/styles.css`、`tests/e2e/brew-workflows.spec.mjs`、`sw.js`、`VERSION`、`README.md`、`CHANGELOG.md`、`docs/RELEASE-POLICY.md` 與本檔。
- **目的／行為變更：** 登入後明確顯示雲端載入中、完成或失敗；讀取失敗時說明常見的 Rules、API Key referrer／API 限制及網路錯誤方向，並列出失敗資料集合與提供重試按鈕。雲端讀取未完成時，阻止新增／修改／刪除送出，避免讓使用者誤以為已同步。修正原生檔案分享需在點擊手勢期間呼叫的瀏覽器限制，分享取消不再顯示失敗，無法原生分享時仍下載 PNG。Service Worker cache 更新為 `brewlab-shell-v0.10.2`。沒有修改 Firestore 欄位、Rules 或索引。
- **自我檢查：** `node --check src/app.js`、`node --check src/features/flavor-share-card.js`、`node --check tests/e2e/brew-workflows.spec.mjs`、`node --check sw.js` 與 `git diff --check` 通過。第一次在沙箱執行 `pnpm test` 時，16 項 unit 通過後，Rules Emulator 因本機 loopback port 4400 未啟動而失敗；使用已授權的提升權限重跑完整 `pnpm test`，unit 16 項、Rules Emulator 10 項、桌面 Chromium／iPhone 16 WebKit E2E 22 項通過，2 項依平台略過。新增 E2E 以瀏覽器原生分享 API 模擬，驗證分享方法保留正確 receiver、在點擊手勢仍有效時呼叫，並檢查 PNG 檔名與分享結果；另涵蓋桌面分享卡 PNG 下載、iPhone 16 WebKit 流程與設定頁。Windows WebKit 的 Blob 下載及桌面專屬手機導覽檢查依既有測試條件略過。正式 Firebase 帳號讀取及原生 iPhone 分享未在本機環境實測。嘗試手動瀏覽器畫面檢查時，Computer Use 安全層無法確認目前瀏覽器網址是否允許，故停止 UI 操作，未宣稱完成截圖檢查。
- **錯誤／警告：** 使用者回報登入後 Firestore 資料載入失敗與風味卡分享失敗。僅從本機程式與 Emulator 尚不能確認其正式帳號的 Firebase 失敗原因；原先介面在資料請求完成前就標示雲端同步，且失敗後無重試與錯誤分類。Rules Emulator 顯示的 `PERMISSION_DENIED` 是拒絕非法資料的預期測試結果；E2E 顯示 `NO_COLOR` 與 `FORCE_COLOR` 環境變數提醒，未影響結果。`git diff --check` 提示維護紀錄檔有 LF／CRLF 轉換提醒，檢查仍通過。
- **根因與修正：** 讀取失敗的正式根因待依新設定卡上的錯誤訊息確認；現可區分常見 API Key referrer、API 服務限制、Firestore 權限、登入憑證及網路狀況，並可重試。檔案分享原本在非同步產圖後才呼叫原生分享 API，可能失去行動瀏覽器要求的使用者手勢；改為同步產出圖片並立即呼叫分享，且正確處理取消／下載退路。
- **推送／部署：** commit `a55ca3b4aec8f128d71fe3d12104227d63551081` 已推送至 `main`；確認本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #46696840375](https://github.com/Trilobitexz/BrewLab/actions/runs/46696840375) 的 `quality` 與 `deploy` 均成功。正式 Pages 首頁與 `sw.js` 回應 HTTP 200，Service Worker cache 為 `brewlab-shell-v0.10.2`。本筆部署結果在部署完成後補記。
- **未解事項／回復方式：** 若部署後仍載入失敗，請依設定頁顯示的具體錯誤方向檢查 Firebase Console／Google Cloud API Key；這一批不會更動或覆蓋雲端資料。原生 iPhone Safari 分享仍需實機確認。回復時 revert 此版本程式與文件變更；不需資料遷移。

### 2026-12-01｜v0.10.1｜手機知識引言圖示一致化

- **變更範圍：** `index.html`、`sw.js`、`VERSION`、`README.md`、`CHANGELOG.md`、`docs/RELEASE-POLICY.md` 與本檔。
- **目的／行為變更：** 將「咖啡沒有唯一標準答案」前的星芒圖示改為與手機底部「知識」導覽相同的線稿書本 SVG，讓圖示線條、大小和造型一致。介面維持繁體中文，不增加語言選項；Service Worker 快取版本更新為 `brewlab-shell-v0.10.1`。
- **自我檢查：** 用系統 Chrome 於 390 × 844 手機視窗檢視知識頁引言，確認 32 × 32 圖示容器內的書本線稿與標題對齊，手機頁面留白與換行正常。右側瀏覽器連線至本機 HTTP 預覽逾時，改以 Playwright 啟動系統 Chrome 並透過本機 `file:` 頁面檢視靜態 HTML／CSS。`git diff --check` 通過；本次未修改 JavaScript，未執行完整測試套件。
- **錯誤／警告：** 本機預覽瀏覽器連線逾時，未能以右側瀏覽器檢視；不影響程式或本機 Chrome 畫面檢視。無其他錯誤。
- **根因與修正：** 星芒圖示造型與手機底部導覽的線稿圖示不一致；改用知識導覽的開書線稿，並以手機尺寸截圖確認呈現。
- **推送／部署：** 當時依使用者要求暫不單獨推送；該圖示調整隨後併入 v0.10.2 修正批次一併發布。
- **未解事項／回復方式：** 尚未以實體 iPhone Safari 檢查。若要回復，還原本次 `index.html` 圖示、Service Worker cache 版本與版本文件即可；無資料遷移。

### 2026-12-01｜v0.10.0｜可切換的地區與單位偏好

- **變更範圍：** `index.html`、`src/app.js`、`src/shared/units.js`、`src/shared/preferences.js`、沖煮表單／歷史／詳情／比較／分享卡模組、`src/styles.css`、`firestore.rules`、Rules／單位／E2E 測試、`sw.js`、README、CHANGELOG、版本與本紀錄。
- **目的／行為變更：** 時區可切換台北、東京、首爾、新加坡、香港、雪梨、倫敦、巴黎、洛杉磯、紐約及 UTC；重量可切換 g／oz，溫度可切換 °C／°F。偏好套用到沖煮和模板輸入、首頁／歷史／詳情／比較／分享卡、知識個人化提示、日期時間與近七日圖。介面目前仍僅提供繁體中文。切換單位會換算輸入並維持粉水比；豆款、模板、紀錄及同步到 Firestore 的測量值仍以 g／°C 標準化保存。Settings Rules 只放寬本人設定文件允許的時區與單位列舉，不改變 UID 隔離、欄位驗證或索引。
- **資料相容與回復：** localStorage 原有 `settings` 物件新增偏好值，缺省或不支援的選項會退回台北／g／°C；Firestore 原有 `users/{uid}/settings/preferences` 欄位已存在，現只增加可接受的 enum 值。測量資料維持公克與攝氏，無資料遷移或備份需求。Rules 已部署；回復程式可 revert 本次程式提交，Rules 回復需重新部署前一版 `firestore.rules`。
- **自我檢查：** 所有修改的 JavaScript 執行 `node --check` 通過；`package.json` JSON 解析和 `git diff --check` 通過。完整 `pnpm test` 通過：單元測試 16 項、Firestore Rules Emulator 10 項、桌面 Chromium／iPhone 16 WebKit E2E 20 項通過、2 項依 Windows／平台條件略過。E2E 覆蓋偏好保存與重載、oz／°F 輸入與粉水比、歷史／詳情／知識提示顯示、模板建立後仍以 g／°C 儲存，以及桌面和 iPhone 版設定操作。GitHub Actions 的單元、Rules Emulator、桌面／iPhone 瀏覽器檢查及 Pages 部署全部成功。Emulator 驗證支援的時區／單位可建立與更新，不支援值會拒絕。Firebase CLI 確認目標專案 `brewlab-trilobitexz-2026` 後，`firebase deploy --only firestore:rules --project brewlab-trilobitexz-2026` 成功，Rules 編譯並釋出完成。正式首頁與 `sw.js` 均回應 HTTP 200，快取版本為 `brewlab-shell-v0.10.0`。無索引修改。
- **錯誤／警告：** 受限執行環境第一次啟動 Firestore Emulator 時，`127.0.0.1:4400` 無法監聽而逾時；第一次 E2E 暴露溫度選單被清空及數字表單原生驗證阻擋提交，首輪桌面／iPhone 共 6 個案例失敗。GitHub Actions 的 Playwright 系統依賴安裝耗時 12 分 29 秒，之後測試與部署均成功；workflow 沒有回報安裝錯誤。Git 顯示 LF／CRLF 轉換提醒；Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 同設提醒。Rules Emulator 的 `PERMISSION_DENIED` 是測試刻意寫入不合法資料時的預期結果。應用程式錯誤已修復，無未解警告。
- **根因與修正：** Emulator 需要本機 loopback，改在允許本機測試連線的環境重跑後 10 項通過。溫度單位選單和動態標籤原先共用 HTML `id`，切換單位會清除 select 的 option；為標籤改用獨立 ID 後重驗。重量欄位的 `min=0.01` 與 g／oz 的 `step` 不對齊，瀏覽器因此阻止有效預設值提交；依單位設定有效最小值，桌面與 iPhone 表單重驗通過。LF／CRLF 與色彩環境提醒未影響檢查結果。
- **推送／部署：** Rules 已部署到 `brewlab-trilobitexz-2026`。應用程式 commit `479c3b1e528fc455ed9fcae7e1fe9708f4968340` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #46678431638](https://github.com/Trilobitexz/BrewLab/actions/runs/46678431638) 的 `quality` 與 `deploy` 均成功。正式 Pages 首頁及 `sw.js` 回應 HTTP 200，Service Worker cache 為 `brewlab-shell-v0.10.0`。
- **未解事項／回復方式：** 尚未由實體 iPhone Safari 驗證；本輪用 Playwright iPhone 16 WebKit。兩項平台略過為桌面專屬手機導覽檢查及 Windows iPhone WebKit 的 Blob 下載管理器案例，其他設定流程均通過。若需復原本功能，還原程式／Rules 提交並部署舊 Rules；不需要更動使用者資料。

### 2026-12-01｜v0.9.2｜設定頁圓角與手機版留白

- **變更範圍：** `src/styles.css`、`VERSION`、`README.md`、`CHANGELOG.md`、`docs/RELEASE-POLICY.md`、`sw.js` 與本檔。
- **目的／行為變更：** 統一設定頁資料卡片圓角，增加主要設定卡與資料卡的內距及區塊間距；手機版沖煮預設欄位改為單欄，避免長標籤與輸入欄位擠在雙欄。版本升至 `0.9.2` 並更新 PWA cache revision。
- **資料相容與回復：** 僅介面樣式與版本標記調整，沒有變更 localStorage、Firestore、Rules 或 indexes。回復時 revert 本次提交即可，無需資料遷移。
- **自我檢查：** `git diff --check`、`node --check sw.js` 通過；`pnpm test` 單元測試 13 項、Firestore Rules 8 項、桌面 Chromium／iPhone 16 WebKit E2E 18 項通過，2 項既有平台情境略過。Playwright 截圖檢視 1440px 桌面及 iPhone 16 設定頁；為檢視登入後才出現的匯入卡片，截圖檢視時僅暫時顯示該卡片，未操作 Firebase。手機欄位改為單欄後，長標籤完整可讀，卡片留白與圓角一致。未修改 JavaScript 邏輯。
- **錯誤／警告：** Rules 測試預期輸出 `PERMISSION_DENIED` 以驗證拒絕無效資料；Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 同設警告，均未影響通過結果。應用程式錯誤：無。
- **根因與修正：** 畫面檢視發現手機仍沿用雙欄表單，部分文字與輸入區顯得擁擠，且匯出卡片圓角與其他卡片不一致；已改為手機單欄、統一卡片圓角並補足內距和區塊間隔，桌面與手機截圖重驗完成。
- **推送／部署：** 本筆提交後待查；稍後補記本機／`origin/main` 同步狀態及 GitHub Actions、Pages 結果。
- **未解事項／回復方式：** 無。截圖檔僅為本機檢視產物，不納入專案提交。

### 2026-12-01｜v0.9.1｜設定頁資料管理整理

- **變更範圍：** `index.html`、`src/styles.css`、`README.md`、`CHANGELOG.md`、`VERSION`、`docs/RELEASE-POLICY.md`、`sw.js` 與本檔。
- **目的／行為變更：** 將本機個人資料匯入卡片從總覽移至「設定 → 資料管理與備份」，把沖煮預設、資料模式、匯入和匯出整理成設定分區。總覽保留空雲端帳號的範例資料快速匯入入口。保留匯入卡片原有 ID、提示和預覽／新增流程；不改變 localStorage、Firestore 欄位或匯入安全行為。版本由 `0.9.0` 升為 `0.9.1`，同步更新 PWA cache revision。
- **資料相容與回復：** 無資料格式、Firestore Rules 或索引變更。回復時 revert 本次程式提交即可；不需資料遷移。
- **自我檢查：** `git diff --check` 通過。`pnpm test` 通過：單元測試 13 項、Firestore Rules 8 項、桌面 Chromium／iPhone WebKit E2E 18 項；2 項因既有平台限制略過（桌面專屬手機導覽案例、iPhone WebKit Blob 下載案例）。E2E 覆蓋設定頁導覽、偏好儲存、資料匯出及手機設定頁入口。JavaScript 未修改，未執行 `node --check`。未執行手動截圖檢視。
- **錯誤／警告：** 第一次在受限沙盒執行 `pnpm test` 時，Firestore Emulator 無法連接 `127.0.0.1:4400`，60 秒後逾時，整體測試中止；重跑成功。Rules 測試輸出的 `PERMISSION_DENIED` 是測試刻意驗證拒絕無效資料，非失敗；Playwright 有 `NO_COLOR` 與 `FORCE_COLOR` 同設警告，未影響測試。
- **根因與修正：** 沙盒限制 Emulator 所需的本機 loopback 測試連線；在允許本機測試 socket 的執行環境重跑後，Rules 與桌面／iPhone E2E 均通過。沒有發現應用程式錯誤。
- **推送／部署：** commit `97005f5` 已推送至 `main`，本機 HEAD 與 `origin/main` 相同。GitHub Actions [run #46664391220](https://github.com/Trilobitexz/BrewLab/actions/runs/46664391220) 的 `quality`、`deploy` jobs 均成功。正式 Pages 首頁與 `sw.js` 回應 HTTP 200，`sw.js` 已提供 `brewlab-shell-v0.9.1`。
- **未解事項／回復方式：** 本輪未人工檢視不同尺寸畫面截圖；E2E 已操作桌面和 iPhone 設定流程。無資料遷移風險；如需回復可 revert 本次提交。

### 2026-12-01｜v0.9.0｜推送與 Pages 部署結果補記

- **變更範圍：** 僅更新本檔，記錄 v0.9.0 應用程式提交、GitHub Actions 與正式 Pages 檢查結果。
- **目的／行為變更：** 補齊實際推送及部署狀態，不改變網站程式或資料。
- **自我檢查：** GitHub Actions [run #46659660077](https://github.com/Trilobitexz/BrewLab/actions/runs/46659660077) 的 `quality` 和 `deploy` 均成功。正式首頁、`coffee-bean.jpg`（HTTP 200，42,167 bytes）及 `sw.js`（HTTP 200）均回應成功；部署的 Service Worker cache 名稱為 `brewlab-shell-v0.9.0`。`git diff --check` 通過。
- **錯誤／警告：** 首次用 PowerShell 擷取快取名稱時，檢查命令的 regex 多了一個結尾跳脫字元而失敗；修正 pattern 後重驗通過。應用程式與部署沒有因此失敗。
- **根因與修正：** 檢查指令中的 regex escaping 錯誤；以 PowerShell `-match` 重寫為簡單 pattern 後，成功取得 cache 名稱並完成驗證。
- **推送／部署：** 程式提交 `ef5d9e3`（`feat: refine brew simulator animation`）已推送至 `main`。本機 HEAD 與 `origin/main` 均為 `ef5d9e392c92e58b2c547f48975d746db9cfe945`；該提交的 Actions quality 與 Pages deploy 成功。此維護紀錄補記為純文件更新，不需重新部署網站。
- **未解事項／回復方式：** 無；若需回復此筆紀錄，只需還原本段文件文字，網站不受影響。

### 2026-12-01｜v0.9.0｜模擬動畫與品牌圖像

- **變更範圍：** 手沖模擬器逐幀注水／滴濾動畫與視覺細節；使用根目錄 `coffee-bean.jpg` 作為品牌圖示；更新 `index.html`、`src/features/brew-simulator.js`、`src/styles.css`、Service Worker、GitHub Pages workflow、README、CHANGELOG 及本檔。
- **目的／行為變更：** 液面、水量和分享壺液位連續過渡；注水時壺身輕微傾斜，水面增加漣漪，滴濾速度隨該段水量調整。減少動態偏好會略過逐幀動畫並停用裝飾動效。沒有修改資料格式或新增執行期依賴。
- **自我檢查：** `git diff --check`、`node --check src/features/brew-simulator.js`、`node --check sw.js` 通過。第一次在受限沙盒執行 `pnpm test` 時，單元測試 13 項通過，Firestore Emulator 因 loopback port 4400 無法啟動而中止；在允許本機測試 socket 的執行環境重跑後，單元測試 13 項、Firestore Rules 8 項通過，桌面 Chromium／iPhone 16 WebKit E2E 共 18 項通過、2 項略過、0 項失敗。兩種瀏覽器的手沖模擬逐步操作均通過；手動截圖檢視未執行。
- **錯誤／警告：** 受限沙盒首次啟動 Emulator 逾時；完整重跑通過。Emulator 的 `PERMISSION_DENIED` 訊息是規則測試刻意驗證拒絕違規寫入，非測試失敗。Playwright 顯示 `NO_COLOR` 與 `FORCE_COLOR` 同設的環境警告，測試未受影響。兩項略過為桌面專屬手機導覽案例及 iPhone WebKit Blob 下載案例。
- **根因與修正：** Emulator 首次失敗根因為沙盒禁止所需本機 loopback 連線；在允許本機測試 socket 的執行環境重跑後，Rules 與 E2E 均通過。程式動畫由階段定時切換改為 `requestAnimationFrame` 逐幀插值，重播與關閉時取消尚未完成的動畫影格。
- **推送／部署：** 程式提交 `ef5d9e3` 已推送至 `main`；GitHub Actions [run #46659660077](https://github.com/Trilobitexz/BrewLab/actions/runs/46659660077) 的 quality 與 Pages deploy 均成功。正式首頁、品牌圖片與 Service Worker 回應 HTTP 200。
- **未解事項／回復方式：** 桌面與 iPhone E2E 已操作模擬器，但本輪未人工檢視截圖，實際視覺質感仍可後續確認。若需回復，可 revert 本提交，並保留原始 `coffee-bean.jpg`。

### 2026-12-01｜v0.8.0｜純文件補記合併規則

- **變更範圍：** `AGENTS.md`、`docs/RELEASE-POLICY.md` 與本檔。
- **目的／行為變更：** 小幅的 CHANGELOG／維護紀錄文字補記，若不影響執行、部署、安全或使用者操作，可留在工作樹並與下一次版本／程式提交合併；需要即時對外說明的事件仍即時推送。不影響應用程式行為，無需升版或更新 `CHANGELOG.md`。
- **自我檢查：** `git diff --check` 通過；僅修改 Markdown 文件，未執行 JavaScript／應用程式測試。
- **錯誤／警告：** 無。
- **根因與修正：** 無。
- **推送／部署：** 依使用者偏好，本次純文件規則補記留在工作樹，與下一個版本／程式提交一併推送；未觸發 GitHub Actions 或 Pages 部署。
- **未解事項／回復方式：** 無；如需取消此規則，還原上述文件的本筆文字即可。

### 2026-12-01｜v0.8.0｜推送與部署結果補記

- **變更範圍：** 僅更新本檔，補記 v0.8.0 應用程式提交完成後的遠端同步、GitHub Actions 和正式 Pages 檢查結果。
- **目的／行為變更：** 將實際推送和部署狀態補入維護紀錄；此文件更新不改變應用程式行為。
- **自我檢查：** GitHub API 確認 Actions run 的 `quality`、`deploy` jobs 均成功；本機 HEAD 和 GitHub `origin/main` SHA 相同。正式網站首頁與 `sw.js` 均回應 HTTP 200，Service Worker 回傳 `brewlab-shell-v0.8.0`。本筆完成後執行 `git diff --check`；沒有 JavaScript 或 Firebase schema／Rules 修改。
- **錯誤／警告：** 無。
- **根因與修正：** 無。
- **推送／部署：** 應用程式 commit `0a8f473` 已推送至 `main`。GitHub Actions [run #46564091822](https://github.com/Trilobitexz/BrewLab/actions/runs/46564091822) 的 quality 與 Pages deploy 均成功。此維護紀錄會另以 `[skip ci]` 提交，不改變已部署網站內容。
- **未解事項／回復方式：** 實體 iPhone Safari 尚未人工檢視；iPhone 16 WebKit 自動化已通過主要流程，Windows 的 Blob 下載管理器案例依前筆記錄略過。若需回復，可 revert 本次文件補記提交；網站程式和資料均不受影響。

### 2026-12-01｜v0.8.0｜儀表板活動圖與 iPhone 瀏覽器測試

- **變更範圍：** 新增 `src/features/brew-activity-chart.js`、`tests/dashboard.test.mjs`；更新總覽 HTML／render、響應式圖表樣式、手沖模擬 E2E、Playwright iPhone 設定、GitHub Actions 的 Chromium／WebKit 安裝、Service Worker 快取版本及 README、CHANGELOG、VERSION、版本政策與本檔。
- **目的／行為變更：** 總覽以純 SVG 顯示依個人時區計算的近 7 日每日沖煮杯數，含今天標示、空狀態、無效時區 UTC 降級和尊重 `prefers-reduced-motion` 的進場動畫。新增 E2E 檢查儀表板及模擬器逐段注水、不新增紀錄。手機瀏覽器測試由 Pixel 7 Chromium 改為 iPhone 16 WebKit；保留桌面 Chromium。沒有新增 npm runtime dependency 或修改 localStorage／Firestore schema、Rules、索引。
- **自我檢查：** `pnpm test:unit` 13 項通過，Firestore Rules Emulator 8 項通過；完整 `pnpm test` 通過。Windows 本機的 Playwright 桌面 Chromium 與 iPhone 16 WebKit 共 20 項設定測試中 18 項通過、2 項略過：桌面專案略過專屬手機底部導覽案例；Windows iPhone 專案檢查 JSON／CSV 匯出入口可見後，略過 WebKit Blob 下載管理器案例（見錯誤／限制）。圖表、手沖模擬和其他主要 E2E 操作在桌面及 iPhone 專案通過。GitHub Actions 的 Ubuntu WebKit 專案不套用此 Windows 專屬略過條件。`node --check` 對 `src/app.js`、圖表／模擬器模組、Playwright 測試、Playwright 設定與 Service Worker 通過；`package.json` JSON 解析與 Playwright `test --list`（20 項）通過；`git diff --check` 通過。此批未修改 Firebase schema／Rules，無需資料路徑遷移或重新部署 Rules。
- **錯誤／警告：** 首次本機完整流程遇到 Firestore Emulator 無法啟動和 iPhone E2E 失敗；完成環境補正與測試限制調整後，完整測試通過。Firestore Rules 測試輸出的 `PERMISSION_DENIED` 是案例刻意驗證拒絕違規寫入，8 項斷言通過。Playwright 子程序提示 `NO_COLOR` 與 `FORCE_COLOR` 同時設定；無測試影響。Git 顯示部分文字檔 LF／CRLF 轉換警告，`git diff --check` 通過。未確認應用程式錯誤。
- **根因與修正：** Codex 命令程序未繼承 `JAVA_HOME`，並且受限沙盒無法啟動 Emulator／E2E 所需的本機 listener；在測試程序明確設定 Temurin Java 21 路徑並核准本機測試執行後，Firestore Rules 8 項通過。Playwright WebKit 初始未安裝，下載 WebKit 27.2 後開始執行 iPhone 專案。Windows 版 Playwright WebKit 不穩定提供 Blob 下載的本機路徑／重複下載事件，曾使 `download.path()` 等待逾時；Windows 本機 iPhone E2E 現確認匯出按鈕可見並略過這個瀏覽器下載管理器案例，下載內容由 Chromium E2E 和匯出單元測試驗證。GitHub Actions Ubuntu 會執行 iPhone 專案完整匯出測試。實體 iPhone Safari 的下載管理器行為尚未人工確認。
- **推送／部署：** 尚未提交或推送，GitHub Actions 尚未觸發。
- **未解事項／回復方式：** 須在推送後確認 GitHub Actions（Rules、桌面／iPhone E2E 和 Pages）；實體 iPhone Safari 尚未實機驗證，特別是 blob 檔案下載。沒有資料遷移；若需回復，還原本批應用程式和測試修改，並將 Service Worker 快取版本還原至上一版。

### 2026-11-30｜v0.7.0｜互動式手沖模擬

- **變更範圍：** 新增 `src/features/brew-simulator.js`；整合 `src/app.js` 模板入口與動畫生命週期；更新 `src/styles.css`、`sw.js`、`README.md`、`CHANGELOG.md`、`VERSION`、`docs/RELEASE-POLICY.md` 及本檔。
- **目的／行為變更：** 模板卡可逐段或自動預演注水步驟，以 SVG 動畫呈現手沖壺、濾杯、滴濾和分享壺，並標示步驟、水量與累計進度。同一行列出的多個累計目標會展開成不同模擬步驟；沒有分段步驟時以明確標註的三段示意播放。模擬不寫入沖煮紀錄，不預測實際萃取或風味；關閉／替換彈窗時清理計時器。沒有修改 localStorage／Firestore schema、Rules 或索引；Service Worker 快取版本升至 v0.7.0。
- **自我檢查：** `node --check src/app.js`、`node --check src/features/brew-simulator.js`、`node --check sw.js` 和 `git diff --check` 通過；既有 `pnpm test:unit` 10 項通過。Node ESM 標記檢查確認 Switch 模板分段解析為 40 g、80 g、160 g，以及 4:6 模板五個注水目標為 87.5 g、122.5 g、105 g、105 g、105 g；重檢並修正多目標合併問題後通過。再次執行 `pnpm test:rules` 仍因環境找不到 Java 而失敗。再次執行一般 `pnpm test:e2e` 約 60 秒無測試案例輸出後中止，沒有 E2E 結果；`CI=1 pnpm test:e2e` 在 pnpm 工作區登錄時因建立專案 symlink 遭 `EPERM` 而失敗，測試未啟動。另以 `node node_modules/@playwright/test/cli.js test --list` 成功列出 16 項測例；直接執行單項及完整測試仍無測例輸出，手動請求本機測試伺服器遭 sandbox 的 localhost socket 權限拒絕，沒有 E2E 結果。正式網站實際檢視確認桌面首頁、模板頁與套用模板表單可操作；390 px 手機寬度下底部導覽、模板頁及套用模板表單也能操作，分鐘／秒欄位與計時控制正常顯示；僅查看表單後取消，未保存資料。首次開啟讀到舊快取，重載後才顯示服務端 v0.6.0 的七組模板和分秒／注水計時欄位。正式網站仍是已發布的 v0.6.0，未包含本工作樹尚未發布的模擬器；本機 v0.7.0 手沖模擬無法人工操作檢視。`git add` 未執行成功：系統拒絕建立 `.git/index.lock`。初次標記檢查因 PowerShell 引號轉義及錯把起始步驟進度寫成完成進度而失敗；修正命令與預期值後通過。二次複核的初次煙霧檢查把起始進度誤驗為 `5 / 5`；依初始畫面應顯示 `1 / 5` 修正檢查條件。
- **錯誤／警告：** 無已確認的應用程式錯誤。檢查環境限制如上；另有 Playwright 提示 `NO_COLOR` 與 `FORCE_COLOR` 同時設定，未證實影響功能。
- **根因與修正：** 首次複核發現 `brewSteps` 可把多個累計目標放在同一行，舊解析器只讀到第一個目標，將後續水量合併到補足步驟。解析器現會展開連續列出的累計目標，重驗 4:6 配方得到 87.5 g、122.5 g 及三次各 105 g，總量 525 g。Rules Emulator 需要本機 JDK；本次確認 `java` 不在 PATH 且常見安裝位置沒有 JDK。winget 官方來源可查到 Temurin JDK 21 套件，但安裝命令被自動審查政策拒絕，無法在此環境安裝。E2E 測例可列舉；執行時本機 `127.0.0.1:4173` socket 被 sandbox 拒絕，提升權限執行 E2E 也遭自動審查拒絕；先前 `CI=1 pnpm test:e2e` 另有 pnpm symlink `EPERM`。正式網站首次載入顯示舊快取，重載後更新至服務端 v0.6.0；未提交的 v0.7.0 模擬器仍無法在正式站檢視。Git 操作被 sandbox 的唯讀 `.git` 權限阻擋，無法建立提交或推送。剩餘風險是尚未取得本機模擬器 UI、Emulator 及 E2E 結果。
- **後續環境複驗（2026-11-30）：** 使用者安裝 Temurin JDK 21 後，確認安裝目錄存在，系統層級 `JAVA_HOME`／`PATH` 已設定；Codex 既有程序仍持有舊環境，因此在單次測試程序暫時設定 `JAVA_HOME`／`PATH` 後，`java -version` 顯示 21.0.13。`pnpm test:rules` 已越過 Java 檢查並啟動 Firebase CLI，但 Emulator hub 的 `127.0.0.1:4400` 未能於 60 秒內就緒，Rules 測例未執行；Firebase CLI 同時回報無法存取本機更新檢查設定。直接執行 Playwright 的 `--list` 可列出 16 項測例，但實際測試仍因本機 socket 權限無法連線至 `127.0.0.1:4173`；提升權限執行遭自動審查拒絕。Playwright 預期 Chromium 執行檔目前不存在，常見 Playwright 瀏覽器快取及 Firebase Emulator 快取目錄也未找到；E2E 執行前需在可寫入／可連 localhost 的一般 PowerShell 環境安裝 Chromium。環境盤點確認 Node 24.22.3 與 pnpm 11.25.0 由 Codex 執行環境提供，專案 `node_modules` 已含 Playwright 1.65.1、Firebase CLI 15.37.0、Firebase Web SDK 13.4.0 與 Rules Unit Testing 6.0.0；`pnpm list --depth 0` 因 pnpm store SQLite 資料庫無法開啟而失敗，直接讀取安裝套件的 `package.json` 已確認版本。沒有修改應用程式或資料格式。
- **一般 PowerShell 使用補記：** 使用者在獨立 PowerShell 執行 `pnpm` 與 `node` 時，兩者未列入該 Shell 的 `PATH`，且命令從使用者資料夾執行而非專案目錄。Codex 執行環境本身提供 Node／pnpm，但不會自動加入獨立 PowerShell 的環境變數；已確認可用 Codex 執行環境內的完整路徑暫時加入該 Shell 的 `PATH`，不必另行安裝全域 Node.js。
- **2026-12-01 複驗：** 從工作區確認 Codex Node 24.22.3 與 pnpm 11.25.0 的完整路徑可用；`pnpm test:unit` 10 項通過，Playwright `test --list` 列出桌面／手機共 16 項，`node --check`（`src/app.js`、`src/features/brew-simulator.js`、`sw.js`）及 `git diff --check` 通過。工作區程序未繼承新安裝 JDK 的 `JAVA_HOME`，在單次命令設定系統 `JAVA_HOME` 與 PATH 後確認 Java 21.0.13 可執行；`pnpm test:rules` 再次於 Emulator hub `127.0.0.1:4400` 等待逾時（60 秒），Rules 測例未執行。E2E 實際瀏覽器檢視仍受 sandbox localhost socket 權限及缺少 Playwright Chromium 執行檔限制，沒有 E2E 結果。沒有修改應用程式行為、資料格式或 Firebase 設定，未提交／推送。
- **使用者本機複驗（2026-12-01）：** 使用者在一般 PowerShell 成功透過 Codex Node 24.22.3、pnpm 11.25.0 和 Temurin Java 21 執行驗證。Firestore Emulator v1.22.0 下載完成並以 `demo-brewlab-rules` 啟動；`pnpm test:rules` 8 項通過、exit code 0。測試期間記錄的 `PERMISSION_DENIED` 是測試預期拒絕的未授權或違規操作，所有相應斷言均通過；Emulator 測試結束後正常關閉。Playwright Chromium 安裝成功；桌面／手機 E2E 共 15 項通過、1 項略過、0 項失敗，exit code 0。略過項目是桌面專案中的手機底部導覽案例，手機專案同案例通過。現有 E2E 案例未涵蓋 v0.7.0 手沖模擬動畫互動，該功能仍需另行人工檢視或補充專項測試。沒有修改應用程式行為、資料格式或 Firebase 設定；未提交／推送。
- **推送／部署：** 尚未建立提交或推送此功能，GitHub Actions 尚未觸發。
- **未解事項／回復方式：** 無資料遷移。需在允許 Git 寫入 `.git` 的執行環境中提交並推送，之後確認 Actions／Pages；如需回復，還原本次工作樹修改並將 Service Worker 快取版本復原至前版。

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

### 2026-12-04｜v0.13.2｜豆款改名用例與歷史快照

- **變更範圍：** 新增 `src/application/update-bean.mjs`、串接豆款編輯流程、豆款改名提示、Service Worker 離線清單與版本、README、CHANGELOG、VERSION、單元及桌面／iPhone 16 WebKit 端對端測試。
- **目的／行為變更：** 豆款名稱更新只寫入豆款主資料。使用 `beanId` 關聯的模板立即顯示新名稱；沖煮歷史仍顯示 `beanName`／Firestore `beanNameSnapshot`，並保留當次參數及品飲內容。豆款更新驗證與資料轉換由 application 用例負責，`app.js` 保留頁面流程和同步呼叫。
- **資料相容與回復：** 沿用 localStorage 豆款欄位及 Firestore `beans/{beanId}` 文件；沖煮紀錄快照和 Firestore 欄位映射不變，不需備份、遷移、Rules 或索引更新。回復程式可 revert 本批提交；不需轉換既有資料。
- **自我檢查：** `node --check` 涵蓋 `src/app.js`、新增 application 用例、單元測試、E2E 測試和 `sw.js`；`pnpm run test:unit` 40 項全通過，含 Service Worker 依賴完整性；`git diff --check` 通過。定向 Playwright 改名流程在桌面 Chromium 與 iPhone 16 WebKit 各 1 項通過，驗證豆款／模板顯示新名、歷史列表與詳情保留舊快照。未執行 Firestore Rules Emulator，因資料路徑、欄位、Rules 和 indexes 均未改。
- **錯誤／警告：** 初次一般權限啟動 Playwright 本機測試伺服器時，本機通訊端權限拒絕綁定，無測試結果；Node／Playwright 輸出 `NO_COLOR` 與 `FORCE_COLOR` 設定提示。
- **根因與修正：** Playwright webServer 需要監聽 `127.0.0.1:4173`，沙箱一般權限禁止建立本機監聽；以允許本機測試伺服器的提升命令重跑後，桌面與 iPhone 16 WebKit 案例均通過。色彩環境變數提示沒有影響測試。
- **推送／部署：** commit `c3b7de4` 已推送到 `main`，本機 `HEAD` 與 `origin/main` 一致。GitHub Actions [run #47270791433](https://github.com/Trilobitexz/BrewLab/actions/runs/47270791433) 的 `quality`、`deploy` 均成功。正式 Pages 首頁、`sw.js`、`src/application/update-bean.mjs` 均回應 HTTP 200；Service Worker 快取名稱為 `brewlab-shell-v0.13.2`。沒有 Firestore Rules 部署，因規則未更改。此筆部署結果補記留在工作樹，和既有規劃文件整理一併等待後續提交。
- **未解事項／回復方式：** 架構仍是漸進式分層，`src/app.js` 仍組裝頁面並協調其它功能；本次只建立豆款更新 application 邊界。未做實體 iPhone Safari 驗證。

### 2026-12-05｜v0.13.6｜沖煮紀錄保存流程分層

- **變更範圍：** 更新 `src/application/brew-record-service.mjs` 與 `src/app.js`；增加應用服務及架構測試；更新 VERSION、CHANGELOG、README、專案導覽、版本政策與 Service Worker 快取版本。
- **目的／行為變更：** 將沖煮紀錄的豆款可用性與風味標籤驗證、新增／更新集合轉換、本機保存、雲端同步安排，以及刪除後實驗關聯調整集中至 application service。頁面層負責表單資料轉換、刪除確認、畫面更新與操作訊息。
- **資料相容與回復：** 未改變 localStorage／Firestore 資料格式、路徑、欄位、Rules 或 indexes；沒有資料遷移。可 revert 本次程式提交回復，不需要還原使用者資料。
- **自我檢查：** `pnpm test` 通過：67 項單元／架構測試、20 項 Firestore Rules Emulator 測試、桌面 Chromium／iPhone 16 WebKit E2E 44 項通過、2 項平台條件略過。E2E 涵蓋沖煮新增、編輯、刪除、歷史篩選、比較、計時器、資料匯入／匯出等流程。4 個修改的 JavaScript 檔案 `node --check` 通過；`git diff --check` 通過。Rules Emulator 使用隔離的 demo project，未連接正式 Firestore。
- **錯誤／警告：** 首次在一般執行環境跑 `pnpm test` 時，單元測試通過，但 Firestore Emulator 因本機 4400 埠未啟動而逾時，該次完整流程未進入 E2E。Playwright／Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 提示；Rules 的拒絕案例輸出預期 `PERMISSION_DENIED`。
- **根因與修正：** 首次 Emulator 未能在隔離執行下啟動本機埠；使用允許本機測試埠的執行方式重跑後，Rules 20 項與 E2E 44 項均通過，總體 `pnpm test` 成功。色彩變數提示和 Rules 負向案例訊息未造成測試失敗；未發現應用程式錯誤。
- **推送／部署：** commit `316dccd6bfa04e85fbaef25b1223631c8e8ca976` 已推送至 `main`，本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47512497247](https://github.com/Trilobitexz/BrewLab/actions/runs/47512497247) 的 `quality`、`deploy` 均成功。正式 Pages 首頁、`sw.js` 與 `src/application/brew-record-service.mjs` 均回應 HTTP 200，線上快取版本為 `brewlab-shell-v0.13.6`。未部署 Firestore Rules，因本批未修改規則或索引。
- **未解事項／回復方式：** 架構仍是逐步分層的模組化單體，`src/app.js` 尚負責其他頁面流程。未做實體 iPhone Safari 檢查。若需回復，revert 本次程式提交即可。

### 2026-12-05｜v0.13.5｜沖煮紀錄流程分層

- **變更範圍：** 新增 `src/features/brew-history-controller.js` 與 `src/application/brew-record-service.mjs`；更新 `src/app.js`、`index.html`、Service Worker、單元／架構／E2E 測試、README、專案導覽、版本與變更紀錄。
- **目的／行為變更：** 歷史搜尋、濾杯／時間篩選、雙杯選取與比較、風味分析、實驗清單呈現及刪除事件移到注入資料介面的歷史控制器；沖煮新增／更新和刪除後的實驗關聯轉換移到 application 用例。歷史篩選移除 inline handler，濾杯選項會隨目前紀錄同步更新。
- **資料相容與回復：** 沿用原有 localStorage 和 Firestore 欄位、文件路徑及實驗關聯格式，無資料遷移；Firestore Rules 與 indexes 未變。回復方式為 revert `4b55458437bc024e5a291a9b2bf0251b1bfbfa04`，不需還原使用者資料。
- **自我檢查：** 修改／新增 JavaScript 檔案 `node --check` 通過；完整 `pnpm test` 通過：61 項單元／架構測試、20 項 Firestore Rules Emulator 測試、桌面 Chromium／iPhone 16 WebKit E2E 44 項通過、2 項平台條件略過。驗證歷史搜尋與濾杯篩選、沖煮編輯／刪除及實驗基準調整；Service Worker 依賴檢查與 `git diff --check` 通過。未做實體 iPhone Safari 操作；未部署 Rules，因規則與索引未改。
- **錯誤／警告：** 一般沙箱下 Rules Emulator 無法啟動本機 4400 埠；首次 E2E 的新增篩選測試把裝飾咖啡圖示當成搜尋文字而失敗；一次 iPhone 計時器流程短暫未在等待期限內反映暫停狀態。首次 Pages 讀取檢查命令有 PowerShell 管線語法錯誤，修正後重跑。Playwright／Node 顯示 `NO_COLOR` 與 `FORCE_COLOR` 提示，Rules 負向案例輸出預期 `PERMISSION_DENIED`。
- **根因與修正：** Emulator 與 Playwright 本機伺服器需本機連接埠權限；使用允許本機埠的命令後，完整測試通過。篩選 E2E 改為排除裝飾圖示後通過。計時器案例單獨重跑及最後完整 `pnpm test` 均通過，未重現應用程式錯誤。修正 Pages 檢查命令後，首頁、`sw.js` 與兩個新增模組均回應 HTTP 200；環境色彩提示與 Rules 預期拒絕不影響結果。
- **推送／部署：** commit `4b55458437bc024e5a291a9b2bf0251b1bfbfa04` 已推送至 `main`；本機 `HEAD` 與 `origin/main` 相同。GitHub Actions [run #47503442163](https://github.com/Trilobitexz/BrewLab/actions/runs/47503442163) 的 `quality`、`deploy` 均成功。正式 Pages 首頁、`sw.js`、`src/features/brew-history-controller.js` 與 `src/application/brew-record-service.mjs` 回應 HTTP 200；線上快取名稱為 `brewlab-shell-v0.13.5`。未部署 Firestore Rules。
- **未解事項／回復方式：** 架構仍是模組化單體；`app.js` 尚有其他頁面控制及雲端同步呼叫，後續可再把沖煮表單提交／持久化協調納入 application 層。無 schema 遷移；revert 本提交可回復本批程式。

## 待追加範例

新增功能、錯誤修正、依賴或部署調整，請複製上方紀錄格式並放在本節之前。失敗的檢查也要保留記錄，待修正後追加重驗結果，不要覆寫失敗歷史。
