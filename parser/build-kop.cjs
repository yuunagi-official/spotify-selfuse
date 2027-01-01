const fs = require("node:fs");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
// Hash canonical Git text, independent of the working tree's CRLF setting.
const lyricsVersion = createHash("sha256")
  .update(fs.readFileSync("scripts/spotify-lyrics-zh.js","utf8").replace(/\r\n/g,"\n"))
  .digest("hex").slice(0,12);
const meta = {
  chinamobile: ["中国移动去广告", "启动或登录异常时，先关闭开屏过滤。底栏开关会同步控制配套页面。"],
  xiaoheihe: ["小黑盒去广告", "分别控制启动广告和社区信息流。"],
  spotify: ["Spotify 去广告", "歌词翻译可单独开启。alternatives 使用备选译文，inline 同屏显示双语。"],
  duolingo: ["多邻国", "可分别处理批量响应和单独的用户资料响应。"],
};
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
    gate + "script-response-body " + script + "?v=" + lyricsVersion + parameters);
}
const write = process.argv.includes("--write");
if (write) fs.mkdirSync("visual", {recursive:true});
let controlCount = 0;
for (const [id,[title,desc]] of Object.entries(meta)) {
  const filename = id + ".snippet";
  const lines = fs.readFileSync(filename,"utf8").replace(/\r/g,"").split("\n");
  const header = ["#!name="+title, "#!desc="+desc, "#!author=yuunagi-official", "#!version=2026.12.31"];
  const body = [], args = [], seen = new Set();
  let pending = "";
  for (const line of lines) {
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
    const suffix = args.length && / url script-.*\.js$/.test(line) ? "#"+args.join("&") : "";
    body.push(pending+line+suffix);
    pending = "";
  }
  assert.equal(pending,"");
  if (id === "spotify") addLyrics(header,body);
  controlCount += header.filter(line=>/^#!arg(?: |uments=)/.test(line)).length;
  const output = header.join("\n")+"\n\n"+body.join("\n").trim()+"\n";
  const target = "visual/"+filename;
  if (write) fs.writeFileSync(target,output);
  else assert.equal(fs.readFileSync(target,"utf8").replace(/\r/g,""),output,target);
}

const readme = fs.readFileSync("legacy.md","utf8").replace(/\r/g,"");
const prefix = "https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/";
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
  "使用 Quantumult X 1.10.0 build 991 或更新版本，搭配 [KOP-XIAO 原版解析器](https://raw.githubusercontent.com/KOP-XIAO/QuantumultX/master/Scripts/resource-parser.js)。已用 2026-12-31 09:20 版测试。",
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
const summary = {chinamobile:"开屏、底栏、钱包等 13 组",xiaoheihe:"开屏、信息流",spotify:"8 组过滤设置、歌词翻译及 3 项偏好",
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
  "### Spotify 歌词翻译","",
  "更新「Spotify 去广告」后，在模块设置中打开「启用歌词翻译」。翻译默认关闭。原独立歌词订阅已下架，切换后请移除旧引用，避免两份规则重复处理。",
  "",
  "歌词可以作为备选译文（alternatives）显示，也可以与原文同屏（inline）。可优先查询人工译文。主翻译接口每批超时可选 2.5、4 或 6 秒。开启后可能向网易云、QQ 音乐查询歌曲，并向 Google 发送歌词翻译。",
  "",
  "## 使用提示","",
  ...readme.split("### 使用提示\n")[1].split("### 更新和排查")[0].trim().split("\n").slice(1),
  "- Spotify 歌词脚本地址会随脚本内容更新。无需修改订阅地址，也无需清除其他脚本缓存。",
  "- 先保存面板，再保存资源。设置保存在资源链接的 # 后面。恢复默认值后保存即可清除对应的覆盖值。",
  "- 若只看到通用参数，请确认地址中有 /visual/，解析器和重写都已更新，且该重写已开启资源解析。",
  "- 中国移动若出现启动或登录异常，可关闭「过滤开屏广告」。关闭整份重写请取消勾选，分流和 HTTPS 解密范围请另行检查。",
  "- 未使用解析器的旧设备可保留[普通版](legacy.md)。切回普通版时换回原地址，关闭对应资源的解析器并更新。",
  "",
  "<details>","<summary>手动配置与维护</summary>","",
  "    [rewrite_remote]", ...rewrites.map(l=>"    "+l), "",
  "    [filter_remote]", ...filters.map(l=>"    "+l), "",
  "仓库根目录的普通版是规则来源。修改后运行以下命令生成并测试可视化版，请提供可信的原版解析器文件。",
  "",
  "    node parser/build-kop.cjs --write",
  "    node parser/build-kop.cjs",
  "    node tests/kop.cjs /path/to/resource-parser.js",
  "    node tests/check.cjs",
  "    node tests/lyrics-options.cjs","","</details>","");
const page = doc.join("\n");
for (const [target, data] of [
  ["README.md",page],
  ["visual/README.md",page.replace("(legacy.md)","(../legacy.md)")],
]) {
  if (write) fs.writeFileSync(target,data);
  else assert.equal(fs.readFileSync(target,"utf8").replace(/\r/g,""),data,target);
}
