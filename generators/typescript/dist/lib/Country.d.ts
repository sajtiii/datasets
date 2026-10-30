import { Continent } from './Continent.js';
import { Currency } from './Currency.js';
import { Locale } from './Locale.js';
import { Region } from './Region.js';
import { Subdivision } from './Subdivision.js';
import { Timezone } from './Timezone.js';
export interface CountryName {
    readonly en: string;
    readonly official: string;
    readonly native: Readonly<Record<string, string>>;
}
export interface CountryIso {
    readonly alpha3: string;
    readonly numeric: string;
}
export interface CountryFlag {
    readonly emoji: string;
    readonly svg: string | null;
}
export interface CountryPhonePrefixes {
    readonly country: string | null;
    readonly international: string | null;
    readonly national: string | null;
}
/**
 * Telephone numbering (libphonenumber).
 */
export interface CountryPhone {
    readonly prefixes: CountryPhonePrefixes;
    readonly lengths: readonly number[];
    readonly pattern: string | null;
}
export type CountryUnitsSystem = 'metric' | 'us' | 'uk';
export type CountryUnitsPaper = 'a4' | 'letter';
export type CountryUnitsTemperature = 'celsius' | 'fahrenheit';
/**
 * Measurement conventions (CLDR measurementData).
 */
export interface CountryUnits {
    readonly system: CountryUnitsSystem;
    readonly paper: CountryUnitsPaper;
    readonly temperature: CountryUnitsTemperature;
}
/**
 * ISO 3166-1 countries keyed by alpha-2 code.
 */
export declare class Country {
    readonly code: string;
    readonly name: CountryName;
    readonly iso: CountryIso;
    readonly flag: CountryFlag;
    readonly regionCode: string;
    readonly tld: string | null;
    readonly localeCode: string | null;
    readonly phone: CountryPhone;
    readonly units: CountryUnits;
    readonly currencyCodes: readonly string[];
    readonly timezoneCodes: readonly string[];
    private constructor();
    /** @throws {RangeError} if there is no country with this code */
    static from(code: string): Country;
    static tryFrom(code: string): Country | null;
    /** Every country, in code order. */
    static all(): readonly Country[];
    get region(): Region;
    get locale(): Locale | null;
    get currencies(): readonly Currency[];
    get timezones(): readonly Timezone[];
    get subdivisions(): readonly Subdivision[];
    get locales(): readonly Locale[];
    get continent(): Continent;
    /**
     * Whether the number (national or international, spaces and punctuation ignored) is a valid
     * number of this country.
     */
    isValidPhoneNumber(number: string): boolean;
}
