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
test("HandsFreeListen explains the free, subscription, pack and account rules", () => {
  const terms = page("terms");
  for (const text of ["不限使用时长", "do not expire", "恢复购买", "12 months", "reportaproblem.apple.com", "stdeula/"]) assert.ok(terms.includes(text));
  assert.doesNotMatch(terms, /¥|\$\d/);
  const privacy = page("privacy");
  for (const text of ["麦克风", "DeviceCheck", "未登录", "删除账号", "90 days"]) assert.ok(privacy.includes(text));
});

test("App Store privacy notice covers live voice processing and troubleshooting in both languages", () => {
  const privacy = page("privacy");
  const terms = page("terms");
  const body = id => privacy.match(new RegExp('<section id="s' + id + '">([\\s\\S]*?)</section>'))[1];
  assert.match(privacy, /自随声听在 App Store 首次上架之日起生效/);
  assert.match(privacy, /takes effect when HandsFreeListen first launches on the App Store/);
  assert.match(body(2), /听力包原有的音频/);
  assert.match(body(2), /original audio files in the packs/);
  assert.match(body(4), /实时识别/);
  assert.match(body(4), /不保存你的语音，也不保存练习过程中产生的任何音频数据/);
  assert.match(body(4), /does not store your voice or any audio generated during practice/);
  assert.match(body(4), /断开语音控制/);
  assert.match(body(4), /stop microphone input/);
  const diagnostics = [...body(6).matchAll(/<p lang="([^"]+)">([^<]*)<\/p>/g)];
  assert.deepEqual(diagnostics.map(([, lang, text]) => [lang, text]), [
    ["zh-Hans", "为排查连接、播放故障，我们会记录请求编号、操作时间、响应耗时、音频设备类型和错误信息。"],
    ["en", "To troubleshoot connection and playback issues, we log request IDs, timestamps, response times, audio device types and errors."]
  ]);
  assert.doesNotMatch(privacy + terms, /回放|调试|practice replay|recording in the background|background recording|no default automatic deletion/i);
  assert.doesNotMatch(privacy, /\breplay\b/i);
});

test("Public links only lead to the App Store privacy policy", () => {
  for (const name of ["home", "index", "terms", "privacy"]) {
    const doc = page(name);
    assert.doesNotMatch(doc, /privacy-test\.html|测试版隐私说明|privacy notice for test builds/i, name);
    if (name !== "privacy") assert.match(doc, /href="privacy\.html"/, name);
  }
  const section = page("privacy").match(/<section id="s6">([\s\S]*?)<\/section>/)[1];
  assert.match(section, />故障诊断<\/span>/);
  assert.match(section, />Diagnostics<\/span>/);
});

test("Retired privacy URL has no second policy and offers both language links", () => {
  const old = page("privacy-test");
  assert.doesNotMatch(old, /<section|回放|练习录音|replay|microphone recording/i);
  assert.match(old, /location\.replace\(/);
  assert.match(old, /href="privacy\.html"/);
  assert.match(old, /href="privacy\.html\?lang=en"/);
});
