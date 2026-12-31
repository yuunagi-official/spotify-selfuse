const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join, resolve } = require("node:path");
const vm = require("node:vm");

const repository = join(__dirname, "..");
const parserPath = process.argv[2]
  ? resolve(process.argv[2])
  : join(repository, "parser/visual.js");
const parserSource = readFileSync(parserPath, "utf8");
const root = "https://raw.githubusercontent.com/yuunagi-official/spotify-selfuse/main/";
const environment = { version: "iOS 18.0 v1.10.0-build991" };
const methods = ["hashSchema", "hashToUI", "uiToHash"];
const noop = () => {};
const finish = (result) => result;

function execute(body, resource, done, parser) {
  const names = ["$resource", "$environment", "$notify", "console", "$done", "$parser"];
  const run = vm.compileFunction(body, names, {
    filename: parserPath,
    parsingContext: vm.createContext({}),
  });
  return run(resource, environment, noop, { log: noop }, done, parser);
}

function loadPanel(resource) {
  // QX first extracts method source with empty resource content, then runs it alone.
  const bootstrap = `${parserSource}\nreturn $parser;`;
  const original = execute(bootstrap, { ...resource, content: "" }, finish, {});
  const assignments = methods.map((name) => {
    assert.equal(typeof original[name], "function", name);
    const source = Function.prototype.toString.call(original[name]);
    assert.match(source, /^function\b/, name);
    return `$parser.${name} = ${source};`;
  });
  return execute(`${assignments.join("\n")}\nreturn $parser;`, resource, finish, {});
}

function activeLines(content) {
  return content.split(/\r?\n/).filter((line) => line.trim() && !line.trimStart().startsWith("#"));
}

function checkParse(resource, hash, expectedLines) {
  const results = [];
  const link = hash ? `${resource.link}#${hash}` : resource.link;
  execute(parserSource, { ...resource, url: resource.link, link, user_agent: "" }, (result) => {
    results.push(result);
    return result;
  });
  assert.equal(results.length, 1, `${link} must call $done once`);
  assert.equal(results[0].error, undefined, link);
  assert.equal(typeof results[0].content, "string", link);
  assert.deepEqual(activeLines(results[0].content), expectedLines, link);
}

function getDeclarations(lines, file) {
  const labels = new Map();
  const rules = new Map();
  lines.forEach((line, index) => {
    if (!line.startsWith("#@qx ")) return;
    const match = /^#@qx ([a-z][a-z0-9]{0,19}) (.+)$/.exec(line);
    assert.ok(match, `${file}:${index + 1} must declare a key and label`);
    const [, key, label] = match;
    assert.match(lines[index + 1], /\surl\s/, `${file}:${index + 2} must be a rewrite rule`);
    if (labels.has(key)) assert.equal(labels.get(key), label, `${file} ${key}`);
    labels.set(key, label);
    rules.set(index + 1, key);
  });
  return { labels, rules };
}

function withDisabledRules(lines, rules, keys) {
  const disabled = new Set(keys);
  return activeLines(lines.map((line, index) => (
    disabled.has(rules.get(index)) ? line.replace(/(\s)url(?=\s)/, "$1-url") : line
  )).join("\n"));
}

function checkControls(response, labels, disabled, details) {
  assert.equal(response.version, 2, details);
  assert.ok(Array.isArray(response.sections), details);
  const items = response.sections.flatMap((section) => {
    assert.equal(section.type, "group", details);
    assert.ok(Array.isArray(section.items), details);
    return section.items;
  });
  for (const [key, label] of labels) {
    const matches = items.filter((item) => item.key === key);
    const description = `${details} ${key}`;
    assert.equal(matches.length, 1, description);
    const [item] = matches;
    assert.equal(item.type, "switch", description);
    assert.equal(item.label, label, description);
    assert.equal(typeof item.onValue, "string", description);
    assert.equal(item.offValue, "0", description);
    assert.equal(item.value, !disabled.has(key), description);
  }
}

function save(panel, values, file) {
  const hash = panel.uiToHash(values);
  assert.equal(typeof hash, "string", file);
  assert.doesNotMatch(hash, /[, \r\n]/, file);
  return hash;
}

const annotatedFiles = ["chinamobile.snippet", "spotify.snippet", "weatherkit.snippet", "xiaoheihe.snippet"];
const files = [...annotatedFiles, "duolingo.snippet", "spotify-lyrics.snippet"];
const passthrough = "other=keep%2fraw+data&extra=%E4%B8%AD";
let switchCount = 0;

