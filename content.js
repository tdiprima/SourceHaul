(async () => {
  if (globalThis.sourceHaulRunning) return;
  globalThis.sourceHaulRunning = true;

  const { token, rpcResult, notebook, sourceText, safeName } = globalThis.SourceHaul;
  const send = (message) => browser.runtime.sendMessage(message);
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  try {
    const notebookId = location.pathname.match(/\/notebook\/([\w-]+)/)?.[1];
    if (!notebookId) throw new Error("Open a notebook first");
    await send({ type: "status", badge: "...", title: "SourceHaul: reading notebook" });

    // A fresh copy of the page gives fresh session tokens.
    const page = await fetch(location.href, { credentials: "include" });
    const html = await page.text();
    const csrf = token(html, "SNlM0e");
    if (!page.ok || !csrf) throw new Error("No session found. Reload the page and sign in");
    const session = token(html, "FdrFJe");
    const account = token(html, "QrtxK");

    const call = async (rpcId, params) => {
      const query = new URLSearchParams({
        rpcids: rpcId,
        "source-path": `/notebook/${notebookId}`,
        "f.sid": session,
        hl: "en",
        rt: "c",
      });
      if (account) query.set("authuser", account);
      const response = await fetch(`${location.origin}/_/LabsTailwindUi/data/batchexecute?${query}`, {
        method: "POST",
        credentials: "include",
        body: new URLSearchParams({
          "f.req": JSON.stringify([[[rpcId, JSON.stringify(params), null, "generic"]]]),
          at: csrf,
        }),
      });
      if (!response.ok) throw new Error(`Google returned HTTP ${response.status}`);
      return rpcResult(await response.text(), rpcId);
    };

    const save = async (message) => {
      const id = await send(message);
      for (;;) {
        // Polling also keeps Firefox from suspending the background script mid-download.
        const { state, error } = await send({ type: "check", id });
        if (state === "complete") return;
        if (state !== "in_progress") throw new Error(error || "download failed");
        await sleep(500);
      }
    };

    const options = [2, null, null, [1, null, null, null, null, null, null, null, null, null, [1]]];
    const { title, sources } = notebook(await call("rLM1Ne", [notebookId, null, options, null, 0]));
    const folder = `SourceHaul/${safeName(title)}`;
    const errors = [];

    for (const [index, source] of sources.entries()) {
      await send({
        type: "status",
        badge: String(sources.length - index),
        title: `SourceHaul: ${index + 1} of ${sources.length}`,
      });

      // One file per source: the original if Google offers it, else the extracted text.
      let savedOriginal = false;
      if (source.originalUrl) {
        try {
          const name = new URL(source.originalUrl).searchParams.get("filename") || source.title;
          await save({ type: "original", url: source.originalUrl, filename: `${folder}/${safeName(name)}` });
          savedOriginal = true;
        } catch (error) {
          errors.push(`${source.title}: original file: ${error.message}`);
        }
      }

      if (!savedOriginal) {
        try {
          const text = sourceText(await call("hizoJc", [[source.id], [2], [2]]));
          if (text) {
            const name = safeName(/\.txt$/i.test(source.title) ? source.title : `${source.title}.txt`);
            await save({ type: "text", text, filename: `${folder}/${name}` });
          } else {
            errors.push(`${source.title}: no text found`);
          }
        } catch (error) {
          errors.push(`${source.title}: text: ${error.message}`);
        }
      }
      await sleep(200);
    }

    if (errors.length) {
      await save({ type: "text", text: errors.join("\n"), filename: `${folder}/_errors.txt` });
      await send({ type: "status", badge: "!", title: `SourceHaul: ${errors.length} problem(s). See _errors.txt` });
    } else {
      await send({ type: "status", badge: "OK", title: `SourceHaul: finished ${sources.length} source(s)` });
    }
  } catch (error) {
    await send({ type: "status", badge: "!", title: `SourceHaul: ${error.message}` });
  } finally {
    globalThis.sourceHaulRunning = false;
  }
})();
