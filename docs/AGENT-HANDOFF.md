# BrewLab 開發 Agent 接手指南

本文件提供後續開發者／Agent 快速接手所需的架構脈絡、模組邊界、資源判斷和檢查方式。變更前仍須遵循根目錄 [`AGENTS.md`](../AGENTS.md)，並確認 `git status` 與完整差異；不要重設或覆蓋工作樹中已存在的修改。

## 建議閱讀順序

1. [`AGENTS.md`](../AGENTS.md)：維護、版本、資料安全、介面和推送規範。
2. [`README.md`](../README.md)：目前已實作功能、執行、測試與部署說明。
3. [`VERSION`](../VERSION)、[`RELEASE-POLICY.md`](RELEASE-POLICY.md)、[`MAINTENANCE-LOG.md`](MAINTENANCE-LOG.md)：版本和近期變更證據。
4. 依工作範圍閱讀 [`planning/FINAL-SYSTEM-SPEC.md`](planning/FINAL-SYSTEM-SPEC.md)、[`DOMAIN-RULES.md`](DOMAIN-RULES.md)、[`UI-GUIDELINES.md`](UI-GUIDELINES.md)、[`GRAPHIFY.md`](GRAPHIFY.md)。

文件權責與原始需求來源見 [`docs/README.md`](README.md)。規劃中的能力不應描述為已實作；目前沒有 AI／Gemini、Cloud Functions 或整體 Firebase 帳號刪除功能。

## 架構與資料邊界

BrewLab 是原生 ES Modules 的分層模組化單體，沒有前端 bundler 或伺服端應用程式。`index.html` 提供靜態入口，GitHub Pages 發佈網站；Firebase Authentication 與 Firestore 提供 Google 登入和使用者雲端資料。

| 層 | 位置 | 責任與依賴方向 |
|---|---|---|
| Composition Root | `src/app.js` | 組裝狀態、Repository、application 用例和頁面控制器；高連結是組裝責任的結果，不應只因檔案大或 Graphify 排名高而拆除。 |
| Domain | `src/domain/` | 沖煮、實驗與資料契約等純規則；不依賴 DOM、Firebase 或 infrastructure。 |
| Application | `src/application/` | 帳號生命週期、同步、匯入、目錄、沖煮和實驗用例；以注入介面連接保存服務。 |
| Core | `src/core/` | 預設值、範本庫合併、匯入規劃、版本衝突和待同步 outbox 規則。 |
| Features | `src/features/` | 頁面控制器、view、互動元件及功能專屬樣式；控制器協調互動，view 呈現 HTML。 |
| Infrastructure | `src/infrastructure/` | `browser/local-data-repository.js` 處理本機儲存；`firebase/` 處理 SDK、Auth 和 Firestore 路徑／欄位映射。 |
| Shared / Data | `src/shared/`, `src/data/` | 通用格式／單位／偏好工具；靜態知識和示範資料。不可把使用者資料寫進 `src/data/`。 |

使用者資料生命週期、同步衝突和逐筆刪除涉及 `localStorage`、`src/infrastructure/firebase/user-data-repository.js`、`firestore.rules`、`firestore.indexes.json` 及備份格式。修改資料前依 [`DOMAIN-RULES.md`](DOMAIN-RULES.md) 全路徑追蹤；不可把刪除應用程式文件等同清除 Firebase 帳號或使用者資料。

## 特殊入口和相容界面

- `index.html` 直接載入 `src/app.js`、`src/features/accessibility.js`、`src/features/scroll-reveal.js` 和 `src/features/theme-controller.js`。這幾個檔案不一定有一般 ES module 的入向 import；須把 HTML `<script>` 當成正式入口檢查。
- `src/features/catalog-controller.js` 組裝豆款與模板控制器，`catalog-view.js` 重新匯出拆分後的 views。相容 view 仍被測試使用，也是註明的穩定匯入介面；移除前先更新所有呼叫端、測試和文件，不能只依「產品程式沒有 import」判斷為廢檔。
- `src/features/recipe-localization.js` 依內建模板 ID 提供英文檢視。編輯欄位若未改值，儲存原始模板文字；使用者自訂模板、豆名、筆記和自由輸入都保留原文。新增語系資源時更新 `src/data/locales/`、`en-US.js` 匯總、Service Worker 資源清單和相關翻譯檢查。
- `sw.js` 的 App Shell 清單和 `.github/workflows/deploy-pages.yml` 的部署複製清單都會影響實際發佈。新增／移除執行模組或靜態資源時，連同 HTML、Service Worker、Pages workflow、測試及 README 的資源樹一起核對。

