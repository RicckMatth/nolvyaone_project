<?php
declare(strict_types=1);

final class WorkspaceVersionConflictException extends RuntimeException
{
    private int $currentVersion;

    public function __construct(int $currentVersion, string $message = 'VERSION_CONFLICT', int $code = 409, ?Throwable $previous = null)
    {
        parent::__construct($message, $code, $previous);
        $this->currentVersion = $currentVersion;
    }

    public function currentVersion(): int
    {
        return $this->currentVersion;
    }
}
