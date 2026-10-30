<?php

// Hand-written helpers, copied into dist/ by generate.php. Edit generators/php/helpers/, not dist/.

declare(strict_types=1);

namespace Sajtii\Datasets\Helpers;

use Sajtii\Datasets\Country;

/** @mixin Country */
trait CountryHelpers
{
    /**
     * Whether the number (national or international, spaces and punctuation ignored) is a valid
     * number of this country.
     */
    public function isValidPhoneNumber(string $number): bool
    {
        $phone = $this->phone;
        if ($phone->pattern === null || $phone->prefixes->country === null) {
            return false;
        }
        $number = trim($number);
        $digits = (string) preg_replace('/\D+/', '', $number);
        $code = substr($phone->prefixes->country, 1);

        // the national numbers the input could stand for
        $candidates = [];
        if (str_starts_with($number, '+')) {
            if (str_starts_with($digits, $code)) {
                $candidates[] = substr($digits, strlen($code));
            }
        } else {
            $international = $phone->prefixes->international;
            if ($international !== null && preg_match('~^(?:' . $international . ')' . $code . '~', $digits, $match)) {
                $candidates[] = substr($digits, strlen($match[0]));
            }
            $national = $phone->prefixes->national;
            if ($national !== null && str_starts_with($digits, $national)) {
                $candidates[] = substr($digits, strlen($national));
            }
            $candidates[] = $digits;
        }

        foreach ($candidates as $candidate) {
            if (in_array(strlen($candidate), $phone->lengths, true) && preg_match('~^(?:' . $phone->pattern . ')$~', $candidate) === 1) {
                return true;
            }
        }
        return false;
    }
}