## 資源盤點與刪除準則

目前沒有確認可安全刪除的已追蹤產品資源：

- `coffee-bean.jpg` 用於 `index.html` 頂部品牌標記，並列於 Service Worker 與 Pages 複製清單。
- `coffee-bean.svg` 用於網站 favicon、About 標記和 `manifest.json` PWA 圖示，也列於快取與部署清單。
- `src/features/accessibility.js`、`scroll-reveal.js`、`theme-controller.js` 是 HTML 直接載入的入口模組。
- `catalog-view.js` 是被測試使用的相容匯出入口；Graphify 原生完整 HTML，以及由 Graphify 快照篩選產生的產品 HTML／報告，由 `docs/GRAPHIFY.md` 和 README 連結，供架構瀏覽。

本次資源盤點沒有刪除已追蹤產品檔；只清除了 Graphify 更新時自動建立、已被忽略且可由 Git 歷史還原的舊日期備份。忽略清單中的 `firebase.local.json`、Graphify 本機狀態和快取不是可分享的產品資源；不要加入 Git，也不要為了清理追蹤它們。若將來確定資源無引用，先查 HTML、ES module imports、CSS URL、Service Worker、manifest、Pages workflow、測試和文件，再以 `git diff --check` 及受影響流程確認刪除安全。

## 架構檢視結論與拆分判斷

目前分層邊界已可辨識，`tests/architecture.test.mjs` 覆蓋相對 import、分層依賴與循環檢查；沒有足夠證據支持現在做全域改寫。`app.js` 是 Composition Root，`catalog-*` 包裝器維持協調／相容用途，沖煮記錄已有 view、controller 和 application service 邊界，應先維持現狀。

要考慮拆分某模組時，先找到具體痛點：不同修改原因互相干擾、依賴方向被破壞、某個用例無法隔離驗證，或單一職責開始有獨立生命週期。先為小範圍提出職責和資料流，再做漸進拆分並保留相容入口；不要只依行數、Graphify 的 edge 數或「看起來很大」拆檔。

2026-12-13 重新產生 Graphify 後，完整圖的來源 commit 為 `3d9d80d1`，產品圖來源為 `3d9d80d15292a3db918b50ad903782906cea732e`；完整圖有 799 節點、2,043 邊、33 群集，其中 175 條邊為推論；產品圖有 83 個檔案、573 節點、1,578 邊。`graphify cycles --json` 回傳空陣列。完整圖最高連結為 `escapeHtml()`（65）、`createBrewRecordController()`（42）、`translateText()`（38）、`getLocale()`（25）；產品圖的 `app.js` 為 126。這些符合共用 escaping、語系服務與 Composition Root 的用途，不構成單獨拆分理由。這些數值只描述該 commit；每次使用前仍要比較圖譜 `Built from commit` 與 `git rev-parse HEAD`，改碼後依 [`GRAPHIFY.md`](GRAPHIFY.md) 更新並回看原始碼。

Graphify 抽取時未分類 5 個設定／規則檔，另有 9 個程式檔沒有可抽取符號；社群標籤自動依群集中心重新命名 7 個，沒有執行會呼叫 LLM 的 `graphify label`。Graphify 是程式碼索引，不是測試或部署門檻。

## 常用驗證與變更檢查

- 文件／程式差異：`git diff --check`；JavaScript 改動逐檔 `node --check <file>`。
- 分層及循環規則：`pnpm test:unit` 內含 `tests/architecture.test.mjs`；單獨執行時可用 `node --test tests/architecture.test.mjs`。
- 靜態 UI 操作流程：`pnpm test:e2e`（需 Playwright Chromium、WebKit）。
- Firestore Rules：`pnpm test:rules`；登入與雲端隔離流程：`pnpm test:firebase-session`（需 Java、Emulator 和 Playwright）。Rules 只在本批更改 Firestore 資料結構、安全規則或索引時執行對應驗證。
- Graphify 是可選架構索引，不是網站建置依賴或 CI 品質門檻；更新前檢查版本、快照來源 commit 和工作樹狀態，依 [`GRAPHIFY.md`](GRAPHIFY.md) 執行。`pnpm graphify:product` 更新 README 所連結的產品互動 HTML 和摘要；完整互動 HTML 由 `graphify update` 產生。
- UI 變更另依 `AGENTS.md` 檢查桌面／手機、深淺色、換行與溢位；不能用語法或單元檢查取代畫面驗收。

執行範圍和實際結果記在 [`MAINTENANCE-LOG.md`](MAINTENANCE-LOG.md)，推送／Actions 狀態只能在查證後記錄。
