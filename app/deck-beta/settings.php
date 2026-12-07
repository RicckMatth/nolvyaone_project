<?php
declare(strict_types=1);

// Only the digest of the time-limited beta invitation is deployed.
// This is independent of the Authenticode-verified public download manifest.
const DECK_BETA_INVITE_HASH = 'bc3e9d075e3e3a5986eb9ffd542331adcf251126ef758de78809e1600248304c';
const DECK_BETA_INVITE_EXPIRES = 1797217200;
const DECK_BETA_VERSION = '0.5.0';

function deckBetaCanDownload(mixed $invite, int $now): bool
{
    $invite = deckBetaInviteCode($invite);
    return $now < DECK_BETA_INVITE_EXPIRES && $invite !== null
        && hash_equals(DECK_BETA_INVITE_HASH, hash('sha256', $invite));
}

function deckBetaInviteCode(mixed $value): ?string
{
    if (!is_string($value)) return null;
    $value = trim($value);
    if (preg_match('/^[a-f0-9]{48}$/D', $value) === 1) return $value;
    if (strlen($value) > 4096 || !filter_var($value, FILTER_VALIDATE_URL)) return null;
    $url = parse_url($value);
    if (!is_array($url)) return null;
    foreach ([(string)($url['query'] ?? ''), (string)($url['fragment'] ?? '')] as $part) {
        parse_str($part, $params);
        $candidate = $params['convite'] ?? $params['invite'] ?? null;
        if (is_string($candidate) && preg_match('/^[a-f0-9]{48}$/D', $candidate) === 1) return $candidate;
    }
    return null;
}

function deckBetaFilename(mixed $architecture): ?string
{
    if (!in_array($architecture, ['x64','arm64'], true)) return null;
    return 'Nolvya-Deck-Companion-'.DECK_BETA_VERSION.'-beta-'.$architecture.'.exe';
}
