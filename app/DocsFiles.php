<?php
declare(strict_types=1);
require_once __DIR__ . '/ToolFiles.php';

/** Authenticated, version-checked document saves. Names are labels, never identifiers. */
function saveNolvyaDoc(PDO $pdo, int $uid, string $id, string $expected, string $filename, string $bytes): array
{
    if (!preg_match('/^[a-f0-9]{32}$/D', $id) || ($expected !== '' && !preg_match('/^[a-f0-9]{64}$/D', $expected))) {
        throw new InvalidArgumentException('Identificador ou versão inválida.');
    }
    $size = strlen($bytes);
    if ($size < 1 || $size > TOOL_FILES_MAX_BYTES) {
        throw new InvalidArgumentException('Documento vazio ou acima de 15 MB.');
    }
    $name = sanitizeToolFilename($filename);
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    $mimes = [
        'docx'=>'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'docm'=>'application/vnd.ms-word.document.macroenabled.12',
        'dotx'=>'application/vnd.openxmlformats-officedocument.wordprocessingml.template',
        'dotm'=>'application/vnd.ms-word.template.macroenabled.12',
        'odt'=>'application/vnd.oasis.opendocument.text', 'ott'=>'application/vnd.oasis.opendocument.text-template',
        'rtf'=>'application/rtf', 'fodt'=>'application/vnd.oasis.opendocument.text-flat-xml',
    ];
    if (!isset($mimes[$ext])) throw new InvalidArgumentException('Formato de documento não suportado para edição na nuvem.');
    $mime = $mimes[$ext];
    $revision = hash('sha256', $bytes);
    ensureToolFilesTable($pdo);
    $pdo->beginTransaction();
    try {
        $q = $pdo->prepare('SELECT user_id, tool_slug, filename, SHA2(payload,256) AS revision FROM tool_files WHERE id=? FOR UPDATE');
        $q->execute([$id]);
        $old = $q->fetch(PDO::FETCH_ASSOC);
        if ($old) {
            if ((int)$old['user_id'] !== $uid || $old['tool_slug'] !== 'wordcraft') {
                throw new DomainException('Documento indisponível.');
            }
            if (!hash_equals((string)$old['revision'], $expected) &&
                !hash_equals((string)$old['revision'], $revision)) {
                throw new RuntimeException('O documento foi alterado em outra sessão. Abra a versão mais recente ou exporte uma cópia.',409);
            }
            $q = $pdo->prepare('UPDATE tool_files SET filename=?, mime=?, byte_size=?, payload=?, updated_at=NOW() WHERE id=? AND user_id=? AND tool_slug=?');
            $q->execute([$name,$mime,$size,$bytes,$id,$uid,'wordcraft']);
        } else {
            if ($expected !== '') throw new RuntimeException('O documento foi excluído. Exporte uma cópia para preservar o conteúdo.',409);
            $q = $pdo->prepare('INSERT INTO tool_files (id,user_id,tool_slug,filename,mime,byte_size,payload) VALUES (?,?,?,?,?,?,?)');
            $q->execute([$id,$uid,'wordcraft',$name,$mime,$size,$bytes]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    return ['id'=>$id,'filename'=>$name,'size'=>$size,'revision'=>$revision];
}
