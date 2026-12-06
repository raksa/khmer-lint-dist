# khmer-lint — how to use the library

`khmer-lint` is a set of Khmer language tools that run in browsers, web workers
and Node:

- the script rules: character ranges, word patterns, the zero-width word break;
- segmentation of unspaced Khmer into dictionary words;
- a Hunspell spellcheck engine that accepts a run of dictionary words written
  without breaks;
- a linter with fixes;
- zero-width character and digit tools;
- NiDA keyboard conversions;
- the Khmer (`km_KH`) Hunspell dictionaries.

## Install

```bash
npm i khmer-lint
```

ESM and CommonJS. Its one dependency is `typo-js`, the Hunspell reader.
`khmer-lint/node` needs Node.js 20 or newer.

| Import | What it holds |
| --- | --- |
| `khmer-lint` | Everything environment-neutral: no file system, no DOM. The spellcheck engine loads dictionaries with `fetch` unless you give it a loader. |
| `khmer-lint/node` | Node helpers that read the bundled dictionaries from disk, plus a ready-made linter. |
| `khmer-lint/dics/km_KH.aff`, `km_KH.dic`, `km_KH-suggest.aff` | The dictionary files, for a bundler to emit as assets. |

## Khmer text, as these tools see it

- **Word breaks.** Khmer runs its words together. A word break is a zero-width
  space (U+200B, `ZERO_WIDTH_SPACE`): it is invisible, but it lets a line wrap
  between words. A visible space separates phrases, not words. On the NiDA
  keyboard, Space types the zero-width space and Shift+Space a visible one.
- **Runs.** Text is checked in *runs*: the Khmer letters and signs between
  spaces, zero-width breaks, digits and symbols (`KHMER_WORD_RE`). Every
  symbol ends a run the way a space does, Khmer or not (`.` `,` `!` `?` `។`
  `៕` `៖` `៛`, quotes, brackets …), and is not part of the word: `ច្រៀង.` is
  checked as `ច្រៀង`, and an abbreviation such as `គ.ស.` as `គ` and `ស`.
  The repetition sign `ៗ`, ZWNJ and ZWJ stay inside a word. Unspaced text
  gives long runs.
- **Unspaced words.** A run made of several dictionary words written together
  is spelled correctly, and so is a dictionary word repeated with `ៗ`
  (`ខ្លាំងៗ`). So a run that is flagged always has a part the dictionary
  doesn't know, and for a longer run the linter names that part. *How a run
  is split*, below, says how a run is read as words.
- **Hyphenated words.** A hyphen links the pieces of one written word: a word
  spread over its notes in a song (`ហា-លេ-លូ-យ៉ា`), or a word broken at the
  end of a line. Runs linked this way are read both ways. Each run is checked
  on its own first. A run the dictionary doesn't know is then checked as part
  of the whole word — the linked runs read together, hyphens and line breaks
  left out (`ហាលេលូយ៉ា`) — and is no misspelling when that word is spelled
  correctly or is a custom word. When neither reading holds, the runs that
  are unknown on their own stay flagged, each with its own replacements.
  A link is exactly one hyphen with a run right before it, followed by
  either a run right away, or the end of the line (spaces after the hyphen
  allowed), then any blank lines and the next line's indentation, then a run.
  `ក--ខ`, `ក - ខ` and `ក- ខ` on one line are not links, and neither is a
  hyphen at the end of a line when the next line with text does not open
  with a Khmer run.
- **Other zero-width characters.** ZWNJ (U+200C) and ZWJ (U+200D) control how
  neighbouring characters join, so the tools keep them. Two or more zero-width
  characters in a row are a slip, and one is enough.

## Quick start (Node)

```js
import { applyKhmerLintFixes } from 'khmer-lint';
import { createKhmerLinter } from 'khmer-lint/node';

const linter = createKhmerLinter(); // starts loading the bundled dictionaries
const issues = await linter.lint(text);
// [{ rule: 'spelling', severity: 'warning', message, line, start, end, text, replacements }]

const { text: fixed, applied } = applyKhmerLintFixes(text, issues);

await linter.checkWords(['ព្រះគុណ', 'ព្រះះ']); // { ព្រះគុណ: true, ព្រះះ: false }
await linter.suggest('ព្រះះ'); // ['ព្រះ', …]
await linter.segment('ព្រះគុណទ្រង់'); // 'ព្រះគុណ​ទ្រង់'
await linter.segmentText(text); // every run split at its dictionary words
```

