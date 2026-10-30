// Hand-written helpers, copied into dist/ by generate.ts. Edit generators/typescript/helpers/, not dist/.
import * as number from './number.js';
/**
 * The number with the locale's separators, grouped in threes; rounded half away from zero to
 * `fractionDigits`, or in its shortest form without.
 */
export function formatNumber(self, value, fractionDigits = null) {
    const { decimal, group } = self.number.format;
    if (fractionDigits === null) {
        return (value < 0 ? '-' : '') + number.shortest(Math.abs(value), decimal, group);
    }
    const scaled = number.scale(value, fractionDigits);
    return (scaled < 0 ? '-' : '') + number.scaled(Math.abs(scaled), fractionDigits, decimal, group);
}
export function isRightToLeft(self) {
    return self.script.direction === 'rtl';
}
