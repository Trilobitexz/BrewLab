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
