<?php

declare(strict_types=1);

namespace Sajtii\Datasets\Tests;

/**
 * generators/model.json and the dataset codes, so tests cover new datasets and relations without
 * being edited.
 */
final class Model
{
    public const string PHP_NAMESPACE = 'Sajtii\\Datasets\\';

    /** @return array{entities: array<string, string>, relations: list<array<string, string>>, reverse: list<array<string, string>>, shortcuts: list<array<string, mixed>>} */
    public static function get(): array
    {
        static $model = null;
        return $model ??= json_decode(
            (string) file_get_contents(dirname(__DIR__, 2) . '/model.json'),
            true,
            flags: JSON_THROW_ON_ERROR,
        );
    }

    /** @return class-string */
    public static function entityClass(string $dataset): string
    {
        /** @var class-string */
        return self::PHP_NAMESPACE . self::get()['entities'][$dataset];
    }

    /** @return list<string> every code in the dataset, as data.json has them */
    public static function codes(string $dataset): array
    {
        $rows = json_decode(
            (string) file_get_contents(dirname(__DIR__, 3) . "/datasets/$dataset/data.json"),
            true,
            flags: JSON_THROW_ON_ERROR,
        );
        unset($rows['$schema']);
        return array_map('strval', array_keys($rows));
    }

    public static function camel(string $name): string
    {
        return lcfirst(str_replace(' ', '', ucwords(str_replace('_', ' ', $name))));
    }
}
