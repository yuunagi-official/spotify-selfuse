// Supply a trusted, unmodified KOP-XIAO resource-parser.js; no phone APIs or network required.
const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const vm = require("node:vm");
const read = p => readFileSync(p, "utf8").replace(/\r/g, "");
const parser = new vm.Script(read(process.argv[2]), {filename:"resource-parser.js"});
const version = require("node:crypto").createHash("sha256")
  .update(read("scripts/spotify-lyrics-zh.js")).digest("hex").slice(0,12);
const base = "https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/visual/";
const counts = {chinamobile:13, xiaoheihe:2, spotify:8, "spotify-lyrics":3, duolingo:2, weatherkit:2};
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
for (const build of [991,992]) {
  let variants = 0;
  for (const [id,count] of Object.entries(counts)) {
    const file = id+".snippet", content = read("visual/"+file);
    const resource = {content,tag:id,link:base+file,type:"rewrite",info:"",user_agent:""};
    const api = panel(resource,build);
    const items = settings(api,"");
    assert.equal(items.length,count,id);
    const defaults = Object.fromEntries(items.map(i=>[i.key,i.value]));
    assert.equal(api.uiToHash(defaults),"");
    const rules = lines(content).filter(l=>!l.startsWith("hostname"));
    const original = lines(read(file));
    const clean = rows => rows.filter(l=>!l.startsWith("hostname")).map(l=>l.replace(".js?v="+version+"#", ".js#").replace(/\.js#.*$/,".js"));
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
      const config = Object.fromEntries(saved.map(i=>[i.label,i.value]));
      const expected = rules.map(rule=>{
        const gate = /^\{\{\{([^}]+)\}\}\} /.exec(rule);
        let row = gate ? rule.slice(gate[0].length) : rule;
        if (gate && !config[gate[1]]) row = row.replace(" url "," -url ");
        return row.replace(/\{\{\{([^}]+)\}\}\}/g,(_,k)=>String(config[k]));
      });
      const actual = output.filter(l=>!l.startsWith("hostname"));
      assert.deepEqual(actual,expected,id+" "+hash);
      if (id === "spotify-lyrics") {
        const url = new URL(actual.find(l=>l.includes(" url script-response-body ")).split(" ").pop());
        assert.equal(url.search, "?v="+version);
        const args = new URLSearchParams(url.hash.slice(1));
        assert.equal(args.get("mode"),config["歌词显示"]);
        assert.equal(args.get("preferHuman"),String(config["优先查询人工译文"]));
        assert.equal(args.get("timeoutMs"),config["机器翻译单批超时（毫秒）"]);
      }
      assert.deepEqual(clean(actual).map(l=>l.replace(" -url "," url ")),clean(original));
      assert.doesNotMatch(result.content,/\{\{\{/);
      variants++;
    }
    check(defaults);
    const off = {...defaults};
    for (const item of items) {
      if (item.type==="switch") {
        assert.equal(item.value,true);
        off[item.key] = false;
        check({...defaults,[item.key]:false});
      } else {
        assert.equal(item.type,"select");
        for (const option of item.options) check({...defaults,[item.key]:option.value});
        off[item.key] = item.options.at(-1).value;
      }
    }
    check(off);
    if (id === "spotify-lyrics") {
      for (const mode of items[0].options) for (const prefer of [true,false]) for (const time of items[2].options)
        check({[items[0].key]:mode.value,[items[1].key]:prefer,[items[2].key]:time.value});
    }
  }
  console.log("QX",build,"verified 30 controls across 6 rewrites,",variants,"cases");
}
