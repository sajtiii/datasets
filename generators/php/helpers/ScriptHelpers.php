<?php

// Hand-written helpers, copied into dist/ by generate.php. Edit generators/php/helpers/, not dist/.

declare(strict_types=1);

namespace Sajtii\Datasets\Helpers;

use Sajtii\Datasets\Script;
use Sajtii\Datasets\Script\Direction;

/** @mixin Script */
trait ScriptHelpers
{
    /** False where the direction is unknown. */
    public function isRightToLeft(): bool
    {
        return $this->direction === Direction::Rtl;
    }
}
