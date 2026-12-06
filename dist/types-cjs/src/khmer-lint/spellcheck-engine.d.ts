import { type TypoDictionary, type TypoDictionaryConfig } from '../editor/scripts/typo-dictionary.js';
import { type KhmerRunCompletion } from './completion.js';
type KhmerDictionaryLoader = (dictionaryConfig: TypoDictionaryConfig) => Promise<TypoDictionary | null>;
interface KhmerSpellcheckEngineOptions {
    /** Build a dictionary from its config. Default: fetch both URLs. */
    loadDictionary?: KhmerDictionaryLoader;
    /**
     * A word's place by frequency, 0 the most frequent, `undefined` when
     * unknown: suggestions and completion put a frequent word first. Default:
     * the bundled list, counted over the Khmer Wikipedia.
     */
    frequencyRank?: (word: string) => number | undefined;
}
/** The `initialize` request's payload. */
interface KhmerSpellcheckInitializePayload {
    /** The dictionary to check against. */
    dictionaryConfig?: TypoDictionaryConfig | null;
    /** A dictionary already loaded elsewhere, as `createDictionarySnapshot` made it. */
    dictionaryData?: unknown;
    /**
     * Dictionaries suggestions are drawn from instead of the main one — the
     * same word list with a richer affix file, say.
     */
    suggestDictionaryConfigs?: TypoDictionaryConfig[];
    suggestDictionaryConfig?: TypoDictionaryConfig;
}
type KhmerSpellcheckRequest = {
    id?: unknown;
    type: 'initialize';
    payload?: KhmerSpellcheckInitializePayload;
} | {
    id?: unknown;
    type: 'checkWords';
    payload?: {
        words?: string[];
    };
} | {
    id?: unknown;
    type: 'segment';
    payload?: {
        word?: string;
    };
} | {
    id?: unknown;
    type: 'suggest';
    payload?: {
        word?: string;
        limit?: number;
    };
} | {
    id?: unknown;
    type: 'complete';
    payload?: {
        prefix?: string;
        limit?: number;
    };
} | {
    id?: unknown;
    type: 'completeRun';
    payload?: {
        run?: string;
        limit?: number;
    };
} | {
    id?: unknown;
    type?: string;
    payload?: Record<string, unknown>;
};
interface KhmerSpellcheckResponse {
    id?: unknown;
    /**
     * `initialize`: `{ ready }`; `checkWords`: word → correct; `segment`: the
     * words joined by zero-width spaces, or `''`; `suggest`: replacements;
     * `complete`: dictionary words that start with the prefix; `completeRun`:
     * `{ start, word }` completions of the word the run ends with.
     */
    result?: unknown;
    error?: string;
}
interface KhmerSpellcheckEngine {
    /** Answer one protocol request; never rejects (errors come back as `error`). */
    handleMessage(message: KhmerSpellcheckRequest): Promise<KhmerSpellcheckResponse>;
    /**
     * Load the dictionaries (once; later calls only add a config they were
     * missing). Resolves `false` when the dictionary cannot be loaded.
     */
    initialize(payload?: KhmerSpellcheckInitializePayload): Promise<boolean>;
    /**
     * Each word → whether it is spelled correctly. An unspaced run of several
     * dictionary words is correct, and so is a dictionary word repeated with
     * `ៗ`. A chain of runs linked by hyphens (`ហា-លេ-លូ-យ៉ា`) is correct when
     * every run is, or when the chain read as one word (`ហាលេលូយ៉ា`) is. A
     * word with no Khmer letter is never wrong; before the dictionary is
     * loaded, everything is correct.
     */
    checkWords(words: readonly string[]): Promise<Record<string, boolean>>;
    /**
     * An unspaced run split at the dictionary words it contains, joined by
     * zero-width spaces — a stretch the dictionary does not know stays one
     * piece. `''` when the run is itself a dictionary word or does not split.
     */
    segmentWord(word: string): Promise<string>;
    /**
     * Up to `limit` (default 3) suggestions for a misspelled run, best first:
     * the run with its misspelled words replaced by the closest dictionary
     * words, the rest as typed (see `suggestKhmerRun`). Spellings the
     * dictionaries' `REP` rules name as easily confused count as closest; of
     * words as close, the more frequent comes first. None for a word or a run
     * that {@link checkWords} takes as correct.
     */
    suggestWord(word: string, limit?: number): Promise<string[]>;
    /**
     * Up to `limit` (default 8) dictionary words that start with `prefix` —
     * word completion, not correction: `prefix` itself when it is a word, then
     * the most frequent first. None for a prefix with no Khmer letter.
     */
    completeWord(prefix: string, limit?: number): Promise<string[]>;
    /**
     * Word completion inside an unspaced run: up to `limit` (default 8) ways to
     * finish the word `run` ends with, each the dictionary word and the offset
     * in `run` where it starts (`ខ្ញុំចង់ទ` → `ទៅ` at 8). The word replaces
     * the run from that offset on. See `completeKhmerRun` for the order.
     */
    completeRun(run: string, limit?: number): Promise<KhmerRunCompletion[]>;
}
declare function createKhmerSpellcheckEngine({ loadDictionary, frequencyRank, }?: KhmerSpellcheckEngineOptions): KhmerSpellcheckEngine;
export { createKhmerSpellcheckEngine };
export type { KhmerDictionaryLoader, KhmerSpellcheckEngine, KhmerSpellcheckEngineOptions, KhmerSpellcheckInitializePayload, KhmerSpellcheckRequest, KhmerSpellcheckResponse, };
