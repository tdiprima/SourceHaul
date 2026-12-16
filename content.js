// Injected into the NotebookLM tab after lib.js. Its last value (a promise) is returned to background.js.
(async () => {
  const notebookId = location.pathname.match(/\/notebook\/([^/?#]+)/)?.[1];
  if (!notebookId) throw new Error("Open a notebook first (URL must contain /notebook/<id>).");

  const html = document.documentElement.innerHTML;
  const token = (key) => html.match(new RegExp(`"${key}":"([^"]+)"`))?.[1];
  const at = token("SNlM0e");
  const sid = token("FdrFJe");
  const bl = token("cfb2h");
  if (!at) throw new Error("Session token not found. Reload the notebook page and try again.");

  // Firefox: content.fetch sends the request as the page itself (same origin, page cookies).
  const pageFetch = globalThis.content?.fetch ?? globalThis.fetch;
  let reqid = Math.floor(Math.random() * 900000) + 100000;

  async function rpc(rpcId, params) {
    const q = new URLSearchParams({ rpcids: rpcId, "source-path": `/notebook/${notebookId}`, hl: "en", _reqid: String(reqid += 100000), rt: "c" });
    if (sid) q.set("f.sid", sid);
    if (bl) q.set("bl", bl);
    const body = new URLSearchParams({ "f.req": JSON.stringify([[[rpcId, JSON.stringify(params), null, "generic"]]]), at });
    const res = await pageFetch(`${location.origin}/_/LabsTailwindUi/data/batchexecute?${q}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: body.toString(),
    });
    if (!res.ok) throw new Error(`${rpcId} HTTP ${res.status}`);
    return SH.parseBatch(await res.text(), rpcId);
  }

  const nbRaw = await rpc("rLM1Ne", [notebookId, null, [2], null, 0]);
  const nb = SH.parseNotebook(nbRaw);
  const listEntry = (id) => nbRaw[0][1].find((s) => s?.[0]?.[0] === id);

  const results = [];
  for (const [i, src] of nb.sources.entries()) {
    browser.runtime.sendMessage({ type: "progress", done: i, total: nb.sources.length });
    try {
      const data = await rpc("hizoJc", [[src.id], [2], [2]]);
      results.push({
        title: src.title,
        text: SH.extractText(data),
        links: SH.findFileLinks([data?.[0], listEntry(src.id)]),
      });
    } catch (e) {
      results.push({ title: src.title, error: String(e?.message || e) });
    }
  }
  return { title: nb.title, results };
})();
