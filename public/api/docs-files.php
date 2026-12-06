<?php
declare(strict_types=1);
require_once dirname(__DIR__,2).'/app/DocsFiles.php';
$uid = requireUser();
try {
    $pdo = db();
    if ($_SERVER['REQUEST_METHOD']==='GET') {
        $id = (string)($_GET['id']??'');
        $file = getToolFile($pdo,$uid,$id);
        if (!$file || $file['tool_slug']!=='wordcraft') respondJson(['message'=>'Documento não encontrado.'],404);
        secureHeaders(false);
        header('Cache-Control: private, no-store');
        header('Content-Type: application/octet-stream');
        header('X-Nolvya-Filename: '.rawurlencode($file['filename']));
        header('X-Nolvya-Revision: '.hash('sha256',(string)$file['payload']));
        header('Content-Length: '.strlen($file['payload']));
        echo $file['payload'];
        exit;
    }
    if ($_SERVER['REQUEST_METHOD']!=='POST') {
        header('Allow: GET, POST');
        respondJson(['message'=>'Método não permitido.'],405);
    }
    assertCsrf($_SERVER['HTTP_X_CSRF_TOKEN']??null);
    $upload = $_FILES['file']??null;
    if (!is_array($upload) || ($upload['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK ||
        !is_uploaded_file((string)($upload['tmp_name']??'')) ||
        (int)($upload['size']??0)>TOOL_FILES_MAX_BYTES) {
        throw new InvalidArgumentException('Falha no envio. Limite de 15 MB por documento.');
    }
    $bytes = file_get_contents($upload['tmp_name'],false,null,0,TOOL_FILES_MAX_BYTES+1);
    if ($bytes===false) throw new InvalidArgumentException('Não foi possível ler o documento.');
    $file=saveNolvyaDoc($pdo,$uid,(string)($_POST['id']??''),(string)($_POST['revision']??''),(string)($_POST['filename']??''),$bytes);
    respondJson(['ok'=>true,'file'=>$file]);
} catch (DomainException $e) {
    respondJson(['message'=>$e->getMessage()],403);
} catch (InvalidArgumentException $e) {
    respondJson(['message'=>$e->getMessage()],422);
} catch (Throwable $e) {
    if ($e->getCode()===409) respondJson(['message'=>$e->getMessage()],409);
    error_log('[nolvya] Docs save: '.$e->getMessage());
    respondJson(['message'=>'Não foi possível gravar o documento no MySQL.'],500);
}
