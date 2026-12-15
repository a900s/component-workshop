# 元件工坊（教學用自訂作業）

Arduino 入門元件做成「知識＝操作」的遊戲式作業站。  
**與 Forms 加分小測驗分開。** 通關先寫本機／Sheet，成績再回 Google Classroom。

本專案只供教學。名稱、畫面、模型都用自製內容。不使用參考平台的名稱、角色、關卡名或簡報截圖。

3D 改版執行方案：[`docs/執行方案.md`](docs/執行方案.md)  
公開上傳步驟：[`docs/PUBLISH.md`](docs/PUBLISH.md)

## 本機預覽

```bash
cd ~/campus/stem-island-hw
npm install
npm run dev
```

瀏覽 http://localhost:3040

GitHub 儲存庫名稱之後用 `component-workshop`。

## 八關

LED、伺服馬達、點矩陣、三色 LED、按鈕、蜂鳴器、超音波、光敏電阻。  
定義在 `missions/catalog.json`（執行時讀 `src/lib/catalog.json`）。

## Sheet（a900s）

通關表與系統用 Form 已由 a900s 建立；設定在 `src/lib/sheets-ingest.json`（本機完整設定：`~/campus/config/component_workshop_sheets.yaml`）。

1. 學生通關 → `/api/clear` → Google Form Response  
2. Hermes 定期 `scripts/sync_form_clears.py` → Sheet「Clears」分頁  
3. 可用環境變數 `SHEETS_WEBHOOK_URL` 覆寫（Form URL 或 Apps Script）

本機另寫 `data/clears.jsonl`（含班級座號姓名，**不要上傳公開庫**）。

## 部署

你提供 GitHub 連結後再接遠端。公開庫只放程式、自製模型、壓縮 GLB。  
Classroom 作業貼網站網址即可（標題勿用「加分小測驗」）。
