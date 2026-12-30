// Quantumult X 991+ • Native QX snippets only. See README before installing.
// The three panel functions are extracted by the app and run in isolation.
var $parser = $parser || {};
$parser.hashSchema = function () {
  var source = String($resource.content || "");
  if ($resource.type !== "rewrite" || !/^\uFEFF?#@visual 1\r?\n/.test(source)) {
    return {version: 2, sections: []}; // fallback:schema
  }
  var sections = [], seen = Object.create(null);
  var group = {type: "group", title: "功能设置", items: []};
  source.split(/\r?\n/).forEach(function (line) {
    var match = /^#@(qx|param) ([a-z][a-zA-Z0-9]{0,25}) (.+)$/.exec(line);
    if (!match || seen[match[2]]) return;
    seen[match[2]] = true;
    var fields = match[3].split(" ");
    var item = {key: match[2], label: fields.shift()};
    if (fields.length) {
      item.type = "select";
      item.options = fields.map(function (pair) {
        var parts = pair.split(":");
        return {value: parts[0], label: parts[1]};
      });
      item.value = item.options[0].value;
    } else {
      item.type = "switch";
      item.value = true;
      item.onValue = "1";
      item.offValue = "0";
    }
    if (item.key === "cmsplash") item.description = "同时拦截启动配置。若登录或首页异常，先关闭此项。";
    if (item.key === "preferHuman") item.description = "开启后向网易云或 QQ 音乐查找译文。机器翻译使用 Google。";
    if (item.key === "timeoutMs") item.description = "仅影响 Google 主接口，整次翻译仍受总时限约束。";
    if (item.key === "aqi") item.description = "仅影响脚本自行计算的空气质量指数，部分来源使用固定标准。";
    group.items.push(item);
  });
  if (group.items.length) sections.push(group);
  return {version: 2, sections: sections};
};
$parser.hashToUI = function (hash) {
  if ($resource.type !== "rewrite" || !/^\uFEFF?#@visual 1\r?\n/.test(String($resource.content || ""))) {
    return {version: 2, sections: [], unknown: hash || ""}; // fallback:read
  }
  var ui = $parser.hashSchema(), index = Object.create(null), rest = [];
  ui.sections.forEach(function (section) {
    section.items.forEach(function (item) { index[item.key] = item; });
  });
  String(hash || "").split("&").forEach(function (pair) {
    if (!pair) return;
    var pos = pair.indexOf("="), item = index[pair.slice(0, pos)], value = pair.slice(pos + 1);
    if (pos < 1 || !item) { rest.push(pair); return; }
    if (item.type === "switch") item.value = value !== "0";
    else if (item.options.some(function (o) { return o.value === value; })) item.value = value;
  });
  ui.unknown = rest.join("&");
  return ui;
};
$parser.uiToHash = function (values) {
  if ($resource.type !== "rewrite" || !/^\uFEFF?#@visual 1\r?\n/.test(String($resource.content || ""))) {
    return values.__unknown || ""; // fallback:write
  }
  var pairs = [];
  $parser.hashSchema().sections.forEach(function (section) {
    section.items.forEach(function (item) {
      var value = values[item.key];
      if (value == null || value === item.value) return;
      pairs.push(item.key + "=" + (item.type === "switch" ? (value ? "1" : "0") : encodeURIComponent(value)));
    });
  });
  if (values.__unknown) pairs.push(values.__unknown);
  return pairs.join("&");
};

// Only marked rewrites use our native path. Never run a converter on these lines.
if ($resource.type === "rewrite" && /^\uFEFF?#@visual 1\r?\n/.test(String($resource.content || ""))) {
  (function () {
    var source = $resource.content.replace(/^\uFEFF/, ""), link = String($resource.link || "");
    var hash = link.indexOf("#") < 0 ? "" : link.slice(link.indexOf("#") + 1);
    var items = Object.create(null), overrides = Object.create(null), args = [], error;
    $parser.hashSchema().sections.forEach(function (section) {
      section.items.forEach(function (item) { items[item.key] = item; });
    });
    hash.split("&").forEach(function (pair) {
      var key = pair.split("=")[0], item = items[key], value = pair.slice(key.length + 1);
      if (!item) return; // foreign options stay in the URL, never in an executable rule
      if (overrides[key] !== undefined || pair.indexOf("=") < 0 ||
          (item.type === "switch" ? !/^[01]$/.test(value) :
            !item.options.some(function (o) { return o.value === value; }))) {
        error = "参数重复或无效：" + key;
      }
      overrides[key] = value;
    });
    if (error) return $done({error: error});
    var lines = source.split(/\r?\n/);
    lines.forEach(function (line) {
      if (line.indexOf("#@param ") !== 0) return;
      var key = line.split(" ")[1], val = overrides[key], item = items[key];
      if (val !== undefined && val !== (item.type === "switch" ? "1" : item.value))
        args.push(key + "=" + encodeURIComponent(val));
    });
    var pending = "", output = [];
    lines.forEach(function (line) {
      if (line.indexOf("#@qx ") === 0) { pending = line.split(" ")[1]; return; }
      if (/^\s*(#|$)/.test(line)) return;
      if (pending) {
        if (!items[pending] || !/ url /.test(line)) error = "开关缺少对应的重写规则";
        if (overrides[pending] === "0") line = line.replace(" url ", " -url ");
        pending = "";
      }
      if (args.length && / url script-[\w-]+ https:\/\/raw\.githubusercontent\.com\/yuunagi-official\/spotify-selfuse\/main\/scripts\/[\w-]+\.js$/.test(line))
        line += "#" + args.join("&");
      output.push(line);
    });
    if (error || pending || !output.some(function (line) { return / -?url /.test(line); }))
      return $done({error: error || "没有完整重写规则"});
    $done({content: output.join("\n")});
  })();
} else {
  $done({content: $resource.content || ""}); // fallback:main
}