for (const file of files) {
  const content = readFileSync(join(repository, file), "utf8");
  const lines = content.split(/\r?\n/);
  const original = activeLines(content);
  const resource = { link: root + file, content, type: "rewrite", tag: file, info: "" };
  const { labels, rules } = getDeclarations(lines, file);
  const keys = [...labels.keys()];
  if (annotatedFiles.includes(file)) assert.ok(keys.length > 0, `${file} must declare a switch`);
  switchCount += keys.length;

  checkParse(resource, "", original);
  const panel = loadPanel(resource);
  checkControls(panel.hashSchema(), labels, new Set(), `${file} schema`);
  checkControls(panel.hashToUI(""), labels, new Set(), `${file} default UI`);

  const enabledValues = Object.fromEntries(keys.map((key) => [key, true]));
  const enabledHash = save(panel, enabledValues, file);
  checkControls(panel.hashToUI(enabledHash), labels, new Set(), `${file} enabled UI`);
  checkParse(resource, enabledHash, original);

  for (const key of keys) {
    const state = { ...enabledValues, [key]: false };
    const hash = `${key}=0`;
    const expected = withDisabledRules(lines, rules, [key]);
    checkParse(resource, hash, expected);
    checkControls(panel.hashToUI(hash), labels, new Set([key]), `${file} switched UI`);
    const saved = save(panel, state, file);
    assert.deepEqual(new URLSearchParams(saved).getAll(key), ["0"], `${file} saved ${key}`);
    checkParse(resource, saved, expected);
  }

  const disabledValues = Object.fromEntries(keys.map((key) => [key, false]));
  const allOff = save(panel, disabledValues, file);
  const expected = withDisabledRules(lines, rules, keys);
  checkControls(panel.hashToUI(allOff), labels, new Set(keys), `${file} all off UI`);
  checkParse(resource, allOff, expected);

  const withUnknown = [allOff, passthrough].filter(Boolean).join("&");
  const unknownPanel = panel.hashToUI(withUnknown);
  assert.equal(unknownPanel.unknown, passthrough, file);
  const saved = save(panel, { ...disabledValues, __unknown: unknownPanel.unknown }, file);
  assert.ok(`&${saved}&`.includes(`&${passthrough}&`), file);
  assert.equal(panel.hashToUI(saved).unknown, passthrough, file);
  checkParse(resource, saved, expected);
}

console.log(`Visual QX parser checked ${files.length} rewrites and ${switchCount} switches`);

for (const [file, values, fragment, count] of [
  ["spotify-lyrics.snippet", {mode:"inline",preferHuman:false,timeoutMs:"2500"}, "mode=inline&preferHuman=0&timeoutMs=2500", 1],
  ["duolingo.snippet", {batch:false,profile:false}, "batch=0&profile=0", 1],
  ["weatherkit.snippet", {aqi:"WAQI_InstantCast_CN"}, "aqi=WAQI_InstantCast_CN", 5],
]) {
  const content = readFileSync(join(repository,file),"utf8");
  const resource = {link:root+file, type:"rewrite", content, tag:file, info:""};
  const panel = loadPanel(resource);
  const hash = panel.uiToHash(values);
  assert.equal(hash, fragment);
  const controls = panel.hashToUI(hash).sections.flatMap(x=>x.items);
  for (const [key,value] of Object.entries(values))
    assert.equal(controls.find(x=>x.key===key).value,value);
  const lines = activeLines(content).map(l=>l.includes(" url script-") ? l+"#"+fragment : l);
  assert.equal(lines.filter(l=>l.endsWith("#"+fragment)).length,count);
  checkParse(resource,hash,lines);
  for (const bad of [hash+"&"+hash, Object.keys(values)[0]+"=not_valid"]) {
    let answer;
    execute(parserSource,{...resource,link:resource.link+"#"+bad}, x=>answer=x);
    assert.ok(answer.error);
  }
}
for (const batch of [true,false]) {
  const profile = {shopItems:[]};
  const body = JSON.stringify(batch ? {responses:[{body:profile}]} : profile);
  for (const key of ["batch","profile"]) for (const disabled of ["0","false"]) {
    let answer;
    vm.runInNewContext(readFileSync(join(repository,"scripts/duolingo-max.js"),"utf8"),{
      $environment:{variables:{[key]:disabled}},$response:{body},$done:x=>answer=x});
    assert.equal(!!answer.body, batch !== (key==="batch"));
  }
}
for (const side of ["request","response"]) {
  const src = readFileSync(join(repository,"scripts/iringo-weatherkit-"+side+".js"),"utf8");
  for (const aqi of ["WAQI_InstantCast_CN","WAQI_InstantCast_US","bogus"]) {
    const sandbox = {$request:{url:"https://weatherkit.apple.com/api/v1/availability/test"},
      $environment:{variables:{aqi}},$response:{statusCode:200,body:"{}"},$done:()=>{},URL,TextEncoder,TextDecoder};
    vm.runInNewContext(src,sandbox,{timeout:2000});
    assert.equal(sandbox.$argument?.AirQuality?.Calculate?.Algorithm, aqi==="bogus" ? undefined : aqi);
  }
}
console.log("Script settings and URL fragments checked");
