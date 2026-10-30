/** A dataset entry as stored in data/*.json. */
export type Row = Record<string, any>;
/**
 * Loads each dataset on first use and caches its entities and reverse indexes. Datasets are read
 * synchronously with Node's require, so a lookup never loads more than its own dataset.
 *
 * @internal
 */
export declare const Data: {
    rows(dataset: string): Record<string, Row>;
    /** The cached entity for a code, created from its row on first use; null for unknown codes. */
    entity<T extends object>(dataset: string, code: string, make: (row: Row) => T): T | null;
    /** For each code, the codes of the dataset's entries whose field holds it (or, for a list field, contains it). */
    index(dataset: string, field: string): Readonly<Record<string, readonly string[]>>;
};
