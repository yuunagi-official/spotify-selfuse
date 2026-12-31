const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const read = (p) => fs.readFileSync(p, "utf8").replace(/\r/g, "");
const root =
  "https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/";
const md = read("legacy.md");
const files = fs.readdirSync(".").filter((p) => p.endsWith(".snippet"));
const filters = fs
  .readdirSync("filters")
  .filter((p) => p.endsWith(".list"))
  .map((p) => "filters/" + p);
const rules = [],
  sources = new Set();
for (const p of files) {
  const lines = read(p)
    .split("\n")
    .filter((l) => l && !l.startsWith("#"));
  assert(lines.shift().startsWith("hostname = "), p);
  for (const l of lines) {
    const [pattern, action] = l.split(" url ");
    assert(action, l);
    const re = new RegExp(
      pattern.replace(/^\(\?i\)/, ""),
      pattern.startsWith("(?i)") ? "i" : "",
    );
    rules.push({ p, re, action });
    if (action.startsWith("script-")) {
      const src = action.split(" ")[1];
      assert(md.includes(src), src);
      sources.add(src);
      if (src.startsWith(root))
        assert(fs.existsSync(src.slice(root.length)), src);
    }
  }
}
// Lyrics is available only in the opt-in visual module.
const spotifyModule = read("visual/spotify.snippet");
const lyricsPath = root + "scripts/spotify-lyrics-zh.js";
assert.equal(spotifyModule.split(lyricsPath + "?v=").length, 2);
sources.add(lyricsPath);
for (const file of fs.readdirSync("scripts").filter((p) => p.endsWith(".js"))) {
  const p = "scripts/" + file;
  assert(sources.has(root + p), p);
  new vm.Script(read(p), { filename: p });
}
const active = filters.flatMap((p) =>
  read(p)
    .split("\n")
    .filter((l) => l && !l.startsWith("#")),
);
assert.equal(new Set(active).size, active.length);
for (const l of active)
  assert.match(l, /^host(?:-suffix|-wildcard)?, [\w.*-]+, (?:direct|reject)$/);
assert.deepEqual(
  md
    .split("[filter_local]\n")[1]
    .split("\n" + String.fromCharCode(96).repeat(3))[0]
    .trim()
    .split("\n")
    .sort(),
  active.sort(),
);
const links = [
  ...md.matchAll(
    /https:\/\/quantumult\.app\/x\/open-app\/add-resource\?remote-resource=([^\s)]+)/g,
  ),
].map((m) => JSON.parse(decodeURIComponent(m[1])));
assert.equal(links.length, 3 + files.length + filters.length * 2);
for (const obj of links)
  for (const [key, items] of Object.entries(obj)) {
    assert(["rewrite_remote", "filter_remote"].includes(key));
    assert.equal(new Set(items).size, items.length);
    for (const item of items) {
      const url = item.split(",")[0];
      assert(url.startsWith(root));
      assert(md.split("\n").includes(item), item);
      assert(
        (key === "rewrite_remote" ? files : filters).includes(
          url.slice(root.length),
        ),
        url,
      );
    }
  }
for (const p of files.concat(filters)) {
  const present = (obj) =>
    Object.values(obj)
      .flat()
      .some((item) => item.startsWith(root + p + ","));
  assert(
    present(links[0]) &&
      links.some((o) => present(o) && Object.values(o).flat().length === 1),
    p,
  );
}
const match = (url) => rules.filter((r) => r.re.test(url)).map((r) => r.p);
for (const [url, p] of Object.entries({
  "https://api.duolingo.com:443/2023-05-23/batch": "duolingo",
  "https://ios-api-2.duolingo.cn/2023-05-23/users/42?x=1": "duolingo",
  "https://api.xiaoheihe.cn:443/bbs/app/feeds/news/": "xiaoheihe",
  "https://weatherkit.apple.com/api/v1/weatherAlerts?ids=23.1%2C-14.9":
    "weatherkit",
})) {
  assert.deepEqual(match(url), [p + ".snippet"], url);
  assert.deepEqual(match(url.replace(/^(https:\/\/[^/:]+)/, "$1.invalid")), []);
}
assert.deepEqual(match("https://api.xiaoheihe.cn/bbs/app/feeds/newsExtra"), []);

const startInitPath = "/biz-orange/DN/init/startInit";
{
  const host = "client.app.coc.10086.cn";
  const base = "https://" + host + "/biz-orange/DN/";
  const actions = (path) => rules.filter((r) => r.re.test(base + path)).map((r) => r.action);
  assert.deepEqual(actions("explorePage/getAdverList?x=1"), ["reject-dict"]);
  assert.deepEqual(actions("explorePage/getAdverListNew"), [
    "script-response-body https://ddgksf2013.top/scripts/chinamobile.ads.js",
  ]);
  assert.deepEqual(actions("uamonekeylogin/autoLogin"), []);
  assert.deepEqual(match("https://app.10086.cn" + startInitPath), []);
  const origins = [`https://${host}`, `https://${host}:443`, `http://${host}`];
  for (const origin of origins) {
    for (const suffix of ["", "/", "?x=1", "/?x=1"]) {
      const url = origin + startInitPath + suffix;
      const matched = rules
        .filter((r) => r.re.test(url))
        .map(({ p, action }) => ({ p, action }));
      assert.deepEqual(
        matched,
        [{ p: "chinamobile.snippet", action: "reject-dict" }],
        url,
      );
    }
  }
  for (const url of [
    `https://${host}${startInitPath}Extra`,
    `https://${host}${startInitPath}/details`,
    `https://${host}.invalid${startInitPath}`,
    `https://fake.${host}${startInitPath}`,
    `https://${host}/biz-orange/DN/login/login`,
  ])
    assert.deepEqual(match(url), [], url);
}

