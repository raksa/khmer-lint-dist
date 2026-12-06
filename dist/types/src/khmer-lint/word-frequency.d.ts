/**
 * The 5000 most frequent words of the Khmer dictionary, most frequent
 * first: spelling suggestions and word completion put a frequent word before a
 * rare one.
 *
 * Corpus: Khmer Wikipedia (km.wikipedia.org), dump of 2026-12-01, CC BY-SA 4.0
 * Counted over the words of `dics/km_KH.dic`, so a spelling the dictionary
 * does not list is not here.
 *
 * Generated: `tsx scripts/khmer-word-frequency.ts <km_KH-frequency.tsv>`. Do
 * not edit by hand.
 */
declare const KHMER_WORDS_BY_FREQUENCY: readonly string[];
/**
 * A word's place by frequency, 0 the most frequent; `undefined` for a word
 * beyond the list.
 */
declare function getKhmerWordFrequencyRank(word: string): number | undefined;
export { getKhmerWordFrequencyRank, KHMER_WORDS_BY_FREQUENCY };
