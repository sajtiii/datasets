import { Locale } from './Locale.js';
import { Script } from './Script.js';
export interface LanguageName {
    readonly en: string;
    readonly native: string | null;
}
export interface LanguageIso {
    readonly alpha2: string | null;
    readonly alpha3: string;
    readonly alpha3b: string | null;
}
export type LanguageScope = 'individual' | 'macrolanguage';
export type LanguageType = 'living' | 'extinct' | 'ancient' | 'historical' | 'constructed';
/**
 * ISO 639-3 languages keyed by BCP 47 language code: ISO 639-1 where it exists, else ISO 639-3.
 */
export declare class Language {
    readonly code: string;
    readonly name: LanguageName;
    readonly iso: LanguageIso;
    readonly scope: LanguageScope;
    readonly type: LanguageType;
    readonly scriptCode: string | null;
    private constructor();
    /** @throws {RangeError} if there is no language with this code */
    static from(code: string): Language;
    static tryFrom(code: string): Language | null;
    /** Every language, in code order. */
    static all(): readonly Language[];
    get script(): Script | null;
    get locales(): readonly Locale[];
    /** Whether the default script is written right to left; false where it is unknown. */
    isRightToLeft(): boolean;
}
