// Supply a trusted, unmodified KOP-XIAO resource-parser.js; no phone APIs or network required.
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const vm = require("node:vm");
const read = p => readFileSync(p, "utf8").replace(/\r/g, "");
const parser = new vm.Script(read(process.argv[2]), {filename:"resource-parser.js"});
const version = require("node:crypto").createHash("sha256")
  .update(read("scripts/spotify-lyrics-zh.js")).digest("hex").slice(0,12);
const base = "https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/";
const counts = {chinamobile:16, xiaoheihe:3, spotify:15, duolingo:2};
const optIn = new Set(["启用歌词翻译","隐藏首页播客推荐","隐藏播放页发现流","隐藏搜索框热词","隐藏活动提示","隐藏卡券页横幅"]);
const lines = s => s.split(/\r?\n/).filter(l => l.trim() && !l.startsWith("#"));
function run(resource, build) {
  const answers = [];
  const ctx = {
    $environment:{version:"iOS 18.0 v1.10.0-build"+build},
    $resource:resource, $notify(){}, console:{log(){}},
    $done(x){answers.push(x);return x;}
  };
  if (!resource.content) ctx.$parser = {};
  parser.runInNewContext(ctx,{timeout:3000});
  assert.equal(answers.length,1);
  return {api:ctx.$parser, result:answers[0], env:ctx.$environment};
}
function panel(resource,build) {
  const {api,env} = run({...resource,content:""}, build);
  const code = ["hashSchema","hashToUI","uiToHash"].map(k=>"$parser."+k+"="+api[k].toString()+";").join("\n");
  return vm.runInNewContext(code+"\n$parser",{$resource:resource,$parser:{},$environment:env},{timeout:2000});
}
function settings(api,hash) {
  const ui = api.hashToUI(hash);
  assert.equal(ui.version,2);
  return Array.from(ui.sections).flatMap(g=>Array.from(g.items)).filter(i=>i.key?.startsWith("arg."));
}
const modern = read(process.argv[2]).includes("function _moduleGroups(");
const layouts = {
  spotify: ["广告与推广","首页与播放","歌词翻译","搜索与兼容"],
  chinamobile: ["启动与导航","首页","我的与提醒","业务页面"],
};
const plain = s => s.split("—").at(-1);
for (const build of [991,992,993,996]) {
  let variants = 0;
  for (const grouped of [false,true]) for (const [id,count] of Object.entries(counts)) {
    if (grouped && !layouts[id]) continue;
    const file = (grouped?"grouped/":"")+id+".snippet", content = read("visual/"+file);
    const resource = {content,tag:id,link:base+file,type:"rewrite",info:"",user_agent:""};
    const api = panel(resource,build);
    const items = settings(api,"");
    if (modern && build >= 992) {
      const groups = Array.from(api.hashToUI("").sections).filter(g=>g.items.some(i=>i.key?.startsWith("arg.")));
      if (grouped) assert.deepEqual(groups.map(g=>g.title),layouts[id].map(t=>"⚙️ "+t));
      for (const item of items) {
        assert(item.description?.trim(),item.key);
        assert.equal(item.label,plain(decodeURIComponent(item.key.slice(4))));
        if (item.type==="select") assert(item.options.every(o=>o.value!==o.label));
      }
    }
    assert.equal(items.length,count,id);
    const defaults = Object.fromEntries(items.map(i=>[i.key,i.value]));
    if (read(process.argv[2]).includes("argInfo.has")) {
      for (const [,label,help] of content.matchAll(/^#!arg info ([^ ]+) = (.+)$/gm)) {
        assert.ok(items.find(i=>decodeURIComponent(i.key.slice(4))===label)?.description?.includes(help),label);
      }
    }
    assert.equal(api.uiToHash(defaults),"");
    const rules = lines(content).filter(l=>!l.startsWith("hostname"));
    const original = lines(read(id+".snippet").replace(/^#\^/gm,"^"));
    const clean = rows => rows.filter(l=>!l.startsWith("hostname")).map(l=>l.replace(/\.js\?v=[a-f0-9]{12}(?:#.*)?$/,".js"));
    function check(values) {
      const hash = api.uiToHash(values);
      assert.doesNotMatch(hash,/[ ,\r\n]/);
      const saved = settings(api,hash);
      assert.deepEqual(Object.fromEntries(saved.map(i=>[i.key,i.value])),values);
      const {result} = run({...resource,link:resource.link+(hash?"#"+hash:"")},build);
      assert.ok(!result.error,id+" "+result.error);
      const output = lines(result.content);
      const names = rows=>rows.filter(x=>x.startsWith("hostname")).flatMap(l=>l.split("=")[1].split(",").map(h=>h.trim())).sort();
      assert.deepEqual(names(output),names(original),id+" MITM");
      const config = Object.fromEntries(saved.map(i=>[plain(i.label),i.value]));
      const expected = rules.map(rule=>{
        const gate = /^\{\{\{([^}]+)\}\}\} /.exec(rule);
        let row = gate ? rule.slice(gate[0].length) : rule;
        if (gate && !config[plain(gate[1])]) row = row.replace(" url "," -url ");
        return row.replace(/\{\{\{([^}]+)\}\}\}/g,(_,k)=>String(config[plain(k)]));
      });
      if (grouped) {
        const prior = {...resource,link:base+id+".snippet",content:read("visual/"+id+".snippet")};
        const oldHash = hash.split("&").map(pair=>pair.replace(/^arg\.[^=]+/,k=>"arg."+encodeURIComponent(plain(decodeURIComponent(k.slice(4)))))).join("&");
        const old = run({...prior,link:prior.link+(oldHash?"#"+oldHash:"")},build).result;
        assert.deepEqual(output,lines(old.content),id+" grouped parity "+hash);
      }
      const actual = output.filter(l=>!l.startsWith("hostname"));
      assert.deepEqual(actual,expected,id+" "+hash);
      for (const row of actual.filter(r=>r.includes(base.replace("visual/", "scripts/")))) {
        const url = new URL(row.split(" ").pop());
        const source = read("scripts/"+url.pathname.split("/").pop());
        const digest = require("node:crypto").createHash("sha256").update(source).digest("hex");
        assert.equal(url.search,"?v="+digest.slice(0,12));
      }
      const argsFor = name => new URLSearchParams(actual.find(l=>l.includes("/"+name+".js?")).split("#").pop());
      if (id === "duolingo") {
        const params = argsFor("duolingo-max");
        assert.equal(params.get("batch"),String(config["处理批量响应"]));
        assert.equal(params.get("profile"),String(config["处理单独的用户资料响应"]));
      }
      if (id === "spotify") {
        assert.equal(argsFor("spotify-home-ad").get("hidePodcasts"),String(config["隐藏首页播客推荐"]));
        assert.equal(argsFor("spotify-search-ad").get("legacySearch"),String(config["兼容旧版搜索广告"]));
        const lyrics = actual.filter(l=>l.includes("color-lyrics"));
        assert.equal(lyrics.length,2);
        const enabled = config["启用歌词翻译"];
        const separator = enabled ? " url " : " -url ";
        const [pattern, header] = lyrics[0].split(separator);
        assert.ok(header?.startsWith("request-header "));
        assert.equal(lyrics[1].split(separator)[0],pattern);
        assert.ok(lyrics[1].includes(separator+"script-response-body "));
        const re = new RegExp(pattern);
        const path = "https://ap-spclient.wg.spotify.com:443/color-lyrics/v2/track/";
        assert(re.test(path+"a".repeat(22)+"?format=json"));
        assert(!re.test(path+"a".repeat(21)));
        assert(!re.test(path+"a".repeat(23)));
        assert(!re.test(path.replace(".com:",".com.invalid:")+"a".repeat(22)));
        const url = new URL(lyrics[1].split(" ").pop());
        assert.equal(url.origin+url.pathname,base.replace("/visual/","/scripts/spotify-lyrics-zh.js"));
        assert.equal(actual.filter(l=>l.includes("spotify-lyrics-zh.js")).length,1);
        assert.equal(url.search, "?v="+version);
        const args = new URLSearchParams(url.hash.slice(1));
        assert.equal(args.get("mode"),config["歌词显示"]);
        assert.equal(args.get("preferHuman"),String(config["优先查询人工译文"]));
        assert.equal(args.get("timeoutMs"),config["机器翻译单批超时（毫秒）"]);
      }
      assert.deepEqual(clean(actual.filter(l=>id!=="spotify" || !l.includes("color-lyrics"))).map(l=>l.replace(" -url "," url ")),clean(original));
      assert.doesNotMatch(result.content,/\{\{\{/);
      variants++;
    }
    check(defaults);
    const off = {...defaults};
    for (const item of items) {
      if (item.type==="switch") {
        assert.equal(item.value,!optIn.has(plain(item.label)));
        off[item.key] = false;
        check({...defaults,[item.key]:!item.value});
      } else {
        assert.equal(item.type,"select");
        for (const option of item.options) check({...defaults,[item.key]:option.value});
        off[item.key] = item.options.at(-1).value;
      }
    }
    check(off);
    if (id === "spotify") {
      const byName = Object.fromEntries(items.map(item=>[plain(item.label),item]));
      const gate = byName["启用歌词翻译"].key, mode = byName["歌词显示"];
      const prefer = byName["优先查询人工译文"].key, time = byName["机器翻译单批超时（毫秒）"];
      assert.equal(api.uiToHash({...defaults,[gate]:true}),"arg."+encodeURIComponent((grouped?"歌词翻译—":"")+"启用歌词翻译")+"=true");
      for (const state of [true,false]) for (const m of mode.options)
        for (const human of [true,false]) for (const t of time.options)
          check({...defaults,[gate]:state,[mode.key]:m.value,[prefer]:human,[time.key]:t.value});
      check({...off,[gate]:true});
    }
  }
  console.log("QX",build,"verified",Object.values(counts).reduce((a,b)=>a+b),"controls across",Object.keys(counts).length,"rewrites,",variants,"cases");
}
