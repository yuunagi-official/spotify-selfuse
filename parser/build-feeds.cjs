// QX downloads each handler independently. Build standalone scripts without runtime imports.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const source = name => fs.readFileSync("parser/feed/" + name + ".js", "utf8").replace(/\r/g, "").trim();
for (const view of ["home", "search", "scroll"]) {
  const path = "scripts/spotify-" + view + "-ad.js";
  const output = "// Generated from parser/feed/ by node parser/build-kop.cjs --write. See SOURCES.md.\n" +
    [source("binary"), source(view), source("run")].join("\n\n") + "\n";
  if (process.argv.includes("--write")) fs.writeFileSync(path, output);
  else assert.equal(fs.readFileSync(path, "utf8").replace(/\r/g, ""), output, path);
}
