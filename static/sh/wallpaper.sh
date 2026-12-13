#!/bin/bash
# 必应壁纸抓取（宝塔 / 自建环境定时任务入口）
# 真正的抓取逻辑在 static/py/fetch_wallpaper.py，这里只做路径包装，
# 保证 GitHub Actions 和自建环境走的是同一份实现。
#
# 宝塔「计划任务」示例：
#   bash /www/wwwroot/yourdomain.com/static/sh/wallpaper.sh

set -e

SITE_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

python3 "$SITE_ROOT/static/py/fetch_wallpaper.py" \
    --config "$SITE_ROOT/img/wallpaper_urls.json" \
    --api-dir "$SITE_ROOT/api"
