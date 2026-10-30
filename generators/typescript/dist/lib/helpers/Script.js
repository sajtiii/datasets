// Hand-written helpers, copied into dist/ by generate.ts. Edit generators/typescript/helpers/, not dist/.
/** False where the direction is unknown. */
export function isRightToLeft(self) {
    return self.direction === 'rtl';
}
