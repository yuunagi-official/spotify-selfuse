# Quantumult X · 可视化重写

6 项重写 · 30 个可调参数 · 2 组配套分流

使用 Quantumult X 1.10.0 build 991 或更新版本，搭配 [KOP-XIAO 原版解析器](https://raw.githubusercontent.com/KOP-XIAO/QuantumultX/master/Scripts/resource-parser.js)。已用 2026-12-31 09:20 版测试。

## 快速导入

用 iPhone Safari 打开本页。导入前请阅读[使用提示](#使用提示)。所有重写均已开启资源解析，配套分流独立管理。

[全部导入 · 6 项重写和 2 组分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fspotify.snippet%2C%20tag%3DSpotify%20%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fspotify-lyrics.snippet%2C%20tag%3DSpotify%20%E6%AD%8C%E8%AF%8D%E5%8F%8C%E8%AF%AD%E7%BF%BB%E8%AF%91%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fxiaoheihe.snippet%2C%20tag%3D%E5%B0%8F%E9%BB%91%E7%9B%92%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fweatherkit.snippet%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%85%A8%E5%8A%9F%E8%83%BD%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fchinamobile.snippet%2C%20tag%3D%E4%B8%AD%E5%9B%BD%E7%A7%BB%E5%8A%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%2C%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fweatherkit.list%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) · [仅重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fspotify.snippet%2C%20tag%3DSpotify%20%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fspotify-lyrics.snippet%2C%20tag%3DSpotify%20%E6%AD%8C%E8%AF%8D%E5%8F%8C%E8%AF%AD%E7%BF%BB%E8%AF%91%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fxiaoheihe.snippet%2C%20tag%3D%E5%B0%8F%E9%BB%91%E7%9B%92%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fweatherkit.snippet%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%85%A8%E5%8A%9F%E8%83%BD%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fchinamobile.snippet%2C%20tag%3D%E4%B8%AD%E5%9B%BD%E7%A7%BB%E5%8A%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) · [仅分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fweatherkit.list%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D)

| 应用 | 可调项 | 单独导入 | 配套导入 | 原文件 |
| --- | --- | --- | --- | --- |
| Spotify 去广告 | 首页、搜索、推广等 8 组 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fspotify.snippet%2C%20tag%3DSpotify%20%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | — | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/spotify.snippet) |
| Spotify 歌词双语翻译 | 显示方式、人工译文优先、每批超时 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fspotify-lyrics.snippet%2C%20tag%3DSpotify%20%E6%AD%8C%E8%AF%8D%E5%8F%8C%E8%AF%AD%E7%BF%BB%E8%AF%91%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | — | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/spotify-lyrics.snippet) |
| 小黑盒去广告 | 开屏、信息流 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fxiaoheihe.snippet%2C%20tag%3D%E5%B0%8F%E9%BB%91%E7%9B%92%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | — | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/xiaoheihe.snippet) |
| 多邻国 | 批量响应、单独资料响应 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | [一起装](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%2C%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) · [分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/duolingo.snippet) |
| iOS 天气全功能 | 天气增强、空气质量计算标准 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fweatherkit.snippet%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%85%A8%E5%8A%9F%E8%83%BD%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | [一起装](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fweatherkit.snippet%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%85%A8%E5%8A%9F%E8%83%BD%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%2C%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fweatherkit.list%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) · [分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fweatherkit.list%2C%20tag%3DiOS%20%E5%A4%A9%E6%B0%94%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/weatherkit.snippet) |
| 中国移动去广告 | 开屏、底栏、钱包等 13 组 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fchinamobile.snippet%2C%20tag%3D%E4%B8%AD%E5%9B%BD%E7%A7%BB%E5%8A%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | — | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/chinamobile.snippet) |

## 调整参数

首次导入后先成功更新一次。进入「重写 → 引用资源」，编辑链接，点「可视化 → 模块设置」。

已装可视化版的用户直接更新即可。旧订阅可原样使用，或将重写地址替换为上表的原文件地址，开启资源解析器并更新。不要同时启用两版。原分流不必重装。

## 使用提示

- HTTPS 重写需要启用重写和 MitM，并在 iOS 安装、信任自己生成的证书。只启用你信任的脚本。
- 中国移动整合墨鱼与 Yuheng 的规则，直接引用上游脚本。Yuheng 脚本经过混淆。请停用两个原版，爱购和娱乐可能显示空白，部分活动提醒会被隐藏。
- Spotify 去广告和多邻国脚本会改写本地会员字段，不会改变服务端订阅状态。双语歌词可能向网易云、QQ 音乐查询歌曲，并向 Google 发送歌词翻译。
- 天气查询可能向第三方天气服务发送位置。天气标准只影响脚本自行计算的指数。
- Spotify 歌词脚本地址会随脚本内容更新。无需修改订阅地址，也无需清除其他脚本缓存。
- 先保存面板，再保存资源。设置保存在资源链接的 # 后面。恢复默认值后保存即可清除对应的覆盖值。
- 若只看到通用参数，请确认地址中有 /visual/，解析器和重写都已更新，且该重写已开启资源解析。
- 中国移动若出现启动或登录异常，可关闭「过滤开屏广告」。关闭整份重写请取消勾选，分流和 HTTPS 解密范围请另行检查。
- 歌词 alternatives 为备选译文，inline 为同屏显示。超时设置只影响主翻译接口。
- 未使用解析器的旧设备可保留[普通版](../legacy.md)。切回普通版时换回原地址，关闭对应资源的解析器并更新。

<details>
<summary>手动配置与维护</summary>

    [rewrite_remote]
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/spotify.snippet, tag=Spotify 去广告, update-interval=86400, opt-parser=true, enabled=true
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/spotify-lyrics.snippet, tag=Spotify 歌词双语翻译, update-interval=86400, opt-parser=true, enabled=true
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/xiaoheihe.snippet, tag=小黑盒去广告, update-interval=86400, opt-parser=true, enabled=true
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/duolingo.snippet, tag=多邻国会员, update-interval=86400, opt-parser=true, enabled=true
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/weatherkit.snippet, tag=iOS 天气全功能, update-interval=86400, opt-parser=true, enabled=true
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/chinamobile.snippet, tag=中国移动去广告, update-interval=86400, opt-parser=true, enabled=true

    [filter_remote]
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/filters/duolingo.list, tag=多邻国分流, update-interval=86400, enabled=true
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/filters/weatherkit.list, tag=iOS 天气分流, update-interval=86400, enabled=true

仓库根目录的普通版是规则来源。修改后运行以下命令生成并测试可视化版，请提供可信的原版解析器文件。

    node parser/build-kop.cjs --write
    node parser/build-kop.cjs
    node tests/kop.cjs /path/to/resource-parser.js
    node tests/check.cjs
    node tests/lyrics-options.cjs

</details>
