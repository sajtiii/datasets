import { Country } from './Country.js';
/**
 * Yearly rule for when DST starts.
 */
export interface TimezoneDstStarts {
    readonly month: number;
    readonly week: number;
    readonly weekday: number;
    readonly time: number;
}
/**
 * Yearly rule for when DST ends.
 */
export interface TimezoneDstEnds {
    readonly month: number;
    readonly week: number;
    readonly weekday: number;
    readonly time: number;
}
/**
 * Present only for zones that currently observe DST.
 */
export interface TimezoneDst {
    readonly offset: number;
    readonly starts: TimezoneDstStarts;
    readonly ends: TimezoneDstEnds;
}
/**
 * tz database zones keyed by TZ identifier. Aliases are included with a link to their canonical
 * zone.
 */
export declare class Timezone {
    readonly code: string;
    readonly offset: number;
    readonly dst: TimezoneDst | null;
    readonly link: string | null;
    private constructor();
    /** @throws {RangeError} if there is no timezone with this code */
    static from(code: string): Timezone;
    static tryFrom(code: string): Timezone | null;
    /** Every timezone, in code order. */
    static all(): readonly Timezone[];
    get canonical(): Timezone | null;
    get countries(): readonly Country[];
    get aliases(): readonly Timezone[];
    /** The UTC offset in seconds at the moment (now by default). */
    offsetAt(at?: Date): number;
    currentOffset(): number;
    isDstAt(at?: Date): boolean;
    isCurrentlyInDst(): boolean;
    observesDst(): boolean;
    /** An offset (the standard one by default) as ±HH:MM. */
    formatOffset(seconds?: number | null): string;
    /** The canonical zone, or this zone if it is canonical. */
    resolve(): Timezone;
}
