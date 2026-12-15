# 公開上傳（GitHub／a900s）

帳號：`a900s`  
庫名：`component-workshop`  
遠端：`https://github.com/a900s/component-workshop`  
永久站（Hobby）：`https://component-workshop-lgm19.vercel.app`

照片素材：`public/components/arduino-uno-real.jpg` 來自 Wikimedia Commons《Arduino Uno - R3》（教學使用）。

## 上傳前檢查

```bash
cd ~/campus/stem-island-hw
bash scripts/check_public_names.sh
npm run build
```

## 維護

本機路徑暫為 `~/campus/stem-island-hw`。公開顯示名稱是元件工坊／`component-workshop`。

## CI

GitHub Actions（`.github/workflows/ci.yml`）需 PAT 含 `workflow` scope 才能推送；目前用本機 `npm run build` + `scripts/check_public_names.sh` 驗證。之後補 workflow 檔即可。

## Vercel（免費 Hobby）

規劃：GitHub 管碼，Vercel 給學生玩。Hobby 個人方案免費即可。

### 建議：接 GitHub 永久專案（正式給學生）

1. 用 **a900s** 登入 [vercel.com](https://vercel.com)（GitHub 登入）。
2. **Add New → Project** → Import `a900s/component-workshop`。
3. Framework 選 Next.js；Root Directory 維持 `.`；不必設 Environment Variables（Sheet 之後再加 `SHEETS_WEBHOOK_URL`）。
4. Deploy。網址會是 `https://component-workshop-….vercel.app`（可在專案 Settings 改名）。
5. 之後 `git push` 到 `main` 會自動重新部署。

### CLI 臨時預覽（未登入也可）

```bash
cd ~/campus/stem-island-hw
npx vercel@latest deploy --temporary --yes
```

會得到臨時網址（約 60 分鐘）與 **Claim** 連結；用 a900s 登入 Vercel 後 claim，即可把該部署納入你的帳號。已登入後改用：

```bash
npx vercel@latest link --yes
npx vercel@latest --prod --yes
```

通關 API：本機寫 `data/clears.jsonl`；正式記分走 **a900s Google Form → Sheet**（見 `src/lib/sheets-ingest.json`）。  
`SHEETS_WEBHOOK_URL` 可覆寫；未設時用內建 Form Response URL。Hermes 每 3 分鐘把 Form 回覆同步到 Clears 分頁（`scripts/sync_form_clears.py`）。
