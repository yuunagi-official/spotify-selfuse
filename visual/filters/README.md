# 可视化分流

使用 Quantumult X build 993 以上及支持分流作者参数的 KOP 解析器。已用 build 996 环境和 2027-01-02 10:39 版解析器离线验证。

在「分流 → 引用资源」编辑对应资源，启用资源解析器（opt-parser=true），更新资源后进入「可视化 → 分流设置」。已有同类资源时原位替换，保留原优先级，避免重复订阅。不要额外指定整包策略或全局 via。

| 文件 | 默认条数 | 可单独控制 |
|---|---:|---|
| [cainiao.list](cainiao.list) | 21 | 腾讯广告、穿山甲、其他广告平台、优比汇 |
| [business.list](business.list) | 21 | ChatGPT 异步连接、Steam 国内下载、微软 Copilot、Bing、OneDrive、MSN 与 Skype、YouTube 教育重定向 |
| [duolingo.list](duolingo.list) | 5 | 广告、学习接口、故事资源 |
| [misc.list](misc.list) | 2 | 两条独立的域名直连规则 |

开关默认全开。关闭某项只移除该项规则，其他资源可能仍匹配同一域名。全部关闭时解析结果为空，建议直接停用整份资源。菜鸟广告域名也可能被其他应用使用。业务例外依赖同名策略组和原有链式转发配置。
