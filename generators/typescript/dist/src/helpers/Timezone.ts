// Hand-written helpers, copied into dist/ by generate.ts. Edit generators/typescript/helpers/, not dist/.
// Offsets and DST from the zone's own data: its standard offset and regular yearly DST rule.
// One-off exceptions in the tz database are not seen.

import type { Timezone } from '../Timezone.js';

type Rule = { readonly month: number; readonly week: number; readonly weekday: number; readonly time: number };

/** The UTC offset in seconds at the moment (now by default). */
export function offsetAt(self: Timezone, at: Date = new Date()): number {
    return self.dst !== null && isDstAt(self, at) ? self.dst.offset : self.offset;
}

export function currentOffset(self: Timezone): number {
    return offsetAt(self);
}

export function isDstAt(self: Timezone, at: Date = new Date()): boolean {
    const dst = self.dst;
    if (dst === null) {
        return false;
    }
    const moment = Math.floor(at.getTime() / 1000);
    const year = new Date((moment + self.offset) * 1000).getUTCFullYear();
    const starts = localTime(year, dst.starts) - self.offset;
    const ends = localTime(year, dst.ends) - dst.offset;
    return starts < ends
        ? moment >= starts && moment < ends   // northern hemisphere
        : moment >= starts || moment < ends;  // southern: DST spans the new year
}

export function isCurrentlyInDst(self: Timezone): boolean {
    return isDstAt(self);
}

export function observesDst(self: Timezone): boolean {
    return self.dst !== null;
}

/** An offset (the standard one by default) as ±HH:MM. */
export function formatOffset(self: Timezone, seconds: number | null = null): string {
    const value = seconds ?? self.offset;
    const abs = Math.abs(value);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${value < 0 ? '-' : '+'}${pad(Math.floor(abs / 3600))}:${pad(Math.floor((abs % 3600) / 60))}`;
}

/** The canonical zone, or this zone if it is canonical. */
export function resolve(self: Timezone): Timezone {
    return self.canonical ?? self;
}

/** The week-th weekday of the month (week 5 = the last) plus `time` seconds, as seconds since the epoch read as UTC. */
function localTime(year: number, rule: Rule): number {
    const firstWeekday = new Date(Date.UTC(year, rule.month - 1, 1)).getUTCDay() || 7;
    let day = 1 + ((rule.weekday - firstWeekday + 7) % 7) + (rule.week - 1) * 7;
    const daysInMonth = new Date(Date.UTC(year, rule.month, 0)).getUTCDate();
    while (day > daysInMonth) {
        day -= 7;
    }
    return Date.UTC(year, rule.month - 1, day) / 1000 + rule.time;
}
