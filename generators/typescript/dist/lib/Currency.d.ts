import { Country } from './Country.js';
import { Locale } from './Locale.js';
export interface CurrencyIso {
    readonly numeric: string;
}
export interface CurrencySymbols {
    readonly local: string;
    readonly international: string;
}
/**
 * ISO 4217 currencies keyed by alphabetic code; symbols and format from Unicode CLDR.
 */
export declare class Currency {
    readonly code: string;
    readonly name: string;
    readonly iso: CurrencyIso;
    readonly symbols: CurrencySymbols;
    readonly decimals: number;
    readonly format: string;
    private constructor();
    /** @throws {RangeError} if there is no currency with this code */
    static from(code: string): Currency;
    static tryFrom(code: string): Currency | null;
    /** Every currency, in code order. */
    static all(): readonly Currency[];
    get countries(): readonly Country[];
    /** The amount with its symbol and the locale's separators (. and , without one): 1 234,50 Ft. */
    formatAmount(amount: number, locale?: Locale | null): string;
    /** The amount in minor units, rounded half away from zero: 12.5 HUF → 1250. */
    toMinorUnits(amount: number): number;
    /** Minor units back to an amount: 1250 HUF → 12.5. */
    fromMinorUnits(minor: number): number;
}
