// Pure helpers shared by background.js, content.js and test.js. No browser APIs here.
globalThis.SH = {
  // Make a string safe as one path segment on Windows, macOS and Linux.
  cleanName(name, fallback = "untitled") {
    let s = String(name ?? "")
      .replace(/\s+/g, " ")
      .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, "_")
      .trim()
      .replace(/^[.\s]+|[.\s]+$/g, "")
      .slice(0, 100)
      .trim();
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(s)) s = "_" + s;
    return s || fallback;
  },

  // Google batchexecute response -> parsed payload for rpcId. Throws if missing.
  parseBatch(text, rpcId) {
    for (const line of text.replace(/^\)\]\}'/, "").split("\n")) {
      if (!line.startsWith("[")) continue;
      let rows;
      try { rows = JSON.parse(line); } catch { continue; }
      for (const row of rows) {
        if (row[0] !== "wrb.fr" || row[1] !== rpcId) continue;
        if (row[2] == null) throw new Error(`${rpcId} returned no data (error code ${JSON.stringify(row[5] ?? null)})`);
        return JSON.parse(row[2]);
      }
    }
    throw new Error(`${rpcId} not found in response`);
  },

  // rLM1Ne payload -> { title, sources: [{ id, title }] }
  parseNotebook(data) {
    const nb = data?.[0];
    if (!Array.isArray(nb)) throw new Error("unexpected notebook shape");
    const sources = (nb[1] || [])
      .map((s) => ({ id: s?.[0]?.[0], title: s?.[1] }))
      .filter((s) => typeof s.id === "string");
    return { title: nb[0], sources };
  },

  // hizoJc payload -> plain text ("" if none). Content blocks live at data[3][0].
  extractText(data) {
    const out = [];
    const walk = (v) => {
      if (typeof v === "string") { if (v.trim()) out.push(v); }
      else if (Array.isArray(v)) v.forEach(walk);
    };
    walk(data?.[3]?.[0]);
    return out.join("\n");
  },

  // Any googleusercontent.com links in a payload: candidate original-file downloads (unproven).
  findFileLinks(data) {
    const links = new Set();
    const walk = (v) => {
      if (typeof v === "string") { if (/^https:\/\/[^\s"]+\.googleusercontent\.com\//.test(v)) links.add(v); }
      else if (Array.isArray(v)) v.forEach(walk);
    };
    walk(data);
    return [...links];
  },
};
