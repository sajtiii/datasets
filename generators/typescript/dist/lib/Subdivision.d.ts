import { Country } from './Country.js';
/**
 * ISO 3166-2 subdivisions keyed by full code.
 */
export declare class Subdivision {
    readonly code: string;
    readonly countryCode: string;
    readonly name: string;
    readonly type: string;
    readonly parentCode: string | null;
    private constructor();
    /** @throws {RangeError} if there is no subdivision with this code */
    static from(code: string): Subdivision;
    static tryFrom(code: string): Subdivision | null;
    /** Every subdivision, in code order. */
    static all(): readonly Subdivision[];
    get country(): Country;
    get parent(): Subdivision | null;
    get children(): readonly Subdivision[];
}
