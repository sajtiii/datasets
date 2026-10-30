<?php

declare(strict_types=1);

namespace Sajtii\Datasets\Tests;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Sajtii\Datasets\Country;
use Sajtii\Datasets\Subdivision;

final class LookupTest extends TestCase
{
    public function testFromReturnsTheEntity(): void
    {
        $country = Country::from('HU');

        self::assertSame('HU', $country->code);
        self::assertSame('Hungary', $country->name->en);
    }

    public function testTheSameCodeReturnsTheSameInstance(): void
    {
        self::assertSame(Country::from('HU'), Country::from('HU'));
        self::assertSame(Country::from('HU'), Country::tryFrom('HU'));
    }

    public function testFromThrowsValueErrorForAnUnknownCode(): void
    {
        $this->expectException(\ValueError::class);
        $this->expectExceptionMessage('Unknown country code "XX"');

        Country::from('XX');
    }

    public function testErrorMessageNamesMultiWordEntitiesInLowerCase(): void
    {
        $this->expectExceptionMessage('Unknown subdivision code "HU-XX"');

        Subdivision::from('HU-XX');
    }

    public function testTryFromReturnsNullForAnUnknownCode(): void
    {
        self::assertNull(Country::tryFrom('XX'));
    }

    /** Codes match exactly: no case folding, trimming or separator normalising. */
    #[DataProvider('nearMisses')]
    public function testLookupsMatchCodesExactly(string $class, string $code): void
    {
        self::assertNull($class::tryFrom($code));
    }

    /** @return iterable<string, array{class-string, string}> */
    public static function nearMisses(): iterable
    {
        yield 'lower case country' => [Country::class, 'hu'];
        yield 'padded country' => [Country::class, ' HU'];
        yield 'underscore locale' => [\Sajtii\Datasets\Locale::class, 'hu_HU'];
        yield 'swapped case locale' => [\Sajtii\Datasets\Locale::class, 'HU-hu'];
    }
}
