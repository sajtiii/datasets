// Hand-written helper, copied into dist/ by generate.ts. Edit generators/typescript/helpers/, not dist/.

/**
 * Number formatting shared by the Currency and Locale helpers: digits grouped in threes, with the
 * given separators.
 *
 * @internal
 */

/** A non-negative amount, already scaled to an integer, with exactly `fractionDigits` digits. */
export function scaled(value: number, fractionDigits: number, decimal: string, group: string): string {
    const digits = String(value).padStart(fractionDigits + 1, '0');
    if (fractionDigits === 0) {
        return groupDigits(digits, group);
    }
    return groupDigits(digits.slice(0, -fractionDigits), group) + decimal + digits.slice(-fractionDigits);
}

/** A non-negative number in its shortest exact form (1234.5, 1234). */
export function shortest(value: number, decimal: string, group: string): string {
    const [int, fraction = ''] = String(value).split('.');
    return groupDigits(int, group) + (fraction === '' ? '' : decimal + fraction);
}

/** Rounds half away from zero to `fractionDigits` and scales to an integer. */
export function scale(value: number, fractionDigits: number): number {
    const result = Math.round(Math.abs(value) * 10 ** fractionDigits);
    return value < 0 ? -result : result;
}

function groupDigits(digits: string, group: string): string {
    const groups: string[] = [];
    while (digits.length > 3) {
        groups.unshift(digits.slice(-3));
        digits = digits.slice(0, -3);
    }
    groups.unshift(digits);
    return groups.join(group);
}
