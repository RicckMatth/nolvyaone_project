<?php
declare(strict_types=1);
require_once __DIR__.'/PulseDeck.php';

final class DeckCompanionError extends RuntimeException {}

function deckCompanionAction(mixed $kind, mixed $target): array
{
    if (!is_string($target) || strlen($target) > 500 || preg_match('/[\x00-\x20\x7f\\\\]/', $target)) {
        throw new DeckCompanionError('Destino inválido.', 422);
    }
    if ($kind === 'app' && in_array($target, ['discord','editor','calculator'], true)) return [$kind, $target];
    if ($kind === 'key' && in_array($target, ['Ctrl+C','MediaPlayPause','VolumeUp','VolumeDown','VolumeMute'], true)) return [$kind, $target];
    if ($kind === 'web' && filter_var($target, FILTER_VALIDATE_URL)) {
        $u = parse_url($target);
        $host = strtolower($u['host'] ?? '');
        if (($u['scheme'] ?? '') === 'https'
            && !isset($u['user']) && !isset($u['pass']) && !isset($u['port'])
            && preg_match('/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])?$/D', $host)
            && !preg_match('/\.(local|localhost|internal|test|invalid|onion|lan)$/D', $host)) return [$kind, $target];
    }
    throw new DeckCompanionError('Ação indisponível no Companion. Use Discord, Bloco de Notas, Calculadora, site HTTPS ou um atalho permitido.', 422);
}

function deckCompanionId(mixed $id): string
{
    if (!is_string($id) || !preg_match('/^[0-9a-f]{32}$/D', $id)) throw new DeckCompanionError('Identificador inválido.', 422);
    return $id;
}

function deckCompanionClientHeader(): string
{
    // Cabeçalho próprio para não depender do encaminhamento de Authorization no CGI.
    $token = $_SERVER['HTTP_X_NOLVYA_DEVICE'] ?? '';
    if (!is_string($token) || !preg_match('/^[0-9a-f]{64}$/D', $token)) throw new DeckCompanionError('Computador não autorizado.', 401);
    return hash('sha256', $token);
}

function deckCompanionQuery(PDO $pdo, string $sql, array $params): PDOStatement
{
    $q = $pdo->prepare($sql);
    $q->execute($params);
    return $q;
}

function deckCompanionName(mixed $name): string
{
    if (!is_string($name) || !preg_match('/^[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,62}$/D', $name)) {
        throw new DeckCompanionError('Nome do PC inválido.', 422);
    }
    return $name;
}

function deckCompanionApprove(PDO $pdo, int $uid, array $body, int $now): array
{
    $fingerprint = $body['fingerprint'] ?? '';
    $expiry = $body['expiry'] ?? 0;
    $name = deckCompanionName($body['name'] ?? null);
    if (!is_string($fingerprint) || !preg_match('/^[0-9a-f]{64}$/D', $fingerprint)
        || !is_int($expiry) || $expiry <= $now || $expiry > $now+305) throw new DeckCompanionError('QR vencido ou inválido. Gere outro no PC.', 422);
    $pdo->beginTransaction();
    // Serialize device enrolments for one account, including code redemption.
    deckCompanionQuery($pdo, 'SELECT id FROM users WHERE id=? FOR UPDATE', [$uid])->fetchColumn();
    $existing = deckCompanionQuery($pdo, 'SELECT id,user_id,revoked_at FROM pulse_deck_devices WHERE token_hash=?', [$fingerprint])->fetch(PDO::FETCH_ASSOC);
    if ($existing) {
        if ((int)$existing['user_id'] !== $uid || $existing['revoked_at'] !== null) throw new DeckCompanionError('QR já vinculado.', 409);
        $pdo->commit();
        return ['id'=>$existing['id']];
    }
    if ((int)deckCompanionQuery($pdo,'SELECT count(*) FROM pulse_deck_devices WHERE user_id=? AND revoked_at IS NULL',[$uid])->fetchColumn() >= 8) throw new DeckCompanionError('Limite de PCs atingido. Remova um PC no Deck.',409);
    $id = bin2hex(random_bytes(16));
    try {
        deckCompanionQuery($pdo,'INSERT INTO pulse_deck_devices(id,user_id,token_hash,name,last_seen,created_at) VALUES(?,?,?,?,0,?)',[$id,$uid,$fingerprint,$name,$now]);
    } catch (PDOException $e) {
        if ((int)($e->errorInfo[1] ?? 0) === 1062) throw new DeckCompanionError('QR já vinculado.',409);
        throw $e;
    }
    $pdo->commit();
    return ['id'=>$id];
}

