# DanielVerse Lexicon

Free desktop (PC) plugin for [Obsidian](https://obsidian.md) to search the **20,000-entry DanielVerse Lexicon** in English: definitions, IPA pronunciation, part of speech, synonyms, and categories. Click a result to insert the entry into your active note.

Author: Chenghan Yang

## Features

- Search by headword, definition, synonym, or category (exact and prefix matches first, then by frequency rank).
- Shows IPA, part of speech, definition, synonyms, and category for each entry.
- Select a word in a note and run the command to search for it immediately.
- One click inserts a formatted entry into the active note.
- Completely free: no account, no API key, no payment.

## Usage

1. Click the book icon in the ribbon, or run the **DanielVerse Lexicon: Search lexicon** command from the command palette.
2. Type a word or phrase. Results update as you type.
3. Click an entry to insert it into the active note.

## Network use and privacy

On the first search of a session, the plugin downloads the public lexicon dataset (a gzip CSV file) from the author's GitHub repository, [danielverse-lexicon-mcp](https://github.com/danielpanda19960118/danielverse-lexicon-mcp), and keeps it in memory only. This is a plain download of a public file: no vault content, search terms, or personal data are sent anywhere, and nothing is downloaded until you run a search. An internet connection is required for that first download in each session.

## Data and license

- Lexicon dataset: DanielVerse Lexicon by Chenghan Yang, licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Plugin code: [MIT](LICENSE).

## Related projects

- MCP server: https://github.com/danielpanda19960118/danielverse-lexicon-mcp
- Python package: https://github.com/danielpanda19960118/danielverse-lexicon-pypi
