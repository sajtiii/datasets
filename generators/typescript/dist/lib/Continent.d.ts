import { Region } from './Region.js';
export interface ContinentName {
    readonly en: string;
}
/**
 * Seven continents keyed by two-letter code.
 */
export declare class Continent {
    readonly code: string;
    readonly name: ContinentName;
    readonly m49: string;
    private constructor();
    /** @throws {RangeError} if there is no continent with this code */
    static from(code: string): Continent;
    static tryFrom(code: string): Continent | null;
    /** Every continent, in code order. */
    static all(): readonly Continent[];
    get regions(): readonly Region[];
}
