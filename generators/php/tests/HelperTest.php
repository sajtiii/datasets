<?php

declare(strict_types=1);

namespace Sajtii\Datasets\Tests;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Sajtii\Datasets\Continent;
use Sajtii\Datasets\Country;
use Sajtii\Datasets\Currency;
use Sajtii\Datasets\Language;
use Sajtii\Datasets\Locale;
use Sajtii\Datasets\Script;
use Sajtii\Datasets\Timezone;

/** Known results for every helper, including their edge cases. */
final class HelperTest extends TestCase
{
    private const string NBSP = "\u{a0}";

    /** @return iterable<string, array{string}> */
    public static function datasets(): iterable
    {
        foreach (array_keys(Model::get()['entities']) as $dataset) {
            yield $dataset => [$dataset];
        }
    }

    #[DataProvider('datasets')]
    public function testEveryEntityHasEveryHelperInTheModel(string $dataset): void
    {
        $class = Model::entityClass($dataset);
        self::assertTrue(method_exists($class, 'all'), "$class::all()");
        foreach (Model::get()['helpers'][$dataset] ?? [] as $helper) {
            self::assertTrue(method_exists($class, Model::camel($helper)), "$class::" . Model::camel($helper) . '()');
        }
    }

    public function testAllReturnsEveryEntityInCodeOrder(): void
    {
        $countries = Country::all();
        self::assertCount(count(Model::codes('countries')), $countries);
        self::assertSame(Country::from('AD'), $countries[0]);
        self::assertSame(['AF', 'AN', 'AS', 'EU', 'NA', 'OC', 'SA'], array_map(fn (Continent $c) => $c->code, Continent::all()));
    }

    /** @return iterable<string, array{string, string, int}> */
    public static function offsets(): iterable
    {
        // EU: last Sunday of March / October at 01:00 UTC
        yield 'Budapest winter' => ['Europe/Budapest', '2026-01-15T12:00:00Z', 3600];
        yield 'Budapest before spring switch' => ['Europe/Budapest', '2026-03-29T00:59:59Z', 3600];
        yield 'Budapest at spring switch' => ['Europe/Budapest', '2026-03-29T01:00:00Z', 7200];
        yield 'Budapest before autumn switch' => ['Europe/Budapest', '2026-10-25T00:59:59Z', 7200];
        yield 'Budapest at autumn switch' => ['Europe/Budapest', '2026-10-25T01:00:00Z', 3600];
        // southern hemisphere: DST from the first Sunday of October to the first Sunday of April
        yield 'Sydney summer' => ['Australia/Sydney', '2026-01-15T00:00:00Z', 39600];
        yield 'Sydney before DST ends' => ['Australia/Sydney', '2026-04-04T15:59:59Z', 39600];
        yield 'Sydney when DST ends' => ['Australia/Sydney', '2026-04-04T16:00:00Z', 36000];
        yield 'Sydney before DST starts' => ['Australia/Sydney', '2026-10-03T15:59:59Z', 36000];
        yield 'Sydney when DST starts' => ['Australia/Sydney', '2026-10-03T16:00:00Z', 39600];
        // US: second Sunday of March 02:00 EST, first Sunday of November 02:00 EDT
        yield 'New York before DST' => ['America/New_York', '2026-03-08T06:59:59Z', -18000];
        yield 'New York at DST' => ['America/New_York', '2026-03-08T07:00:00Z', -14400];
        yield 'New York before DST ends' => ['America/New_York', '2026-11-01T05:59:59Z', -14400];
        yield 'New York when DST ends' => ['America/New_York', '2026-11-01T06:00:00Z', -18000];
        // a rule time past midnight: the Thursday before the last Sunday at 26:00
        yield 'Jerusalem before DST' => ['Asia/Jerusalem', '2026-03-26T23:59:59Z', 7200];
        yield 'Jerusalem at DST' => ['Asia/Jerusalem', '2026-03-27T00:00:00Z', 10800];
        yield 'Kolkata never changes' => ['Asia/Kolkata', '2026-07-01T00:00:00Z', 19800];
    }

    #[DataProvider('offsets')]
    public function testOffsetAt(string $zone, string $moment, int $offset): void
    {
        $timezone = Timezone::from($zone);
        $at = new \DateTimeImmutable($moment);

        self::assertSame($offset, $timezone->offsetAt($at));
        self::assertSame($offset !== $timezone->offset, $timezone->isDstAt($at));
    }

    public function testCurrentHelpersUseNow(): void
    {
        $budapest = Timezone::from('Europe/Budapest');

        self::assertSame($budapest->offsetAt(new \DateTimeImmutable()), $budapest->currentOffset());
        self::assertSame($budapest->isDstAt(new \DateTimeImmutable()), $budapest->isCurrentlyInDst());
    }

