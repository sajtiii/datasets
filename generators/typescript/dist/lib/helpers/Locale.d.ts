import type { Locale } from '../Locale.js';
/**
 * The number with the locale's separators, grouped in threes; rounded half away from zero to
 * `fractionDigits`, or in its shortest form without.
 */
export declare function formatNumber(self: Locale, value: number, fractionDigits?: number | null): string;
export declare function isRightToLeft(self: Locale): boolean;
