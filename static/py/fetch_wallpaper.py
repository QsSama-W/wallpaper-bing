#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""拉取必应每日壁纸元数据并更新仓库内的数据文件。

输出三处（同一份数据源）：
  img/wallpaper_urls.json   {"YYYYMMDD": {"desc": "...", "url": "..."}}
  api/today.json            今日壁纸元数据
  api/today/index.html      /api/today 的跳转页（静态 meta refresh，无需 JS）

用法：
  python3 static/py/fetch_wallpaper.py
  python3 static/py/fetch_wallpaper.py --config /www/wwwroot/site/img/wallpaper_urls.json \
                                      --api-dir /www/wwwroot/site/api
"""

import argparse
import json
import os
import ssl
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

BEIJING = timezone(timedelta(hours=8))
DEFAULT_URL = "https://cn.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN"
FALLBACK_DESC = "必应每日壁纸"


def log(msg):
    print(msg, flush=True)


def fetch_meta(url, insecure=True):
    """取回 HPImageArchive 的 JSON。insecure 与旧脚本的 curl --insecure 对齐。"""
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0",
        "Accept": "application/json",
    })
    context = ssl._create_unverified_context() if insecure else None
    with urllib.request.urlopen(req, timeout=20, context=context) as resp:
        return json.loads(resp.read().decode("utf-8", "replace"))


def build_entry(img):
    """把 images[0] 归一化成本仓库的存储格式。"""
    urlbase = img.get("urlbase") or ""
    if not urlbase:
        raise ValueError("接口未返回 urlbase")

    title = (img.get("title") or "").strip()
    copyright_text = (img.get("copyright") or "").strip()

    if title and copyright_text:
        desc = f"{title} - {copyright_text}"
    elif copyright_text:
        desc = copyright_text
    elif title:
        desc = title
    else:
        desc = FALLBACK_DESC

    url_1080 = f"https://cn.bing.com{urlbase}_1920x1080.jpg"
    return {
        "title": title,
        "copyright": copyright_text,
        "desc": desc,
        "url": url_1080,
        "url_4k": url_1080.replace("1920x1080", "UHD"),
    }


def today_key():
    return datetime.now(BEIJING).strftime("%Y%m%d")


def normalize(value):
    """兼容历史数据：值可能是纯 URL 字符串，也可能是 {desc, url}。"""
    if isinstance(value, dict):
        return {"desc": value.get("desc", ""), "url": value.get("url", "")}
    if isinstance(value, str):
        return {"desc": "", "url": value}
    return {"desc": "", "url": ""}


def load_store(path):
    if not os.path.exists(path):
        return {}
    try:
        with open(path, "r", encoding="utf-8") as f:
            raw = json.load(f)
    except Exception as exc:  # 文件坏了不阻塞更新
        log(f"  ! 配置读取失败，按空库处理：{exc}")
        return {}
    return {k: normalize(v) for k, v in raw.items() if isinstance(raw, dict)}


def save_json(path, data, indent=2):
    directory = os.path.dirname(os.path.abspath(path))
    if directory and not os.path.isdir(directory):
        os.makedirs(directory)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, ensure_ascii=False, indent=indent)
        f.write("\n")


def write_api(api_dir, key, entry):
    if not api_dir:
        return
    payload = {
        "date": f"{key[:4]}-{key[4:6]}-{key[6:8]}",
        "title": entry["title"],
        "copyright": entry["copyright"],
        "desc": entry["desc"],
        "url": entry["url"],
        "url_4k": entry["url_4k"],
        "source": "Bing",
    }
    save_json(os.path.join(api_dir, "today.json"), payload)

    page = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" href="data:,">
<title>今日壁纸</title>
<meta http-equiv="refresh" content="0;url={entry['url'].replace('&', '&amp;')}">
</head>
<body style="margin:0;background:#eef0f4">
<p style="font:14px/1.6 -apple-system,'Segoe UI','Microsoft YaHei',sans-serif;padding:24px;color:#141619">
今日壁纸：<a href="{entry['url'].replace('&', '&amp;')}">{entry['desc']}</a>
</p>
<script>location.replace({json.dumps(entry['url'])});</script>
</body>
</html>
"""
    today_dir = os.path.join(api_dir, "today")
    if not os.path.isdir(today_dir):
        os.makedirs(today_dir)
    with open(os.path.join(today_dir, "index.html"), "w", encoding="utf-8", newline="\n") as f:
        f.write(page)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", default=os.path.join("img", "wallpaper_urls.json"))
    parser.add_argument("--api-dir", default="api")
    parser.add_argument("--url", default=DEFAULT_URL)
    parser.add_argument("--verify", action="store_true", help="开启 TLS 校验（默认关闭，与旧脚本一致）")
    args = parser.parse_args()

    log("[fetch] 请求必应壁纸接口 ...")
    try:
        data = fetch_meta(args.url, insecure=not args.verify)
    except Exception as exc:
        log(f"  -> 抓取失败：{type(exc).__name__}: {exc}")
        return 1

    images = data.get("images") or []
    if not images:
        log("  -> 接口未返回 images，终止")
        return 1

    try:
        entry = build_entry(images[0])
    except Exception as exc:
        log(f"  -> 数据不完整：{exc}")
        return 1

    key = today_key()
    log(f"  -> {key} | {entry['desc']}")

    store = load_store(args.config)
    previous = store.get(key)
    changed = previous != {"desc": entry["desc"], "url": entry["url"]}

    if changed:
        store[key] = {"desc": entry["desc"], "url": entry["url"]}
        ordered = {k: store[k] for k in sorted(store, reverse=True)}
        save_json(args.config, ordered)
        log(f"  -> 已写入 {args.config}（共 {len(ordered)} 条）")
    else:
        log("  -> 库中已是最新，数据文件未改动")

    write_api(args.api_dir, key, entry)
    log("  -> 已更新 api/today.json 与 api/today/index.html")
    return 0


if __name__ == "__main__":
    sys.exit(main())
