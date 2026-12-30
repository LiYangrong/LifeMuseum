#!/usr/bin/env bash
# LifeMuseum · 典藏室 无头浏览器冒烟测试。
# 用 Edge/Chrome headless 加载页面 #selftest，校验启动标记与自检结果。
# 运行方式： bash tests/smoke_test.sh
set -u

PAGE="file:///C:/Users/38642/Desktop/lm%E5%BC%80%E5%8F%91%E8%AE%B0%E5%BD%95/LifeMuseum-Archive.html#selftest"

BROWSER=""
for b in \
  "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
  "/c/Program Files/Google/Chrome/Application/chrome.exe"; do
  [ -x "$b" ] && { BROWSER="$b"; break; }
done
[ -z "$BROWSER" ] && { echo "未找到 Edge/Chrome，跳过冒烟测试"; exit 0; }

OUT="$(mktemp -d)/dom.html"
"$BROWSER" --headless=new --disable-gpu --no-first-run --no-default-browser-check \
  --virtual-time-budget=4000 --dump-dom "$PAGE" >"$OUT" 2>/dev/null

boot=$(grep -o 'data-boot="[a-z]*"' "$OUT" | head -1)
self=$(grep -o 'data-selftest="[a-z]*"' "$OUT" | head -1)
rm -rf "$(dirname "$OUT")"

echo "boot=$boot  selftest=$self"
[ "$boot" = 'data-boot="ok"' ] || { echo "FAIL: 页面未完成启动"; exit 1; }
[ "$self" = 'data-selftest="ok"' ] || { echo "FAIL: 自检未通过"; exit 1; }
echo "PASS: 页面启动并完成 open/step/emit/close 自检"
