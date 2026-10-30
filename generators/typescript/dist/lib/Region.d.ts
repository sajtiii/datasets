import { Continent } from './Continent.js';
import { Country } from './Country.js';
export interface RegionName {
    readonly en: string;
}
/**
 * UN M49 regions keyed by <continent>-<initials>.
 */
export declare class Region {
    readonly code: string;
    readonly name: RegionName;
    readonly m49: string;
    readonly continentCode: string;
    private constructor();
    /** @throws {RangeError} if there is no region with this code */
    static from(code: string): Region;
    static tryFrom(code: string): Region | null;
    /** Every region, in code order. */
    static all(): readonly Region[];
    get continent(): Continent;
    get countries(): readonly Country[];
}
