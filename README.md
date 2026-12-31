# Khmersing

*the Sing Khmer reader*

**[Open Khmersing](https://vulpesnexus.github.io/khmersing/)**

![Khmersing reading a message typed in Latin letters](docs/preview.png)

A web page that reads Khmer typed in Latin letters, as in chats and on social media, and suggests it in Khmer script. Nearby words decide between the readings of a spelling, and likely English is left as it is. Each word can be checked and changed. It runs entirely in the browser and works offline. It is experimental: expect mistakes.

## Use

Go to [vulpesnexus.github.io/khmersing](https://vulpesnexus.github.io/khmersing/). For use without a connection, [download it](https://github.com/VulpesNexus/khmersing/archive/refs/heads/main.zip) and open *index.html*. There is nothing to install or build.

Type or paste a message, or choose one of the examples. The reading appears below it, with a *Copy* button. *Keep word spaces* keeps the spaces as typed.

Under *Breakdown*, words with a dotted underline are worth checking. Select a word to see its other readings, with their pronunciation, or to enter one of your own. *Review only* shows just the words to check.

- The check mark, or *Enter*, applies a reading to that word only.
- The bookmark also saves a new reading for later.
- The curved arrow resets the word.
- A star makes a listed reading the default for that exact spelling.

*Saved readings* lists what you saved. Export it to keep a copy or to use it on another device.

For a chat between two people, start each turn with a dash and a space, or put a slash with spaces around it between the turns. For more people, start each message with a capital letter and a colon, such as *A:*. *Help* on the page says more.

*Google Translate* opens the reading there in a new tab, in the language you choose. That sends the text to Google. Nothing else you type leaves the page.

## Limits

- Sing Khmer has no standard spelling. Many words, names, and new slang are not in the list and stay as typed.
- A word without a dotted underline can still be wrong.
- The page does not judge the meaning of a sentence. A translation can be wrong even when every word is right.
- Pronunciations are standard Khmer, in Wiktionary's romanization. The sign ≈ marks an estimate.

## Test

`node --test "tools/*.test.mjs"` needs Node.js 22 or later. The page tests use Edge or Chrome, without a window, and are skipped if neither is found. The comparison with the sister sites needs [Khmeroman](https://github.com/VulpesNexus/khmeroman) and [Khmercode](https://github.com/VulpesNexus/khmercode) in neighboring folders, and is skipped without them.

After changing *data/reader.txt* or a module in *tools/*, run `node tools/pack.mjs`, which writes *js/reader.js*.

## More

- [Data](docs/DATA.md): the word list, the pronunciations, and their sources
- [Design](DESIGN.md)
- [Changelog](CHANGELOG.md)

## License

The project's own code and word list are under the [MIT License](LICENSE). These parts keep their own:

- The pronunciations in *tools/pronunciations.mjs*, and their copy in *js/reader.js*, come from Khmeroman's dictionaries: the English Wiktionary ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), Google's Khmer lexicon ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), and the Chuon Nath dictionary ([LGPL 2.1](docs/licenses/LGPL-2.1.txt)). See [the data notes](docs/DATA.md).
- *fonts/*: SIL Open Font License 1.1. The Khmer that the wordmark turns into (*js/wordmark.js*) is [Moul](https://github.com/danhhong/Moul), as outlines, under the same license (*fonts/OFL-moul.txt*)
- The wordmark and the icon are not covered by the MIT License. They are built from AngloAngkor, a commercial font, under its license, and remain the project's own marks: copies and forks of the page should replace them.
