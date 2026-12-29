const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const rules = fs
  .readFileSync("spotify.snippet", "utf8")
  .split(/\r?\n/)
  .filter((l) => l.startsWith("^"))
  .map((l) => l.split(" url "));
const base = "https://ap-spclient.wg.spotify.com:443/";
const matches = (path) =>
  rules
    .filter(([re]) => new RegExp(re).test(base + path))
    .map((r) => r[1].split(" ")[0]);
for (const host of [
  "spclient",
  "spclient.wg",
  "us-spclient",
  "ap-spclient.wg",
]) {
  const url = "https://" + host + ".spotify.com/ads/v2/ads/?x=1";
  assert.deepEqual(
    rules
      .filter(([re]) => new RegExp(re).test(url))
      .map((r) => r[1].split(" ")[0]),
    ["script-echo-response"],
  );
}
for (const path of [
  "watch-feed-entrypoints/v1/discovery-from-seed",
  "browsita/v1/browser",
  "pendragonX",
  "foo?q=37i9dQZF1EYkqdzj48dyYq",
])
  assert.deepEqual(matches(path), []);
assert.deepEqual(matches("ads/v2/other"), ["reject"]);
assert.deepEqual(matches("nebula/v1/configuration/attributes/?a"), [
  "request-header",
  "script-response-body",
]);
for (const path of [
  "ads/v2/config",
  "ads/v12/config/?x=1",
  "ad-logic/state/config?x=1",
]) {
  assert.deepEqual(matches(path), ["reject-dict"]);
}
assert.deepEqual(matches("ads/v2/configuration"), ["reject"]);
const v = (n) => (n < 128 ? [n] : [(n % 128) | 128, ...v(n >> 7)]),
  cat = (...parts) => Buffer.concat(parts.map((x) => Buffer.from(x))),
  f = (n, b) => cat(v(n * 8 + 2), v(b.length), b);
function run(
  name,
  body = [],
  path = "",
  method = "POST",
  status = 200,
  version = "9.1.76",
) {
  let calls = [],
    logs = [];
  const bytes = Uint8Array.from(body);
  const ctx = {
    Uint8Array,
    ArrayBuffer,
    console: { log: (m) => logs.push(m) },
    $request: {
      url: base + path,
      method,
      headers: { "User-Agent": "Spotify/" + version },
    },
    $response: {
      status,
      bodyBytes: bytes.buffer,
      headers: { ETag: "old", "Content-Length": "123", Keep: "yes" },
    },
    $done: (x) => calls.push(x),
  };
  vm.runInNewContext(
    fs.readFileSync("scripts/spotify-" + name + ".js", "utf8"),
    ctx,
    { timeout: 2000 },
  );
  assert.equal(calls.length, 1);
  const out = calls[0];
  if (out.bodyBytes) assert.deepEqual(Object.keys(out.headers), ["Keep"]);
  return {
    out,
    ctx,
    logs,
    data: out.bodyBytes ? Buffer.from(out.bodyBytes) : null,
  };
}
const pod = run("empty-pod").out;
assert.equal(pod.status, "HTTP/1.1 200 OK");
assert.deepEqual(JSON.parse(pod.body), { pod: {} });
const list = (...items) =>
  cat(f(1, cat(...items.map((x) => f(1, x)))), [16, 1]);
const card = (id, n) => cat(f(1, f(1, "spotify:section:test|" + id)), f(n, []));
const regular = card("music", 20);
assert.deepEqual(
  run("home-ad", list(card("brand-ad", 20), regular, card("hpto", 21))).data,
  list(regular),
);
const ad = f(30, []),
  lyrics = f(5, [1]),
  other = f(9, ad);
assert.deepEqual(
  run("scroll-ad", list(ad, lyrics, other, ad, cat(ad, lyrics))).data,
  list(lyrics, other, cat(ad, lyrics)),
);
const large = Buffer.alloc(12001),
  small = f(6, large.subarray(1)),
  s = f(6, large),
  h = f(1000, large);
assert.deepEqual(
  run("search-ad", cat(s, f(2, s), small)).data,
  cat(h, f(2, h), small),
);
for (const key of ["home-ad", "scroll-ad", "search-ad"]) {
  for (const b of [
    [0],
    [10, 255],
    [10, ...Array(12).fill(255)],
    Buffer.alloc(1024001),
  ])
    assert.equal(run(key, b).data, null);
  assert.equal(run(key, s, "", "GET", 404).data, null);
}
for (const [name, input] of [
  ["home-ad", list(card("brand-ad", 20), regular, card("hpto", 21))],
  ["scroll-ad", list(ad, lyrics, ad)],
  ["search-ad", cat(s, f(2, s))],
])
  assert.match(
    run(name, input).logs.join(""),
    /changed=2 bytes=\d+->\d+ ms=\d+/,
  );
const flag = (scope, name) =>
  cat(f(1, cat(f(1, scope), f(2, name))), f(3, [8, 1]), f(17, "opaque"));
const live = flag("new-feature", "new_toggle"),
  queue = flag("new-feature", "enable_mft_plus_queue");
const config = cat(f(3, live), f(3, queue), f(8, "extension"));
const resolver = "remote-config-resolver/v3/configuration";
for (const version of ["9.1.75", "9.1.76", "9.2.0", "9.2.10"]) {
  for (const [path, body] of [
    [resolver, config],
    [resolver, f(1, config)],
    ["user-customization-service/v1/customize", f(1, f(1, f(1, config)))],
    ["bootstrap/v1/bootstrap", f(2, f(1, f(1, f(1, f(1, f(1, config))))))],
  ]) {
    const { data, logs } = run("proto", body, path, "POST", 200, version);
    assert(data, logs.join(" "));
    assert(data.includes(live));
    assert(!logs.join("").includes("type=undefined"));
    assert(!data.includes(Buffer.from("enable_mft_plus_queue")));
    assert(data.includes(f(8, "extension")));
    assert(
      logs
        .join("")
        .includes("snapshot=" + (version === "9.1.75" ? "legacy" : "9.1.76")),
    );
  }
}
const attr = (k, b) => f(1, cat(f(1, k), f(2, b)));
const offline = attr("offline", [16, 0]);
const account = run(
  "proto",
  cat(offline, attr("ads", [16, 1])),
  "nebula/v1/configuration/attributes",
  "GET",
);
assert(account.data, account.logs.join(" "));
assert(account.data.includes(offline));
assert(account.data.includes(attr("ads", [16, 0])));
for (const body of [[10, 255], [0], [], [26, 0]])
  assert.equal(run("proto", body, resolver).data, null);
console.log("Spotify QX regression tests passed");
