<?php

declare(strict_types=1);

namespace Sajtii\Datasets\Tests;

use PHPUnit\Framework\TestCase;
use Sajtii\Datasets\Country;
use Sajtii\Datasets\Region;

final class ImmutabilityTest extends TestCase
{
    public function testDataPropertiesCannotBeAssigned(): void
    {
        $this->expectException(\Error::class);

        Country::from('HU')->regionCode = 'EU-WE';
    }

    public function testRelationPropertiesCannotBeAssigned(): void
    {
        $this->expectException(\Error::class);

        Country::from('HU')->region = Region::from('EU-WE');
    }

    public function testValueObjectsCannotBeAssigned(): void
    {
        $this->expectException(\Error::class);

        Country::from('HU')->name->en = 'Changed';
    }

    public function testEntitiesCannotBeConstructedDirectly(): void
    {
        self::assertTrue((new \ReflectionClass(Country::class))->getConstructor()?->isPrivate());
    }
}
