// Run: node --test
const test = require("node:test");
const assert = require("node:assert");
require("./parse.js");
const { token, rpcResult, notebook, sourceText, safeName } = globalThis.SourceHaul;

const reply = (...frames) => `)]}'\n\n99\n${JSON.stringify(frames)}\n25\n[["e",4,null,null,9]]\n`;

test("token", () => {
  assert.equal(token('{"SNlM0e":"a\\u003db:1","x":1}', "SNlM0e"), "a=b:1");
  assert.equal(token("<html>", "SNlM0e"), "");
});

test("rpcResult keeps real data and reports failures", () => {
  assert.deepEqual(rpcResult(reply(["wrb.fr", "x", "[1]"], ["wrb.fr", "x", null]), "x"), [1]);
  assert.throws(() => rpcResult(reply(["er", "x", 403]), "x"), /403/);
  assert.throws(() => rpcResult(reply(["wrb.fr", "x", null]), "x"), /no data/);
});

test("notebook handles id shapes, duplicates, empty and changed formats", () => {
  const rows = [[["a"], "A", [], [], null, "https://x"], [["a"], "A"], [[null, true, ["b"]], null]];
  assert.deepEqual(notebook([["N", rows]]), {
    title: "N",
    sources: [
      { id: "a", title: "A", originalUrl: "https://x" },
      { id: "b", title: "untitled", originalUrl: null },
    ],
  });
  assert.deepEqual(notebook([["N"]]).sources, []);
  assert.throws(() => notebook([["N", "changed"]]), /format/);
  assert.throws(() => notebook([["N", [[null, "A"]]]]), /format/);
});

test("sourceText reads paragraphs, tables and code", () => {
  const p = (...runs) => [0, 1, [runs.map((r) => [0, 1, [r]])]];
  const cell = (text) => [0, 1, [p(text)]];
  const table = [0, 1, null, null, [1, 2, [[0, 1, [cell("a"), cell("b")]]]]];
  const code = [0, 1, null, null, null, null, ["x = 1"]];
  assert.equal(sourceText([null, null, null, [[[p("Hi ", "there\n"), table, code]]]]), "Hi there\na\tb\nx = 1");
  assert.equal(sourceText([null]), "");
});

test("safeName", () => {
  assert.equal(safeName("../../a/b:c.pdf"), "_.._a_b_c.pdf");
  assert.equal(safeName(" ... "), "untitled");
  assert.equal(safeName("CON.txt"), "_CON.txt");
  const long = safeName("x".repeat(200) + ".pdf");
  assert.equal(long.length, 80);
  assert.ok(long.endsWith(".pdf"));
});
