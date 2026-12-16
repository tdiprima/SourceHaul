const NOTEBOOK_URL = /^https:\/\/notebooklm\.google\.com\/notebook\//;

browser.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === "progress" && sender.tab) badge(sender.tab.id, `${msg.done}/${msg.total}`, "#555");
});

browser.action.onClicked.addListener(async (tab) => {
  if (!NOTEBOOK_URL.test(tab.url || "")) return badge(tab.id, "?", "#c60", "Open a NotebookLM notebook first.");
  badge(tab.id, "…", "#555", "SourceHaul: working");
  try {
    const [inj] = await browser.scripting.executeScript({ target: { tabId: tab.id }, files: ["lib.js", "content.js"] });
    if (inj?.error) throw inj.error;
    const { title, results } = inj.result;
    const failed = await save(title, results);
    badge(tab.id, failed ? "!" : "✓", failed ? "#c00" : "#080",
      `SourceHaul: ${results.length - failed}/${results.length} saved` + (failed ? ", see _errors.txt" : ""));
  } catch (e) {
    console.error("SourceHaul", e);
    badge(tab.id, "✗", "#c00", `SourceHaul failed: ${e?.message || e}`);
  }
});

async function save(notebookTitle, results) {
  const dir = `SourceHaul/${SH.cleanName(notebookTitle, "notebook")}`;
  const errors = [];
  for (const r of results) {
    const name = SH.cleanName(r.title);
    if (r.error) { errors.push(`${r.title}: ${r.error}`); continue; }
    try {
      if (r.text) await saveText(`${dir}/${name}.txt`, r.text);
      else errors.push(`${r.title}: no extracted text`);
      for (const [i, url] of r.links.entries()) {
        // Upload titles are usually filenames ("paper.pdf"); keep that extension, else ".bin".
        const file = /\.\w{2,5}$/.test(name) ? name : `${name}.bin`;
        await browser.downloads.download({ url, filename: `${dir}/originals/${i ? `${i}_` : ""}${file}`, conflictAction: "uniquify" })
          .catch((e) => errors.push(`${r.title}: original file: ${e?.message || e}`));
      }
    } catch (e) {
      errors.push(`${r.title}: save: ${e?.message || e}`);
    }
  }
  if (errors.length) await saveText(`${dir}/_errors.txt`, errors.join("\n") + "\n");
  return results.filter((r) => r.error || !r.text).length;
}

function saveText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  // shortcut: fixed delay before revoking the blob URL; switch to downloads.onChanged if huge files fail.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return browser.downloads.download({ url, filename, conflictAction: "uniquify" });
}

function badge(tabId, text, color, title) {
  browser.action.setBadgeText({ tabId, text });
  browser.action.setBadgeBackgroundColor({ tabId, color });
  if (title) browser.action.setTitle({ tabId, title });
}
