const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const script = new vm.Script(readFileSync(join(__dirname, "../scripts/spotify-lyrics-zh.js"), "utf8"));
const original = "An empty box sits beside the window.";
const translation = "窗边放着一个空盒子。";
const metadata = "open.spotify.com";
const clients5 = "clients5.google.com";
const gtx = "translate.googleapis.com";

async function check({ globals = {}, mode = "alternatives", human = true, timeout = 4000, fallback = false, language = "zh" } = {}) {
  const calls = [];
  const requests = [];
  const timeouts = [];
  script.runInNewContext({
    Date: { now: () => 1000 },
    setTimeout: (_callback, delay) => timeouts.push(delay),
    clearTimeout() {},
    $request: { url: "https://spclient.wg.spotify.com/color-lyrics/v2/track/test123" },
    $response: {
      status: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lyrics: { language: "en", lines: [{ words: original }] } }),
    },
    $task: {
      async fetch({ url }) {
        const host = new URL(url).hostname;
        requests.push(host);
        if (host === clients5 && !fallback) return { statusCode: 200, body: JSON.stringify([translation]) };
        if (host === gtx) return { statusCode: 200, body: JSON.stringify([[[translation]]]) };
        return { statusCode: 404 };
      },
    },
    $done: (payload) => calls.push(payload),
    ...globals,
  }, { timeout: 2000 });
  await new Promise(setImmediate);
  assert.equal(calls.length, 1);
  const { lyrics } = JSON.parse(calls[0].body);
  if (mode === "inline") {
    assert.equal(lyrics.lines[0].words, `${original}\n${translation}`);
    assert.equal(lyrics.alternatives, undefined);
  } else {
    assert.equal(lyrics.lines[0].words, original);
    assert.deepEqual(lyrics.alternatives, [{ language, lines: [translation] }]);
  }
  assert.deepEqual(requests, [...(human ? [metadata] : []), clients5, ...(fallback ? [gtx] : [])]);
  assert.deepEqual(timeouts, [...(human ? [1800] : []), timeout, ...(fallback ? [3200] : [])]);
}

async function main() {
  await check();
  await check({
    globals: { $environment: { variables: { preferHuman: "false", mode: "inline", timeoutMs: "6000" } } },
    human: false, mode: "inline", timeout: 6000,
  });
  await check({
    globals: { $argument: "preferHuman=false", $environment: { variables: { preferHuman: "true" } } },
  });
  await check({
    globals: { $environment: { variables: { mode: "inline", preferHuman: "0", timeoutMs: "2500" } } },
    mode: "inline",
    human: false,
    timeout: 2500,
  });
  await check({
    globals: {
      $argument: "mode=inline&preferHuman=false",
      $environment: { variables: { mode: "alternatives", preferHuman: "1", timeoutMs: "6000" } },
    },
    timeout: 6000,
    fallback: true,
  });
  await check({
    globals: { $environment: { variables: { mode: "inline", timeoutMs: "4000" } } },
    mode: "inline",
  });
  await check({ globals: { $environment: { variables: { mode: "side-by-side", preferHuman: false, timeoutMs: 2500 } } } });
  await check({
    globals: {
      $argument: '{"mode":"inline","preferHuman":false}',
      $environment: { variables: { mode: "", preferHuman: "false", timeoutMs: "2500ms" } },
    },
    mode: "inline",
    human: false,
  });
  await check({
    globals: { $argument: "preferHuman=0&altLangCode=zh-CN", $environment: { variables: null } },
    human: false,
    language: "zh-CN",
  });
  console.log("Spotify lyrics options OK");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
