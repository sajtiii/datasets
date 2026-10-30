<?php

declare(strict_types=1);

namespace Sajtii\Datasets\Tests;

use PHPUnit\Framework\TestCase;

/**
 * The published package is the repository root: its composer.json must load the generated library,
 * and .gitattributes must keep that library in the archive Composer downloads.
 */
final class PackageTest extends TestCase
{
    private const string ROOT = __DIR__ . '/../../..';

    public function testRootManifestAutoloadsTheGeneratedLibrary(): void
    {
        $manifest = json_decode((string) file_get_contents(self::ROOT . '/composer.json'), true, flags: JSON_THROW_ON_ERROR);

        self::assertSame('sajtii/datasets', $manifest['name']);
        self::assertSame('MIT', $manifest['license']);
        self::assertSame(['Sajtii\\Datasets\\' => 'generators/php/dist/src/'], $manifest['autoload']['psr-4']);
        self::assertFileExists(self::ROOT . '/generators/php/dist/src/Country.php');
    }

    public function testArchiveKeepsOnlyThePackage(): void
    {
        $attributes = (string) file_get_contents(self::ROOT . '/.gitattributes');

        foreach (['/composer.json', '/LICENSE', '/NOTICE', '/generators/php/dist'] as $path) {
            self::assertMatchesRegularExpression('#^' . preg_quote($path, '#') . '\s+-export-ignore$#m', $attributes, "$path must stay in the archive");
        }
    }
}
