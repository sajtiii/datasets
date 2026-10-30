<?php

// Hand-written helpers, copied into dist/ by generate.php. Edit generators/php/helpers/, not dist/.

declare(strict_types=1);

namespace Sajtii\Datasets\Helpers;

use Sajtii\Datasets\Timezone;

/**
 * Offsets and DST from the zone's own data: its standard offset and regular yearly DST rule.
 * One-off exceptions in the tz database are not seen.
 *
 * @mixin Timezone
 */
trait TimezoneHelpers
{
    /** The UTC offset in seconds at the moment (now by default). */
    public function offsetAt(?\DateTimeInterface $at = null): int
    {
        return $this->isDstAt($at) ? $this->dst->offset : $this->offset;
    }

    public function currentOffset(): int
    {
        return $this->offsetAt();
    }

    public function isDstAt(?\DateTimeInterface $at = null): bool
    {
        if ($this->dst === null) {
            return false;
        }
        $moment = ($at ?? new \DateTimeImmutable())->getTimestamp();
        $year = (int) gmdate('Y', $moment + $this->offset);
        $starts = self::localTime($year, $this->dst->starts->month, $this->dst->starts->week, $this->dst->starts->weekday, $this->dst->starts->time) - $this->offset;
        $ends = self::localTime($year, $this->dst->ends->month, $this->dst->ends->week, $this->dst->ends->weekday, $this->dst->ends->time) - $this->dst->offset;
        return $starts < $ends
            ? $moment >= $starts && $moment < $ends   // northern hemisphere
            : $moment >= $starts || $moment < $ends;  // southern: DST spans the new year
    }

    public function isCurrentlyInDst(): bool
    {
        return $this->isDstAt();
    }

    public function observesDst(): bool
    {
        return $this->dst !== null;
    }

    /** An offset (the standard one by default) as ±HH:MM. */
    public function formatOffset(?int $seconds = null): string
    {
        $seconds ??= $this->offset;
        $abs = abs($seconds);
        return sprintf('%s%02d:%02d', $seconds < 0 ? '-' : '+', intdiv($abs, 3600), intdiv($abs % 3600, 60));
    }

    /** The canonical zone, or this zone if it is canonical. */
    public function resolve(): Timezone
    {
        return $this->canonical ?? $this;
    }

    /** The week-th weekday of the month (week 5 = the last) plus $time seconds, as seconds since the epoch read as UTC. */
    private static function localTime(int $year, int $month, int $week, int $weekday, int $time): int
    {
        $first = gmmktime(0, 0, 0, $month, 1, $year);
        $day = 1 + ($weekday - (int) gmdate('N', $first) + 7) % 7 + ($week - 1) * 7;
        $daysInMonth = (int) gmdate('t', $first);
        while ($day > $daysInMonth) {
            $day -= 7;
        }
        return gmmktime(0, 0, 0, $month, $day, $year) + $time;
    }
}
