# BrewLab 專案資料導覽

本頁說明程式、靜態內容、測試、Firebase 設定和文件的歸屬。各區已按用途分類；新增檔案時先放入對應區域，避免把應用程式資料、測試資料和規劃文件混在一起。

## 程式與靜態內容

| 位置 | 放置內容 |
|---|---|
| 專案根目錄 | 網站入口 index.html、PWA manifest.json、Service Worker sw.js、VERSION、README／變更紀錄，以及部署和套件設定。這些檔案被 GitHub Pages workflow、相對網址或 Service Worker scope 直接引用。 |
| src/domain/ | 純業務規則與資料集合轉換；不匯入瀏覽器 API、Firebase SDK 或其他應用模組，由 application 用例協調呼叫。 |
| src/application/ | 跨模組的應用用例，例如帳號生命週期與匯入協調、雲端同步、雲端記錄寫入協調、資料狀態、豆款／模板驗證與狀態更新，以及沖煮紀錄和實驗分組的驗證。本機保存與 Firebase Repository 透過注入介面提供；此層不直接依賴 Firebase SDK 或瀏覽器 DOM。 |
| src/core/ | Firebase client 設定、預設值、匯入規劃、模板資料合併及待同步佇列等核心規則；不直接存取瀏覽器儲存空間。 |
| src/data/ | 隨網站發佈的靜態內容：咖啡知識、比較資料、示範豆款／模板／沖煮。這些是產品內容與體驗資料，不是使用者的私人紀錄。 |
| src/features/ | 使用者可操作的功能和畫面模組，例如儀表板與捲動淡入、設定偏好、帳號工作階段與同步狀態、資料備份管理、沖煮表單／詳情／編輯、實驗分組、歷史／目錄／知識頁控制器與 view、彈窗生命週期、階層式風味描述、計時、比較、匯出、圖表、驗證和無障礙控制。控制器透過注入介面讀取目前狀態或呼叫用例；總覽和實驗室有獨立 CSS。 |
| src/infrastructure/firebase/ | Firebase 初始化、Google Authentication 和 Firestore Repository 欄位映射。 |
| src/infrastructure/browser/ | 瀏覽器儲存 Repository；管理 localStorage 的資料讀寫、既有模板遷移和本機匯入快照。 |
| src/shared/ | 日期、單位、偏好正規化等跨功能共用工具。 |
| tests/ | 單元測試、Firestore Rules 測試及 Playwright 端對端流程；測試資料留在測試檔或測試專用輔助檔。 |
| 根目錄 Firebase 設定 | firestore.rules、firestore.indexes.json、firebase.json 及 Firebase 專案設定。和應用程式資料分開版本管理。 |
| 根目錄網站素材 | `coffee-bean.jpg` 是頂部品牌標記，`coffee-bean.svg` 用於網站圖示、關於頁及 PWA；`index.html`、`manifest.json`、`sw.js` 和 Pages 部署流程有實際引用。刪除或移動前先查所有引用。 |
| scripts/ | Graphify 產品互動圖與 README 靜態 SVG 的本機產生工具；不進入網站執行流程。 |
| docs/images/ | README 使用的 Graphify 架構 SVG，來源為 `graphify-out/graph.json`。 |

使用者的豆款、模板、沖煮、實驗和偏好由 localStorage／Firestore Repository 處理，不應放入 src/data/ 或提交到 Git。src/data/ 的示範資料只用於預覽和明確的匯入操作。

## 文件索引與權責

| 文件 | 用途與權責 |
|---|---|
| [專案 README](../README.md) | 目前功能、執行方式、測試、Firebase 設定與部署方式；描述已實作行為。 |
| [AGENT 接手指南](AGENT-HANDOFF.md) | 架構邊界、不得誤刪的入口／相容模組、Graphify 快照狀態和接手檢查方式。 |
| [最終系統規格書](planning/FINAL-SYSTEM-SPEC.md) | 目前需求、操作流程、技術架構、資料結構、驗收條件及明確限制；是開發與驗收依據。 |
| [系統規劃書](planning/系統規劃書.md) | 原始需求與課程規劃來源，保留需求脈絡；與現況不同時以最終系統規格書和程式為準。 |
| [系統架構決策](planning/系統架構決策.md) | 初期架構取捨與理由，作為歷史決策記錄；現行架構以 README、程式及最終系統規格書為準。 |
| [咖啡資料來源研究](planning/咖啡資料來源研究.md) | 配方引用、外部資料來源與授權注意事項；研究內容不代表已接入外部服務。 |
| [版本與發佈規則](RELEASE-POLICY.md) | 版號、資料相容、遷移及發佈流程。 |
| [基礎領域規則](DOMAIN-RULES.md) | 單位、時間、烘焙日、評分、驗證、同步和呈現口徑。 |
| [維護、自我檢核與錯誤紀錄](MAINTENANCE-LOG.md) | 每批修改的實際檢查、錯誤和部署紀錄。 |
| [Graphify 圖譜與更新方式](GRAPHIFY.md) | 圖譜範圍、工具版本、更新命令和判讀限制。 |

規劃資料只保留原始需求／架構來源、最終規格與咖啡資料研究。已實作的第一階段設計合併至最終規格；舊版架設步驟與功能構想清單已移除，最新操作方式統一見專案 README。維護紀錄中的舊路徑只作歷史記錄，不代表目前仍有該文件。

## 移動根目錄檔案前

不要只因檔案類型相同就搬動網站入口、manifest、Service Worker 或公開素材。移動前須同步檢查 index.html、manifest.json、sw.js、GitHub Pages workflow、Playwright 設定與所有相對匯入／網址，並更新快取清單與適用的驗收流程。規劃文件可整理到 docs/planning/，不需要改變網站執行路徑。
