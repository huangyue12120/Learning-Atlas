const assert = require("node:assert/strict");
const { existsSync, readFileSync, readdirSync, statSync } = require("node:fs");
const { dirname, resolve, relative } = require("node:path");
const { pathToFileURL } = require("node:url");

const root = resolve(__dirname, "..");
const workspace = resolve(root, "../../..");
const walk = directory => readdirSync(directory).flatMap(name => {
  const path = resolve(directory, name);
  return statSync(path).isDirectory() ? walk(path) : [path];
});
const pages = walk(root).filter(path => path.endsWith(".html"));
assert.equal(pages.length, 13);
let checkedReferences = 0;

for (const page of pages) {
  const html = readFileSync(page, "utf8");
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length, `${page}: duplicate IDs`);
  const idSet = new Set(ids);
  for (const match of html.matchAll(/\b(?:aria-controls|aria-labelledby|aria-describedby)="([^"]+)"/g)) {
    for (const id of match[1].split(/\s+/)) assert.ok(idSet.has(id), `${page}: missing ARIA target #${id}`);
  }
  for (const match of html.matchAll(/\blabel[^>]*\sfor="([^"]+)"/g)) assert.ok(idSet.has(match[1]), `${page}: missing label target #${match[1]}`);
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const reference = match[1];
    if (/^(?:https?:|mailto:|data:|javascript:)/.test(reference)) continue;
    const [pathname, hash] = reference.split("#");
    const target = resolve(dirname(page), pathname || page);
    assert.ok(existsSync(target), `${page}: missing ${reference}`);
    checkedReferences += 1;
    if (hash && target.endsWith(".html")) {
      const targetHtml = pathname ? readFileSync(target, "utf8") : html;
      assert.ok(new RegExp(`\\bid="${hash}"`).test(targetHtml), `${page}: missing fragment ${reference}`);
    }
  }
  assert.match(html, /<link rel="icon"/, `${page}: missing favicon`);
  assert.match(html, /assets\/preview\.js/, `${page}: missing preview script`);
}

for (const stylesheet of walk(resolve(root, "assets")).filter(path => path.endsWith(".css"))) {
  const css = readFileSync(stylesheet, "utf8");
  for (const match of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    const reference = match[1];
    if (/^(?:https?:|data:)/.test(reference)) continue;
    assert.ok(existsSync(resolve(dirname(stylesheet), reference)), `${stylesheet}: missing ${reference}`);
    checkedReferences += 1;
  }
}

const inputPage = readFileSync(resolve(root, "components-inputs.html"), "utf8");
assert.match(inputPage, /data-temporal-control="date"/);
assert.match(inputPage, /data-temporal-control="time"/);
assert.match(inputPage, /data-temporal-control="datetime-local"/);
assert.doesNotMatch(inputPage, /type="(?:date|time|datetime-local)"/, "date/time fields should not fall back to browser-native pickers");

console.log(`PASS ${pages.length} HTML pages: unique IDs, labels, ARIA references, links and fragments`);
console.log(`PASS ${checkedReferences} local HTML/CSS resource references`);
console.log(`Preview scope: ${relative(workspace, root)}`);
