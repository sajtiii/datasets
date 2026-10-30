import type { Timezone } from '../Timezone.js';
/** The UTC offset in seconds at the moment (now by default). */
export declare function offsetAt(self: Timezone, at?: Date): number;
export declare function currentOffset(self: Timezone): number;
export declare function isDstAt(self: Timezone, at?: Date): boolean;
export declare function isCurrentlyInDst(self: Timezone): boolean;
export declare function observesDst(self: Timezone): boolean;
/** An offset (the standard one by default) as ±HH:MM. */
export declare function formatOffset(self: Timezone, seconds?: number | null): string;
/** The canonical zone, or this zone if it is canonical. */
export declare function resolve(self: Timezone): Timezone;
