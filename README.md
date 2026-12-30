# Quantumult X 重写与分流

**[全部导入 QX · 6 项重写 + 2 组分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fspotify.snippet%2C%20tag%3DSpotify%20%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fspotify-lyrics.snippet%2C%20tag%3DSpotify%20%E6%AD%8C%E8%AF%8D%E5%8F%8C%E8%AF%AD%E7%BF%BB%E8%AF%91%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fxiaoheihe.snippet%2C%20tag%3D%E5%B0%8F%E9%BB%91%E7%9B%92%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fweatherkit.snippet%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%85%A8%E5%8A%9F%E8%83%BD%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fchinamobile.snippet%2C%20tag%3D%E4%B8%AD%E5%9B%BD%E7%A7%BB%E5%8A%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dfalse%2C%20enabled%3Dtrue%22%5D%2C%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fweatherkit.list%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D)**

[只导入全部分流（8 条）](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fweatherkit.list%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) · [只导入全部重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fspotify.snippet%2C%20tag%3DSpotify%20%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fspotify-lyrics.snippet%2C%20tag%3DSpotify%20%E6%AD%8C%E8%AF%8D%E5%8F%8C%E8%AF%AD%E7%BF%BB%E8%AF%91%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fxiaoheihe.snippet%2C%20tag%3D%E5%B0%8F%E9%BB%91%E7%9B%92%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fweatherkit.snippet%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%85%A8%E5%8A%9F%E8%83%BD%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fchinamobile.snippet%2C%20tag%3D%E4%B8%AD%E5%9B%BD%E7%A7%BB%E5%8A%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dfalse%2C%20enabled%3Dtrue%22%5D%7D)

用 iPhone 点链接，在 QX 中按提示确认。已装过全部重写，选「只导入全部分流」即可。资源默认启用，每 24 小时更新。

## 可视化设置（Quantumult X 1.10.0 build 991 及以上）

原链接和一键导入默认保留原功能。只更新重写不会自动开启面板。下列选项需要支持本仓库注释的解析器。

| 重写 | 可设置的功能 |
| --- | --- |
| 中国移动 | 开屏、底部导航、弹窗、钱包等 13 组。启动异常时可单独关闭开屏过滤。 |
| 小黑盒 | 开屏、信息流分别控制 |
| Spotify | 首页、搜索、滚动流、推广等 8 组，配置和缓存联动 |
| Spotify 歌词 | 备选译文或同屏显示、优先人工译文、主翻译接口单批超时 |
| iOS 天气 | 天气增强整体开关、脚本计算时的空气质量指数标准。部分上游来源固定标准。 |
| 多邻国 | 分别处理批量和单独资料响应 |

1. 先备份原解析器。**使用 KOP-XIAO 等订阅转换功能时，不要直接用 visual.js 替换全局解析器。** 采用下方兼容构建。只使用原生 QX 格式、无需其他转换的用户可单独使用 [轻量解析器](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/parser/visual.js)，它对其他资源仅原样返回。
2. 在 QX 设置好兼容解析器后，只为需要定制的重写开启「资源解析器」（`opt-parser=true`），成功更新一次，再编辑资源链接进入「可视化」。首次更新前没有原始内容，面板不会显示这些开关。
3. 保存面板，再保存资源。非默认设置保存在链接的 `#` 后，例如 `#cmsplash=0`。删除对应参数恢复默认。已缓存的脚本也需更新才能使用脚本内选项。回退时移除这些参数并关闭该重写的解析器。
4. 标有 `#@visual 1` 的原生重写使用专用面板，未知参数保留但不执行，不叠加其他转换参数。关闭全部规则时保留禁用行和 hostname。若不需要整个资源，请直接取消勾选。配套分流单独控制。

<details>
<summary>本地构建与验证兼容解析器</summary>

适配 KOP-XIAO 2026-12-16 和 2026-12-26 的脚本结构。用自己信任的原版脚本在仓库根目录运行以下命令。合并文件仅本地使用，上游更新后需重新构建并测试。

```sh
node parser/combine.cjs original.js combined.js
node tests/fallback.cjs original.js combined.js
node tests/visual.cjs combined.js
node tests/lyrics-options.cjs
node tests/check.cjs
```

