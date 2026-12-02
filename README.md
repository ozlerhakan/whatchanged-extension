# What Changed for Apache Solr docs

**See what's new in the Solr Reference Guide, right on the official pages.**

A browser extension that highlights every paragraph, table cell and code block that was added or changed since the previous Solr release, and links each change to the Jira ticket behind it.

![Highlights on the official JWT Authentication Plugin page](assets/highlights.png)

## The problem

Upgrading Solr means reading the docs again. The Reference Guide has more than 600 pages, and nothing on a page tells you which parts are new. Release notes list tickets, but not where the documentation changed. So you either re-read everything or miss the one default that flipped.

## What it does

- **Highlights changes in place.** New content gets a peach tint, updated content a cream one, on the official `solr.apache.org` pages you already use.
- **Names the baseline.** Every highlight says what it is compared against, for example "Updated since 9.10.1".
- **Links the ticket.** Each change carries its `SOLR-nnnnn` Jira link, so the "why" is one click away. Hover for the commit summary.
- **Marks sections.** Headings get a "New" or "Updated" badge, so you can scan a long page from its outline.
- **Lists everything that changed.** The toolbar popup shows all new and updated pages for a release, biggest changes first, with their tickets.
- **Follows the version you're reading.** Open a 9.11 page and you get the 9.11.0 changes; open a 10.1 page and you get the 10.1.0 changes.

<img src="assets/popup.png" alt="Popup listing new and updated pages" width="360">

## Supported releases

| Solr release | Compared to | Changed pages |
|---|---|---|
| 10.1.0 | 10.0.0 | 130 |
| 9.11.0 | 9.10.1 | 38 |

## Who it's for

- Teams planning a Solr upgrade who need to know what to re-read.
- Search engineers who want to spot new features without diffing release notes.
- Anyone who has asked "wait, when did this parameter appear?"

## Install

Until the store listing is live, load it manually:

1. Download or clone this folder.
2. Open `chrome://extensions` (or `brave://extensions`, `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the folder.
5. Open any page of the [Solr Reference Guide](https://solr.apache.org/guide/solr/latest/) and click the extension icon.

## How it works

The change data is computed ahead of time from the public Apache Solr source repository:

1. The Reference Guide sources of two releases are compared line by line.
2. Each changed line is traced to the commit that introduced it, and the Jira id is read from the commit message. Commits without a Jira id link to their GitHub pull request instead.
3. Every changed block is stored as a fingerprint: its section, a hash of its text, and its position.
4. In your browser, the extension computes the same fingerprints on the page and highlights the ones that match.

On the live official site this matches 388 of 389 changed blocks for 9.11.0 and 1,845 of 1,851 for 10.1.0.

## Privacy

- Runs only on `solr.apache.org/guide/solr/*`.
- Collects nothing and sends nothing. The change data ships inside the extension.
- Requests no extra browser permissions.

## Limits

- A one-line edit highlights the whole paragraph or code block it sits in.
- Removed content is not shown, only what is new or changed.
- If the official page is edited after the data was generated, that block loses its highlight until the next update.
- Only the releases in the table above are covered.

## For maintainers

`./export.sh <old> <new>` regenerates the data for a release pair (for example `./export.sh 10.0.0 10.1.0`). It needs Docker; the build that produces the data lives in `pipeline/`. `tools/match.js <segment>` re-runs the matching test against the live site.

## License

[MIT](LICENSE). The licence covers this extension and its build pipeline, not the Apache Solr Reference Guide itself, which remains under the Apache License 2.0.

## Disclaimer

This is an unofficial project. It is not affiliated with, endorsed by, or sponsored by the Apache Software Foundation. Apache Solr, Solr and the Solr logo are trademarks of the Apache Software Foundation. The extension does not copy or redistribute the Reference Guide; it only adds highlights to the official pages in your browser.
