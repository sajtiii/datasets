import type { Currency } from '../Currency.js';
import type { Locale } from '../Locale.js';
/** The amount in minor units, rounded half away from zero: 12.5 HUF → 1250. */
export declare function toMinorUnits(self: Currency, amount: number): number;
/** Minor units back to an amount: 1250 HUF → 12.5. */
export declare function fromMinorUnits(self: Currency, minor: number): number;
/** The amount with its symbol and the locale's separators (. and , without one): 1 234,50 Ft. */
export declare function formatAmount(self: Currency, amount: number, locale?: Locale | null): string;
