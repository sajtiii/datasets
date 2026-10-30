import { Language } from './Language.js';
import { Locale } from './Locale.js';
export interface ScriptName {
    readonly en: string;
}
export interface ScriptIso {
    readonly numeric: string;
}
/**
 * Text direction (CLDR script metadata); null where CLDR has none.
 */
export type ScriptDirection = 'ltr' | 'rtl';
/**
 * ISO 15924 writing systems keyed by four-letter code.
 */
export declare class Script {
    readonly code: string;
    readonly name: ScriptName;
    readonly iso: ScriptIso;
    readonly direction: ScriptDirection | null;
    private constructor();
    /** @throws {RangeError} if there is no script with this code */
    static from(code: string): Script;
    static tryFrom(code: string): Script | null;
    /** Every script, in code order. */
    static all(): readonly Script[];
    get languages(): readonly Language[];
    get locales(): readonly Locale[];
    /** False where the direction is unknown. */
    isRightToLeft(): boolean;
}