    public function testObservesDst(): void
    {
        self::assertTrue(Timezone::from('Europe/Budapest')->observesDst());
        self::assertFalse(Timezone::from('Asia/Kolkata')->observesDst());
        self::assertFalse(Timezone::from('Asia/Kolkata')->isDstAt(new \DateTimeImmutable('2026-07-01T00:00:00Z')));
    }

    public function testFormatOffset(): void
    {
        self::assertSame('+05:45', Timezone::from('Asia/Kathmandu')->formatOffset());
        self::assertSame('-03:30', Timezone::from('America/St_Johns')->formatOffset());
        self::assertSame('-10:00', Timezone::from('Pacific/Honolulu')->formatOffset());
        self::assertSame('+00:00', Timezone::from('UTC')->formatOffset());
        self::assertSame('+02:00', Timezone::from('Europe/Budapest')->formatOffset(7200));
    }

    public function testResolve(): void
    {
        $kolkata = Timezone::from('Asia/Kolkata');

        self::assertSame($kolkata, Timezone::from('Asia/Calcutta')->resolve());
        self::assertSame($kolkata, $kolkata->resolve());
    }

    public function testMinorUnits(): void
    {
        self::assertSame(1250, Currency::from('HUF')->toMinorUnits(12.5));
        self::assertSame(1235, Currency::from('JPY')->toMinorUnits(1234.5));
        self::assertSame(-1235, Currency::from('JPY')->toMinorUnits(-1234.5));
        self::assertSame(1500, Currency::from('BHD')->toMinorUnits(1.5));
        self::assertSame(12.5, Currency::from('HUF')->fromMinorUnits(1250));
        self::assertEquals(1235, Currency::from('JPY')->fromMinorUnits(1235));
    }

    public function testFormatAmount(): void
    {
        self::assertSame('1' . self::NBSP . '234,50 Ft', Currency::from('HUF')->formatAmount(1234.5, Locale::from('hu-HU')));
        self::assertSame('0,50 €', Currency::from('EUR')->formatAmount(0.5, Locale::from('de-DE')));
        self::assertSame('-$1,234.57', Currency::from('USD')->formatAmount(-1234.567, Locale::from('en-US')));
        self::assertSame('￥1,235', Currency::from('JPY')->formatAmount(1234.5));
        self::assertSame('1.500 د.ب.', Currency::from('BHD')->formatAmount(1.5));
    }

    public function testFormatNumber(): void
    {
        $hu = Locale::from('hu-HU');
        $en = Locale::from('en-US');

        self::assertSame('1' . self::NBSP . '234' . self::NBSP . '567,891', $hu->formatNumber(1234567.891));
        self::assertSame('1' . self::NBSP . '234' . self::NBSP . '567,89', $hu->formatNumber(1234567.891, 2));
        self::assertSame('-1,234.5', $en->formatNumber(-1234.5));
        self::assertSame('1,234', $en->formatNumber(1234));
        self::assertSame('999', $en->formatNumber(999));
        self::assertSame('1,000', $en->formatNumber(1000));
        self::assertSame('1', $en->formatNumber(0.5, 0));
        self::assertSame('0', $en->formatNumber(-0.4, 0));
        self::assertSame('2.50', $en->formatNumber(2.5, 2));
    }

    public function testRightToLeft(): void
    {
        self::assertTrue(Locale::from('ar-EG')->isRightToLeft());
        self::assertFalse(Locale::from('hu-HU')->isRightToLeft());
        self::assertTrue(Script::from('Arab')->isRightToLeft());
        self::assertFalse(Script::from('Latn')->isRightToLeft());
        self::assertFalse(Script::from('Brai')->isRightToLeft());
        self::assertTrue(Language::from('ar')->isRightToLeft());
        self::assertFalse(Language::from('hu')->isRightToLeft());

        $withoutScript = array_find(Language::all(), fn (Language $l) => $l->scriptCode === null);
        self::assertNotNull($withoutScript);
        self::assertFalse($withoutScript->isRightToLeft());
    }

    /** @return iterable<string, array{string, string, bool}> */
    public static function phoneNumbers(): iterable
    {
        yield 'international' => ['HU', '+36 1 234 5678', true];
        yield 'with national prefix' => ['HU', '06 1 234 5678', true];
        yield 'with international prefix' => ['HU', '0036 1 234 5678', true];
        yield 'national without prefix' => ['HU', '1 234 5678', true];
        yield 'too short' => ['HU', '+36 1 234', false];
        yield 'another country' => ['HU', '+44 1 234 5678', false];
        yield 'punctuation' => ['US', '(212) 555-0123', true];
        yield 'US international' => ['US', '+1 212 555 0123', true];
        yield 'US international prefix' => ['US', '011 1 212 555 0123', true];
        yield 'no numbering plan' => ['AQ', '+672 12 345', false];
    }

    #[DataProvider('phoneNumbers')]
    public function testIsValidPhoneNumber(string $country, string $number, bool $valid): void
    {
        self::assertSame($valid, Country::from($country)->isValidPhoneNumber($number));
    }
}
