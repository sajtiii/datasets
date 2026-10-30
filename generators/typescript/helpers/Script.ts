// Hand-written helpers, copied into dist/ by generate.ts. Edit generators/typescript/helpers/, not dist/.

import type { Script } from '../Script.js';

/** False where the direction is unknown. */
export function isRightToLeft(self: Script): boolean {
    return self.direction === 'rtl';
}
