// Hand-written helpers, copied into dist/ by generate.ts. Edit generators/typescript/helpers/, not dist/.

import type { Currency } from '../Currency.js';
import type { Locale } from '../Locale.js';
import * as number from './number.js';

/** The amount in minor units, rounded half away from zero: 12.5 HUF → 1250. */
export function toMinorUnits(self: Currency, amount: number): number {
    return number.scale(amount, self.decimals);
}

/** Minor units back to an amount: 1250 HUF → 12.5. */
export function fromMinorUnits(self: Currency, minor: number): number {
    return minor / 10 ** self.decimals;
}

/** The amount with its symbol and the locale's separators (. and , without one): 1 234,50 Ft. */
export function formatAmount(self: Currency, amount: number, locale: Locale | null = null): string {
    const minor = toMinorUnits(self, amount);
    const digits = number.scaled(Math.abs(minor), self.decimals, locale?.number.format.decimal ?? '.', locale?.number.format.group ?? ',');
    const formatted = self.format.replace('{amount}', digits).replace('{symbol}', self.symbols.local);
    return (minor < 0 ? '-' : '') + formatted;
}