`createKhmerLinter(options)`:

| Option | Default | Meaning |
| --- | --- | --- |
| `dictionaryDir` | the bundled `dics/` | A folder holding `km_KH.aff` and `km_KH.dic`, plus `km_KH-suggest.aff` when suggestions are on. |
| `suggestions` | `true` | Load the suggestion affix file. |
| `customWords` | none | Words to accept whatever the dictionary says. |

The linter object has these members:

- `ready()` resolves once the dictionaries are loaded, and rejects when they
  cannot be. Every other method waits for it and fails the same way.
- `lint(text, { rules, maxSuggestions, maxIssues })`.
- `checkWords(words)` returns each word mapped to `true` or `false`. Custom
  words always pass. A hyphenated word given as one string
  (`'ហា-លេ-លូ-យ៉ា'`) is checked by the engine's rule, against the dictionary
  only; `lint` is what reads custom words into the hyphen rule.
- `suggest(word, limit = 3)`.
- `segment(word)` returns the run split at the dictionary words it contains,
  joined by U+200B. A stretch the dictionary doesn't know stays one piece. It
  returns `''` when there is nothing to split.
- `segmentText(text)`.
- `engine` is the spellcheck engine underneath.
- `dictionaryDir` is the folder the dictionaries come from.
- `customWords` is a `Set` you can add to.

Loading takes a second or two.

`getKhmerDictionaryDir()` returns the folder of the bundled dictionaries.

## The linter

`lintKhmerText(text, options)` resolves to the issues, sorted by line and
column. It is environment-neutral: pass a spellchecker for the `spelling`
rule.

| Rule | Default | Flags | Replacements |
| --- | --- | --- | --- |
| `spelling` | on | A run that neither the dictionary nor `customWords` knows. A run of known words written without breaks passes, and so does a run that hyphens link into a word that is known (`លេ` in `ហា-លេ-លូ-យ៉ា`; see *Hyphenated words*). | The dictionary's suggestions, which may be empty. |
| `repeated-zero-width` | on | Two or more zero-width characters (U+200B–U+200D) in a row. | The first of them. |
| `word-separator` | off | Whitespace between two Khmer letters (ZWNJ, no-break and other spaces included). Use it only for text that marks every word break with U+200B, because Khmer prose puts visible spaces between phrases. | U+200B |

`KHMER_LINT_RULES` lists every rule, and `KHMER_LINT_DEFAULT_RULES` lists the
default ones.

Options:

- `spellchecker`: anything with
  `checkWords(words) → Promise<Record<string, boolean>>`, and optionally
  `suggestWord` and `segmentWord`. The engine below fits. Without one,
  `spelling` finds nothing.
- `customWords`: an iterable of words to accept.
- `rules`.
- `maxSuggestions`: default 3. `0` skips suggestions and `unknownParts`,
  which is faster.
- `maxIssues`: default 1000.

Each issue has the following fields. Positions are 0-based, in UTF-16 code
units, per line; a line ends at `\r\n`, `\r` or `\n`.

| Field | Meaning |
| --- | --- |
| `rule` | The rule that flagged it. |
| `severity` | `warning`, or `information` for `word-separator`. |
| `message` | A human-readable description. |
| `line` | The line. |
| `start`, `end` | The span; `end` is exclusive. |
| `text` | The text the issue covers. |
| `replacements` | Fixes, best first. |
| `unknownParts` | Spelling only, for a run of several words: the parts the dictionary doesn't know, which is where the mistake is. A part takes in the words of one or two characters next to it, except one of the most frequent words right after it (`ពញ្ជាក់ថា` → `ពញ្ជាក់`), and a letter written twice stays with the letter it repeats (`លោកសស្រី` → `សស្រី`, `ខ្ញុំមាននផ្ទះ` → `មានន`). Absent when the run doesn't split, or with `maxSuggestions: 0`. |

`applyKhmerLintFixes(text, issues)` returns `{ text, applied }`. It replaces
each issue's `text` with its first replacement and keeps the line endings. It
skips three kinds of issue:

