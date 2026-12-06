/**
 * Khmer word segmentation: split an unspaced run of Khmer text into words.
 * The caller supplies the dictionary test, so this module holds no dictionary
 * of its own.
 *
 * The run is read as written syllables, and the split is chosen for the run
 * as a whole, not word by word from the left:
 *
 * 1. Syllables. A letter keeps what is written on it: the marks that follow
 *    (subscript letters, vowel signs, other signs), ZWNJ/ZWJ and the
 *    repetition sign `ៗ`. A consonant marked as a final one (`◌់`, `◌៌`,
 *    `◌៍`) stays with the syllable it closes. A word never starts or ends
 *    inside a syllable.
 * 2. The split that leaves the fewest characters outside dictionary words
 *    wins; then the one with the fewest lone-consonant words (rule 4); then
 *    the one with the fewest pieces; then, when the caller ranks words by
 *    frequency, the one made of the more frequent words; then the one whose
 *    earlier words are longer.
 * 3. Characters that match no word form one piece, together with the words
 *    of one or two characters around them: next to unknown text, a word that
 *    short is more often a fragment of the unknown word than a word. When the
 *    caller ranks words by frequency, one of the most frequent words still
 *    stands after unknown text (`ជា`, `ថា`, `នៅ`): there it is the next word
 *    far more often than the end of the unknown one.
 * 4. A lone consonant is a word only between words of three or more
 *    characters, an end of the run counting as one (`អាវ` `ស` `ថ្មី`), and
 *    not right after a syllable that it would close (`ខេង`). A shorter word
 *    counts beside it too when it is one of the most frequent (`ត` `មក`).
 *    Anywhere else the consonant is read as part of a longer word (`កទូ`).
 * 5. A character written twice in a row is a slip, not a word: neither of
 *    two equal one-character syllables (`កក`), nor a lone consonant before
 *    a syllable that starts with it (`កកុមារ`). The two belong to one word:
 *    unknown text does not start at the second of two such syllables
 *    (`មានន`), nor start at a character the next syllable repeats and stop
 *    there (`ដដោយ`).
 * 6. A piece that is not a word is not one when it is tested alone either:
 *    the caller tests each piece, with the dictionary or by splitting it
 *    again. So a character that rules 4 and 5 turn down, when the dictionary
 *    lists it, is never a piece of its own, and is not cut from the syllable
 *    that rules it out where it would then pass for a word. One that the
 *    next syllable repeats stays with that syllable (`សស្រី`). One that would
 *    close the syllable before it stays with that syllable when a word that
 *    rule 4 accepts after it, or the end of the run, follows it. One that
 *    does both follows rule 5 alone, which already keeps it from being a
 *    piece of its own.
 *
 * Why these rules, and how they were measured: `research/khmer-segmentation.md`.
 */
/**
 * The words of an unspaced Khmer run, or `[]` when it does not split into at
 * least two segments. The segments join back to exactly the input; one that
 * `isValidWord` turns down is text no word matched.
 *
 * `frequencyRank` is optional: a word's place by frequency, 0 for the most
 * frequent, `undefined` for a word beyond the list. It is asked about the
 * stretches `isValidWord` accepts. It decides between splits that are
 * otherwise as good (rule 2), and its first 63 places name the frequent short
 * words of rules 3 and 4. A run that splits into words without it still does
 * with it.
 */
declare function getKhmerSegmentationSegments(word: string, isValidWord: (segment: string) => boolean, frequencyRank?: (word: string) => number | undefined): string[];
export { getKhmerSegmentationSegments };
