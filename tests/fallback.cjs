// Optional regression comparison: node tests/fallback.cjs original.js combined.js
const fs = require("node:fs"), assert = require("node:assert/strict"), vm = require("node:vm");
const sources = process.argv.slice(2).map(p=>fs.readFileSync(p,"utf8"));
assert.equal(sources.length,2);
const samples = [
  ["server","shadowsocks=example.org:443, method=aes-128-gcm, password=test, tag=demo","emoji=1"],
  ["filter","host-suffix, example.org, direct\nhost, api.example.net, reject","policy=Test"],
  ["rewrite","hostname = example.com\n^https://example.com/ad url reject","out=other"],
  ["rewrite","","in=home&unknown=raw"],
];
for (const [type,content,hash] of samples) {
  const run = source => {
    const result=[];
    const context = vm.createContext({
      $parser:{},$environment:{version:"iOS 18.0 v1.10.0-build991"},
      $resource:{link:"https://example.org/resource#"+hash,type,content,tag:"test",info:"",user_agent:""},
      $notify(){},$done(r){result.push(r);return r;},console:{log(){}}
    });
    vm.runInContext(source,context,{timeout:3000});
    const panel = context.$parser, ui = panel.hashToUI(hash);
    const values = Object.fromEntries(ui.sections.flatMap(g=>g.items.map(i=>[i.key,i.value])));
    values.__unknown=ui.unknown;
    assert.ok(result.length);
    return JSON.stringify([result,panel.hashSchema(),ui,panel.uiToHash(values)]);
  };
  assert.equal(run(sources[0]),run(sources[1]),type+" fallback changed");
}
console.log("Fallback comparison OK");
