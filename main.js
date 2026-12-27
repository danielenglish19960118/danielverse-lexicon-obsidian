"use strict";
/*
 * DanielVerse Lexicon for Obsidian (desktop)
 * Free, open-source plugin by Chenghan Yang.
 *
 * Network disclosure: on first search in a session, the plugin downloads
 * the public lexicon dataset (CSV, gzip) from the author's GitHub
 * repository below and keeps it in memory only. No vault content, search
 * terms, or personal data are sent anywhere; the request is a plain GET
 * of a public file. Nothing is downloaded until you run a search.
 */
const { Modal, Notice, Plugin, PluginSettingTab, Setting, requestUrl } = require("obsidian");

const DATA_URL =
  "https://raw.githubusercontent.com/danielpanda19960118/danielverse-lexicon-mcp/main/data/lexicon_full.csv.gz";
const MAX_RESULTS = 50;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (ch !== "\r") field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  if (!rows.length) return [];
  const header = rows[0];
  return rows.slice(1).filter((r) => r.length > 1).map((r) => {
    const entry = {};
    header.forEach((key, index) => { entry[key] = r[index] || ""; });
    entry._search = [entry.headword, entry.definition_rewritten, entry.synonyms, entry.category]
      .join(" ").toLowerCase();
    return entry;
  });
}

function searchEntries(entries, query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored = [];
  for (const entry of entries) {
    const head = (entry.headword || "").toLowerCase();
    let score = -1;
    if (head === q) score = 0;
    else if (head.startsWith(q)) score = 1;
    else if (head.includes(q)) score = 2;
    else if (entry._search.includes(q)) score = 3;
    if (score >= 0) scored.push({ entry, score });
  }
  scored.sort((a, b) => a.score - b.score ||
    (Number(a.entry.frequency_rank) || 1e9) - (Number(b.entry.frequency_rank) || 1e9));
  return scored.slice(0, MAX_RESULTS).map((item) => item.entry);
}

function formatEntry(entry) {
  const lines = [];
  const title = [entry.headword, entry.ipa ? "/" + entry.ipa + "/" : "", entry.part_of_speech]
    .filter(Boolean).join(" ");
  lines.push("**" + title + "**");
  if (entry.definition_rewritten) lines.push(entry.definition_rewritten);
  if (entry.synonyms) lines.push("Synonyms: " + entry.synonyms);
  if (entry.category) lines.push("Category: " + entry.category);
  return lines.join("\n");
}

class LexiconSearchModal extends Modal {
  constructor(app, plugin, editor, initialQuery) {
    super(app);
    this.plugin = plugin;
    this.editor = editor || null;
    this.initialQuery = initialQuery || "";
  }

  async onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("danielverse-lexicon-modal");
    contentEl.createEl("h2", { text: "DanielVerse Lexicon" });
    const input = contentEl.createEl("input", {
      type: "text",
      placeholder: "Search 20,000 English entries...",
      cls: "danielverse-lexicon-input",
    });
    input.value = this.initialQuery;
    const status = contentEl.createEl("p", { cls: "danielverse-lexicon-status" });
    const results = contentEl.createDiv({ cls: "danielverse-lexicon-results" });
    let entries = null;
    let timer = null;

    const render = () => {
      results.empty();
      if (!entries) return;
      const found = searchEntries(entries, input.value);
      status.setText(input.value.trim()
        ? found.length + " result(s). Click an entry to insert it into the active note."
        : entries.length.toLocaleString() + " entries loaded. Start typing to search.");
      for (const entry of found) {
        const item = results.createEl("button", { cls: "danielverse-lexicon-entry" });
        const heading = [entry.headword, entry.ipa ? "/" + entry.ipa + "/" : "", entry.part_of_speech]
          .filter(Boolean).join(" ");
        item.createEl("strong", { text: heading });
        if (entry.definition_rewritten) item.createDiv({ text: entry.definition_rewritten });
        const meta = [entry.synonyms ? "Synonyms: " + entry.synonyms : "",
          entry.category ? "Category: " + entry.category : ""].filter(Boolean).join(" | ");
        if (meta) item.createDiv({ text: meta, cls: "danielverse-lexicon-meta" });
        item.addEventListener("click", () => {
          if (this.editor) {
            this.editor.replaceSelection(formatEntry(entry) + "\n");
            new Notice("Inserted \"" + entry.headword + "\" into the active note.");
          } else {
            new Notice("Open a note first, then run the search again to insert an entry.");
          }
          this.close();
        });
      }
    };

    input.addEventListener("input", () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(render, 150);
    });

    status.setText("Loading the lexicon dataset from GitHub (first search only)...");
    try {
      entries = await this.plugin.loadEntries();
      render();
    } catch (error) {
      status.setText("Could not load the lexicon dataset. Check your internet connection and try again.");
    }
    input.focus();
    input.select();
  }

  onClose() {
    this.contentEl.empty();
  }
}

class LexiconSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl)
      .setName("About")
      .setDesc("Free search over the 20,000-entry DanielVerse Lexicon: English definitions, IPA, " +
        "part of speech, synonyms, and categories. Dataset: CC BY 4.0. Code: MIT.");
    new Setting(containerEl)
      .setName("Network use")
      .setDesc("On the first search of a session, the plugin downloads the public dataset file " +
        "from github.com/danielpanda19960118/danielverse-lexicon-mcp and keeps it in memory. " +
        "No vault content or search terms are sent anywhere.");
    new Setting(containerEl)
      .setName("How to use")
      .setDesc("Run the \"Search lexicon\" command or click the book ribbon icon. " +
        "Select a word first to search for it. Click a result to insert it into the active note.");
  }
}

module.exports = class DanielVerseLexiconPlugin extends Plugin {
  async onload() {
    this.entriesPromise = null;
    this.addRibbonIcon("book-open", "Search DanielVerse Lexicon", () => {
      const editor = this.app.workspace.activeEditor && this.app.workspace.activeEditor.editor;
      new LexiconSearchModal(this.app, this, editor, editor ? editor.getSelection() : "").open();
    });
    this.addCommand({
      id: "search-lexicon",
      name: "Search lexicon",
      editorCallback: (editor) => {
        new LexiconSearchModal(this.app, this, editor, editor.getSelection()).open();
      },
    });
    this.addCommand({
      id: "open-lexicon-search",
      name: "Open lexicon search",
      callback: () => {
        new LexiconSearchModal(this.app, this, null, "").open();
      },
    });
    this.addSettingTab(new LexiconSettingTab(this.app, this));
  }

  loadEntries() {
    if (!this.entriesPromise) {
      this.entriesPromise = (async () => {
        const response = await requestUrl({ url: DATA_URL, method: "GET" });
        const stream = new Blob([response.arrayBuffer]).stream()
          .pipeThrough(new DecompressionStream("gzip"));
        const text = await new Response(stream).text();
        return parseCsv(text);
      })().catch((error) => {
        this.entriesPromise = null;
        throw error;
      });
    }
    return this.entriesPromise;
  }

  onunload() {
    this.entriesPromise = null;
  }
};
