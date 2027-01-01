// Build locally with a KOP-XIAO parser you already use. Do not commit its contents.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const [input, out] = process.argv.slice(2);
if (!out || !input || path.resolve(input) === path.resolve(out))
  throw Error("node parser/combine.cjs <KOP-XIAO.js> <new-parser.js>");
const src = fs.readFileSync(input, "utf8").replace(/\r\n/g, "\n");
const start = src.indexOf("var $parser = $parser || {};");
const end = src.indexOf("// end ==== Parser Helper UI");
if (start < 0 || end < start || src.includes("#@visual")) throw Error("Unsupported parser layout");
let helper = fs.readFileSync(path.join(__dirname, "visual.js"), "utf8");
const original = src.slice(start, end);
for (const [key, name] of [["schema","hashSchema"],["read","hashToUI"],["write","uiToHash"]]) {
  const token = "$parser." + name + " = function (";
  const offset = original.indexOf(token);
  const begin = original.indexOf("{", offset);
  const stop = original.indexOf("\n};", begin);
  if (offset < 0 || begin < 0 || stop < 0 ||
      !helper.includes(original.slice(offset, begin + 1))) throw Error("Unexpected " + name);
  const body = original.slice(begin + 1, stop);
  // Keep the two implementations' local variables in separate scopes.
  helper = helper.replace(new RegExp("^    return .*// fallback:" + key + "$", "m"),
    () => "    return (function () {" + body + "\n    }).apply(this, arguments);");
}
helper = helper.replace(/^  \$done.*\/\/ fallback:main$/m,
  () => "  (function () {\n" + src.slice(end) + "\n  }).call(this);");
if (helper.includes("// fallback:")) throw Error("Incomplete merge");
const complete = src.slice(0, start) + helper;
new vm.Script(complete);
fs.writeFileSync(out, complete, {flag:"wx"});
