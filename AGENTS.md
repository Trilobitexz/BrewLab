# BrewLab 維護規範

開始工作前先讀本檔、`README.md`、`VERSION`、`docs/RELEASE-POLICY.md` 和 `docs/MAINTENANCE-LOG.md`。先查 `git status` 與差異，只處理本次任務相關修改並保留使用者既有變更。

## 每批修改的必要步驟

1. 依 `docs/RELEASE-POLICY.md` 判斷是否需要更新 `VERSION`；使用者可見的修正與功能都要更新 `CHANGELOG.md`。
2. 在 `docs/MAINTENANCE-LOG.md` 增加一筆紀錄，列出日期、版本、修改範圍、檢查項目、實際結果、錯誤根因／解法（若有）及 GitHub Actions 部署結果。沒有錯誤時明記「無」。不可只寫預計或尚未執行的檢查。
3. 至少執行 `git diff --check`。JavaScript 有修改時，對修改檔案執行 `node --check <file>`。介面改動要檢查相應畫面與操作；Firebase 資料／規則改動要驗證對應資料路徑、欄位和安全規則。沒有執行的檢查要明確標示。
4. 檢查完整差異後，提交並推送到 `main`（使用者已授權自動推送），然後確認本機與 `origin/main` 一致，以及 GitHub Pages Actions 結果。若執行環境、審查或 GitHub 阻擋，記錄實際原因，不要聲稱已推送或部署。

## 資料、安全和文件

- 修改資料模型前先追蹤 localStorage、Firestore Repository、`firestore.rules` 和 indexes 的欄位映射；需要遷移時記錄舊／新格式、備份及回復方式。
- 不把 Firebase Admin SDK、服務帳號憑證、access token 或其他秘密寫入程式碼、README、截圖或維護紀錄。錯誤紀錄需移除使用者識別與敏感資料。
- README 描述目前已實作行為；規劃中的 AI、Functions、Emulator 整合不可寫成已完成。
- 一個維護紀錄項目對應一個有明確範圍的變更／提交；錯誤須記錄發現位置、根因、修正、重驗結果與剩餘風險。
