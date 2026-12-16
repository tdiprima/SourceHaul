# SourceHaul 🚚 🦊

A Firefox extension that downloads every source in your open NotebookLM (Gemini Notebook) notebook with one click. Use it to keep a local copy of your material.

**Status:** tested against recorded Google responses, not yet confirmed on a live notebook.

## You need

- Firefox 140 or later
- A Google account signed in to NotebookLM

## Quick start

This is a trial install. Firefox removes it when you restart.

1. Open this address in Firefox:

   ```
   about:debugging#/runtime/this-firefox
   ```

2. Click **Load Temporary Add-on** and pick `manifest.json` from this folder.
3. Open a notebook at `notebook.google.com` or `notebooklm.google.com`.
4. Click the blue arrow button in the toolbar.
5. **Keep the tab open** until the button shows `OK`.

To keep it after a restart, follow the [permanent install steps](TECHNICAL.md#permanent-install).

## What the button tells you

| Button | Meaning |
|---|---|
| A number | Sources left to process |
| `OK` | Finished with no problems |
| `!` | Something went wrong. Hover over the button for the reason |

## Where your files go

Look in `SourceHaul/<notebook name>/` inside your Firefox downloads folder.

| File | Contents |
|---|---|
| Original file, such as a PDF | When Google provides a download link |
| `<source name>.txt` | The source's text, only when there is no original file |
| `_errors.txt` | What failed and why. Appears only if there were problems |

## Watch out for

- **It can break without notice.** It relies on a private Google API that Google can change at any time.
- **Text files are plain.** Images and formatting are not included.
- **Running it again makes copies**, such as `name(1).txt`. It does not overwrite files.
- **Downloads are not encrypted.** Treat them as carefully as the notebook itself.
- **Firefox container tabs** may fail to download original files. SourceHaul then saves the text instead.

SourceHaul sends your data to no one. It talks only to Google, using your existing sign-in.

For permanent install, testing, and troubleshooting, see [TECHNICAL.md](TECHNICAL.md).

<br>
