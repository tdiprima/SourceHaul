// Run: node test.js
require("./lib.js");
const assert = require("node:assert/strict");

// cleanName
assert.equal(SH.cleanName('a/b\\c:d*e?"f<g>h|i'), "a_b_c_d_e__f_g_h_i");
assert.equal(SH.cleanName("  ..hidden. "), "hidden");
assert.equal(SH.cleanName(""), "untitled");
assert.equal(SH.cleanName(null, "notebook"), "notebook");
assert.equal(SH.cleanName("CON"), "_CON");
assert.equal(SH.cleanName("line\nbreak\ttab"), "line break tab");
assert.equal(SH.cleanName("x".repeat(300)).length, 100);

// parseBatch: chunked (rt=c) form
const payload = [["My Notebook", [[["src1"], "paper.pdf"], [["src2"], "Some page"]], "nb1"]];
const chunk = JSON.stringify([["wrb.fr", "rLM1Ne", JSON.stringify(payload), null, null, null, "generic"], ["di", 42]]);
const resp = `)]}'\n\n${chunk.length}\n${chunk}\n25\n[["e",4,null,null,123]]\n`;
assert.deepEqual(SH.parseBatch(resp, "rLM1Ne"), payload);
assert.throws(() => SH.parseBatch(resp, "hizoJc"), /not found/);
const errResp = `)]}'\n\n${JSON.stringify([["wrb.fr", "hizoJc", null, null, null, [5]]])}\n`;
assert.throws(() => SH.parseBatch(errResp, "hizoJc"), /no data/);

// parseNotebook
assert.deepEqual(SH.parseNotebook(payload), {
  title: "My Notebook",
  sources: [{ id: "src1", title: "paper.pdf" }, { id: "src2", title: "Some page" }],
});

// extractText + findFileLinks
const src = [[["src1"], "paper.pdf", [null, "https://lh3.googleusercontent.com/abc"]], null, null,
  [[[[0, 5, [[[0, 5, ["Hello"]]]]], [[6, 11, [[[6, 11, ["World"]]]]]]]]]];
assert.equal(SH.extractText(src), "Hello\nWorld");
assert.equal(SH.extractText([]), "");
assert.deepEqual(SH.findFileLinks(src), ["https://lh3.googleusercontent.com/abc"]);

console.log("ok");