function deckCompanionRedeem(PDO $pdo, array $body, int $now): array
{
    $code = strtolower(str_replace('-', '', is_string($body['code'] ?? null) ? $body['code'] : ''));
    $name = deckCompanionName($body['name'] ?? null);
    $hash = deckCompanionClientHeader();
    if (!preg_match('/^[a-f0-9]{24}$/D', $code)) throw new DeckCompanionError('Código ou nome inválido.', 422);
    $pdo->beginTransaction();
    $existing = deckCompanionQuery($pdo, 'SELECT id FROM pulse_deck_devices WHERE token_hash=? AND revoked_at IS NULL', [$hash])->fetchColumn();
    if ($existing) { $pdo->commit(); return ['device'=>$existing]; }
    $codeHash = hash('sha256', $code);
    $uid = deckCompanionQuery($pdo, 'SELECT user_id FROM pulse_deck_pairing WHERE code_hash=? AND expires_at>=? FOR UPDATE', [$codeHash,$now])->fetchColumn();
    if (!$uid) throw new DeckCompanionError('Código vencido ou já utilizado. Gere outro no Deck.', 410);
    deckCompanionQuery($pdo, 'SELECT id FROM users WHERE id=? FOR UPDATE', [$uid])->fetchColumn();
    if ((int)deckCompanionQuery($pdo, 'SELECT count(*) FROM pulse_deck_devices WHERE user_id=? AND revoked_at IS NULL', [$uid])->fetchColumn() >= 8) throw new DeckCompanionError('Limite de PCs atingido. Remova um PC no Deck.', 409);
    $id = bin2hex(random_bytes(16));
    deckCompanionQuery($pdo, 'INSERT INTO pulse_deck_devices(id,user_id,token_hash,name,last_seen,created_at) VALUES(?,?,?,?,?,?)', [$id,$uid,$hash,$name,$now,$now]);
    deckCompanionQuery($pdo, 'DELETE FROM pulse_deck_pairing WHERE user_id=?', [$uid]);
    $pdo->commit();
    return ['device'=>$id];
}

function deckCompanionCatalog(mixed $value): array
{
    if (!is_array($value) || !array_is_list($value) || count($value) > 24) {
        throw new DeckCompanionError('O catálogo pode ter até 24 atalhos.',422);
    }
    $out = [];
    $seen = [];
    foreach ($value as $entry) {
        $id = deckCompanionId($entry['id'] ?? null);
        $name = $entry['name'] ?? null;
        $kind = $entry['kind'] ?? null;
        if (isset($seen[$id]) || !is_string($name) || $name !== trim($name) || $name === ''
            || strlen($name) > 160 || preg_match('/[\x00-\x1f\x7f]/', $name) || !in_array($kind,['program','website','media'],true)) {
            throw new DeckCompanionError('Atalho inválido no catálogo.',422);
        }
        $seen[$id] = true;
        try { $icon = deckImageURL($entry['icon'] ?? ''); }
        catch (InvalidArgumentException $e) { throw new DeckCompanionError($e->getMessage(),422); }
        // Nunca guardar caminhos, argumentos, teclas ou a lista de apps do Windows.
        $out[] = ['id'=>$id,'name'=>$name,'kind'=>$kind,'icon'=>$icon];
    }
    return $out;
}

function deckCompanionInventory(mixed $value): array
{
    if (!is_array($value) || !array_is_list($value) || count($value) > 400) {
        throw new DeckCompanionError('O catálogo pode ter até 400 programas.',422);
    }
    $out = [];
    $seen = [];
    foreach ($value as $entry) {
        if (!is_array($entry)) throw new DeckCompanionError('Programa inválido no catálogo.',422);
        $id = deckCompanionId($entry['id'] ?? null);
        $name = $entry['name'] ?? null;
        if (isset($seen[$id]) || ($entry['kind'] ?? null) !== 'program' || !is_string($name)
            || $name !== trim($name) || $name === '' || strlen($name) > 160
            || preg_match('/[\x00-\x1f\x7f]/', $name) || str_contains($name, chr(92)) || str_contains($name, '/')) {
            throw new DeckCompanionError('Programa inválido no catálogo.',422);
        }
        $seen[$id] = true;
        // Rebuild with an allowlist: never store local paths, package names, or parameters.
        $out[] = ['id'=>$id,'name'=>$name,'kind'=>'program'];
    }
    return $out;
}

