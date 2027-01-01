# Quantumult X · 可视化重写

4 项重写 · 36 个可调参数 · 1 组配套分流

使用 Quantumult X 1.10.0 build 991 或更新版本，搭配 [KOP-XIAO 原版解析器](https://raw.githubusercontent.com/KOP-XIAO/QuantumultX/master/Scripts/resource-parser.js)。使用 2026-12-31 09:20 和 2027-01-01 08:04 两版解析器做离线测试。

[各应用的参考实现、取舍与测试方法](../SOURCES.md)

## 快速导入

用 iPhone Safari 打开本页。导入前请阅读[使用提示](#使用提示)。所有重写均已开启资源解析，配套分流独立管理。

[全部导入 · 4 项重写和 1 组分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fspotify.snippet%2C%20tag%3DSpotify%20%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fxiaoheihe.snippet%2C%20tag%3D%E5%B0%8F%E9%BB%91%E7%9B%92%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fchinamobile.snippet%2C%20tag%3D%E4%B8%AD%E5%9B%BD%E7%A7%BB%E5%8A%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%2C%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) · [仅重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fspotify.snippet%2C%20tag%3DSpotify%20%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fxiaoheihe.snippet%2C%20tag%3D%E5%B0%8F%E9%BB%91%E7%9B%92%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%2C%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fchinamobile.snippet%2C%20tag%3D%E4%B8%AD%E5%9B%BD%E7%A7%BB%E5%8A%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) · [仅分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D)

| 应用 | 可调项 | 单独导入 | 配套导入 | 原文件 |
| --- | --- | --- | --- | --- |
| Spotify 去广告 | 广告过滤、首页推荐、发现流、歌词翻译 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fspotify.snippet%2C%20tag%3DSpotify%20%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | — | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/spotify.snippet) |
| 小黑盒去广告 | 开屏、信息流、全局弹窗 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fxiaoheihe.snippet%2C%20tag%3D%E5%B0%8F%E9%BB%91%E7%9B%92%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | — | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/xiaoheihe.snippet) |
| 多邻国 | 批量响应、单独资料响应 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | [一起装](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fduolingo.snippet%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E4%BC%9A%E5%91%98%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%2C%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) · [分流](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22filter_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Ffilters%2Fduolingo.list%2C%20tag%3D%E5%A4%9A%E9%82%BB%E5%9B%BD%E5%88%86%E6%B5%81%2C%20update-interval%3D86400%2C%20enabled%3Dtrue%22%5D%7D) | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/duolingo.snippet) |
| 中国移动去广告 | 开屏、底栏、钱包、热词等 16 组 | [重写](https://quantumult.app/x/open-app/add-resource?remote-resource=%7B%22rewrite_remote%22%3A%5B%22https%3A%2F%2Fraw.githubusercontent.com%2Fyuunagi-official%2Fspotify-selfuse%2Fmain%2Fvisual%2Fchinamobile.snippet%2C%20tag%3D%E4%B8%AD%E5%9B%BD%E7%A7%BB%E5%8A%A8%E5%8E%BB%E5%B9%BF%E5%91%8A%2C%20update-interval%3D86400%2C%20opt-parser%3Dtrue%2C%20enabled%3Dtrue%22%5D%7D) | — | [地址](https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/chinamobile.snippet) |

## 调整参数

首次导入后先成功更新一次。进入「重写 → 引用资源」，编辑链接，点「可视化 → 模块设置」。

已装可视化版的用户直接更新即可。旧订阅可原样使用，或将重写地址替换为上表的原文件地址，开启资源解析器并更新。不要同时启用两版。原分流不必重装。

### 按需开启

- Spotify 的「隐藏首页播客推荐」随「过滤首页广告」生效，只处理默认首页。「隐藏播放页发现流」会隐藏正常推荐。两项默认关闭。
- Spotify 搜索页先识别广告跟踪地址。「兼容旧版搜索广告」默认沿用大字段判断，若普通内容消失可单独关闭。
- 中国移动的热词、活动提示、卡券横幅默认保留。隐藏活动提示可能影响服务提醒，按需开启。

### Spotify 歌词翻译

更新「Spotify 去广告」后，在模块设置中打开「启用歌词翻译」。翻译默认关闭。原独立歌词订阅已下架，切换后请移除旧引用，避免两份规则重复处理。

优先复用行数匹配的现有简中译文，保留其他语言。歌词可以作为备选译文（alternatives）显示，也可以与原文同屏（inline）。可优先查询人工译文。机器翻译最多并行两批，每批主接口超时可选 2.5、4 或 6 秒，整次请求共用 9 秒预算。开启后可能向网易云、QQ 音乐查询歌曲，并向 Google 发送歌词翻译。

## 使用提示

- HTTPS 重写需要启用重写和 MitM，并在 iOS 安装、信任自己生成的证书。只启用你信任的脚本。
- 中国移动整合墨鱼与 Yuheng 的规则，直接引用上游脚本。Yuheng 脚本经过混淆，已固定版本。请停用两个原版，爱购和娱乐可能显示空白，部分活动提醒会被隐藏。
- Spotify 去广告和多邻国脚本会改写本地会员字段，不会改变服务端订阅状态。
- 可视化版按内容更新本仓库脚本的缓存版本。无需修改订阅地址，也无需清除其他脚本缓存。
- 先保存面板，再保存资源。设置保存在资源链接的 # 后面。恢复默认值后保存即可清除对应的覆盖值。
- 若只看到通用参数，请确认地址中有 /visual/，解析器和重写都已更新，且该重写已开启资源解析。
- 中国移动若出现启动或登录异常，可关闭「过滤开屏广告」。关闭整份重写请取消勾选，分流和 HTTPS 解密范围请另行检查。
- 未使用解析器的旧设备可保留[普通版](../legacy.md)。切回普通版时换回原地址，关闭对应资源的解析器并更新。

<details>
<summary>手动配置与维护</summary>

    [rewrite_remote]
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/spotify.snippet, tag=Spotify 去广告, update-interval=86400, opt-parser=true, enabled=true
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/xiaoheihe.snippet, tag=小黑盒去广告, update-interval=86400, opt-parser=true, enabled=true
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/duolingo.snippet, tag=多邻国会员, update-interval=86400, opt-parser=true, enabled=true
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/chinamobile.snippet, tag=中国移动去广告, update-interval=86400, opt-parser=true, enabled=true

    [filter_remote]
    https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/filters/duolingo.list, tag=多邻国分流, update-interval=86400, enabled=true

根目录的普通版是规则来源。Spotify 信息流脚本由 parser/feed/ 生成。修改后运行以下命令，最后一项需要 jq。

    node parser/build-kop.cjs --write
    node parser/build-kop.cjs
    node tests/kop.cjs /path/to/resource-parser.js
    node tests/check.cjs
    node tests/visual.cjs
    node tests/responses.cjs
    node tests/lyrics-options.cjs
    node tests/lyrics-response.cjs
    node tests/jq.cjs

</details>
