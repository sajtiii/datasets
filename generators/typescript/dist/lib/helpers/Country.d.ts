import type { Country } from '../Country.js';
/**
 * Whether the number (national or international, spaces and punctuation ignored) is a valid
 * number of this country.
 */
export declare function isValidPhoneNumber(self: Country, number: string): boolean;
