# 重写维护笔记

2027-01-01 · [返回导入页](README.md)

这里记录四项重写采用的判断条件、可能误伤的功能和复测方式。参考链接尽量固定到阅读时的提交。不同客户端的同源移植只算一条思路，不能互相证明真机效果。

## Spotify

| 范围 | 本仓库的处理 | 参考实现 |
| --- | --- | --- |
| 搜索 | 在 Protobuf 的外层列表中定位独立板块，识别板块中的 `aet.spotify.com` 跟踪链接。保留其他板块及列表外的元数据。旧规则仍可将超过 12,000 字节的 6 号字段改号，普通内容消失时先关「兼容旧版搜索广告」。 | [devchristian1337 · Loon](https://github.com/devchristian1337/loon-plugins/blob/b887f0db834cd91412dfbc69f7e09ff1f1a0bc1c/Scripts/Spotify/spot-NoSearchAd.js)、[ishowshu · QX](https://github.com/ishowshu/qx/blob/63c6ff0ac3672a45736059c58e310fc1eab616a5/script/spotify-browse.js)、[Rule-Hub · Stash](https://github.com/your98k/Rule-Hub/blob/614af83e96a90a0cc722880ef4d6272475b42e64/Script/spotify-search-ad.js) |
| 首页 | 保留原来的广告区块 ID 判断。20、21 号位还需带跟踪链接才按位置删除。可选隐藏默认首页的 `podcast-recs` 区块，不扩展到播客分页。 | [Loon 首页脚本](https://github.com/devchristian1337/loon-plugins/blob/b887f0db834cd91412dfbc69f7e09ff1f1a0bc1c/Scripts/Spotify/spot-NoHomeAd.js)、[iZikaLi · Stash](https://github.com/iZikaLi/-Stash-config/blob/4761b156cc103a921eba74c8c075a154c7ccf97f/Stash/Scripts/spotify-feed-v3.js) |
| 滚动流 | 已知嵌套列表沿用 30 号广告位，含 5 号歌词卡时保留。顶层重复卡片还要求广告位带跟踪链接。 | [Loon 滚动流](https://github.com/devchristian1337/loon-plugins/blob/b887f0db834cd91412dfbc69f7e09ff1f1a0bc1c/Scripts/Spotify/spot-NoScrollAd.js)、[EeveeSpotify · 结构参考](https://github.com/SideloadLabs/EeveeSpotifyReincarnated/blob/ce3274c0699866c7cb47e07195f9a4b16084b194/Sources/EeveeSpotify/Premium/Helpers/BrowsitaSectionStripper.swift) |
| 播放页 | 「隐藏播放页发现流」默认关闭。AI DJ 标识只在路径边界匹配。沿用原有主机列表，不添加全域 QUIC 拦截。 | [Loon 选项](https://github.com/devchristian1337/loon-plugins/blob/b887f0db834cd91412dfbc69f7e09ff1f1a0bc1c/Plugins/Spotify.lpx)、[Rule-Hub · Stash](https://github.com/your98k/Rule-Hub/blob/614af83e96a90a0cc722880ef4d6272475b42e64/Stash/Spotify.stoverride) |
| 歌词 | 先检查现有译文，匹配时两种显示方式都能省去外部查询。翻译最多同时发两批，单批失败保留其他批次，不缓存缺行的机器译文。仅可视化版可开启。 | [dcpengx / app2smile · QX 入口](https://github.com/dcpengx/QuantumultX/blob/6fe810c31ed555634fb21110568cb28670728c1f/rewrite/spotify_lyric_translation.conf) |

三份信息流脚本共用 [二进制读写](parser/feed/binary.js) 与 [执行入口](parser/feed/run.js)。维护时修改 [parser/feed](parser/feed)，构建后每条规则仍可独立运行。未知字段保留原始字节。旧版搜索按大小判断仍有误判可能。

## 小黑盒

- [可莉 · Surge 移植](https://github.com/QingRex/LoonKissSurge/blob/913ec005f544221e6c56a7d0ecec81c4b3b914bb/Surge/小黑盒去广告.sgmodule)、[alloflights · Shadowrocket](https://github.com/alloflights/shadowrocket-rules/blob/ecfbf178bc504bcfd9e7632d9df59f508fa018b8/src/apps/xiaoheihe.js)、[Rule-Hub · Stash](https://github.com/your98k/Rule-Hub/blob/614af83e96a90a0cc722880ef4d6272475b42e64/Stash/XiaoHeiHe.stoverride) 和 [zirawell · QX](https://github.com/zirawell/R-Store/blob/a6f1e934a74e67eeb3d45bb2695c9e2b9c042c35/Res/Scripts/AntiAd/xiaoheihe.js) 共同使用热点卡片的 `content_type`。这里同时识别数字和字符串 27，直接移除命中的卡片，避免留下空壳。
- [qsoyq · Stash](https://github.com/qsoyq/stash/blob/ef286d84786b2275253a43f3ec70cf53775ef083/override/ad/xiaoheihe.stoverride) 还处理首页推荐和全局弹窗。兼容 `links` 和 `result.links`，忽略空的 `ad_report` 占位。全局弹窗只清空对象形式的结果。保留签到状态、推荐条数提示和分页游标。

## 多邻国

- 对照 [TomCatXue · Loon](https://github.com/TomCatXue/MyCookieCenter/blob/d5b34e7f99df85ce657ef2100f2b4b914fe178f6/scripts/tools/duolingo/duolingo.batch.js)、[OAT233 · Surge](https://github.com/OAT233/RuleSets/blob/d38d0f73816b2feab306c00c749767734eba8f90/Scripts/duolingo-max.js)、[RedContritio](https://github.com/RedContritio/RedCognitio-Ads-Rule/blob/584b6116560224009fd4aed12218b70c63f82c4e/scripts/duolingo-clean.js) 与 [Rule-Hub · Stash](https://github.com/your98k/Rule-Hub/blob/614af83e96a90a0cc722880ef4d6272475b42e64/Stash/Duolingo.stoverride)。先筛选有资料特征的响应，再按子项状态和数据类型处理。字符串仍为字符串，对象仍为对象。
- 不覆盖已有 Gold 记录或续费日期。跳过 304、失败、空响应、课程数据和无法识别的结构。只清理已改写子项的旧响应头。保留原有两项开关和五条配套分流，不增加答题、签到或进度操作。

## 中国移动

- 对照 [墨鱼规则存档](https://github.com/lkj2619/QuantumultXProfiles/blob/13f951922c9d0458f5b9f56c7509177c245821b5/10086/ChinaMobileAds.conf)、[BlackSpacee · Surge](https://github.com/BlackSpacee/Surge/blob/e53dc88b4cd013e856c974e645ac25dd5aeed18e/Module/AdBlock/10086.sgmodule)、[TomCatXue · Loon](https://github.com/TomCatXue/MyCookieCenter/blob/d5b34e7f99df85ce657ef2100f2b4b914fe178f6/loon/ChinaMobile.plugin)、[Rule-Hub · Stash](https://github.com/your98k/Rule-Hub/blob/614af83e96a90a0cc722880ef4d6272475b42e64/Stash/ChinaMobile.stoverride) 和 [ZenmoFeiShi · QX](https://github.com/ZenmoFeiShi/Qx/blob/d737ac8c3f3311cdd3d74e3b25aed5ee1ea0da53/cmcc-ad-clean.snippet)。沿用开屏 `startInit` 的原生 reject。旧广告列表与新版接口单独匹配。增加首页弹窗、直播悬浮和旧版悬浮接口，均限制到完整路径。
- 热词、活动提示、卡券横幅可能包含有用内容，默认关闭这些过滤项。仅在原有解密主机范围内工作。不拦整段资源目录，未引入 Cookie 采集、签到、登录或支付请求规则。
- [墨鱼脚本](https://ddgksf2013.top/scripts/chinamobile.ads.js) 仍从原站更新，本次未能核对原站实际返回的脚本。[Yuheng 脚本](https://github.com/Yuheng0101/X/blob/a9cd1900b97f7ed9e77114b63bb7b940a2594c05/Scripts/ChinaMobile/NoAds.js) 已固定版本，内容经过混淆。固定版本只避免跟随上游自动变化。离线测试不执行这两个脚本。
- 如启动或登录异常，先关「过滤开屏广告」再重启 App。若底栏页面空白，关闭「精简底部导航」。可视化开关只控制规则，关闭规则后主机仍在解密列表中。

## 复测

参考 [Quantumult X 示例](https://github.com/crossutility/Quantumult-X/blob/d4ca3b60a0e6c5c6699f5f151dd81e181dcd8883/sample.conf) 和 [KOP-XIAO 解析器](https://github.com/KOP-XIAO/QuantumultX/blob/59910404f03aa6346b21e7f8ff2c043590aa3e50/Scripts/resource-parser.js)。使用 Node.js 18 或更新版本，在仓库根目录运行。除最后两项外无需外部程序或文件。测试采用合成响应和模拟网络，不读取账号。

```sh
node parser/build-kop.cjs --write
node parser/build-kop.cjs
node tests/check.cjs
node tests/visual.cjs
node tests/responses.cjs
node tests/lyrics-options.cjs
node tests/lyrics-response.cjs
node tests/jq.cjs
node tests/kop.cjs /path/to/resource-parser.js
```

- `--write` 更新三份独立脚本、可视化订阅和导入页。普通版保留原脚本地址，可视化版在自管脚本地址后加入由文件内容计算的版本号。
- `jq` 测试在本地检查表达式。KOP 测试使用原版解析器，模拟 991、992、993 的环境，检查参数保存、恢复、脚本参数和规则开关。iOS 上的实际匹配、第三方脚本、服务器灰度差异和 App 画面仍需实机确认。
