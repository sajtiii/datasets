<?php

declare(strict_types=1);

namespace Sajtii\Datasets\Tests;

use PHPUnit\Framework\TestCase;

/**
 * dist/ must be exactly what the generator produces from the current datasets: catches hand edits
 * and a forgotten regenerate.
 */
final class DistTest extends TestCase
{
    private string $output;

    protected function setUp(): void
    {
        $this->output = sys_get_temp_dir() . '/datasets-dist-' . bin2hex(random_bytes(4));
    }

    protected function tearDown(): void
    {
        if (!is_dir($this->output)) {
            return;
        }
        $items = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($this->output, \FilesystemIterator::SKIP_DOTS),
            \RecursiveIteratorIterator::CHILD_FIRST,
        );
        foreach ($items as $item) {
            $item->isDir() ? rmdir($item->getPathname()) : unlink($item->getPathname());
        }
        rmdir($this->output);
    }

    public function testDistMatchesAFreshGeneration(): void
    {
        $generator = dirname(__DIR__) . '/generate.php';
        exec(escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg($generator) . ' ' . escapeshellarg($this->output) . ' 2>&1', $out, $status);
        self::assertSame(0, $status, implode("\n", $out));

        $fresh = self::files($this->output);
        $committed = self::files(dirname(__DIR__) . '/dist');

        self::assertSame(array_keys($fresh), array_keys($committed), 'dist/ has missing or extra files; run generate.php');
        foreach ($fresh as $path => $hash) {
            self::assertSame($hash, $committed[$path], "dist/$path is out of date; run generate.php");
        }
    }

    /** @return array<string, string> path relative to $root => content hash, for src/ and data/ */
    private static function files(string $root): array
    {
        $files = [];
        foreach (['src', 'data'] as $dir) {
            $items = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator("$root/$dir", \FilesystemIterator::SKIP_DOTS));
            foreach ($items as $item) {
                $files[substr($item->getPathname(), strlen($root) + 1)] = (string) hash_file('sha256', $item->getPathname());
            }
        }
        ksort($files);
        return $files;
    }
}
