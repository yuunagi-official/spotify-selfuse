// Optional local cross-check using jq 1.6+ (not the iOS runtime).
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {execFileSync} = require("node:child_process");
const source = ["chinamobile","xiaoheihe"].map(id=>fs.readFileSync(id+".snippet","utf8")).join("\n");
const rules = source.split(/\r?\n/).filter(l=>l.includes(" url jsonjq-response-body "));
const mixed = [null,0,false,[],{}, {adPosId:"other"}, {angularContent:""}, {angularContent:1}];
for (const [key,input,output] of [
  ["getAdInfos",{body:[...mixed,{adPosId:"66283"},{adPosId:66283}]},{body:mixed}],
  ["banner",{list:[1,2],balance:20},{list:[],balance:20}],
  ["cornerContentQuery",{list:[{angularContent:"promo"},...mixed]},{list:mixed}],
  ["get_overall_ad_info",{result:{promo:true},status:"ok"},{result:{},status:"ok"}],
]) {
  const matches = rules.filter(l=>l.includes(key));
  assert.equal(matches.length,1);
  const expr = matches[0].split("'")[1];
  const samples = [null,0,[],false,{}, {list:"unexpected",body:5,result:"other"},output];
  const json = [...samples,input].map(x=>JSON.stringify(x)).join("\n");
  const actual = execFileSync("jq",["-c",expr],{input:json,encoding:"utf8"}).trim().split("\n").map(s=>JSON.parse(s));
  assert.deepEqual(actual,[...samples,output],key);
}
console.log("4 jq rules checked against mixed and unexpected data");
