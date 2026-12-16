# SourceHaul

A Firefox add-on that saves every source in a NotebookLM notebook as a text file, in one click.

**Status: untested against live NotebookLM.** It uses Google's undocumented internal API. The first real run may fail and need fixes. See [TECHNICAL.md](TECHNICAL.md).

## Quick start

**Needs:** Firefox 128 or newer, and a Google account signed in to NotebookLM.

1. In Firefox, open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and pick `manifest.json` from this folder.
3. Open a notebook at `https://notebooklm.google.com/notebook/...`.
4. Click the SourceHaul toolbar button. It may show a generic puzzle-piece icon.

The add-on disappears when Firefox restarts. To keep it, see [Install permanently](#install-permanently).

## What success looks like

The toolbar button shows a badge:

| Badge | Meaning |
|-------|---------|
| `…` or `3/10` | Working. The count shows sources fetched so far. |
| `✓` | Done. Every source saved. |
| `!` | Done, but some sources failed. Read `_errors.txt`. |
| `✗` | Whole run failed. Hover the button to see the error. |
| `?` | Current tab is not a NotebookLM notebook. |

## Where the files go

```
~/Downloads/SourceHaul/<notebook name>/
    <source title>.txt      one per source, the text NotebookLM extracted
    originals/              original PDFs/uploads, only if Google gives a link
    _errors.txt             only if something failed
```

Running it again does not overwrite files. Firefox adds a number to the new copies, for example `paper(1).txt`.

**Want `~/SourceHaul` instead?** Firefox add-ons can only save inside the Firefox download folder. Link that location to your home folder (untested):

```
mkdir -p ~/SourceHaul && ln -s ~/SourceHaul ~/Downloads/SourceHaul
```

## Watch out for

- **Original files are a guess.** The add-on downloads only `googleusercontent.com` links it finds. Expect `.txt` files only.
- **Google can break it at any time** by changing its internal API.
- Sources with no extracted text are listed in `_errors.txt`. One failed source does not stop the others.
- Data goes only between your browser and `notebooklm.google.com`. The add-on sends nothing anywhere else.

## Install permanently

Regular Firefox needs Mozilla's signature.

1. Zip the files with `manifest.json` at the top level, not inside a folder:
   ```
   zip sourcehaul.zip manifest.json background.js content.js lib.js
   ```
2. Make a free account at [addons.mozilla.org/developers](https://addons.mozilla.org/developers/).
3. Submit the ZIP. Choose **On your own** so it is not listed publicly.
4. Download the signed `.xpi`.
5. Open `about:addons`, click the gear, choose **Install Add-on From File**, and pick the `.xpi`.

## More

[TECHNICAL.md](TECHNICAL.md): how it works, file layout, tests, limits, troubleshooting.
