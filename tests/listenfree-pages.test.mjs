import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const page = name => readFileSync(new URL("../listenfree/" + name + ".html", import.meta.url), "utf8");
test("HandsFreeListen links both languages of each policy without a sign-in", () => {
  const home = page("index");
  const email = home.match(/mailto:([^?"]+)/)[1];
  for (const file of ["terms", "privacy"]) {
    assert.ok(home.includes('href="' + file + '.html"'));
    assert.ok(home.includes('href="' + file + '.html?lang=en"'));
    const doc = page(file);
    assert.ok(doc.includes("mailto:" + email));
    assert.ok(doc.includes('href="./?lang=en"'));
    assert.ok(doc.includes('href="./"'));
    for (const [, id] of doc.matchAll(/href="#([^"]+)"/g)) assert.ok(doc.includes('id="' + id + '"'));
    for (const [, section] of doc.matchAll(/<section [^>]*>([\s\S]*?)<\/section>/g)) {
      assert.ok(section.includes('<p lang="zh-Hans">') && section.includes('<p lang="en">'));
    }
    assert.doesNotMatch(doc, /\{\{|\[mail\]|example\.invalid|<script src=/);
  }
});
test("HandsFreeListen explains the free, subscription, pack and replay rules", () => {
  const terms = page("terms");
  for (const text of ["不限使用时长", "do not expire", "恢复购买", "12 months", "reportaproblem.apple.com", "stdeula/"]) assert.ok(terms.includes(text));
  assert.doesNotMatch(terms, /¥|\$\d/);
  const privacy = page("privacy");
  for (const text of ["麦克风", "DeviceCheck", "未登录", "删除账号", "回放", "no default automatic deletion", "90 days"]) assert.ok(privacy.includes(text));
});
