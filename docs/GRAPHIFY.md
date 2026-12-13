# Graphify 架構圖維護

## 用途與範圍

Graphify 是開發期的程式碼索引和架構瀏覽工具。`graphify-out/` 保存可審閱、可比較的專案快照：完整 `graph.json`、`GRAPH_REPORT.md`、`graph.html` 與 `manifest.json`。另外提供 `product/` 生產程式視圖，只保留 `src/`、`index.html` 與 `sw.js` 範圍的節點和兩端都在該範圍內的關係，並依程式目錄分層上色。快照納入 Git，讓維護者可在 GitHub 查看和追蹤架構變化；它不參與 BrewLab 網站的建置、執行或 GitHub Pages 部署，也不是應用程式依賴。

此專案以 Graphify CLI **0.9.127** 建立和驗證快照。請從 [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) 依上游文件安裝 CLI；不要把個人電腦的安裝路徑、執行器目錄或使用者設定提交到專案。更新前先用 `graphify --version` 確認版本。網站端的測試／部署不需安裝 Graphify。

目前索引使用本機程式碼抽取，不執行 LLM 語意抽取；文件和圖片不納入索引。`.graphifyignore` 排除 GitHub Actions YAML，避免工作流程語法被誤判為產品模組；`.gitignore` 排除本機快取與暫存狀態。由於部分測試檔不會被 Graphify 抽取成符號，圖譜不能取代單元、Rules 或 E2E 測試。

## 更新與檢查

在專案根目錄執行。程式結構修改應先提交，再重建圖譜，確保報告中的 `Built from commit` 對應實際被索引的程式版本。

```powershell
graphify --version
graphify update . --force
graphify cycles --json
graphify god-nodes --json --top 20
pnpm graphify:product
pnpm graphify:readme-image
git diff --check
```

`update` 會一併產生報告與互動圖，程式碼抽取不需 LLM。`pnpm graphify:product` 從完整快照產生分層產品互動圖；`pnpm graphify:readme-image` 取同一份 Graphify JSON，輸出可嵌入 README 的靜態 SVG 符號網絡圖。只有在既有圖譜上需要單獨重分群時，才額外使用 `graphify cluster-only . --no-label`；該命令的報告會標示 corpus file stats unavailable，因此一般更新流程不需要再跑一次。檢查輸出後，只提交完整視圖的 `graph.json`、`GRAPH_REPORT.md`、`graph.html`、`manifest.json`，以及產品視圖的 `product/graph.html`、`product/PRODUCT_REPORT.md` 和 `docs/images/graphify-product-architecture.svg` 等可分享快照；不要提交 `graphify-out/product/graph.json`、`graphify-out/cache/`、`.graphify_analysis.json`、`.graphify_build.json`、`.graphify_build_state.json`、`.graphify_partition_cache.json`、`.graphify_root` 或 `.graphify_labels*` 等本機／暫存狀態。特別是 `.graphify_root` 會保存本機絕對路徑。若 CLI 版本升級，先比對報告和節點／關係變化，再更新本文件的已驗證版本。

產品視圖由 `scripts/build-graphify-product-view.mjs` 從完整快照篩選，不重新抽取程式，也不呼叫 LLM；`pnpm graphify:product` 會產生 `product/graph.html` 與 `PRODUCT_REPORT.md`。中間 JSON 只在輸出 HTML 時暫存，成功後即刪除。完整圖譜保留測試、文件與工具節點作全貌查詢；產品視圖排除它們以降低視覺雜訊。更新完整圖譜後要重新執行此命令。社群語意標籤若需重命名，`graphify label` 會使用已設定的 LLM 後端；不得在未檢查後端與資料傳送範圍前執行。

## 可瀏覽的產物

- [完整互動圖](../graphify-out/graph.html)：含測試與開發工具節點的全專案視圖。
- [產品程式互動圖](../graphify-out/product/graph.html)：依 Runtime Shell、Composition Root、Domain、Application、Features、Infrastructure、Core、Shared、Data 分層著色。
- [產品程式摘要](../graphify-out/product/PRODUCT_REPORT.md)：列出代表檔案數、節點／關係數與高連結節點。
- [README 靜態程式圖](images/graphify-product-architecture.svg)：將產品圖中的符號點與關係線依來源層分組，方便在 GitHub README 預覽。

互動 HTML 透過外部 CDN 載入圖形函式庫，因此瀏覽需要網路；請下載後以瀏覽器開啟。GitHub 的程式碼檔案檢視器不會執行 HTML 內嵌腳本；摘要和 README 靜態 SVG 可直接在 GitHub 閱讀。

## 判讀限制

- `GRAPH_REPORT.md` 的建立 commit 和節點統計描述一份時間點快照；程式架構改動後可能過期。請以報告的 `Built from commit` 和欲檢查的程式提交比對。
- `cycles` 只檢查圖譜可辨識的檔案匯入關係；沒有回報循環不等同整體架構已驗證。
- `god-nodes`、社群名稱和高連結數是導覽線索，不代表模組邊界、程式缺陷或必須拆分的原因。拆分決策要回到職責一致性、依賴方向、修改原因和測試證據。
- Graphify 會標記推論關係；此類連線需要回看原始程式碼確認，不能直接當成已證實的呼叫或依賴。
- `graph.html` 透過外部 CDN 載入圖表函式庫，因此互動圖需要網路；文字報告和 JSON 可在本機閱讀。

本文件記錄的是專案快照和可重現流程，不宣稱 Graphify 已加入 CI 自動品質門檻，也不把個人機器上的工具安裝狀態視為團隊環境設定。
