/**
 * Number formatting shared by the Currency and Locale helpers: digits grouped in threes, with the
 * given separators.
 *
 * @internal
 */
/** A non-negative amount, already scaled to an integer, with exactly `fractionDigits` digits. */
export declare function scaled(value: number, fractionDigits: number, decimal: string, group: string): string;
/** A non-negative number in its shortest exact form (1234.5, 1234). */
export declare function shortest(value: number, decimal: string, group: string): string;
/** Rounds half away from zero to `fractionDigits` and scales to an integer. */
export declare function scale(value: number, fractionDigits: number): number;