使用生成的 combined.js 作为资源解析器，保留原文件以便回退。实现参照 [官方 v2 协议](https://github.com/crossutility/Quantumult-X/blob/master/parser-helper-protocol.md)。每行 `#@qx` 指定紧随其后的规则开关，同名联动。`#@param` 用于本仓库脚本参数，枚举的第一项为默认值。

</details>

## 按应用导入

| 应用 | 配套导入 | 只装重写 | 只装分流 |
| --- | --- | --- | --- |
| Spotify 去广告 | — | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fspotify.snippet%2C%20tag%3DSpotify%20%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | — |
| Spotify 歌词双语翻译 | — | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fspotify-lyrics.snippet%2C%20tag%3DSpotify%20%E6%AD%8C%E8%AF%8D%E5%8F%8C%E8%AF%AD%E7%BF%BB%E8%AF%91%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | — |
| 小黑盒去广告 | — | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fxiaoheihe.snippet%2C%20tag%3D%E5%B0%8F%E9%BB%91%E7%9B%92%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | — |
| 多邻国会员 | [一起装](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%2C%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | [分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) |
| iOS 天气全功能 | [一起装](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fweatherkit.snippet%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%85%A8%E5%8A%9F%E8%83%BD%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%2C%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fweatherkit.list%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fweatherkit.snippet%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%85%A8%E5%8A%9F%E8%83%BD%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | [分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fweatherkit.list%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) |
| 中国移动去广告 | — | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fchinamobile.snippet%2C%20tag%3D%E4%B8%AD%E5%9B%BD%E7%A7%BB%E5%8A%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dfalse%2C%20enabled%3Dtrue%22%5D%7D) | — |

Spotify、小黑盒和中国移动没有配套分流。多邻国拦截广告并直连部分接口，天气拦截指定遥测域名。若已手动添加相同规则，请避免重复配置。

### 使用提示

- 若应用内浏览器没有唤起 QX，用 Safari 打开本页再点，或从下方复制原链接到对应的远程资源。
- HTTPS 重写需要启用重写和 MitM，并在 iOS 安装、信任自己生成的证书。只启用你信任的脚本。
- 中国移动整合墨鱼与 Yuheng 的规则，直接引用上游脚本。Yuheng 脚本经过混淆。请停用两个原版，爱购和娱乐可能显示空白，部分活动提醒会被隐藏。
- Spotify 去广告和多邻国脚本会改写本地会员字段，不会改变服务端订阅状态。双语歌词可能向网易云、QQ 音乐查询歌曲，并向 Google 发送歌词翻译。

### 更新和排查

- 已订阅的资源沿用原地址，刷新对应的远程资源即可。Spotify 去广告与歌词可独立启停。
- Spotify 的广告配置请求返回空 JSON，广告下发接口返回空 pod。脚本日志里的 changed 表示改动的区块或字段数量。没有改动时不打印成功日志。命中规则不代表已移除广告。
- 天气脚本沿用 iRingo 3.3.2，天气查询可能向第三方天气服务发送位置。
- 中国移动参考 [Rule-Hub](https://github.com/your98k/Rule-Hub/blob/main/Stash/ChinaMobile.stoverride) 的开屏处理，仅在已有的 client.app.coc.10086.cn 上对 startInit 和旧版 getAdverList 返回空对象。启动配置也可能受影响，若登录或首页异常，请先停用中国移动重写再重开应用。未引入签到及 Cookie 采集。
- 中国移动使用两个外部脚本，内容会随上游更新。墨鱼脚本的浏览器预览可能返回网页，请用 QX 检查缓存。若不接受这些依赖，请按应用单独导入其他项目。
- 本地验证需要 Node.js 18 或更新版本。在仓库根目录运行 `node tests/check.cjs`，检查导入链接、分流、脚本及模拟响应。测试不访问真实账户。

<details>
<summary>原链接与手动配置</summary>

- Spotify 去广告 · [重写原链接](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify.snippet)
- Spotify 歌词双语翻译 · [重写原链接](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify-lyrics.snippet)
- 小黑盒去广告 · [重写原链接](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/xiaoheihe.snippet)
- 多邻国会员 · [重写原链接](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/duolingo.snippet) · [分流原链接](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/filters/duolingo.list)
- iOS 天气全功能 · [重写原链接](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/weatherkit.snippet) · [分流原链接](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/filters/weatherkit.list)
- 中国移动去广告 · [重写原链接](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/chinamobile.snippet)

## 脚本 URL

- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-empty-pod.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-home-ad.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-search-ad.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-scroll-ad.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-proto.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-lyrics-zh.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/xiaoheihe-feed-ads.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/duolingo-max.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/iringo-weatherkit-response.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/iringo-weatherkit-request.js
- https://ddgksf2013.top/scripts/chinamobile.ads.js
- https://raw.githubusercontent.com/Yuheng0101/X/main/Scripts/ChinaMobile/NoAds.js

## Quantumult X 引用

```
[rewrite_remote]
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify.snippet, tag=Spotify 去广告, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify-lyrics.snippet, tag=Spotify 歌词双语翻译, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/xiaoheihe.snippet, tag=小黑盒去广告, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/duolingo.snippet, tag=多邻国会员, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/weatherkit.snippet, tag=iOS 天气全功能, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/chinamobile.snippet, tag=中国移动去广告, update-interval=86400, opt-parser=false, enabled=true
```

## 远程分流

```
[filter_remote]
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/filters/duolingo.list, tag=多邻国分流, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/filters/weatherkit.list, tag=iOS 天气分流, update-interval=86400, enabled=true
```

## 本地分流（与远程分流二选一）

```
[filter_local]
host-suffix, ads.duolingo.com, reject
host-suffix, api.duolingo.com, direct
host-suffix, api.duolingo.cn, direct
host-suffix, stories.duolingo.com, direct
host-suffix, stories.duolingo.cn, direct
host, weather-analytics-events.apple.com, reject
host-suffix, tthr.apple.com, reject
host, tether.edge.apple, reject
```

</details>
