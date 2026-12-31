# Data

## The word list

*data/reader.txt* gives the Khmer words for 1,118 Latin spellings, the most usual word first. It was written for this project from the way Khmer is typed in public comments, lyrics, titles, and lesson cards. It holds spellings and words only: no message, name, or account. The samples themselves are not published.

The rules for context and for English, and a few suggestions that are only offered in the editor, are in *tools/reader.mjs* and the modules beside it. `node tools/pack.mjs` joins them with the list into *js/reader.js*, the one file the page loads, and `node tools/pack.mjs --check` says whether it is current.

## Pronunciations

*tools/pronunciations.mjs* holds 991 pronunciations in [Wiktionary's romanization of Khmer](https://en.wiktionary.org/wiki/Wiktionary:Khmer_romanization), for the words of the list, their variants, and some phrases. They are shown beside the Khmer and used for nothing else: they do not take part in the reading.

They were written with [Khmeroman](https://github.com/VulpesNexus/khmeroman), whose [data notes](https://github.com/VulpesNexus/khmeroman/blob/main/docs/DATA.md) describe the dictionaries behind it:

| Source | Words found there | License |
| --- | ---: | --- |
| [English Wiktionary](https://en.wiktionary.org/wiki/Category:Khmer_terms_with_IPA_pronunciation) | 721 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Google Khmer lexicon](https://github.com/google/language-resources/tree/master/km/data) | 103 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Chuon Nath dictionary, as the Buddhist Institute's *Khmer Dictionary v2.0* holds it](https://sourceforge.net/projects/khmer/files/Electronic%20Choun%20Nat%20Dic/Electro-Choun-Nat-Dic-V2.0/) | 20 | [LGPL 2.1](licenses/LGPL-2.1.txt), chosen by Khmeroman, since the program states no license |
| Put together from the words of a phrase, or reviewed by hand | 147 | |

The sign ≈ marks a pronunciation that is an estimate.
