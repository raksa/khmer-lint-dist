/**
 * Khmer word completion: the dictionary words that finish the word being
 * typed, the most frequent first. Khmer is typed without spaces, so the word
 * being typed is often the end of a longer run (`ខ្ញុំចង់ទ`: `ទ` after
 * `ខ្ញុំ` and `ចង់`); {@link completeKhmerRun} finds where it starts. The
 * caller supplies the word list and the dictionary tests, so this module
 * holds no dictionary of its own.
 */
interface KhmerCompleterOptions {
    /** The dictionary's words. */
    words: Iterable<string>;
    /** A word's place by frequency, 0 the most frequent; `undefined` when unknown. */
    frequencyRank?: (word: string) => number | undefined;
}
interface KhmerCompleter {
    /**
     * Up to `limit` dictionary words that start with `prefix`: `prefix` itself
     * when it is a word, then the most frequent first, then the words of
     * unknown frequency, shortest first.
     */
    complete(prefix: string, limit?: number): string[];
    /** Whether any dictionary word starts with `prefix`. */
    hasPrefix(prefix: string): boolean;
    /** The longest dictionary word, in UTF-16 units. */
    readonly longestWord: number;
}
/** One way to finish the word a run ends with. */
interface KhmerRunCompletion {
    /** Where the word starts in the run (a UTF-16 offset): it replaces the run from there on. */
    start: number;
    /** The dictionary word. */
    word: string;
}
/** What {@link completeKhmerRun} needs to know about the dictionary. */
interface KhmerCompletionContext {
    completer: KhmerCompleter;
    /** Whether `text` is a dictionary word. */
    isWord(text: string): boolean;
    /**
     * `text` split into dictionary words and the stretches no word matches
     * (`getKhmerSegmentationSegments`); empty when it does not split.
     */
    segment(text: string): string[];
}
declare function createKhmerCompleter({ words, frequencyRank, }: KhmerCompleterOptions): KhmerCompleter;
/**
 * Up to `limit` completions of the word `run` ends with.
 *
 * The word may start at any syllable of the run from which some dictionary
 * word goes on, provided the text before it ends in a dictionary word (or is
 * empty): after `ខ្ញុំចង់`, `ទ` starts a word; after `កម្ពុ`, `ជ` does not.
 * When the text before every start ends in something the dictionary does not
 * know (a name, a misspelling), the last start is used all the same.
 *
 * Earlier starts come first, as they use more of what was typed (`ជាក`:
 * `ជាក់` before `ជា` + `ការ`), with up to {@link EARLY_START_WORDS} words
 * each; the last start, the usual reading, fills the list. Each start's words
 * are in the order of {@link KhmerCompleter.complete}.
 */
declare function completeKhmerRun(run: string, context: KhmerCompletionContext, limit?: number): KhmerRunCompletion[];
export { completeKhmerRun, createKhmerCompleter };
export type { KhmerCompleter, KhmerCompleterOptions, KhmerCompletionContext, KhmerRunCompletion, };