- one with no replacements;
- one that overlaps an issue already applied;
- one whose text no longer matches.

## The spellcheck engine

```js
import { createKhmerSpellcheckEngine } from 'khmer-lint';
import affUrl from 'khmer-lint/dics/km_KH.aff?url'; // your bundler's asset-URL import
import dicUrl from 'khmer-lint/dics/km_KH.dic?url';

const engine = createKhmerSpellcheckEngine();
await engine.initialize({
  dictionaryConfig: { affUrl, dicUrl, dictionaryName: 'km_KH' },
});
await engine.checkWords(['ខ្មែរ']); // { ខ្មែរ: true }
```

`createKhmerSpellcheckEngine({ loadDictionary, frequencyRank })` takes an
optional loader, `loadDictionary(config) → Promise<TypoDictionary | null>`.
The default loader fetches `affUrl` and `dicUrl`.

`frequencyRank(word)` is optional too: a word's place by frequency, 0 for the
most frequent, `undefined` when unknown. Suggestions and completion put a
frequent word first. A run that splits two ways into as many words is split
into the more frequent ones, and the short words among the first 63 stand
like longer ones in a run (see *How a run is split*). The default is the list
the package ships: the 5,000 most frequent dictionary words, counted over the
Khmer Wikipedia.

In Node, `createNodeKhmerSpellcheckEngine()` from `khmer-lint/node` reads the
two files from disk, with the paths given as `affUrl` and `dicUrl`.
`loadDictionaryFromFiles(config)` is that loader on its own.

`createKhmerInitializePayload(dicsDir, withSuggestions)` builds the
`initialize` payload for a folder that holds the three files.
`KHMER_DICTIONARY_FILES` names those files.

### `initialize(payload)`

Resolves `false` when the dictionary cannot be loaded. It loads once, and a
later call only adds what the first one lacked. The payload fields are:

| Field | Meaning |
| --- | --- |
| `dictionaryConfig` | `{ affUrl, dicUrl, dictionaryName }` |
| `dictionaryData` | A snapshot of a dictionary loaded elsewhere; see *Dictionaries in a worker* below. |
| `suggestDictionaryConfigs` | Optional. Dictionaries whose words and `REP` rules suggestions and completion are drawn from instead of the main one. `km_KH-suggest.aff` is the same word list with `REP` rules for spellings easily confused. Each way: `ម្`/`ំ` (`ជម្រុញ` → `ជំរុញ`), `្ត្រ`/`្រ្ត` (`ស្រ្តី` → `ស្ត្រី`), `្ត`/`្ដ`, `ដ`/`ត`, `ល`/`ឡ`, `ឡ`/`ល្ល`, `ន`/`ណ`, `ដ`/`ឌ`, `ថ`/`ឋ`, `ក`/`គ`, `ច`/`ជ`, `-ែរ`/`-ែល`, `-ិច`/`-ិក`, `ូ`/`ួ`, `ុ`/`ូ`, `ិ`/`ី`, `ិ`/`ឹ`, `ឹ`/`ឺ`, `េ`/`ែ`, `េ`/`ើ`, `ៃ`/`័យ`, `ះ`/`ៈ`, `៍`/`៌`, `៉`/`៊`, `ឥ`/`ឦ`, `ឧ`/`ឩ`, `ឫ`/`ឬ`. One way: a vowel typed as its two halves (`េ` + `ី` → `ើ`, `េ` + `ា` → `ោ`), and the words `អញ្ចឹង` → `អ៊ីចឹង`, `អោយ` → `ឱ្យ` or `ឲ្យ`, `រឺ` → `ឬ`, `រឹ` → `ឫ`, `កំឡុង` → `អំឡុង`, `ឡាទីន` → `ឡាតាំង`. `suggestWord` takes a spelling a rule names as much closer than a plain edit. |

### Methods

