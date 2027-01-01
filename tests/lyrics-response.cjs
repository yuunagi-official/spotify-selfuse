// Only artificial text and in-memory HTTP stubs. No account, network or music needed.
const fs = require("node:fs"), vm = require("node:vm"), assert = require("node:assert/strict");
const code = new vm.Script(fs.readFileSync("scripts/spotify-lyrics-zh.js","utf8"));
const source = "A red square.";
const translated = "红色方块。";
const zh = {language:"zh-Hans-CN",lines:[translated]};
const fr = {language:"fr",lines:["Test"]};
const test = {lyrics:{language:"en",lines:[{words:source}],alternatives:[fr,zh]}};
const join = (...items) => Buffer.concat(items.map(v=>Buffer.from(v)));
const v = n => n < 128 ? [n] : [128+(n%128),...v(Math.floor(n/128))];
function field(id,content) {
  const bytes = Buffer.from(content);
  return join(v(id*8+2),v(bytes.length),bytes);
}
const alt = data => field(9,join(field(1,data.language),field(2,data.lines[0])));
const line = words => field(2,field(2,words));
const extra = field(61,"keep");
const wrap = (...items)=>join(field(1,join(field(10,"en"),...items)),extra);
async function run(input, mode="alternatives", type="application/json", fetch, prefs) {
  const calls = [], requests = [];
  const data = Buffer.isBuffer(input) ? {bodyBytes:Uint8Array.from(input).buffer} : {body:JSON.stringify(input)};
  code.runInNewContext({
    $request:{url:"https://spclient.wg.spotify.com/color-lyrics/v2/track/"+"a".repeat(22)},
    $response:{statusCode:"200",headers:{"Content-Type":type,"ETag":"old","Keep":"ok"},...data},
    $environment:{variables:{mode, preferHuman:"false"}},
    $prefs:prefs,
    $task:{fetch(req) {
      requests.push(req);
      if (!fetch) return Promise.reject(Error("unexpected request"));
      return fetch(req);
    }},
    $done:x=>calls.push(x), setTimeout,clearTimeout, ArrayBuffer,Uint8Array
  }, {timeout:1500});
  for (let i=0; i<50 && !calls.length; i++) await new Promise(setImmediate);
  assert.equal(calls.length,1);
  if (!fetch) assert.equal(requests.length,0);
  if (calls[0].headers) assert.deepEqual(Object.keys(calls[0].headers),["Content-Type","Keep"]);
  const {bodyBytes,body} = calls[0];
  return bodyBytes ? Buffer.from(bodyBytes) : body ? JSON.parse(body) : null;
}
async function main() {
  const preferred = await run(Buffer.from(JSON.stringify(test)), "alternatives", "application/vnd.test+json");
  assert.deepEqual(preferred.lyrics.alternatives,[zh,fr]);
  assert.equal(await run(preferred),null);
  const inline = await run(test,"inline");
  assert.equal(inline.lyrics.lines[0].words,source+"\n"+translated);
  assert.equal(await run(inline,"inline"),null);
  const bin = wrap(line(source),alt(fr),alt(zh));
  assert.deepEqual(await run(bin,"alternatives","application/protobuf"),wrap(line(source),alt(zh),alt(fr)));
  assert.deepEqual(await run(bin,"inline","application/protobuf"),wrap(line(source+"\n"+translated),alt(fr),alt(zh)));
  for (const bad of [Buffer.from([10,128]),Buffer.alloc(1024001),Buffer.from([0])])
    assert.equal(await run(bad,"inline","application/protobuf"),null);
  const many = {lyrics:{language:"en",lines:Array.from({length:132},(_,i)=>({words:"Square "+i}))}};
  let active=0, max=0, failed=true, store="";
  const prefs = {valueForKey(){return store;}, setValueForKey(s){store=s;}};
  const fetch = async ({url,body}) => {
    const qs = new URLSearchParams(body).getAll("q");
    active++;
    max = Math.max(max,active);
    await new Promise(setImmediate);
    active--;
    if (failed && qs[0].startsWith("Square 50")) return {statusCode:503};
    assert.equal(new URL(url).hostname,"clients5.google.com");
    return {statusCode:200,body:JSON.stringify(qs.map(x=>"方块 "+x.slice(7)))};
  };
  const partial = await run(many,"alternatives","application/json",fetch,prefs);
  assert.equal(partial.lyrics.alternatives[0].lines[50],"");
  assert.equal(partial.lyrics.alternatives[0].lines[101],"方块 101");
  assert.equal(store,"");
  failed=false;
  const complete = await run(many,"alternatives","application/json",fetch,prefs);
  assert.equal(complete.lyrics.alternatives[0].lines[50],"方块 50");
  assert.equal(max,2);
  assert(store);
  assert.deepEqual(await run(many,"alternatives","application/json",undefined,prefs),complete);
  console.log("JSON, protobuf, local alternatives, concurrent batches and cache OK");
}
main().catch(e=>{console.error(e); process.exitCode=1;});
