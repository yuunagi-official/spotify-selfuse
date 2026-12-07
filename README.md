# Spotify 去广告 · Quantumult X 版

把 [your98k/Rule-Hub](https://github.com/your98k/Rule-Hub) 里那份 **Stash** 的 Spotify 去广告覆写（v2.0.0）移植成 **Quantumult X 1.9.0** 可直接使用的重写文件。

原始覆写里的三个开关全部按「开启」处理：

| 开关 | 含义 | QX 实现 |
| --- | --- | --- |
| `HideDiscoveryFeed` | 隐藏正在播放页下方的发现信息流 | `reject-dict`（200 + `{}`） |
| `HideMembershipInfo` | 隐藏设置页里的会员信息 | `reject-dict`（200 + `{}`） |
| `HideAiDj` | 屏蔽 AI DJ 入口 | `reject-dict`（200 + `{}`） |

## 文件结构

```
spotify.snippet        # 远程重写资源，QX [rewrite_remote] 直接引用（推荐）
spotify.conf           # 本地配置段落版：[rewrite_local] + [mitm]
scripts/
  spotify-home-ad.js     # 首页信息流广告（casita/v*/home）
  spotify-search-ad.js   # 搜索页 sponsored block（browsita/v*/browse）
  spotify-scroll-ad.js   # 滚动信息流广告（scrollsita/v*/scroll）
  spotify-proto.js       # 配置类 protobuf：去广告 flag / 去 upsell / 快照规则
upstream/              # 原始 Stash 脚本，仅作对照，QX 不加载
```

## 安装（Quantumult X 1.9.0）

1. QX 里开启 **MitM** 并安装、信任根证书（设置 → MitM）。
2. 任选一种引用方式：
   - **远程重写（推荐）**：配置文件 `[rewrite_remote]` 下加一行
     ```
     https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/spotify.snippet, tag=Spotify 去广告, update-interval=86400, enabled=true
     ```
   - **本地配置**：把 `spotify.conf` 的 `[rewrite_local]`、`[mitm]` 两段合并进自己的配置（`hostname` 不要重复出现）。
3. 可选：把广告事件上报域名也挡掉，在 `[filter_local]` 加
   ```
   host, aet.spotify.com, reject
   ```
4. 重写资源更新后杀掉 Spotify 重进，必要时在 QX 里点一次「更新」资源。

## 与 Stash 版本的对应关系

| Stash 覆写 | QX 重写 |
| --- | --- |
| `AND,((DOMAIN-SUFFIX,spotify.com),(PROTOCOL,QUIC)),REJECT` | QX 的规则语法没有 `PROTOCOL` 条件，见下方「关于 QUIC」 |
| `DOMAIN,aet.spotify.com,REJECT` | 可选 `[filter_local]`：`host, aet.spotify.com, reject` |
| `header-rewrite: request-del if-none-match` | `url request-header (\r\n)If-None-Match:...(\r\n) request-header $1` |
| `mock: pendragon → 200 {}` | `url reject-dict` |
| `mock: ads/ad-logic/ad-on-app-open/upsellOffer → 404` | `url reject`（QX 的 reject 返回 404 空内容） |
| `script: spotify-gabo`（返回 200 空） | `url reject-200` 的等价写法，这里并入静态规则（gabo 与 pendragon 同一类遥测） |
| `script: spotify-optional`（带开关的 request 脚本） | 三条固定 `reject-dict`，开关全部开启 |
| `script: home/search/scroll/proto` | `scripts/` 下同名脚本，改为 QX 二进制通道 |

## QX 适配要点

- **二进制写入**：QX 从 v1.0.19 / iOS 14 起提供 `$response.bodyBytes`（`ArrayBuffer`）和 `$done({ bodyBytes })`。Stash 脚本里的 `$response.body` / `$done({ body })` 在 QX 上会把 protobuf 字节弄坏，所以四个脚本都改走 `bodyBytes`，并保留 `$response.body` 的兜底读取。
- **响应大小**：QX 对 body 相关重写有 **1024 kB（解压后）** 的上限，超过时 QX 不会执行改写，脚本自动跳过，Spotify 页面照常加载。
- **脚本引擎**：QX 的 JavaScriptCore 直接跑，不需要 `engine: auto` / `timeout` 之类的 Stash 字段。
- **脚本引用**：重写行里的脚本地址是远程 raw 链接，QX 会自动拉取并缓存；想离线用也可以把 `scripts/*.js` 放进「我的 iPhone → Quantumult X → Scripts」后把地址改成文件名。

## 关于 QUIC

Stash 用 `PROTOCOL,QUIC` 条件把 Spotify 的 QUIC 流量 reject 掉，逼客户端回落到 TCP/TLS。QX 的分流规则不支持按协议匹配，所以这一条没有直接对应项：本重写只处理 TCP/TLS 上的 HTTP 请求，QX 能解密的部分（`spclient.*.spotify.com`）照常生效。若你的网络里 Spotify 对 spclient 强制 HTTP/3，可在 QX 里按需把 `spclient` 域名单独分流，或交给支持协议条件的客户端处理；日常使用 HTTP/2 的 spclient 请求已经覆盖了去广告所需的接口。

## 上游与许可

- 上游覆写与脚本：<https://github.com/your98k/Rule-Hub>
- 本仓库只做 Stash → Quantumult X 的格式与 API 移植，脚本逻辑保持上游原样。
- 仅供个人自用与学习，请支持正版。