| Method | Result |
| --- | --- |
| `checkWords(words)` | Each word → `true`/`false`: `true` for a dictionary word, for one followed by a single `ៗ` (`ខ្លាំងៗ`), and for an unspaced run that splits into such words. Runs linked by hyphens and given as one string (`ហា-លេ-លូ-យ៉ា`, also with a line break after a hyphen) are `true` when every run is `true` on its own, or when the runs read as one word (`ហាលេលូយ៉ា`) are. A word with no Khmer letter is `true`. Until a dictionary is loaded, every word is `true`. |
| `segmentWord(word)` | The run split at the dictionary words it contains, joined by U+200B. A stretch the dictionary doesn't know stays one piece. `''` when the run is itself a dictionary word, or does not split. See *How a run is split*. |
| `suggestWord(word, limit = 3)` | Suggestions for a misspelled run, best first. Each is the whole run with its misspelled word replaced by a dictionary word and the rest as typed (`គេបានកំពស់នៅទីនេះ` → `គេបានកម្ពស់នៅទីនេះ`), so it replaces the run as it is. Up to three misspelled words of one run are corrected together. Suggestions that leave the whole run spelled correctly come first. When there is none, those that leave less of it unknown follow: a misspelling next to a name the dictionary does not list is still corrected, when a `REP` rule names the spelling. The words offered are the dictionary words closest to what was typed. A spelling a `REP` rule names is closest (see `suggestDictionaryConfigs`), then marks typed out of order inside a syllable (a vowel before a subscript), then one edit: a character missed, added or changed, or two swapped. A word of eight characters or more allows two edits. Of words as close, the more frequent comes first. A word that starts with what was typed (`សង្ឃឹ` → `សង្ឃឹម`) comes before one that drops part of it (`សង្ឃ`), unless that one is far more frequent. A word takes some tens of milliseconds, a long run a few hundred. None for a word or a run that `checkWords` accepts. |
| `completeWord(prefix, limit = 8)` | Word completion: dictionary words that start with `prefix`, from the same dictionaries as `suggestWord`. `prefix` itself comes first when it is a word, then the most frequent words, then the others, shortest first. None for a prefix with no Khmer letter. |
| `completeRun(run, limit = 8)` | Word completion inside an unspaced run: ways to finish the word `run` ends with. Each is `{ start, word }`: a dictionary word, and the UTF-16 offset in `run` where it starts. The word replaces the run from that offset on (`ខ្ញុំចង់ទ` → `{ start: 8, word: 'ទៅ' }`). A word starts at a syllable from which some dictionary word goes on, when the text before it ends in a dictionary word. After text the dictionary does not know, the last such syllable is used. A start that uses more of what was typed comes first, with up to three words (`ជាក` → `ជាក់`); the last start fills the list (`ជា` + `ការ`). Each start's words are in `completeWord`'s order. None for a run with no Khmer letter. |
| `handleMessage(request)` | The worker protocol, below. Never rejects. |

### In a web worker

```js
// spellcheck.worker.js
import { createKhmerSpellcheckEngine } from 'khmer-lint';

const engine = createKhmerSpellcheckEngine();
self.onmessage = async ({ data }) => self.postMessage(await engine.handleMessage(data));
```

Each request has the form `{ id, type, payload }`:

| `type` | `payload` |
| --- | --- |
| `initialize` | the payload above |
| `checkWords` | `{ words }` |
| `segment` | `{ word }` |
| `suggest` | `{ word, limit }` |
| `complete` | `{ prefix, limit }` |
| `completeRun` | `{ run, limit }` |

The answer is `{ id, result }`, or `{ id, error }`. `initialize` answers
`{ ready }`.

In a worker, use absolute dictionary URLs: a relative URL resolves against the
worker script.

### Dictionaries in a worker: snapshots

| Function | Does |
| --- | --- |
| `createTypoDictionary(name, affText, dicText)` | Builds a dictionary from the files' text. |
| `createDictionarySnapshot(dictionary)` | Turns a loaded dictionary into JSON-safe data, for `postMessage`. |
| `restoreDictionaryFromSnapshot(snapshot)` | Rebuilds it. |

Pass a snapshot as `dictionaryData` to skip parsing the files a second time.

## Segmentation and separators

| Function | Does |
| --- | --- |
| `getKhmerSegmentationSegments(word, isValidWord, frequencyRank?)` | Splits an unspaced run into words, using your own word test: see *How a run is split*. Returns the segments, which join back to exactly the input, or `[]` when there are fewer than two. A segment that `isValidWord` turns down is text no word matched. `frequencyRank(word)` is optional: a word's place by frequency, 0 for the most frequent, `undefined` for a word you do not rank. It chooses between splits that are otherwise as good, and its first 63 places name the frequent short words. A run that splits into words without it still does with it. |
| `segmentKhmerText(text, segment)` | Replaces each Khmer run with `await segment(run)`; `''` keeps the run. |
| `normalizeKhmerWordSeparators(text)` | Whitespace between Khmer letters → U+200B. |

