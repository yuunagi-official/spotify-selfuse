const fs = require("node:fs");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
require("./build-feeds.cjs");
const prefix = "https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/";
// Use the canonical Git text to refresh only scripts whose content changed.
function versioned(line) {
  const path = line.split(" ").pop().split("#")[0];
  if (!path.startsWith(prefix + "scripts/") || !path.endsWith(".js")) return line;
  const version = createHash("sha256")
    .update(fs.readFileSync(path.slice(prefix.length), "utf8").replace(/\r\n/g, "\n"))
    .digest("hex").slice(0,12);
  return line.replace(path, path + "?v=" + version);
}
const meta = {
  chinamobile: ["中国移动去广告", "启动或登录异常时，先关闭开屏过滤。底栏开关会同步控制配套页面。"],
  xiaoheihe: ["小黑盒去广告", "开屏、推荐与热点信息流、全局广告弹窗。保留签到和通知。"],
  spotify: ["Spotify 去广告", "发现流、首页播客隐藏和歌词翻译默认关闭。搜索误删时先关旧版兼容。"],
  duolingo: ["多邻国", "可分别处理批量响应和单独的用户资料响应。"],
};
// KOP uses separate help syntax for rule gates and scalar fragment values.
const help = {
  chinamobile: {
    过滤开屏广告: "保留原来的 startInit 拦截。若启动、登录或首页加载异常，先关闭此项。",
    精简底部导航: "会同时处理配套页面，爱购或娱乐可能显示空白。",
    过滤首页弹窗: "可能一并隐藏首页活动提醒。",
    过滤移动云广告位: "仅过滤广告位 66283，其余条目保留。",
    隐藏搜索框热词: "只拦截搜索框的推荐词接口，保留主动搜索。",
    隐藏活动提示: "整条提示接口会被拦截，可能同时隐藏服务提醒。",
    隐藏卡券页横幅: "仅处理卡券页横幅，不拦卡券列表。",
  },
  xiaoheihe: {
    过滤信息流广告: "处理首页推荐和热点，保留分页游标和推荐条数提示。",
    过滤全局广告弹窗: "仅清空全局广告结果，保留签到状态接口。",
  },
  spotify: {
    过滤推广歌单: "只匹配路径中的特定 AI DJ 标识。",
    隐藏播放页发现流: "会同时隐藏正常内容推荐。",
    过滤搜索广告: "移除带有广告跟踪链接的板块。关闭后旧版兼容选项也停止生效。",
    兼容旧版搜索广告: "额外按字段和大小判断。若搜索结果缺失，请先关闭此项。",
    隐藏首页播客推荐: "需开启首页广告过滤。只影响默认首页的播客推荐区。",
    启用歌词翻译: "优先使用已有中文译文。缺少译文时可能向外部服务发送歌曲信息和歌词。",
    歌词显示: "alternatives 提供备选译文，inline 将原文和译文放在同一行组。",
    优先查询人工译文: "会查询网易云和 QQ 音乐。关闭后仍可使用已有译文和 Google 翻译。",
    "机器翻译单批超时（毫秒）": "每批主接口的等待上限，整次查询共用 9 秒预算。",
  },
  duolingo: {
    处理批量响应: "只处理成功返回的资料子项。保留错误、304 和已有的 Gold 记录。",
    处理单独的用户资料响应: "仅作用于独立资料接口，不修改服务端订阅。",
  },
};
function addHelp(id, header) {
  const scalar = [];
  for (const [name, description] of Object.entries(help[id])) {
    if (header.some(line=>line.startsWith("#!arguments="+name+":"))) {
      scalar.push(name+":"+description);
    } else {
      assert(header.some(line=>line.startsWith("#!arg ") && line.includes(" "+name+" = ")),name);
      header.push("#!arg info "+name+" = "+description);
    }
  }
  if (scalar.length) header.push("#!arguments-desc="+scalar.join("\\n"));
}
// A switch gates both the ETag request rule and the matching translation response.
function addLyrics(header, body) {
  header.push(
    "#!arg switch 启用歌词翻译 = false",
    "#!arg select 歌词显示 = alternatives | inline",
    "#!arguments=优先查询人工译文:true",
    "#!arg select 机器翻译单批超时（毫秒） = 4000 | 2500 | 6000"
  );
  const track = "^https:\\/\\/(?:[\\w-]+-)?spclient(?:\\.wg)?\\.spotify\\.com(?::443)?\\/color-lyrics\\/v2\\/track\\/[A-Za-z0-9]{22}(?:[/?]|$)";
  const gate = "{{{启用歌词翻译}}} " + track + " url ";
  const script = "https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/scripts/spotify-lyrics-zh.js";
  const parameters = "#mode={{{歌词显示}}}&preferHuman={{{优先查询人工译文}}}&timeoutMs={{{机器翻译单批超时（毫秒）}}}";
  body.push("# 歌词翻译",
    gate + "request-header (\\r\\n)[Ii][Ff]-[Nn][Oo][Nn][Ee]-[Mm][Aa][Tt][Cc][Hh]:[^\\r\\n]*(\\r\\n) request-header $1",
    gate + "script-response-body " + script + parameters);
}
const write = process.argv.includes("--write");
if (write) fs.mkdirSync("visual", {recursive:true});
let controlCount = 0;
for (const [id,[title,desc]] of Object.entries(meta)) {
  const filename = id + ".snippet";
  const lines = fs.readFileSync(filename,"utf8").replace(/\r/g,"").split("\n");
  const header = ["#!name="+title, "#!desc="+desc, "#!author=yuunagi-official", "#!version=2027.01.01"];
  const body = [], args = [], seen = new Set();
  let pending = "";
  let optional = false;
  for (let line of lines) {
    if (line.startsWith("#@optional ")) {
      assert(!pending);
      const [,key,label] = line.split(" ");
      assert(key && label && !seen.has(label));
      seen.add(label);
      header.push("#!arg switch "+label+" = false");
      pending = "{{{"+label+"}}} ";
      optional = true;
      continue;
    }
    if (optional) {
      assert.match(line, /^#\^.* url /);
      line = line.slice(1);
      optional = false;
    }
    if (line.startsWith("#@visual ")) continue;
    if (line.startsWith("#@qx ")) {
      const [,key,raw] = line.split(" ");
      const label = ({
        cmnav:"精简底部导航", cmhometop:"净化首页顶部", cmmypage:"净化我的页面",
        cmhomefeed:"精简首页推荐", cmpulldown:"过滤首页下拉广告", cmadslot:"过滤移动云广告位",
        spconfig:"处理配置与缓存", spadreports:"拦截广告上报",
      })[key] || "过滤" + raw;
      if (!seen.has(label)) header.push("#!arg switch "+label+" = true");
      seen.add(label);
      pending = "{{{"+label+"}}} ";
      continue;
    }
    if (line.startsWith("#@param ")) {
      const [,key,name,...choices] = line.split(" ");
      const label = key === "timeoutMs" ? name+"（毫秒）" : name;
      if (choices.length) {
        header.push("#!arg select "+label+" = "+choices.map(x=>x.split(":")[0]).join(" | "));
      } else {
        // Scalar script booleans must expand into true/false, never gate the script rule.
        header.push("#!arguments="+label+":true");
      }
      args.push(key+"={{{"+label+"}}}");
      continue;
    }
    if (pending) assert.match(line,/ url /);
    let suffix = args.length && / url script-.*\.js$/.test(line) ? "#"+args.join("&") : "";
    if (id === "spotify" && line.endsWith("/spotify-home-ad.js")) {
      header.push("#!arguments=隐藏首页播客推荐:false");
      suffix = "#hidePodcasts={{{隐藏首页播客推荐}}}";
    }
    if (id === "spotify" && line.endsWith("/spotify-search-ad.js")) {
      header.push("#!arguments=兼容旧版搜索广告:true");
      suffix = "#legacySearch={{{兼容旧版搜索广告}}}";
    }
    body.push(pending+line+suffix);
    pending = "";
  }
  assert.equal(pending,"");
  if (id === "spotify") addLyrics(header,body);
  controlCount += header.filter(line=>/^#!arg(?: |uments=)/.test(line)).length;
  addHelp(id, header);
  const output = header.join("\n")+"\n\n"+body.map(versioned).join("\n").trim()+"\n";
  const target = "visual/"+filename;
  if (write) fs.writeFileSync(target,output);
  else assert.equal(fs.readFileSync(target,"utf8").replace(/\r/g,""),output,target);
}

const readme = fs.readFileSync("legacy.md","utf8").replace(/\r/g,"");
const remote = name => readme.split("["+name+"_remote]\n")[1].split("\n"+String.fromCharCode(96).repeat(3))[0].trim().split("\n");
const rewrites = remote("rewrite").map(line=>line.replace(prefix,prefix+"visual/")
  .replace(/, opt-parser=false/g,"").replace(", enabled=true",", opt-parser=true, enabled=true"));
const filters = remote("filter");
function link(text,rew,fil) {
  const object = {};
  if (rew.length) object.rewrite_remote = rew;
  if (fil.length) object.filter_remote = fil;
  return "["+text+"](https://quantumult.app/x/open-app/add-resource?remote-resource="+encodeURIComponent(JSON.stringify(object))+")";
}
const doc = [
  "# Quantumult X · 可视化重写",
  "",
  `${rewrites.length} 项重写 · ${controlCount} 个可调参数 · ${filters.length} 组配套分流`,
  "",
  "使用 Quantumult X 1.10.0 build 991 或更新版本，搭配 [KOP-XIAO 原版解析器](https://raw.githubusercontent.com/KOP-XIAO/QuantumultX/master/Scripts/resource-parser.js)。使用 2026-12-31 09:20 和 2027-01-01 08:04 两版解析器做离线测试。",
  "",
  "[各应用的参考实现、取舍与测试方法](SOURCES.md)",
  "",
  "## 快速导入",
  "",
  "用 iPhone Safari 打开本页。导入前请阅读[使用提示](#使用提示)。所有重写均已开启资源解析，配套分流独立管理。",
  "",
  link(`全部导入 · ${rewrites.length} 项重写和 ${filters.length} 组分流`,rewrites,filters)+" · "+link("仅重写",rewrites,[])+" · "+link("仅分流",[],filters),
  "",
  "| 应用 | 可调项 | 单独导入 | 配套导入 | 原文件 |",
  "| --- | --- | --- | --- | --- |",
];
const summary = {chinamobile:"开屏、底栏、钱包、热词等 16 组",xiaoheihe:"开屏、信息流、全局弹窗",spotify:"广告过滤、首页推荐、发现流、歌词翻译",
  duolingo:"批量响应、单独资料响应"};
for (const line of rewrites) {
  const url = line.split(",")[0];
  const id = url.split("/").pop().split(".")[0];
  assert.ok(meta[id] && summary[id]);
  const paired = filters.filter(l=>l.startsWith(prefix+"filters/"+id+".list,"));
  doc.push("| "+[meta[id][0],summary[id],link("重写",[line],[]),
    paired.length?link("一起装",[line],paired)+" · "+link("分流",[],paired):"—","[地址]("+url+")"].join(" | ")+" |");
}
doc.push("",
  "## 调整参数","",
  "首次导入后先成功更新一次。进入「重写 → 引用资源」，编辑链接，点「可视化 → 模块设置」。",
  "",
  "已装可视化版的用户直接更新即可。旧订阅可原样使用，或将重写地址替换为上表的原文件地址，开启资源解析器并更新。不要同时启用两版。原分流不必重装。",
  "",
  "### 按需开启","",
  "- Spotify 的「隐藏首页播客推荐」随「过滤首页广告」生效，只处理默认首页。「隐藏播放页发现流」会隐藏正常推荐。两项默认关闭。",
  "- Spotify 搜索页先识别广告跟踪地址。「兼容旧版搜索广告」默认沿用大字段判断，若普通内容消失可单独关闭。",
  "- 中国移动的热词、活动提示、卡券横幅默认保留。隐藏活动提示可能影响服务提醒，按需开启。","",
  "### Spotify 歌词翻译","",
  "更新「Spotify 去广告」后，在模块设置中打开「启用歌词翻译」。翻译默认关闭。原独立歌词订阅已下架，切换后请移除旧引用，避免两份规则重复处理。",
  "",
  "优先复用行数匹配的现有简中译文，保留其他语言。歌词可以作为备选译文（alternatives）显示，也可以与原文同屏（inline）。可优先查询人工译文。机器翻译最多并行两批，每批主接口超时可选 2.5、4 或 6 秒，整次请求共用 9 秒预算。开启后可能向网易云、QQ 音乐查询歌曲，并向 Google 发送歌词翻译。",
  "",
  "## 使用提示","",
  ...readme.split("### 使用提示\n")[1].split("### 更新和排查")[0].trim().split("\n").slice(1),
  "- 可视化版按内容更新本仓库脚本的缓存版本。无需修改订阅地址，也无需清除其他脚本缓存。",
  "- 先保存面板，再保存资源。设置保存在资源链接的 # 后面。恢复默认值后保存即可清除对应的覆盖值。",
  "- 若只看到通用参数，请确认地址中有 /visual/，解析器和重写都已更新，且该重写已开启资源解析。",
  "- 中国移动若出现启动或登录异常，可关闭「过滤开屏广告」。关闭整份重写请取消勾选，分流和 HTTPS 解密范围请另行检查。",
  "- 未使用解析器的旧设备可保留[普通版](legacy.md)。切回普通版时换回原地址，关闭对应资源的解析器并更新。",
  "",
  "<details>","<summary>手动配置与维护</summary>","",
  "    [rewrite_remote]", ...rewrites.map(l=>"    "+l), "",
  "    [filter_remote]", ...filters.map(l=>"    "+l), "",
  "根目录的普通版是规则来源。Spotify 信息流脚本由 parser/feed/ 生成。修改后运行以下命令，最后一项需要 jq。",
  "",
  "    node parser/build-kop.cjs --write",
  "    node parser/build-kop.cjs",
  "    node tests/kop.cjs /path/to/resource-parser.js",
  "    node tests/check.cjs",
  "    node tests/visual.cjs",
  "    node tests/responses.cjs",
  "    node tests/lyrics-options.cjs",
  "    node tests/lyrics-response.cjs",
  "    node tests/jq.cjs","","</details>","");
const page = doc.join("\n");
for (const [target, data] of [
  ["README.md",page],
  ["visual/README.md",page.replace("(legacy.md)","(../legacy.md)").replace("(SOURCES.md)","(../SOURCES.md)")],
]) {
  if (write) fs.writeFileSync(target,data);
  else assert.equal(fs.readFileSync(target,"utf8").replace(/\r/g,""),data,target);
}
