# Khmersing

*the Sing Khmer reader*

**[Open Khmersing](https://vulpesnexus.github.io/khmersing/)**

![Khmersing reading a message typed in Latin letters](docs/preview.png)

A web page that reads Khmer typed in Latin letters, as in chats and on social media, and suggests it in Khmer script, from a list of its own and the words of three dictionaries. Nearby words decide between the readings of a spelling. Likely English is left as it is, and most common English words show their Khmer. Each word can be checked and changed. It runs entirely in the browser and works offline. It is experimental: expect mistakes.

## Use

Go to [vulpesnexus.github.io/khmersing](https://vulpesnexus.github.io/khmersing/). For use without a connection, [download it](https://github.com/VulpesNexus/khmersing/archive/refs/heads/main.zip) and open *index.html*. There is nothing to install or build.

Type or paste a message, or choose one of the examples. The reading appears below it, with a *Copy* button. *Keep word spaces* keeps the spaces as typed.

Under *Breakdown*, words with a dotted underline are worth checking. Select a word to see its other readings, with their pronunciation and meaning, or to enter one of your own. *Review only* shows just the words to check.

- Selecting a reading uses it for that word only. The curved arrow undoes it.
- For a reading you write yourself, the check mark uses it for that word, and the bookmark also saves it, to be offered the next time.
- A star makes a reading the default of that exact spelling, which is then no longer marked for checking. It does not apply where the sentence decides, or among English words.

*Saved readings* lists what you saved or starred. Export it to keep a copy or to use it on another device. Importing a file adds to the list and never replaces a star that is set. Deleting a reading leaves the words where you chose it as they are.

*Escape* closes an open word. If a reading of your own shows no pronunciation, try a space between its words.

For a chat between two people, start each turn with a dash and a space, or put a slash with spaces around it between the turns. For more people, start each message with a capital letter and a colon, such as *A:*. Leave a blank line between conversations. When a speaker's word was given the same reading by hand in two turns, that reading is offered for it in the others.

*Google Translate* opens the reading there in a new tab, in the language you choose. That sends the text to Google. Nothing else you type leaves the page.

## Limits

- Sing Khmer has no standard spelling. Many names and much new slang are in no list and stay as typed.
- A word without a dotted underline can still be wrong.
- The page does not judge the meaning of a sentence. A translation can be wrong even when every word is right.
- Pronunciations are standard Khmer, in Wiktionary's romanization. The sign ≈ marks an estimate.

## Test

`node --test "tools/*.test.mjs"` needs Node.js 22 or later. The page tests use Edge or Chrome, without a window, and are skipped if neither is found. The comparison with the sister sites needs [Khmeroman](https://github.com/VulpesNexus/khmeroman) and [Khmercode](https://github.com/VulpesNexus/khmercode) in neighboring folders, and is skipped without them.

After changing *data/reader.txt* or a module in *tools/*, run `node tools/pack.mjs`, which writes *js/reader.js*. The dictionaries in *data/lookup/* are written by *tools/build-dictionaries.mjs* (see [the data notes](docs/DATA.md)).

## More

- [Data](docs/DATA.md): the word list, the pronunciations, and their sources
- [Design](DESIGN.md)
- [Changelog](CHANGELOG.md)

## License

The project's own code and word list are under the [MIT License](LICENSE). These parts keep their own:

- The pronunciations in *tools/pronunciations.mjs*, and their copy in *js/reader.js*, come from Khmeroman's dictionaries: the English Wiktionary ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), Google's Khmer lexicon ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), and the Chuon Nath dictionary ([LGPL 2.1](docs/licenses/LGPL-2.1.txt)). See [the data notes](docs/DATA.md).
- The dictionaries in *data/lookup/*, one file for each: *wiktionary.js* and *meanings.js* CC BY-SA 4.0, *google.js* CC BY 4.0 (copyright 2018 Google Inc.), *chuon-nath.js* LGPL 2.1, *spellings.js* MIT (copyright (c) 2025 Chrea Chanchhunneng), and *order.js* MIT (copyright (c) 2015 SIL NRSI) and LGPL 2.1 ([texts](docs/licenses/))
- *fonts/*: SIL Open Font License 1.1. The Khmer that the wordmark turns into (*js/wordmark.js*) is [Moul](https://github.com/danhhong/Moul), as outlines, under the same license (*fonts/OFL-moul.txt*)
- The wordmark and the icon are not covered by the MIT License. They are built from AngloAngkor, a commercial font, under its license, and remain the project's own marks: copies and forks of the page should replace them.
