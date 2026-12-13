# 版本與發佈規則

## 版本來源

根目錄 `VERSION` 是 BrewLab 應用程式的唯一版本號來源，使用 `MAJOR.MINOR.PATCH` 格式。本次將版本設定為 `1.0.0`，作為首個穩定版基線；此前 `0.21.6` 的資料結構與使用流程保持相容，沒有資料遷移。版本標記不表示 GitHub Release 或 tag 已建立。不以 Git commit 數量當版本號，也不需要為每個 commit 建 Git tag。

## 何時升版

### `0.x` 開發階段

- **PATCH**（例如 `0.4.0` → `0.4.1`）：修正缺陷、改善可用性、文件或部署維護，且不新增主要功能、不破壞既有資料格式。
- **MINOR**（例如 `0.5.0` → `0.6.0`）：加入完整功能或影響資料／API／Firestore 規則的新能力。即使尚未 `1.0.0`，破壞既有資料的變更也要升 MINOR，並提供遷移說明。
- **MAJOR** 在 `0.x` 保留不使用；達到穩定的 `1.0.0` 後，遇到無法向下相容的資料格式、主要操作流程或部署契約變更才升 MAJOR。

### `1.0.0` 之後

- **MAJOR**：移除或改變既有使用方式、資料格式或 API，造成使用者／整合方需要遷移。
- **MINOR**：向下相容的新功能。
- **PATCH**：向下相容的缺陷修正、文件與非功能維護。

若同一批變更同時符合多個級別，採最高級別。純文字更正等細微文件修改可不升版，但仍要留維護紀錄；整理到可辨識的一批文件更新時再做 PATCH。

小幅、純文字的 `CHANGELOG.md` 或 `docs/MAINTENANCE-LOG.md` 補記若不影響應用程式、部署、安全或使用者操作，可暫留工作樹，等下一次功能／版本提交時一併推送；不需要為此單獨建立提交或觸發部署。若紀錄涉及需要及時公開的部署事故、安全事件或使用者影響，仍應即時更新並推送。

## 每批變更的記錄要求

1. 先確認 `git status`、`VERSION`、`CHANGELOG.md` 和 `docs/MAINTENANCE-LOG.md`。
2. 對使用者可見的功能、缺陷、安全或相容性變更，在 `CHANGELOG.md` 的 `Unreleased` 區段記錄。發佈時將該區移到版本標題並補日期，再建立新的空 `Unreleased` 區段。
3. 每批程式、設定或文件更新都在 `docs/MAINTENANCE-LOG.md` 留一筆自我檢核紀錄。記錄實際跑過的檢查、錯誤及部署狀態；沒有錯誤也明寫「無」。
4. 升版時同步更新 `VERSION`、`CHANGELOG.md`、維護紀錄與 README 版本資訊。若未正式建立 tag，不可宣稱已發佈該 tag。
5. 先執行適用的自我檢查，再提交推送；推送後核對 `HEAD` 與 `origin/main`，並確認 Pages Actions 的部署結果。

## 資料格式與 Firebase 變更

修改 localStorage 結構、Firestore 欄位或 Security Rules 前：

- 說明舊 schema 與新 schema，以及是否向下相容。
- 設計讀取舊資料、遷移、備份與失敗回復方法；不可以直接清除使用者資料。
- 一併檢視 `src/infrastructure/firebase/user-data-repository.js`、`firestore.rules` 和 `firestore.indexes.json`。
- 記錄 Firebase Rules／索引驗證方式與實際部署結果。只有靜態頁面部署成功，不代表 Firestore 規則驗證已通過。

## Commit 與部署

建議使用 Conventional Commits 前綴：`feat:`、`fix:`、`docs:`、`refactor:`、`security:`、`chore:`。每個提交保持一個可理解的變更範圍。推送到 `main` 會觸發 GitHub Pages workflow；工作流程失敗時，先記錄錯誤與根因，再修正和重跑。不要把 access token、Firebase 私密金鑰或個人資料放進提交或紀錄。

## 合併前檢查表

- [ ] `VERSION` 與變更級別已判斷；需要時已升版。
- [ ] `CHANGELOG.md` 更新（純內部變更可註明不影響使用者）。
- [ ] `docs/MAINTENANCE-LOG.md` 有完整實際檢查結果與錯誤紀錄。
- [ ] `git diff --check` 通過，JavaScript 語法檢查通過。
- [ ] 受影響畫面／流程已做適用的手動檢查。
- [ ] Firebase schema／規則／索引改動已另行驗證。
- [ ] 已推送，`origin/main` 與本機提交一致。
- [ ] GitHub Pages Actions 結果已查核並記錄。