async function run(
  name,
  body,
  statusCode = 200,
  url = "https://example.invalid/test",
) {
  const results = [];
  const ctx = {
    $request: { url, method: "GET", headers: {} },
    $response: {
      body: typeof body === "string" ? body : JSON.stringify(body),
      statusCode,
      headers: { ETag: "old", Keep: "yes", "Content-Type": "application/json" },
    },
    $task: {
      fetch() {
        throw Error("unexpected network request");
      },
    },
    $prefs: {
      valueForKey() {
        return null;
      },
    },
    $done: (r) => results.push(r),
    console: { log() {} },
    TextDecoder,
    TextEncoder,
    URL,
    Uint8Array,
    ArrayBuffer,
    setTimeout,
    clearTimeout,
  };
  vm.runInNewContext(read("scripts/" + name + ".js"), ctx, { timeout: 1500 });
  await new Promise((r) => setImmediate(r));
  assert.equal(results.length, 1, name);
  return JSON.parse(JSON.stringify(results[0]));
}
async function test() {
  const box = "xiaoheihe-feed-ads",
    duo = "duolingo-max";
  for (const name of [box, duo, "spotify-lyrics-zh"]) {
    assert.deepEqual(await run(name, "{"), {});
    assert.deepEqual(
      await run(
        name,
        { shopItems: [], result: { links: [{ content_type: 27 }] } },
        503,
      ),
      {},
    );
  }
  const out = await run(box, {
    result: {
      links: [{ id: 1 }, { content_type: 27 }, { content_type: "27" }],
    },
  });
  assert.deepEqual(JSON.parse(out.body).result.links, [{ id: 1 }]);
  assert(!out.headers.ETag);
  const batch = JSON.parse(
    (
      await run(duo, {
        responses: [
          { body: "{}" },
          { body: '{"shopItems":[]}' },
          { status: 403, body: { shopItems: [] } },
        ],
      })
    ).body,
  );
  assert.equal(batch.responses[0].body, "{}");
  assert.equal(JSON.parse(batch.responses[1].body).subscriberLevel, "GOLD");
  assert.deepEqual(batch.responses[2].body.shopItems, []);
  assert.deepEqual(
    await run(duo, { responses: [{ body: '{"other":42}' }] }),
    {},
  );
  assert.deepEqual(
    await run(
      "iringo-weatherkit-response",
      {},
      503,
      "https://weatherkit.apple.com/api/v2/weather/en",
    ),
    {},
  );
  assert.deepEqual(await run("iringo-weatherkit-request", {}), {});
  const weather = "https://weatherkit.apple.com/api/";
  assert.equal(
    (
      await run(
        "iringo-weatherkit-request",
        {},
        200,
        weather + "v1/airQualityScale/zh",
      )
    ).path,
    "/api/v1/airQualityScale/zh",
  );
  for (const path of ["v1/availability/zh", "v2/weather/zh"])
    assert.doesNotThrow(
      JSON.parse.bind(
        null,
        (await run("iringo-weatherkit-response", {}, 200, weather + path)).body,
      ),
    );
  assert.deepEqual(
    await run("spotify-lyrics-zh", {
      lyrics: { language: "zh", lines: [{ words: "测试" }] },
    }),
    {},
  );
  console.log(
    files.length,
    "rewrites,",
    rules.length,
    "rules,",
    active.length,
    "filters,",
    links.length,
    "imports checked",
  );
}
require("./spotify.cjs");
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

const visualLinks = [...read("README.md").matchAll(/add-resource\?remote-resource=([^\s)]+)/g)]
  .map(m => JSON.parse(decodeURIComponent(m[1])));
assert.equal(visualLinks.length, links.length);
assert.equal(visualLinks[0].rewrite_remote.length, 5);
assert.equal(visualLinks[0].rewrite_remote.filter(x => x.includes("/visual/spotify.snippet,")).length, 1);
assert.doesNotMatch(JSON.stringify([links,visualLinks]),/spotify-lyrics\.snippet/);
for (const [i, obj] of links.entries()) {
  const expected = { ...obj };
  if (obj.rewrite_remote) {
    expected.rewrite_remote = obj.rewrite_remote.map(line =>
      line.replace(root, root + "visual/").replace(", opt-parser=false", "")
        .replace(", enabled=true", ", opt-parser=true, enabled=true"));
    for (const line of expected.rewrite_remote)
      assert(fs.existsSync(line.split(",")[0].slice(root.length)));
  }
  const canonical = item => JSON.stringify(item, ["rewrite_remote","filter_remote"]);
  assert(visualLinks.some(item => canonical(item) === canonical(expected)), "missing visual import " + i);
}
require("../parser/build-kop.cjs");
console.log("KOP-XIAO import links checked:", visualLinks.length);
