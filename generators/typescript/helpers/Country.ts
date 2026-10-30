// Hand-written helpers, copied into dist/ by generate.ts. Edit generators/typescript/helpers/, not dist/.

import type { Country } from '../Country.js';

/**
 * Whether the number (national or international, spaces and punctuation ignored) is a valid
 * number of this country.
 */
export function isValidPhoneNumber(self: Country, number: string): boolean {
    const phone = self.phone;
    if (phone.pattern === null || phone.prefixes.country === null) {
        return false;
    }
    const input = number.trim();
    const digits = input.replace(/\D+/g, '');
    const code = phone.prefixes.country.slice(1);

    // the national numbers the input could stand for
    const candidates: string[] = [];
    if (input.startsWith('+')) {
        if (digits.startsWith(code)) {
            candidates.push(digits.slice(code.length));
        }
    } else {
        const international = phone.prefixes.international;
        const match = international === null ? null : new RegExp(`^(?:${international})${code}`).exec(digits);
        if (match) {
            candidates.push(digits.slice(match[0].length));
        }
        const national = phone.prefixes.national;
        if (national !== null && digits.startsWith(national)) {
            candidates.push(digits.slice(national.length));
        }
        candidates.push(digits);
    }

    const pattern = new RegExp(`^(?:${phone.pattern})$`);
    return candidates.some((candidate) => phone.lengths.includes(candidate.length) && pattern.test(candidate));
}
