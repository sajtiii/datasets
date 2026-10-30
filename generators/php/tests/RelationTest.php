<?php

declare(strict_types=1);

namespace Sajtii\Datasets\Tests;

use PHPUnit\Framework\TestCase;
use Sajtii\Datasets\Continent;
use Sajtii\Datasets\Country;
use Sajtii\Datasets\Currency;
use Sajtii\Datasets\Language;
use Sajtii\Datasets\Locale;
use Sajtii\Datasets\Region;
use Sajtii\Datasets\Script;
use Sajtii\Datasets\Subdivision;
use Sajtii\Datasets\Timezone;

/** One example of each kind of relation and field, on known data. */
final class RelationTest extends TestCase
{
    public function testManyToOne(): void
    {
        $hungary = Country::from('HU');

        self::assertSame('EU-EE', $hungary->regionCode);
        self::assertSame(Region::from('EU-EE'), $hungary->region);
        self::assertSame('Europe', $hungary->region->continent->name->en);
    }

    public function testShortcut(): void
    {
        self::assertSame(Continent::from('EU'), Country::from('HU')->continent);
    }

    public function testOptionalManyToOne(): void
    {
        self::assertSame(Locale::from('hu-HU'), Country::from('HU')->locale);
        self::assertNull(Country::from('AQ')->locale);
    }

    public function testManyToMany(): void
    {
        $hungary = Country::from('HU');

        self::assertSame(['HUF'], $hungary->currencyCodes);
        self::assertSame([Currency::from('HUF')], $hungary->currencies);
        self::assertSame([Timezone::from('Europe/Budapest')], $hungary->timezones);
    }

    public function testReverseOfManyToOne(): void
    {
        self::assertContains(Country::from('HU'), Region::from('EU-EE')->countries);
        self::assertCount(4, Continent::from('EU')->regions);
        self::assertContains(Subdivision::from('HU-BU'), Country::from('HU')->subdivisions);
    }

    public function testReverseOfManyToMany(): void
    {
        self::assertContains(Country::from('DE'), Currency::from('EUR')->countries);
        self::assertContains(Country::from('HU'), Timezone::from('Europe/Budapest')->countries);
    }

    public function testSelfReferencingRelations(): void
    {
        $nakhchivan = Subdivision::from('AZ-NX');
        self::assertSame($nakhchivan, Subdivision::from('AZ-BAB')->parent);
        self::assertContains(Subdivision::from('AZ-BAB'), $nakhchivan->children);
        self::assertNull($nakhchivan->parent);

        $kolkata = Timezone::from('Asia/Kolkata');
        self::assertSame($kolkata, Timezone::from('Asia/Calcutta')->canonical);
        self::assertNull($kolkata->canonical);
        self::assertContains(Timezone::from('Asia/Calcutta'), $kolkata->aliases);
    }

    public function testLocaleRelations(): void
    {
        $locale = Locale::from('sr-Latn-RS');

        self::assertSame(Language::from('sr'), $locale->language);
        self::assertSame(Script::from('Latn'), $locale->script);
        self::assertSame(Country::from('RS'), $locale->country);
        self::assertContains($locale, Language::from('sr')->locales);
    }

    public function testOptionalRelationOnLanguage(): void
    {
        self::assertSame(Script::from('Latn'), Language::from('hu')->script);
        self::assertContains(Language::from('hu'), Script::from('Latn')->languages);
    }

    public function testValueTypesEnumsAndMaps(): void
    {
        $hungary = Country::from('HU');

        self::assertSame(Country\UnitsSystem::Metric, $hungary->units->system);
        self::assertSame('🇭🇺', $hungary->flag->emoji);
        self::assertStringStartsWith('<svg', (string) $hungary->flag->svg);
        self::assertSame('Schweiz', Country::from('CH')->name->native['de']);
        self::assertTrue(Locale::from('hu-HU')->date->is24Hour);
    }

    public function testNullableEnumAndOptionalValueObject(): void
    {
        self::assertSame(Script\Direction::Rtl, Script::from('Arab')->direction);
        self::assertNull(Script::from('Brai')->direction);

        self::assertSame(3, Timezone::from('Europe/Budapest')->dst?->starts->month);
        self::assertNull(Timezone::from('Asia/Kolkata')->dst);
    }
}
