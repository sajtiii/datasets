import { Country } from './Country.js';
import { Language } from './Language.js';
import { Script } from './Script.js';
export interface LocaleNumberFormat {
    readonly decimal: string;
    readonly group: string;
}
export interface LocaleNumber {
    readonly format: LocaleNumberFormat;
}
/**
 * CLDR/ICU date pattern syntax (y, MM, d, H, h, mm, a). Not strftime, not PHP date().
 */
export interface LocaleDateFormat {
    readonly date: string;
    readonly time: string;
    readonly datetime: string;
}
export interface LocaleDate {
    readonly firstDayOfWeek: number;
    readonly is24Hour: boolean;
    readonly format: LocaleDateFormat;
}
/**
 * Unicode CLDR locales with a country, keyed by shortest BCP 47 tag.
 */
export declare class Locale {
    readonly code: string;
    readonly languageCode: string;
    readonly countryCode: string;
    readonly scriptCode: string;
    readonly common: boolean;
    readonly number: LocaleNumber;
    readonly date: LocaleDate;
    private constructor();
    /** @throws {RangeError} if there is no locale with this code */
    static from(code: string): Locale;
    static tryFrom(code: string): Locale | null;
    /** Every locale, in code order. */
    static all(): readonly Locale[];
    get language(): Language;
    get script(): Script;
    get country(): Country;
    /**
     * The number with the locale's separators, grouped in threes; rounded half away from zero to
     * `fractionDigits`, or in its shortest form without.
     */
    formatNumber(value: number, fractionDigits?: number | null): string;
    isRightToLeft(): boolean;
}
