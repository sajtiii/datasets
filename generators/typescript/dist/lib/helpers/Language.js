// Hand-written helpers, copied into dist/ by generate.ts. Edit generators/typescript/helpers/, not dist/.
/** Whether the default script is written right to left; false where it is unknown. */
export function isRightToLeft(self) {
    return self.script?.direction === 'rtl';
}
