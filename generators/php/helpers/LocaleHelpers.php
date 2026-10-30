<?php

// Hand-written helpers, copied into dist/ by generate.php. Edit generators/php/helpers/, not dist/.

declare(strict_types=1);

namespace Sajtii\Datasets\Helpers;

use Sajtii\Datasets\Locale;
use Sajtii\Datasets\Script\Direction;

/** @mixin Locale */
trait LocaleHelpers
{
    /**
     * The number with the locale's separators, grouped in threes; rounded half away from zero to
     * $fractionDigits, or in its shortest form without.
     */
    public function formatNumber(int|float $value, ?int $fractionDigits = null): string
    {
        $decimal = $this->number->format->decimal;
        $group = $this->number->format->group;
        if ($fractionDigits === null) {
            return ($value < 0 ? '-' : '') . NumberFormat::shortest(abs($value), $decimal, $group);
        }
        $scaled = NumberFormat::scale($value, $fractionDigits);
        return ($scaled < 0 ? '-' : '') . NumberFormat::scaled(abs($scaled), $fractionDigits, $decimal, $group);
    }

    public function isRightToLeft(): bool
    {
        return $this->script->direction === Direction::Rtl;
    }
}