function deckCompanionDevice(PDO $pdo, string $op, array $body, int $now): array
{
    if ($op === 'redeem') return deckCompanionRedeem($pdo,$body,$now);
    $hash = deckCompanionClientHeader();
    if ($op === 'probe') {
        $id = deckCompanionQuery($pdo,'SELECT id FROM pulse_deck_devices WHERE token_hash=? AND revoked_at IS NULL',[$hash])->fetchColumn();
        if (!$id) throw new DeckCompanionError('QR ainda não aprovado no celular.',404);
        return ['device'=>$id];
    }
    $pdo->beginTransaction();
    $id = deckCompanionQuery($pdo,'SELECT id FROM pulse_deck_devices WHERE token_hash=? AND revoked_at IS NULL FOR UPDATE',[$hash])->fetchColumn();
    if (!$id) throw new DeckCompanionError('Computador desvinculado.',401);
    if ($op === 'catalog_sync') {
        $payload = json_encode(deckCompanionCatalog($body['entries'] ?? null), JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
        deckCompanionQuery($pdo,'INSERT INTO pulse_deck_catalogs(device_id,payload,updated_at) VALUES(?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),updated_at=VALUES(updated_at)',[$id,$payload,$now]);
        $pdo->commit();
        return ['ok'=>true];
    }
    if ($op === 'inventory_sync') {
        $entries = deckCompanionInventory($body['entries'] ?? null);
        if (!$entries) {
            deckCompanionQuery($pdo,'DELETE FROM pulse_deck_app_catalogs WHERE device_id=?',[$id]);
            deckCompanionQuery($pdo,"DELETE FROM pulse_deck_commands WHERE device_id=? AND kind='winapp' AND status='queued'",[$id]);
        } else {
            $payload = json_encode($entries, JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
            deckCompanionQuery($pdo,'INSERT INTO pulse_deck_app_catalogs(device_id,payload,updated_at) VALUES(?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),updated_at=VALUES(updated_at)',[$id,$payload,$now]);
        }
        $pdo->commit();
        return ['ok'=>true];
    }
    if ($op === 'ack') {
        $result = $body['result'] ?? null;
        if (!in_array($result,['done','declined','failed'],true)) throw new DeckCompanionError('Resultado inválido.',422);
        deckCompanionQuery($pdo,"UPDATE pulse_deck_commands SET status=? WHERE id=? AND device_id=? AND status='claimed' AND expires_at>=?",[$result,deckCompanionId($body['id'] ?? null),$id,$now-10]);
        $pdo->commit();
        return ['ok'=>true];
    }
    deckCompanionQuery($pdo,'UPDATE pulse_deck_devices SET last_seen=? WHERE id=? AND last_seen<=?',[$now,$id,$now-5]);
    deckCompanionQuery($pdo,'DELETE FROM pulse_deck_commands WHERE device_id=? AND expires_at<? LIMIT 64',[$id,$now-120]);
    $cmd = deckCompanionQuery($pdo,"SELECT id,kind,target,expires_at FROM pulse_deck_commands WHERE device_id=? AND status='queued' AND expires_at>? ORDER BY created_at,id LIMIT 1 FOR UPDATE",[$id,$now])->fetch(PDO::FETCH_ASSOC);
    if ($cmd) {
        deckCompanionQuery($pdo,"UPDATE pulse_deck_commands SET status='claimed' WHERE id=?",[$cmd['id']]);
        $cmd['ttl'] = (int)$cmd['expires_at'] - $now;
        unset($cmd['expires_at']);
    }
    $pdo->commit();
    return ['command'=>$cmd ?: null];
}

function deckCompanionBrowser(PDO $pdo, int $uid, string $op, array $body, int $now): array
{
    if ($op === 'approve') return deckCompanionApprove($pdo,$uid,$body,$now);
    if ($op === 'catalog') {
        $rows = deckCompanionQuery($pdo,'SELECT d.id,d.name,d.last_seen,c.payload,ac.payload AS apps FROM pulse_deck_devices d LEFT JOIN pulse_deck_catalogs c ON c.device_id=d.id LEFT JOIN pulse_deck_app_catalogs ac ON ac.device_id=d.id WHERE d.user_id=? AND d.revoked_at IS NULL AND (c.device_id IS NOT NULL OR ac.device_id IS NOT NULL) ORDER BY d.created_at DESC,d.id',[$uid])->fetchAll(PDO::FETCH_ASSOC);
        return ['catalog'=>array_map(fn($r)=>[
            'id'=>$r['id'],
            'name'=>$r['name'],
            'online'=>(int)$r['last_seen'] >= $now-20,
            'entries'=>$r['payload'] ? deckCompanionCatalog(json_decode($r['payload'],true,16,JSON_THROW_ON_ERROR)) : [],
            'apps'=>$r['apps'] ? deckCompanionInventory(json_decode($r['apps'],true,16,JSON_THROW_ON_ERROR)) : [],
        ],$rows)];
    }
    if ($op === 'devices') {
        $rows = deckCompanionQuery($pdo,'SELECT id,name,last_seen FROM pulse_deck_devices WHERE user_id=? AND revoked_at IS NULL ORDER BY created_at DESC,id',[$uid])->fetchAll(PDO::FETCH_ASSOC);
        return ['devices'=>array_map(fn($r)=>['id'=>$r['id'],'name'=>$r['name'],'online'=>(int)$r['last_seen'] >= $now-20],$rows)];
    }
    if ($op === 'code') {
        $code = bin2hex(random_bytes(12));
        deckCompanionQuery($pdo,'INSERT INTO pulse_deck_pairing(user_id,code_hash,expires_at) VALUES(?,?,?) ON DUPLICATE KEY UPDATE code_hash=VALUES(code_hash),expires_at=VALUES(expires_at)',[$uid,hash('sha256',$code),$now+300]);
        return ['code'=>strtoupper(implode('-',str_split($code,6)))];
    }
    $device = deckCompanionId($body['device'] ?? null);
    if ($op === 'revoke') {
        $pdo->beginTransaction();
        $changed = deckCompanionQuery($pdo,'UPDATE pulse_deck_devices SET revoked_at=? WHERE id=? AND user_id=? AND revoked_at IS NULL',[$now,$device,$uid])->rowCount();
        if ($changed) {
            deckCompanionQuery($pdo,'DELETE FROM pulse_deck_commands WHERE device_id=?',[$device]);
            // The original Companion remains functional before the optional catalog migration.
            try { deckCompanionQuery($pdo,'DELETE FROM pulse_deck_catalogs WHERE device_id=?',[$device]); }
            catch (PDOException $e) { if ($e->getCode() !== '42S02') throw $e; }
            try { deckCompanionQuery($pdo,'DELETE FROM pulse_deck_app_catalogs WHERE device_id=?',[$device]); }
            catch (PDOException $e) { if ($e->getCode() !== '42S02') throw $e; }
        }
        $pdo->commit();
        return ['ok'=>true];
    }
    if ($op === 'result') {
        $row = deckCompanionQuery($pdo,'SELECT c.status,c.expires_at FROM pulse_deck_commands c JOIN pulse_deck_devices d ON d.id=c.device_id WHERE c.id=? AND d.id=? AND d.user_id=? AND d.revoked_at IS NULL',
            [deckCompanionId($body['id'] ?? null),$device,$uid])->fetch(PDO::FETCH_ASSOC);
        if (!$row) throw new DeckCompanionError('Comando não encontrado.',404);
        $status = $row['status'];
        return ['status'=>in_array($status,['queued','claimed'],true) && (int)$row['expires_at'] <= $now ? 'unknown' : $status];
    }
    $bound = in_array($body['kind'] ?? null,['native','winapp'],true);
    if ($bound) {
        $ref = $body['target'] ?? null;
        if (!is_string($ref) || !preg_match('/^([0-9a-f]{32}):([0-9a-f]{32})$/D',$ref,$match) || $match[1] !== $device) {
            throw new DeckCompanionError('Selecione o PC que publicou este atalho.',422);
        }
        $kind=$body['kind'];
        $target=$match[2];
    } else {
        [$kind,$target] = deckCompanionAction($body['kind'] ?? null,$body['target'] ?? null);
    }
    $pdo->beginTransaction();
    $seen = deckCompanionQuery($pdo,'SELECT last_seen FROM pulse_deck_devices WHERE id=? AND user_id=? AND revoked_at IS NULL FOR UPDATE',[$device,$uid])->fetchColumn();
    if (!$seen || (int)$seen < $now-20) throw new DeckCompanionError('PC indisponível. Abra o Companion e tente de novo.',409);
    if ($bound) {
        $inventory = $kind === 'winapp';
        $sql = $inventory ? 'SELECT payload FROM pulse_deck_app_catalogs WHERE device_id=?' : 'SELECT payload FROM pulse_deck_catalogs WHERE device_id=?';
        $catalog = deckCompanionQuery($pdo,$sql,[$device])->fetchColumn();
        $entries = $catalog ? json_decode($catalog,true,16,JSON_THROW_ON_ERROR) : [];
        $entries = $inventory ? deckCompanionInventory($entries) : deckCompanionCatalog($entries);
        if (!in_array($target,array_column($entries,'id'),true)) throw new DeckCompanionError($inventory ? 'Programa removido ou não compartilhado neste PC.' : 'Atalho removido ou não publicado neste PC.',404);
    }
    $count = (int)deckCompanionQuery($pdo,'SELECT count(*) FROM pulse_deck_commands WHERE device_id=? AND created_at>=?',[$device,$now-10])->fetchColumn();
    if ($count >= 8) throw new DeckCompanionError('Muitos comandos seguidos. Aguarde alguns segundos.',429);
    $id = bin2hex(random_bytes(16));
    deckCompanionQuery($pdo,'INSERT INTO pulse_deck_commands(id,device_id,kind,target,created_at,expires_at) VALUES(?,?,?,?,?,?)',[$id,$device,$kind,$target,$now,$now+12]);
    $pdo->commit();
    return ['id'=>$id];
}
