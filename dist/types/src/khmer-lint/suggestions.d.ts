/**
 * Khmer spelling suggestions: the dictionary words closest to a misspelled
 * one, and a misspelled word corrected inside the unspaced run it was typed
 * in. The caller supplies the word list and the dictionary tests, so this
 * module holds no dictionary of its own.
 *
 * Closeness is a weighted edit distance, found by scanning the word list:
 *
 * - A plain edit (a character added, dropped or changed) costs 1; a sign
 *   above or after a letter {@link SIGN_COST}, two neighbours swapped
 *   {@link SWAP_COST}.
 * - A replacement rule (`REP` in the `.aff` file: spellings easily confused,
 *   `ន`/`ណ`, `ិ`/`ី`, `ំ`/`ម្`) costs {@link RULE_COST}, so those words come
 *   first.
 * - Marks typed in the wrong order inside a syllable (a vowel before a
 *   subscript, `្រ` before another subscript) are put in order first, for
 *   {@link ORDER_COST}.
 * - Of two words as close, the more frequent one comes first; a word that
 *   starts with what was typed (the word was cut short) gains
 *   {@link CUT_SHORT_GAIN} on the others. Then comes the one that keeps every
 *   character typed, in order (a letter was missed).
 */
/** A `REP` rule: text to write the other way. */
type KhmerReplacementRule = readonly [from: string, to: string];
interface KhmerSuggestion {
    word: string;
    /** How far from what was typed; 0 is the same text. */
    cost: number;
    /** `cost`, less what the word's frequency earns it: the order of the list. */
    score: number;
}
interface KhmerSuggesterOptions {
    /** The dictionary's words. */
    words: Iterable<string>;
    /** Cheap replacements, each way as given. */
    rules?: readonly KhmerReplacementRule[];
    /** A word's place by frequency, 0 the most frequent; `undefined` when unknown. */
    frequencyRank?: (word: string) => number | undefined;
}
interface KhmerSuggester {
    /**
     * Up to `limit` dictionary words within `maxCost` of `word` (default: by
     * its length, see {@link getDefaultMaxCost}), best first. Never `word`.
     */
    suggest(word: string, limit?: number, maxCost?: number): KhmerSuggestion[];
}
/**
 * `text` with the marks of each syllable in the order Khmer is encoded:
 * subscripts (`្រ` last), then `៉`/`៊` and robat, then the vowel, then the
 * other signs. A syllable holding ZWNJ/ZWJ is left as typed.
 */
declare function orderKhmerMarks(text: string): string;
/** The furthest a suggestion may be: short words allow one edit, long ones two. */
declare function getDefaultMaxCost(length: number): number;
declare function createKhmerSuggester({ words, rules, frequencyRank, }: KhmerSuggesterOptions): KhmerSuggester;
/** What {@link suggestKhmerRun} needs to know about the dictionary. */
interface KhmerRunContext {
    suggester: KhmerSuggester;
    /** Whether `text` is a dictionary word. */
    isWord(text: string): boolean;
    /**
     * `text` split into dictionary words and the stretches no word matches
     * (`getKhmerSegmentationSegments`); empty when it does not split.
     */
    segment(text: string): string[];
}
/**
 * Up to `limit` corrections of a misspelled run, best first: the run with
 * its misspelled words replaced, the rest as typed. Those that leave the whole
 * run spelled correctly come first; when none does, those that leave less of
 * it unknown.
 *
 * The misspelled word is rarely one piece of the segmentation: a typo cuts a
 * word into a word and a leftover (`មេកា` + `និច`), and the leftover takes in
 * a short word beside it. So every stretch around the unknown text is tried
 * as one word: unknown syllables, with up to {@link SPAN_KNOWN_WORDS}
 * dictionary words each side, whole or in part, provided what the stretch
 * leaves of a piece it cuts is itself words. A correction is kept when it
 * leaves less of the run unknown; a run with several misspellings takes up
 * to {@link RUN_FIXES}.
 *
 * Two unknown words side by side (two misspellings, or one next to a name)
 * read as one unknown stretch, and no word is close to the whole of it. When
 * nothing else corrects the run, a part of such a stretch is corrected on its
 * own, the rest left unknown — but only to a spelling the rules name
 * ({@link PART_MAX_COST}): any syllable of a name is one edit from some word.
 */
declare function suggestKhmerRun(run: string, context: KhmerRunContext, limit?: number): string[];
export { createKhmerSuggester, getDefaultMaxCost, orderKhmerMarks, suggestKhmerRun, };
export type { KhmerReplacementRule, KhmerRunContext, KhmerSuggester, KhmerSuggesterOptions, KhmerSuggestion, };
