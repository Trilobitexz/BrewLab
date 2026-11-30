# 變更紀錄

此檔案記錄使用者可感知的功能、修正、安全與相容性變更。版本規則與發佈流程見 [`docs/RELEASE-POLICY.md`](docs/RELEASE-POLICY.md)。修改、檢查和錯誤細節另記於 [`docs/MAINTENANCE-LOG.md`](docs/MAINTENANCE-LOG.md)。

## [Unreleased]

### Added

- 無。

## [0.3.0] - 2026-11-30

### Added

- 新增登入後的本機資料匯入預覽，可略過未修改示範資料、去除重複、重編衝突 ID 並保留豆款／模板關聯；匯入前保護既有雲端文件。
- 新增咖啡豆封存與恢復，保留既有沖煮歷史關聯。
- 新增封存豆款的模板提示與沖煮選擇保護，避免沿用已封存豆款作為新紀錄。
- 新增靜態 App Shell 的 Service Worker 快取與離線狀態提示。
- 新增本機匯入單元測試及 Firestore Security Rules Emulator 測試，並要求 Pages 部署先通過測試。

### Changed

- Firestore Rules 接受向下相容的選填豆款封存時間，並驗證感官評分為 1–5 的整數。

## [0.2.0] - 2026-11-30

### Added

- 新增沖煮詳情、四項感官評分雷達圖及同豆前次紀錄比較。
- 新增烘焙天數狀態標籤和全新 Firebase 帳號安全匯入示範資料功能。
- 新增常見梯形濾杯與 Clever Dripper 選項，以及可加入主畫面的 PWA manifest。

### Changed

- 首次未登入預設資料標註為本機範例體驗；加入雲端資料前先確認目標帳號資料為空。

## [0.1.0] - 2026-11-30

### Added

- 建立響應式繁體中文手沖紀錄 SPA，支援總覽、沖煮歷史、咖啡豆、模板、知識庫及設定。
- 加入 Google 登入、Firestore 個人資料路徑、使用者隔離安全規則和 Pages 自動部署。
- 加入咖啡知識搜尋、分類、收藏、學習路徑、術語、比較及規則式沖煮疑難排解。
- 加入對話框鍵盤焦點管理、背景 inert、導覽語意和螢幕閱讀器狀態提示。

### Changed

- 使用 GitHub Pages artifact v4 部署靜態網站。
- 建立版本政策與維護檢核紀錄流程。
- 新增完整 README，說明架構、功能、資料同步和開發自我檢核方式。
