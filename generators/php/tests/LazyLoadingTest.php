<?php

declare(strict_types=1);

namespace Sajtii\Datasets\Tests;

use PHPUnit\Framework\Attributes\RunInSeparateProcess;
use PHPUnit\Framework\TestCase;
use Sajtii\Datasets\Country;
use Sajtii\Datasets\Currency;

/** Each test runs in a fresh process, so nothing is loaded before it starts. */
final class LazyLoadingTest extends TestCase
{
    #[RunInSeparateProcess]
    public function testALookupLoadsOnlyItsOwnDataset(): void
    {
        Currency::from('HUF');

        self::assertSame(['currencies.php'], self::loadedDatasets());
    }

    #[RunInSeparateProcess]
    public function testRelatedDatasetsLoadWhenARelationIsRead(): void
    {
        $hungary = Country::from('HU');
        self::assertSame(['countries.php'], self::loadedDatasets());

        $hungary->region;
        self::assertSame(['countries.php', 'regions.php'], self::loadedDatasets());
    }

    /** @return list<string> */
    private static function loadedDatasets(): array
    {
        $files = array_filter(get_included_files(), fn (string $f): bool => str_contains($f, '/dist/data/'));
        $names = array_map('basename', array_values($files));
        sort($names);
        return $names;
    }
}
