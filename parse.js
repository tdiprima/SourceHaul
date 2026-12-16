// Google's API is undocumented: every array position used here can change without notice.
globalThis.SourceHaul = {
  token(html, key) {
    const match = html.match(new RegExp(`"${key}":("(?:[^"\\\\]|\\\\.)*")`));
    return match ? JSON.parse(match[1]) : "";
  },

  rpcResult(body, rpcId) {
    let result = null;
    for (const line of body.split("\n")) {
      if (!line.startsWith("[")) continue;
      let frames;
      try {
        frames = JSON.parse(line);
      } catch {
        continue;
      }
      for (const frame of frames) {
        if (!Array.isArray(frame) || frame[1] !== rpcId) continue;
        if (frame[0] === "er") throw new Error(`Google returned error ${frame[2]}`);
        // Google can send an empty placeholder frame beside the real one.
        if (frame[0] === "wrb.fr" && typeof frame[2] === "string") {
          result = JSON.parse(frame[2]) ?? result;
        }
      }
    }
    if (result === null) throw new Error("Google returned no data");
    return result;
  },

  notebook(result) {
    const info = result?.[0];
    if (!Array.isArray(info) || (info[1] != null && !Array.isArray(info[1]))) {
      throw new Error("Unexpected notebook format. Google may have changed its API");
    }
    const sources = new Map();
    for (const row of info[1] ?? []) {
      const rawId = row?.[0];
      const id = Array.isArray(rawId) ? (rawId[0] ?? rawId[2]?.[0]) : rawId;
      if (!id) throw new Error("Unexpected source format. Google may have changed its API");
      if (!sources.has(id)) {
        sources.set(id, { id, title: row[1] || "untitled", originalUrl: row[5] || null });
      }
    }
    return { title: info[0] || "untitled", sources: [...sources.values()] };
  },

  sourceText(result) {
    const blocksToText = (blocks) =>
      (Array.isArray(blocks) ? blocks : [])
        .map((block) => {
          if (block?.[2]) {
            return (block[2][0] ?? []).map((run) => run?.[2]?.[0] ?? "").join("").replace(/\n$/, "");
          }
          if (block?.[4]) {
            return (block[4][2] ?? [])
              .map((row) =>
                (row?.[2] ?? []).map((cell) => blocksToText(cell?.[2]).replace(/\s*\n\s*/g, " ")).join("\t"))
              .join("\n");
          }
          return typeof block?.[6]?.[0] === "string" ? block[6][0] : "";
        })
        .join("\n");
    return blocksToText(result?.[3]?.[0]?.[0]).trim();
  },

  safeName(name) {
    const cleaned = [...String(name)
      .replace(/[\\/:*?"<>|\p{Cc}\p{Cf}]/gu, "_")
      .replace(/\s+/g, " ")];
    // Keep the extension when shortening.
    const ext = cleaned.join("").match(/\.[A-Za-z0-9]{1,5}$/)?.[0] ?? "";
    const short = cleaned.length > 80 ? cleaned.slice(0, 80 - ext.length).join("") + ext : cleaned.join("");
    const trimmed = short.replace(/^[. ]+|[. ]+$/g, "");
    if (!trimmed) return "untitled";
    return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(trimmed) ? `_${trimmed}` : trimmed;
  },
};
