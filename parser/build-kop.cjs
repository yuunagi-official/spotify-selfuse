const fs = require("node:fs");
const assert = require("node:assert/strict");
const meta = {
  chinamobile: ["中国移动去广告", "启动或登录异常时，先关闭开屏过滤。底栏开关会同步控制配套页面。"],
  xiaoheihe: ["小黑盒去广告", "分别控制启动广告和社区信息流。"],
  spotify: ["Spotify 去广告", "首页、搜索和滚动流可分别关闭。配置响应和缓存请求头联动。"],
  "spotify-lyrics": ["Spotify 歌词双语翻译", "alternatives 使用备选译文，inline 同屏显示双语。主翻译接口按批次计时。"],
  weatherkit: ["iOS 天气全功能", "天气请求与响应联动。EU、CN、US 对应欧洲、中国、美国标准，仅影响脚本自行计算的指数。"],
  duolingo: ["多邻国", "可分别处理批量响应和单独的用户资料响应。"],
};
const write = process.argv.includes("--write");
if (write) fs.mkdirSync("visual", {recursive:true});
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
        spconfig:"处理配置与缓存", spadreports:"拦截广告上报", wkweather:"启用天气增强",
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
  const output = header.join("\n")+"\n\n"+body.join("\n").trim()+"\n";
  const target = "visual/"+filename;
  if (write) fs.writeFileSync(target,output);
  else assert.equal(fs.readFileSync(target,"utf8").replace(/\r/g,""),output,target);
}

const readme = fs.readFileSync("README.md","utf8").replace(/\r/g,"");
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
  "适用于 Quantumult X 1.10.0 build 991 及以上，搭配 [KOP-XIAO 原版解析器](https://raw.githubusercontent.com/KOP-XIAO/QuantumultX/master/Scripts/resource-parser.js)。已用 2026-12-31 09:20 版测试。无需安装仓库的自定义解析器。",
  "",
  "**已装普通版**　编辑已有重写，把链接换成下表对应的原文件地址，开启「资源解析器」并保存。更新一次，重新编辑链接，点「可视化」→「模块设置」。同一应用的两版不要同时启用。原分流无需重装。",
  "",
  "**首次安装**　请先阅读[脚本来源、证书与隐私说明](../README.md#使用提示)。用 Safari 打开此页，按需导入。",
  "",
  link("全部导入 · 6 项重写和 2 组分流",rewrites,filters)+" · "+link("仅重写",rewrites,[])+" · "+link("仅分流",[],filters),
  "",
  "| 应用 | 可调项 | 单独导入 | 配套导入 | 原文件 |",
  "| --- | --- | --- | --- | --- |",
];
const summary = {chinamobile:"开屏、底栏、钱包等 13 组",xiaoheihe:"开屏、信息流",spotify:"首页、搜索、推广等 8 组",
  "spotify-lyrics":"显示方式、人工译文优先、每批超时",weatherkit:"天气增强、空气质量计算标准",duolingo:"批量响应、单独资料响应"};
for (const line of rewrites) {
  const url = line.split(",")[0];
  const id = url.split("/").pop().split(".")[0];
  assert.ok(meta[id] && summary[id]);
  const paired = filters.filter(l=>l.startsWith(prefix+"filters/"+id+".list,"));
  doc.push("| "+[meta[id][0],summary[id],link("重写",[line],[]),
    paired.length?link("一起装",[line],paired)+" · "+link("分流",[],paired):"—","[地址]("+url+")"].join(" | ")+" |");
}
doc.push("",
  "## 使用提示","",
  "- 点两次保存，先保存面板，再保存资源。设置保存在资源链接的 # 后面。恢复默认值后保存即可清除对应的覆盖值。",
  "- 若只看到通用参数，请确认地址中有 /visual/，解析器和重写都已更新，且该重写已开启资源解析。首次使用或脚本未更新时请刷新脚本缓存。",
  "- 中国移动若出现启动或登录异常，可关闭「过滤开屏广告」。天气标准仅影响脚本计算的指数。关闭整份重写请取消勾选，分流和 HTTPS 解密范围请另行检查。",
  "- 歌词 alternatives 为备选译文，inline 为同屏显示。优先人工译文会向第三方查询歌曲，机器翻译使用 Google。超时设置只影响主翻译接口。",
  "- 退回普通版时换回[原地址](../README.md)，关闭对应资源解析器并更新。原自定义解析器的参数需要在新版面板重新选择。",
  "",
  "## 维护与验证","",
  "仓库根目录的普通版是规则来源。修改后运行以下命令生成并测试可视化版，请提供可信的原版解析器文件。",
  "",
  "    node parser/build-kop.cjs --write",
  "    node parser/build-kop.cjs",
  "    node tests/kop.cjs /path/to/resource-parser.js",
  "    node tests/check.cjs",
  "    node tests/lyrics-options.cjs","");
const page = doc.join("\n");
if (write) fs.writeFileSync("visual/README.md",page);
else assert.equal(fs.readFileSync("visual/README.md","utf8").replace(/\r/g,""),page);
