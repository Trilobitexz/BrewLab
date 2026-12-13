# BrewLab 維護規範

開始工作前先讀本檔、[`docs/AGENT-HANDOFF.md`](docs/AGENT-HANDOFF.md)、`README.md`、`VERSION`、`docs/RELEASE-POLICY.md` 和 `docs/MAINTENANCE-LOG.md`。先查 `git status` 與差異，只處理本次任務相關修改並保留使用者既有變更。

## 每批修改的必要步驟

1. 依 `docs/RELEASE-POLICY.md` 判斷是否需要更新 `VERSION`；使用者可見的修正與功能都要更新 `CHANGELOG.md`。
2. 在 `docs/MAINTENANCE-LOG.md` 增加一筆紀錄，列出日期、版本、修改範圍、檢查項目、實際結果、錯誤根因／解法（若有）及 GitHub Actions 部署結果。沒有錯誤時明記「無」。不可只寫預計或尚未執行的檢查。
3. 至少執行 `git diff --check`。JavaScript 有修改時，對修改檔案執行 `node --check <file>`。介面改動要檢查相應畫面與操作；Firebase 資料／規則改動要驗證對應資料路徑、欄位和安全規則。沒有執行的檢查要明確標示。
4. 檢查完整差異後，通常提交並推送到 `main`（使用者已授權自動推送），然後確認本機與 `origin/main` 一致，以及 GitHub Pages Actions 結果。若本批只有 `CHANGELOG.md`、`docs/MAINTENANCE-LOG.md` 等紀錄檔的小幅文字補記，且不影響程式執行、部署、安全或使用者操作，可先留在工作樹，併入下一個版本／程式提交，不必單獨推送。涉及程式、部署、安全或需要即時對外說明的修改仍依需要推送。若執行環境、審查或 GitHub 阻擋，記錄實際原因，不要聲稱已推送或部署。

## UI 與視覺規範

- 新增或修改介面前遵循 [`docs/UI-GUIDELINES.md`](docs/UI-GUIDELINES.md)，共用圓角、間距、內距與字級優先使用 `src/theme.css` 的 CSS tokens。
- 元件需有不同尺寸時依角色使用既有 token 層級；新增例外值要在元件 CSS 註明原因，避免再散落無語意的魔術數字。
- 介面修改需檢查桌面與 iPhone 寬度、淺／深色、文字換行、卡片內距和橫向溢出；不要用縮小主要文字來補救版面問題。

## 資料、安全和文件

- 修改資料模型前先追蹤 localStorage、Firestore Repository、`firestore.rules` 和 indexes 的欄位映射；需要遷移時記錄舊／新格式、備份及回復方式。
- 跨功能的單位、時間、烘焙日、評分、資料快照與同步業務規則依 [`docs/DOMAIN-RULES.md`](docs/DOMAIN-RULES.md)；若改變口徑，連同程式、測試及使用者說明一併更新。
- 不把 Firebase Admin SDK、服務帳號憑證、access token 或其他秘密寫入程式碼、README、截圖或維護紀錄。錯誤紀錄需移除使用者識別與敏感資料。
- README 描述目前已實作行為；規劃中的 AI、Functions、Emulator 整合不可寫成已完成。
- 一個維護紀錄項目對應一個有明確範圍的變更／提交；錯誤須記錄發現位置、根因、修正、重驗結果與剩餘風險。
