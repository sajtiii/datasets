<?php

// Hand-written helpers, copied into dist/ by generate.php. Edit generators/php/helpers/, not dist/.

declare(strict_types=1);

namespace Sajtii\Datasets\Helpers;

use Sajtii\Datasets\Language;
use Sajtii\Datasets\Script\Direction;

/** @mixin Language */
trait LanguageHelpers
{
    /** Whether the default script is written right to left; false where it is unknown. */
    public function isRightToLeft(): bool
    {
        return $this->script?->direction === Direction::Rtl;
    }
}
