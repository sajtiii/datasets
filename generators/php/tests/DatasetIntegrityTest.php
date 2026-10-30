<?php

declare(strict_types=1);

namespace Sajtii\Datasets\Tests;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Every entity of every dataset, and every relation in model.json, so new datasets and relations
 * are covered without editing this test.
 */
final class DatasetIntegrityTest extends TestCase
{
    /** @return iterable<string, array{string}> */
    public static function datasets(): iterable
    {
        foreach (array_keys(Model::get()['entities']) as $dataset) {
            yield $dataset => [$dataset];
        }
    }

    /** Hydrating checks every field against its declared type (strict_types is on in dist/). */
    #[DataProvider('datasets')]
    public function testEveryEntityLoads(string $dataset): void
    {
        $class = Model::entityClass($dataset);
        $codes = Model::codes($dataset);

        foreach ($codes as $code) {
            self::assertSame($code, $class::from($code)->code);
        }
        self::assertNotEmpty($codes);
    }

    /** @return iterable<string, array{array<string, mixed>}> */
    public static function relations(): iterable
    {
        foreach (Model::get()['relations'] as $r) {
            yield "{$r['from']}.{$r['property']}" => [$r];
        }
        foreach (Model::get()['reverse'] as $r) {
            yield "{$r['on']}.{$r['property']} (reverse)" => [['from' => $r['on'], 'property' => $r['property']]];
        }
        foreach (Model::get()['shortcuts'] as $s) {
            yield "{$s['on']}.{$s['property']} (shortcut)" => [['from' => $s['on'], 'property' => $s['property']]];
        }
    }

    /** @param array<string, mixed> $relation */
    #[DataProvider('relations')]
    public function testEveryRelationResolves(array $relation): void
    {
        $class = Model::entityClass($relation['from']);
        $property = Model::camel($relation['property']);
        $resolved = 0;

        foreach (Model::codes($relation['from']) as $code) {
            $value = $class::from($code)->$property;
            foreach (is_array($value) ? $value : [$value] as $target) {
                self::assertTrue($target === null || is_object($target), "$code.$property");
                $resolved += $target === null ? 0 : 1;
            }
        }
        self::assertGreaterThan(0, $resolved, "no {$relation['from']} has any $property");
    }

    /** @return iterable<string, array{array<string, string>, array<string, string>}> */
    public static function reversePairs(): iterable
    {
        foreach (Model::get()['reverse'] as $reverse) {
            foreach (Model::get()['relations'] as $forward) {
                if ($forward['from'] === $reverse['from'] && $forward['field'] === $reverse['field']) {
                    yield "{$forward['from']}.{$forward['property']} ↔ {$reverse['on']}.{$reverse['property']}" => [$forward, $reverse];
                }
            }
        }
    }

    /**
     * An entity's forward relation points at a target exactly when the target's reverse relation
     * lists the entity.
     *
     * @param array<string, string> $forward
     * @param array<string, string> $reverse
     */
    #[DataProvider('reversePairs')]
    public function testReverseRelationsMirrorForwardOnes(array $forward, array $reverse): void
    {
        $sourceClass = Model::entityClass($forward['from']);
        $forwardProperty = Model::camel($forward['property']);
        $reverseProperty = Model::camel($reverse['property']);
        $expected = [];

        foreach (Model::codes($forward['from']) as $code) {
            $value = $sourceClass::from($code)->$forwardProperty;
            foreach (is_array($value) ? $value : [$value] as $target) {
                if ($target !== null) {
                    $expected[$target->code][] = $code;
                }
            }
        }

        $targetClass = Model::entityClass($reverse['on']);
        foreach (Model::codes($reverse['on']) as $code) {
            $actual = array_map(fn (object $e): string => $e->code, $targetClass::from($code)->$reverseProperty);
            $wanted = $expected[$code] ?? [];
            sort($actual);
            sort($wanted);
            self::assertSame($wanted, $actual, "{$reverse['on']} $code.$reverseProperty");
        }
    }
}
