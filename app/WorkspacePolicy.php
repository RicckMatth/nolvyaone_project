<?php
declare(strict_types=1);

class WorkspacePolicy
{
    public const ROLE_OWNER = 'owner';
    public const ROLE_ADMIN = 'admin';
    public const ROLE_MEMBER = 'member';
    public const ROLE_VIEWER = 'viewer';

    public static function canWriteState(?string $role): bool
    {
        return in_array($role, [self::ROLE_OWNER, self::ROLE_ADMIN, self::ROLE_MEMBER], true);
    }

    public static function canManageOnboarding(?string $role): bool
    {
        return in_array($role, [self::ROLE_OWNER, self::ROLE_ADMIN], true);
    }

    public static function canSaveOwnTutorialPreference(?string $role): bool
    {
        return in_array($role, [self::ROLE_OWNER, self::ROLE_ADMIN, self::ROLE_MEMBER, self::ROLE_VIEWER], true);
    }

    public static function requireWriteState(?string $role): void
    {
        if (!self::canWriteState($role)) {
            throw new WorkspaceAccessDeniedException('Você não tem permissão para alterar este workspace.');
        }
    }

    public static function requireManageOnboarding(?string $role): void
    {
        if (!self::canManageOnboarding($role)) {
            throw new WorkspaceAccessDeniedException('Você não tem permissão para realizar esta ação.');
        }
    }

    public static function requireSaveOwnTutorialPreference(?string $role): void
    {
        if (!self::canSaveOwnTutorialPreference($role)) {
            throw new WorkspaceAccessDeniedException('Você não tem permissão para realizar esta ação.');
        }
    }
}
