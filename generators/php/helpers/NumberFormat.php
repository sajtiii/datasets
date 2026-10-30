<?php

// Hand-written helper, copied into dist/ by generate.php. Edit generators/php/helpers/, not dist/.

declare(strict_types=1);

namespace Sajtii\Datasets\Helpers;

/**
 * Number formatting shared by the Currency and Locale helpers: digits grouped in threes, with
 * the given separators.
 *
 * @internal
 */
final class NumberFormat
{
    /** A non-negative amount, already scaled to an integer, with exactly $fractionDigits digits. */
    public static function scaled(int $scaled, int $fractionDigits, string $decimal, string $group): string
    {
        $digits = str_pad((string) $scaled, $fractionDigits + 1, '0', STR_PAD_LEFT);
        if ($fractionDigits === 0) {
            return self::group($digits, $group);
        }
        return self::group(substr($digits, 0, -$fractionDigits), $group) . $decimal . substr($digits, -$fractionDigits);
    }

    /** A non-negative number in its shortest exact form, as JSON writes it (1234.5, 1234). */
    public static function shortest(int|float $value, string $decimal, string $group): string
    {
        $repr = is_int($value) ? (string) $value : var_export($value, true);
        $repr = preg_replace('/\.0$/', '', $repr);
        [$int, $fraction] = array_pad(explode('.', $repr, 2), 2, '');
        return self::group($int, $group) . ($fraction === '' ? '' : $decimal . $fraction);
    }

    /** Rounds half away from zero to $fractionDigits and scales to an integer. */
    public static function scale(int|float $value, int $fractionDigits): int
    {
        $scaled = (int) round(abs($value) * 10 ** $fractionDigits);
        return $value < 0 ? -$scaled : $scaled;
    }

    private static function group(string $digits, string $group): string
    {
        $groups = [];
        while (strlen($digits) > 3) {
            array_unshift($groups, substr($digits, -3));
            $digits = substr($digits, 0, -3);
        }
        array_unshift($groups, $digits);
        return implode($group, $groups);
    }
}
