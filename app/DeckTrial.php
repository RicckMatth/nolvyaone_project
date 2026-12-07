<?php
declare(strict_types=1);

const DECK_TRIAL_SECONDS = 604800;

function deckTrialStatus(PDO $pdo, int $uid, int $now): array
{
    $q = $pdo->prepare('SELECT started_at,expires_at FROM pulse_deck_trials WHERE user_id=?');
    $q->execute([$uid]);
    $row = $q->fetch(PDO::FETCH_ASSOC);
    if (!$row) return ['claimed'=>false,'active'=>false,'expiresAt'=>null,'remaining'=>0];
    $expires = (int)$row['expires_at'];
    return ['claimed'=>true,'active'=>$expires > $now,'expiresAt'=>$expires,'remaining'=>max(0,$expires-$now)];
}

function deckTrialClaim(PDO $pdo, int $uid, int $now): array
{
    $pdo->beginTransaction();
    try {
        $q = $pdo->prepare('SELECT started_at,expires_at FROM pulse_deck_trials WHERE user_id=? FOR UPDATE');
        $q->execute([$uid]);
        $row = $q->fetch(PDO::FETCH_ASSOC);
        if ($row) { $pdo->commit(); return deckTrialStatus($pdo,$uid,$now); }
        $q = $pdo->prepare('INSERT INTO pulse_deck_trials(user_id,started_at,expires_at) VALUES(?,?,?)');
        $q->execute([$uid,$now,$now+DECK_TRIAL_SECONDS]);
        $pdo->commit();
        return ['claimed'=>true,'active'=>true,'expiresAt'=>$now+DECK_TRIAL_SECONDS,'remaining'=>DECK_TRIAL_SECONDS];
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
}