### How a run is split

`getKhmerSegmentationSegments` reads the run as written syllables and chooses
the split for the run as a whole. `segment`, `segmentWord`, `segmentText` and
the `spelling` rule split a run the same way, with the dictionary as the word
test and the engine's `frequencyRank` as the ranks.

- **A word never starts or ends inside a syllable.** A letter keeps what is
  written on it: its marks and subscript letters, ZWNJ/ZWJ and the repetition
  sign `ៗ`. A consonant marked as a final one (`◌់`, `◌៌`, `◌៍`) stays with
  the syllable it closes.
- **The split that leaves the fewest characters outside words wins**, then
  the one with the fewest pieces. `ជានាម` is `ជា` + `នាម`, although `ជានា` is
  a longer first word: it would leave `ម` over.
- **Of two splits as good, the one made of the more frequent words wins**,
  when words are ranked: `ជានាយក` is `ជា` + `នាយក`, not `ជានា` + `យក`. The
  words of a split are weighed together, each by how many times its rank has
  doubled, and a word past the 16,000th counts like one that is not ranked.
  Between splits as frequent, and when no word is ranked, the one whose
  earlier words are longer wins.
- **Text no word matches is one piece.** It takes in the words of one or two
  characters next to it: beside unknown text, a word that short is more often
  a fragment of the unknown word. `ហាលេលូ` stays whole, although `ហា` is a
  word.
- **A lone consonant is seldom a word.** `ស` or `ក` alone is taken as a word
  only between words of three or more characters, an end of the run counting
  as one (`អាវ` + `ស` + `ថ្មី`), and not right after a syllable it would
  close (`ខេង`). A split that needs no such word is preferred, even with more
  pieces. Anywhere else the consonant is part of the unknown text around it:
  `ឈឺក` is flagged. A word break (U+200B) beside it settles it.
- **A frequent short word stands like a longer one**, when words are ranked:
  a word of one or two characters among the 63 most frequent (`ជា`, `នៅ`,
  `ទៅ`, `ថា`, `មក` …). A lone consonant beside it is a word: `តមក` is `ត` +
  `មក`. After text no word matches, it stays a word: `ពញ្ជាក់ថា` is
  `ពញ្ជាក់` + `ថា`. Before such text it is taken in like any short word:
  `ថាពញ្ជាក់` is one piece. A run that splits into words without ranks still
  does with them.
- **A character written twice in a row is a slip.** Neither one is a
  one-character word: `ពព្រះទ័យ` is unknown text, not `ព` + `ព្រះទ័យ`. The
  slip stays in one piece with its word. Unknown text does not start at the
  second of two equal letters written without marks: `ខ្ញុំមាននផ្ទះ` is
  `ខ្ញុំ` + `មានន` + `ផ្ទះ`. And unknown text that starts at a letter the
  next syllable repeats goes on through that syllable: `ផ្ទះដដោយ` is `ផ្ទះ` +
  `ដដោយ`.
- **A piece that is not a word is not one when it is split alone either.**
  A letter the dictionary lists, where it is not a word, stays in one piece
  with what rules it out. A repeated letter stays with the letter it
  repeats: `លោកសស្រី` is `លោក` + `សស្រី`, and `ក្នុងងឆ្នាំ` is `ក្នុងង` +
  `ឆ្នាំ`. A consonant that would close the syllable before it stays with
  that syllable when a word of three or more characters, a frequent shorter
  one, or the end of the run, follows it: `លោកស្រីសលាក់` is `លោក` +
  `ស្រីស` + `លាក់`. Cut the other way, `លោកស` and `សលាក់` would each split
  into two words. So a segment that `isValidWord` turns down never splits
  into words itself, and the `spelling` rule can name it.
- Words are looked for up to 64 UTF-16 code units long.

## Text tools

