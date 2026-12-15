# 公開上傳（GitHub／a900s）

帳號：`a900s`  
庫名：`component-workshop`  
遠端：`https://github.com/a900s/component-workshop`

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
