/**
 * Where the Khmer words of a plain document are — every run of Khmer text (by
 * `KHMER_WORD_RE`) that holds at least one Khmer letter, with its 0-based
 * line and UTF-16 columns. Nothing else in the document is looked at, except
 * the hyphens that link runs into a chain (`KHMER_COMPOUND_LINK_RE`:
 * `ហា-លេ-លូ-យ៉ា`, also over a line break after a hyphen): each run of a
 * chain also carries the chain read as one word.
 */
interface KhmerWordOccurrence {
    word: string;
    /** 0-based line. */
    line: number;
    /** 0-based UTF-16 column of the first character. */
    start: number;
    /** 0-based UTF-16 column just past the last character. */
    end: number;
    /**
     * Only on a run linked to its neighbours by hyphens (`ហា-លេ-លូ-យ៉ា`, or a
     * word broken at the end of a line): the whole chain read as one word, the
     * hyphens and line breaks left out (`ហាលេលូយ៉ា`) — the same text on every
     * run of the chain.
     */
    compound?: string;
}
/**
 * Answers for a batch of words: `false` for a misspelled one. A word the
 * answer leaves out counts as correct.
 */
type KhmerWordCheck = (words: readonly string[]) => Promise<ReadonlyMap<string, boolean> | Readonly<Record<string, boolean | undefined>>>;
declare function findKhmerWords(text: string): KhmerWordOccurrence[];
/**
 * The occurrences that are misspelled — the hyphen rule applied. Every word
 * is checked on its own; a word `checkWords` rejects inside a hyphenated chain
 * is then checked a second way, as the chain read as one word
 * (`ហា-លេ-លូ-យ៉ា` → `ហាលេលូយ៉ា`), and is no misspelling when that word is
 * accepted. A chain that fails both ways keeps the flags on the words that
 * failed on their own.
 *
 * `checkWords` is asked once about the words and, only when a chain holds a
 * rejected word, once more about those chains.
 */
declare function findMisspelledKhmerWords(occurrences: readonly KhmerWordOccurrence[], checkWords: KhmerWordCheck): Promise<KhmerWordOccurrence[]>;
export { findKhmerWords, findMisspelledKhmerWords };
export type { KhmerWordCheck, KhmerWordOccurrence };
