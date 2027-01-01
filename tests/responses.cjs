// Offline tests for the two JSON response scripts and exact URL boundaries.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = file => fs.readFileSync(file, "utf8").replace(/\r/g, "");
const rules = ["chinamobile", "xiaoheihe", "spotify", "duolingo"].flatMap(id =>
  read(id + ".snippet").split("\n").filter(line => /^#?\^/.test(line)).map(line => {
    const [pattern, action] = line.replace(/^#/, "").split(" url ");
    return {re: new RegExp(pattern), action, optional: line.startsWith("#")};
  }));
function route(url, expected, optional = false) {
  const found = rules.filter(rule => rule.re.test(url));
  assert.equal(found.length, expected ? 1 : 0, url);
  if (expected) {
    assert.equal(found[0].action.split(" ")[0], expected, url);
    assert.equal(found[0].optional, optional, url);
  }
}
const cm = "client.app.coc.10086.cn/biz-orange/";
const h = "h.app.coc.10086.cn/biz-orange/";
const xhh = "api.xiaoheihe.cn/";
for (const [address, action, optional] of [
  [cm+"DN/homePage/getPopupInfo","reject-dict"],
  [cm+"DA/liveSuspension/getPageCode","reject-dict"],
  [cm+"DN/emotionMarket","reject-dict"],
  [cm+"DN/emotionMarket/getEmotionMarketNew","script-response-body"],
  [cm+"DN/searchWord/getSearchWordInfo","reject-dict",true],
  [cm+"DN/toast/getToastRule","reject-dict",true],
  [cm+"DH/toast/august/getToast","reject-dict",true],
  [h+"DH/myCardVoucher/getBannerList","reject-dict",true],
  [cm+"DN/explorePage/getAdverListNew","script-response-body"],
  [cm+"DN/myPageNew/getMyPageNew","script-response-body"],
  [xhh+"bbs/app/feeds","script-response-body"],
  [xhh+"bbs/app/feeds/news","script-response-body"],
  [xhh+"account/ad/get_overall_ad_info","jsonjq-response-body"],
  ["ap-spclient.wg.spotify.com/watch-feed-entrypoints/v12/discovery-from-seed","reject-dict",true],
]) {
  for (const port of ["",":443"]) {
    const url = "https://"+address.replace("/",port+"/");
    for (const suffix of ["","/","?a=1","/?a=2","#fragment"]) route(url+suffix,action,optional);
    for (const suffix of ["/other","Extra"]) route(url+suffix);
  }
  route("https://"+address.replace("/",".invalid/"));
}
for (const path of [
  cm+"DN/login/login", cm+"DN/uamonekeylogin/autoLogin", cm+"DN/uamrandcodelogin/autoLogin",
  cm+"DH/msg/ph/unReadTotal", cm+"DN/searchWord/search", h+"DH/myCardVoucher/getCardList",
  "fintech.12580life.com/fintech/wallet/v1/floor/banner/details",
  xhh+"task/sign_v3/get_sign_state",xhh+"bbs/app/feeds/follow",
  "api.duolingo.com/2023-05-23/users/42/settings","api.duolingo.cn/2023-05-23/sessions",
  "spclient.wg.spotify.com/casita/v1/feeds",
]) route("https://"+path);
const box = new vm.Script(read("scripts/xiaoheihe-feed-ads.js"));
const duo = new vm.Script(read("scripts/duolingo-max.js"));
function run(script, body, url = "", variables = {}, status = "HTTP/2 200") {
  const replies = [];
  const headers = {"eTaG":"old","content-Md5":"old","Last-Modified":"old","Content-Length":"1",Keep:"yes"};
  script.runInNewContext({
    $request:{url}, $environment:{variables},
    $response:{status,headers,body:typeof body === "string" ? body : JSON.stringify(body)},
    $done:x=>replies.push(x),
  }, {timeout:1500});
  assert.equal(replies.length,1);
  if (!replies[0].body) {
    assert.deepEqual(Object.keys(replies[0]),[]);
    return null;
  }
  assert.deepEqual(Object.keys(replies[0].headers),["Keep"]);
  return JSON.parse(replies[0].body);
}
const ordinary = [null, {id:1,title:"正常帖子",ad_report:{}}, {ad_report:[]}, {ad_report:""}, {ad_report:"0"}, {content_type:270}];
const ads = [{content_type:"27"},{content_type:27},{ad_report:{id:2}},{ad_report:["event"]}];
for (const nested of [true,false]) {
  const page = links => nested ? {result:{links,notify_msg:"keep",cursor:4}} : {links,cursor:5};
  const output = run(box,page([...ads,...ordinary]));
  assert.deepEqual(output,page(ordinary));
  assert.equal(run(box,output),null);
  assert.equal(run(box,page(ads),"",{},503),null);
  assert.equal(run(box,page([{content_type:27},{title:"字".repeat(342000)}])), null);
}
const profile = {id:123,shopItems:[],trackingProperties:{flag:"ok"}};
const purchased = {shopItems:[{id:"gold_subscription",purchasePrice:99,subscriptionInfo:{renewing:false}}]};
const untouched = [
  {status:304,etag:"same",body:profile},{status:403,body:profile},{statusCode:0,body:profile},
  {error:"denied",body:profile},{body:"{"},{body:"{}"}, {body:purchased},
  {body:{error:"denied",shopItems:[]}}, {body:{currentCourse:{name:"test"}}},
  {body:{shopItems:[],trackingProperties:[]}}, {body:{shopItems:123}},
];
const envelope = {responses:[...untouched,
  {statusCode:200,ETag:"old",headers:{"Content-length":"10",keep:true},body:JSON.stringify(profile)},
  {status:"HTTP/1.1 200 OK",body:profile},
]};
const path = "https://ios-api-2.duolingo.com/2023-05-23/";
const result = run(duo,envelope,path+"batch");
assert.deepEqual(result.responses.slice(0,-2),untouched);
const [first,second] = result.responses.slice(-2);
assert.equal(typeof first.body,"string");
assert.deepEqual(first.headers,{keep:true});
assert.equal(first.ETag,undefined);
assert.equal(JSON.parse(first.body).trackingProperties.flag,"ok");
assert.equal(second.body.shopItems.length,1);
assert.equal(run(duo,result,path+"batch"),null);
assert.equal(run(duo,purchased),null);
assert.equal(run(duo,profile,path+"batch"),null);
assert.equal(run(duo,envelope,path+"users/1"),null);
assert.equal(run(duo,{...profile,description:"文".repeat(342000)}),null);
for (const off of [false,0,"false","0"]) {
  assert.equal(run(duo,envelope,path+"batch",{batch:off}),null);
  assert.equal(run(duo,profile,path+"users/1",{profile:off}),null);
}
console.log("Route boundaries, feed cards, cache and batch responses OK");
