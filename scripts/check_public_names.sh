#!/usr/bin/env bash
# 公開前檢查：禁用參考平台名稱，並擋常見密鑰樣式。
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"

fail=0
scan() {
  local label="$1"
  shift
  if grep -RInE \
      --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git \
      --exclude='package-lock.json' \
      --exclude='check_public_names.sh' \
      "$@" \
      src missions public docs README.md LICENSE package.json \
      >/tmp/cw-name-scan.txt 2>/dev/null; then
    echo "FAIL $label"
    cat /tmp/cw-name-scan.txt
    fail=1
  else
    echo "OK   $label"
  fi
}

scan "banned-names" -e 'E-game|Egame|egame|史丹島|STEM Island|stemIsland'
scan "secret-shapes" -e '(api[_-]?key|secret|token|password)[[:space:]]*[:=][[:space:]]*["'\''][^"'\'']+'

if [[ -d data ]]; then
  echo "NOTE data/ 存在，上傳前確認已被 .gitignore 排除"
fi

exit "$fail"
