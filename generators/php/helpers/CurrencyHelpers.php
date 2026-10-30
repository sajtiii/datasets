<?php

// Hand-written helpers, copied into dist/ by generate.php. Edit generators/php/helpers/, not dist/.

declare(strict_types=1);

namespace Sajtii\Datasets\Helpers;

use Sajtii\Datasets\Currency;
use Sajtii\Datasets\Locale;

/** @mixin Currency */
trait CurrencyHelpers
{
    /** The amount in minor units, rounded half away from zero: 12.5 HUF → 1250. */
    public function toMinorUnits(int|float $amount): int
    {
        return NumberFormat::scale($amount, $this->decimals);
    }

    /** Minor units back to an amount: 1250 HUF → 12.5. */
    public function fromMinorUnits(int $minor): int|float
    {
        return $this->decimals === 0 ? $minor : $minor / 10 ** $this->decimals;
    }

    /** The amount with its symbol and the locale's separators (. and , without one): 1 234,50 Ft. */
    public function formatAmount(int|float $amount, ?Locale $locale = null): string
    {
        $minor = $this->toMinorUnits($amount);
        $number = NumberFormat::scaled(
            abs($minor),
            $this->decimals,
            $locale?->number->format->decimal ?? '.',
            $locale?->number->format->group ?? ',',
        );
        $formatted = strtr($this->format, ['{amount}' => $number, '{symbol}' => $this->symbols->local]);
        return ($minor < 0 ? '-' : '') . $formatted;
    }
}
