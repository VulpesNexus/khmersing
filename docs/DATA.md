# Data

## The word list

*data/reader.txt* gives the Khmer words for 1,145 Latin spellings, the most usual word first. It was written for this project from the way Khmer is typed in public comments, lyrics, titles, and lesson cards. It holds spellings and words only: no message, name, or account. The samples themselves are not published.

The rules for context and for English, and a few suggestions that are only offered in the editor, are in *tools/reader.mjs* and the modules beside it. `node tools/pack.mjs` joins them with the list into *js/reader.js*, the one file the page loads, and `node tools/pack.mjs --check` says whether it is current.

## Pronunciations

*tools/pronunciations.mjs* holds 1,276 pronunciations in [Wiktionary's romanization of Khmer](https://en.wiktionary.org/wiki/Wiktionary:Khmer_romanization), for the words of the list, their variants, some phrases, and the Khmer of English words. They are shown beside the Khmer and used for nothing else: they do not take part in the reading.

They were written with [Khmeroman](https://github.com/VulpesNexus/khmeroman), whose [data notes](https://github.com/VulpesNexus/khmeroman/blob/main/docs/DATA.md) describe the dictionaries behind it:

| Source | Words found there | License |
| --- | ---: | --- |
| [English Wiktionary](https://en.wiktionary.org/wiki/Category:Khmer_terms_with_IPA_pronunciation) | 768 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Google Khmer lexicon](https://github.com/google/language-resources/tree/master/km/data) | 114 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| [Chuon Nath dictionary, as the Buddhist Institute's *Khmer Dictionary v2.0* holds it](https://sourceforge.net/projects/khmer/files/Electronic%20Choun%20Nat%20Dic/Electro-Choun-Nat-Dic-V2.0/) | 20 | [LGPL 2.1](licenses/LGPL-2.1.txt), chosen by Khmeroman, since the program states no license |
| Put together from the words of a phrase, or reviewed by hand | 374 | |

The sign ≈ marks a pronunciation that is an estimate.

## The dictionaries

A spelling outside the list is compared by its sound with 65,291 words. They come from Khmeroman's dictionaries, one file for each in *data/lookup/*, so that each keeps its own license. A word stands in the file of the dictionary that gives its reading, with the Latin spellings that lead to it, made from four romanizations of that reading, and with its pronunciation.

| File | Source | Entries | License |
| --- | --- | ---: | --- |
| *wiktionary.js* | [English Wiktionary](https://en.wiktionary.org/wiki/Category:Khmer_terms_with_IPA_pronunciation) | 9,389 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| *google.js* | [Google Khmer lexicon](https://github.com/google/language-resources/tree/master/km/data) | 55,095 | Copyright 2018 Google Inc., [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| *chuon-nath.js* | [Chuon Nath dictionary, v2.0 of the Buddhist Institute](https://sourceforge.net/projects/khmer/files/Electronic%20Choun%20Nat%20Dic/Electro-Choun-Nat-Dic-V2.0/) | 807 | [LGPL 2.1](licenses/LGPL-2.1.txt) |
| *spellings.js* | [Khmer Text Transliteration](https://github.com/chhunneng/khmer-text-transliteration), by Chrea Chanchhunneng: Latin spellings of these words, and 48 changes of letters learned from them | 13,385 | [MIT](licenses/khmer-english-transliteration-MIT.txt) |
| *order.js* | [khmerlbdict](https://github.com/silnrsi/khmerlbdict), by SIL, and the counts of the Chuon Nath dictionary: which words are the most frequent | | [MIT](licenses/khmerlbdict-MIT.txt), [LGPL 2.1](licenses/LGPL-2.1.txt) |

`node tools/build-dictionaries.mjs path/to/eng_khm_data.txt` writes them again. It needs Khmeroman in a neighboring folder and the word list of Khmer Text Transliteration, and checks that the files join to the whole. Khmeroman's copy of Wiktionary is refreshed every month; this one is refreshed when the files are written again, last on 2027-01-01. Move the version of the page when they change: it is part of their addresses, so that no browser mixes old and new files.

## Meanings

*data/lookup/meanings.js* gives 9,357 Khmer words a few words of English, shown under a reading in an open word and used for nothing else. In the messages described below, 99.4% of the Khmer words that the page picks have one.

- **By hand:** *data/meanings.txt*, for the words of the page's own list and the most frequent others, as they are used in chats. They were written by an AI, and no native speaker has checked them yet. A question mark marks those to ask about. One that is a mere guess is left out of the page.
- **From *data/lookup/english.js*:** the English words that the page puts into Khmer, turned around.
- **From the [English Wiktionary](https://en.wiktionary.org/wiki/Category:Khmer_language)**, by way of Khmeroman, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): the first senses, shortened. The whole file is under this license.

A meaning is never cut. It has to fit two lines of the narrowest reading, 204 px wide, or `node tools/build-meanings.mjs` refuses it and asks for one by hand. The script needs Khmeroman in a neighboring folder.

## English

*data/lookup/english.js* holds 5,110 common English words. Of them, 4,677 are spelled like no Khmer word that the page knows. Where no rule and no dictionary reads such a word, it stays as typed and is not marked for checking. The others count as English only beside a sure English word, in a clause that has two, with no Khmer next to them. 3,424 words have a Khmer translation, up to two, which the editor offers and which never changes a reading by itself.

The same file holds 84 names, which are words of neither language: apps, banks, and companies of every day in Cambodia, and the countries mentioned most. They stay as typed, and the page calls them names. A country that is spelled the same in both, as *thai* is, can be read as Khmer. The Khmer names of countries were compared with Khmer Wikipedia, Wikidata, and Unicode’s CLDR, and, where these differ, with the National Bank of Cambodia and the government’s press site. Places in Cambodia are in *tools/reader.mjs*, since they are read as Khmer.

| Source | Used for | License |
| --- | --- | --- |
| [FrequencyWords](https://github.com/hermitdave/FrequencyWords), the 2018 counts over film subtitles | Which words are common: the first 5,000 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [English Wiktionary](https://en.wiktionary.org/wiki/Category:Terms_with_Khmer_translations) | The Khmer translations | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [New General Service List 1.2](https://www.newgeneralservicelist.com/), by Browne, Culligan, and Phillips | Which forms belong to a word: *went* shows the Khmer of *go* | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [SCOWL](http://wordlist.aspell.net/), copyright 2000–2018 Kevin Atkinson | Telling English words from names and noise | [Its own notice](licenses/SCOWL.txt) |
| *data/english.txt* | Words of chats, spellings that are more often Khmer, and translations chosen by hand | MIT, as the project |

The translations were chosen or read through by an AI. No native speaker has checked them yet. `node tools/fetch-english.mjs` asks Wiktionary for them, and `node tools/build-english.mjs path/to/sources` writes the file. Its first lines name the files it needs.

Short words are where the two languages meet. In 2,934 messages, a word spelled like English and missing from the page's own list of spellings was Khmer in 25% of cases at three letters, in 7% at four, and in 0.5% from five letters on, as judged from the context.

## Learned from real messages

For version 0.6, 19,095 public messages in Sing Khmer with 141,000 words were read: chat replays and comments of YouTube, reviews of apps, posts on X, and three open datasets. None of them is published. Only their text was kept, never the writer, the date, or the link, and a word that no list knows was hidden unless at least three messages from two sources had it, since it could be somebody's name. Lines that set sexual words beside a child were dropped.

Of the words typed in Latin letters, 24% have no vowel letter, or 26% if *y* counts as a consonant. That is the “one word in four” of *About*.

- **Rules were made on two thirds of the sources.** The last third was only measured. There, words with dots fell from 27.8% to 21.9%, and words that are not read from 11.7% to 10.4%. Most of the latter are names of players and teams.
- **New readings were judged blind.** An AI read 1,837 marked words in their messages without seeing what the page makes of them, 828 of them twice, and agreed with itself in 98%. On the 991 words picked after the first corrections, the page agreed with it in 91.6%, before these were used for corrections, too. What did not hold was taken out again. No native speaker has checked this yet.
- **Known versions were the guard.** In 494 messages with a Khmer version, 25 are closer to it than in version 0.5 and one is further from it, by a place that the version leaves in initials.

For version 0.7, 26 more spellings were added, each after a look at how these messages use it, and the words that had kept their dots were judged again: two blind readings of 1,182 lines agreed in 97.8%. Words with dots fell from 21.3% to 17.8%, and in the third that is only measured, from 21.9% to 19.3%.

## Which words have dots

A Khmer reading has dots when its spelling has several. Twenty spellings are excepted, such as *b* and *klang*: their first reading was right in at least 95% of eight or more messages with a known Khmer version. They are listed in *tools/reader.mjs*, under *proven*. So are 25 others, such as *nh* and *lg*, listed under *settled*: the blind readings found this one reading in all or all but one of 21 to 36 messages picked at random. Where the words beside them make another word likely, they keep their dots: *kort* after *ot*, for instance.

## What the dictionaries bring

On 494 messages with a Khmer version to compare with, the dictionaries brought the reading closer to it in 62 and further from it in none. Some of these messages had served to tune the reader, so that a new text may gain less.
