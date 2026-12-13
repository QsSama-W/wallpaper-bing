# 壁纸 API

站点为 GitHub Pages 静态托管，没有服务端，所以两个「跳转型」接口在浏览器里完成跳转。
需要结构化数据时请用 JSON 接口。

## 接口一览

| 地址 | 说明 |
| --- | --- |
| `/api/today` | 跳转到今日壁纸 1080P 原图（静态 meta refresh + JS，随每次抓取重新生成） |
| `/api/random` | 随机跳转到一张历史壁纸（读取全量数据后随机选一天） |
| `/api/today.json` | 今日壁纸元数据 |
| `/img/wallpaper_urls.json` | 全部历史数据 |

## `/api/today.json`

```json
{
  "date": "2026-12-13",
  "title": "身形虽小，强健坚韧",
  "copyright": "夕阳下的冰岛马 (© Jude Limage/Getty Images)",
  "desc": "身形虽小，强健坚韧 - 夕阳下的冰岛马 (© Jude Limage/Getty Images)",
  "url": "https://cn.bing.com/th?id=OHR.FourGait_ZH-CN9285391293_1920x1080.jpg",
  "url_4k": "https://cn.bing.com/th?id=OHR.FourGait_ZH-CN9285391293_UHD.jpg",
  "source": "Bing"
}
```

## `/img/wallpaper_urls.json`

按日期倒序排列，键为 `YYYYMMDD`：

```json
{
  "20261213": {
    "desc": "身形虽小，强健坚韧 - 夕阳下的冰岛马 (© Jude Limage/Getty Images)",
    "url": "https://cn.bing.com/th?id=OHR.FourGait_ZH-CN9285391293_1920x1080.jpg"
  }
}
```

- `url` 拼 4K：把 `1920x1080` 换成 `UHD`
- `url` 拼缩略图：把 `1920x1080` 换成 `800x480`
- 历史数据里若出现纯字符串值（旧格式），按 URL 处理即可

## 数据更新

`.github/workflows/main.yml` 每 6 小时运行一次 `static/py/fetch_wallpaper.py`，
抓取必应接口的 `urlbase` / `title` / `copyright`，写入上面三处文件后自动提交。
自建环境（宝塔等）直接跑 `static/sh/wallpaper.sh` 即可，逻辑同一份。
