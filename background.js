const HOSTS = ["notebooklm.google.com", "notebook.google.com"];
const blobUrls = new Map();

async function setStatus(tabId, badge, title) {
  await browser.action.setBadgeText({ tabId, text: badge });
  await browser.action.setTitle({ tabId, title });
}

browser.action.onClicked.addListener(async (tab) => {
  try {
    const url = new URL(tab.url);
    if (url.protocol !== "https:" || !HOSTS.includes(url.hostname)) {
      await setStatus(tab.id, "!", "SourceHaul: open a NotebookLM notebook first");
      return;
    }
    const [{ error }] = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["parse.js", "content.js"],
    });
    if (error) throw error;
  } catch (error) {
    await setStatus(tab.id, "!", `SourceHaul: ${error.message}`);
  }
});

function checkGoogleUrl(url) {
  const { protocol, hostname } = new URL(url);
  if (protocol !== "https:" || !/\.(google|googleusercontent)\.com$/.test(hostname)) {
    throw new Error("unexpected download address");
  }
}

async function handle(message, tab) {
  switch (message.type) {
    case "status":
      return setStatus(tab.id, message.badge, message.title);

    case "original":
      checkGoogleUrl(message.url);
      return browser.downloads.download({
        url: message.url,
        filename: message.filename,
        conflictAction: "uniquify",
        incognito: tab.incognito,
      });

    case "text": {
      const url = URL.createObjectURL(new Blob([message.text], { type: "text/plain;charset=utf-8" }));
      try {
        const id = await browser.downloads.download({
          url,
          filename: message.filename,
          conflictAction: "uniquify",
          incognito: tab.incognito,
        });
        blobUrls.set(id, url);
        return id;
      } catch (error) {
        URL.revokeObjectURL(url);
        throw error;
      }
    }

    case "check": {
      const [item] = await browser.downloads.search({ id: message.id });
      if (!item) return { state: "interrupted", error: "download was removed" };
      if (item.state === "in_progress") return { state: item.state };
      if (blobUrls.has(item.id)) {
        URL.revokeObjectURL(blobUrls.get(item.id));
        blobUrls.delete(item.id);
      } else if (item.state === "complete" && item.mime?.startsWith("text/html")) {
        // An expired link or missing sign-in yields a web page, not the file.
        await browser.downloads.removeFile(item.id);
        return { state: "interrupted", error: "Google sent a web page instead of the file" };
      }
      return { state: item.state, error: item.error };
    }
  }
}

browser.runtime.onMessage.addListener((message, sender) => handle(message, sender.tab));
