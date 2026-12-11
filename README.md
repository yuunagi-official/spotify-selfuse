# Quantumult X 重写资源

## 资源 URL

- Spotify 去广告：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify.snippet
- Spotify 歌词双语翻译：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify-lyrics.snippet
- 虎扑去广告：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/hupu.snippet
- 小黑盒去广告：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/xiaoheihe.snippet
- 多邻国会员：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/duolingo.snippet
- iOS 天气全功能：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/weatherkit.snippet
- 哔哩哔哩去 PCDN：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/bilibili-pcdn.snippet

## 脚本 URL

- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-home-ad.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-search-ad.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-scroll-ad.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-proto.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-lyrics-zh.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/hupu-ad-mock.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/xiaoheihe-feed-ads.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/duolingo-max.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/iringo-weatherkit-response.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/iringo-weatherkit-request.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/bilibili-pcdn.js

## Quantumult X 引用

```
[rewrite_remote]
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify.snippet, tag=Spotify 去广告, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify-lyrics.snippet, tag=Spotify 歌词双语翻译, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/hupu.snippet, tag=虎扑去广告, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/xiaoheihe.snippet, tag=小黑盒去广告, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/duolingo.snippet, tag=多邻国会员, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/weatherkit.snippet, tag=iOS 天气全功能, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/bilibili-pcdn.snippet, tag=哔哩哔哩去 PCDN, update-interval=86400, enabled=true
```

## 分流规则

```
[filter_local]
host-suffix, goblin.hupu.com, direct
host-suffix, ads.duolingo.com, reject
host-suffix, api.duolingo.com, direct
host-suffix, api.duolingo.cn, direct
host-suffix, stories.duolingo.com, direct
host-suffix, stories.duolingo.cn, direct
host, weather-analytics-events.apple.com, reject
host-suffix, tthr.apple.com, reject
host, tether.edge.apple, reject
host-suffix, mcdn.bilivideo.cn, reject
host-suffix, mcdn.bilivideo.com, reject
host-suffix, mcdn.bilivideo.net, reject
host-suffix, szbdyd.com, reject
host-suffix, edge.mountaintoys.cn, reject
host-wildcard, *pcdn*.biliapi.net, reject
```
