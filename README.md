# Quantumult X 重写资源

## 资源 URL

- Spotify 去广告：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify.snippet
- 虎扑去广告：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/hupu.snippet
- 小黑盒去广告：https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/xiaoheihe.snippet

## 脚本 URL

- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-home-ad.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-search-ad.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-scroll-ad.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-proto.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/hupu-ad-mock.js
- https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/xiaoheihe-feed-ads.js

## Quantumult X 引用

```
[rewrite_remote]
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify.snippet, tag=Spotify 去广告, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/hupu.snippet, tag=虎扑去广告, update-interval=86400, enabled=true
https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/xiaoheihe.snippet, tag=小黑盒去广告, update-interval=86400, enabled=true
```

## 虎扑直连

```
[filter_local]
host-suffix, goblin.hupu.com, direct
```
