# Wallpaper-Bing
**必应每日壁纸**

## 项目介绍

Wallpaper-Bing 自动抓取必应每日一图，连同**标题与版权说明**一起入库，并通过网页界面展示。
提供 1080P / 4K 必应直链、历史归档，以及今日壁纸、随机壁纸两个跳转接口。

## 🚀 核心功能

- **自动抓取**：GitHub Actions 每天 4 次同步必应壁纸接口，无需人工干预
- **带说明的数据**：每条记录含 `desc`（标题 - 版权署名）与 1080P 原图直链
- **双分辨率**：1920×1080 与 4K（`UHD`）直链，缩略图自动降档
- **网页展示**：今日 / 历史 / 关于三个视图，跟随系统深浅色，可手动切换
- **壁纸 API**：`/api/today`、`/api/random` 跳转接口 + `/api/today.json` 元数据

## 🖼 壁纸 API

| 地址 | 说明 |
| --- | --- |
| `/api/today` | 跳转到今日壁纸 1080P 原图 |
| `/api/random` | 随机跳转一张历史壁纸 |
| `/api/today.json` | 今日壁纸元数据（日期 / 标题 / 版权 / 两种分辨率） |
| `/img/wallpaper_urls.json` | 全部历史数据 |

字段说明与调用示例见 [`api/README.md`](api/README.md)。
站点为 GitHub Pages 静态托管，两个跳转接口在浏览器内完成跳转。

## 📦 部署

### GitHub Pages（推荐）

1. Fork 本仓库
2. Settings → Pages → Source 选择 `main` 分支根目录
3. `.github/workflows/main.yml` 每 6 小时自动运行一次，抓取后自动提交，无需其他配置

### 宝塔面板

1. 下载源码并解压到站点根目录
2. 「计划任务」添加 shell 脚本，建议每 6 小时执行一次：

```bash
bash /www/wwwroot/yourdomain.com/static/sh/wallpaper.sh
```

3. 抓取逻辑在 `static/py/fetch_wallpaper.py`，需要自定义路径时直接调用：

```bash
python3 static/py/fetch_wallpaper.py \
    --config /www/wwwroot/yourdomain.com/img/wallpaper_urls.json \
    --api-dir /www/wwwroot/yourdomain.com/api
```

> GitHub Actions 与宝塔走的是同一个脚本，不存在两份抓取逻辑。

## 数据结构

`img/wallpaper_urls.json` 按日期倒序排列：

```json
{
  "20261213": {
    "desc": "身形虽小，强健坚韧 - 夕阳下的冰岛马 (© Jude Limage/Getty Images)",
    "url": "https://cn.bing.com/th?id=OHR.FourGait_ZH-CN9285391293_1920x1080.jpg"
  }
}
```

- 4K：把 `1920x1080` 换成 `UHD`
- 缩略图：把 `1920x1080` 换成 `800x480`

## **效果展示**

**点击 [Wallpaper-Bing](https://qssama-w.github.io/wallpaper-bing/) 访问演示站**

**今日壁纸**

<img src="image_2025-09-19_200243_701.png" width="80%" />

**历史壁纸**

<img src="image_2025-09-19_200247_532.png" width="80%" />

## 联系作者

- **项目地址**：https://github.com/QsSama-W/wallpaper-bing
- **问题反馈**：https://github.com/QsSama-W/wallpaper-bing/issues
- **功能建议**：欢迎提交 Pull Request

---

**⭐ 如果觉得这个项目有用，请给我一个 Star！❤️**