| Function | Does |
| --- | --- |
| `collapseZeroWidthRuns(text)` | Each run of two or more zero-width characters → its first. |
| `removeZeroWidthCharacters(text)` | Deletes every U+200B, U+200C and U+200D. This also removes the word breaks. |
| `findZeroWidthRuns(text, max = MAX_ZERO_WIDTH_RUNS)` | `{ line, start, end }` of each run of zero-width characters, 0-based. Stops at `max`, default 5000. |
| `findKhmerWords(text)` | `{ word, line, start, end, compound? }` of each Khmer run that contains a base letter, 0-based. `compound` is present on a run that hyphens link to its neighbours (see *Hyphenated words*): the linked runs read as one word, the same string on every run of the chain. |
| `findMisspelledKhmerWords(occurrences, checkWords)` | Resolves to the occurrences that are misspelled, the hyphen rule applied. `checkWords(words)` resolves to a `Record` or a `Map` of word → correct (type `KhmerWordCheck`); a word it leaves out counts as correct. It is asked once about the distinct runs and, only when a run with a `compound` was rejected, once more about those compounds. A run is returned when it is rejected and has no `compound`, or its `compound` is rejected too. Custom words are the caller's: answer `true` for them, or leave them out. |
| `toKhmerDigits(text, { skipNonKhmerText? })` / `toArabicDigits(text)` | `0–9` ⇄ `០–៩`. Only digits change. With `skipNonKhmerText: true`, a run of `0–9` whose nearest letter on its line, before or after, is not Khmer (`Bm7`, `Verse 1`, `Time: 4/4`, `70bpm`) is left as it is; a number with only Khmer, or no letters, around it still converts. Default `false`: every digit converts. |

## The NiDA keyboard

| Export | Does |
| --- | --- |
| `KHMER_KEY_LAYOUTS` | What each key types in each layer: `base`, `shift`, `alt` (Option on a Mac) and `altShift`. Keys are `KeyboardEvent.code` (`KeyK`, `Digit1`, `Space`); a key missing from a layer types nothing there. |
| `US_QWERTY_LAYOUT` | `code` → `[unshifted, shifted]` on US QWERTY. |
| `convertQwertyToKhmer(text)` | Text typed on US QWERTY while NiDA was meant → the Khmer it would have typed: `'xjmEr'` → `'ខ្មែរ'`. A space becomes U+200B; anything else no US key types is kept. |
| `convertKhmerToQwerty(text)` | The reverse: `'ខ្មែរ'` → `'xjmEr'`. Alt-layer characters, and characters no key types, are kept. |
| `getNidaKeystrokes(text)` | The keystrokes that type `text`, in order. See the shape below. |

Each keystroke is `{ text, code, layer, label, qwerty? }`:

- `label` is how to press it, for example `Shift+B`.
- `qwerty` is the US character on the same key; the Alt layers have none.
- When one key types several characters, it wins over typing them one by one.
  Among keys that type the same text, the one with fewer modifiers wins.
- Text that no key types comes back as `{ text, code: null }`.

## Script constants

| Export | Value |
| --- | --- |
| `ZERO_WIDTH_SPACE` | `'​'`, the word break. |
| `KHMER_BASE_LETTER_RE` | A Khmer consonant or independent vowel (U+1780–U+17B3). |
| `KHMER_WORD_RE` / `KHMER_WORD_EXACT_RE` | A run of Khmer letters and signs (U+1780–U+17D3, U+17D7, U+17DC, U+17DD) with ZWNJ/ZWJ, global / anchored. No symbol matches, `.` included. |
| `KHMER_WORD_SEPARATOR_RE` | Whitespace between two Khmer letters; capture group 1 is the letter before it. |
| `KHMER_COMPOUND_JOINER` | `'-'`, the hyphen that links the pieces of one written word. |
| `KHMER_COMPOUND_LINK_RE` | One link between two runs of a hyphenated word: the hyphen alone, or the hyphen, spaces or tabs, a line break (`\n`, `\r\n`, `\r`, and the vertical tab and form feed a word processor uses for a manual break) and any whitespace after it. Neither global nor anchored: `word.split(KHMER_COMPOUND_LINK_RE)` gives the runs. |
| `KHMER_DIGITS` | `['០', …, '៩']` |
| `KHMER_SUGGEST_TRIGGER_CHARACTERS` | The base letters, one per entry. |
| `normalizeKhmerWord(word)` | Strips leading and trailing ZWNJ/ZWJ. |
