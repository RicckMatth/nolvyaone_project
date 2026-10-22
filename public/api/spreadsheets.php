<?php
declare(strict_types=1);
require_once dirname(__DIR__,2).'/app/bootstrap.php';
require_once dirname(__DIR__,2).'/app/SpreadsheetValidator.php';
require_once dirname(__DIR__,2).'/app/SpreadsheetRepository.php';
$user=Auth::requireUser();
try {
    $workspace=WorkspaceRepository::currentWorkspace((int)$user['id']);
    if (!SpreadsheetRepository::available()) Response::json(['error'=>'MIGRATION_REQUIRED','message'=>'Módulo indisponível até a migração de planilhas ser aplicada.'],503);
    $method=$_SERVER['REQUEST_METHOD'];
    if ($method==='GET') {
        $id=$_GET['id'] ?? null;
        $offset=filter_var($_GET['offset'] ?? 0,FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>100000]]);
        if ($offset===false) throw new InvalidArgumentException('Paginação inválida.');
        if ($id!==null && (!is_string($id)||!preg_match('/^[a-f0-9]{32}$/D',$id))) throw new InvalidArgumentException('ID inválido.');
        if (!$id) Response::json(['items'=>SpreadsheetRepository::listing((int)$workspace['id'],($_GET['deleted'] ?? '')==='1',$offset)]);
        if (isset($_GET['revisions'])) Response::json(['items'=>SpreadsheetRepository::revisions((int)$workspace['id'],$id,$offset)]);
        $revision=isset($_GET['revision']) ? filter_var($_GET['revision'],FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]) : null;
        if ($revision===false) throw new InvalidArgumentException('Revisão inválida.');
        Response::json(SpreadsheetRepository::get((int)$workspace['id'],$id,$revision));
    }
    if ($method!=='POST') Response::json(['error'=>'METHOD_NOT_ALLOWED'],405);
    WorkspacePolicy::requireWriteState($workspace['role'] ?? null);
    $raw=file_get_contents('php://input',false,null,0,SpreadsheetValidator::MAX_BYTES+16385);
    if ($raw===false || strlen($raw)>SpreadsheetValidator::MAX_BYTES+16384) Response::json(['error'=>'PAYLOAD_TOO_LARGE'],413);
    try { $input=json_decode($raw,true,128,JSON_THROW_ON_ERROR); } catch (JsonException) { Response::json(['error'=>'INVALID_JSON'],400); }
    if (!is_array($input) || array_is_list($input)) throw new InvalidArgumentException('Objeto JSON esperado.');
    Csrf::requireValid($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null);
    $now=time();
    $recent=array_filter($_SESSION['sheet_write_times'] ?? [],fn($time)=>is_int($time) && $time > $now-60);
    if (count($recent)>=120) Response::json(['error'=>'RATE_LIMITED'],429);
    $recent[]=$now; $_SESSION['sheet_write_times']=array_values($recent);
    $action=$input['action'] ?? '';
    if (!in_array($action,['create','save','delete','restore'],true)) throw new InvalidArgumentException('Ação inválida.');
    $id=$input['id'] ?? null; $version=$input['version'] ?? 0;
    if (!is_int($version)||$version<0||$version>=4294967294) throw new InvalidArgumentException('Versão inválida.');
    if ($action!=='create' && (!is_string($id)||!preg_match('/^[a-f0-9]{32}$/D',$id))) throw new InvalidArgumentException('ID inválido.');
    if (isset($input['book']) && !is_array($input['book'])) throw new InvalidArgumentException('Planilha inválida.');
    Response::json(SpreadsheetRepository::write((int)$workspace['id'],(int)$user['id'],$action,$id,$version,$input['book'] ?? null),$action==='create'?201:200);
} catch (WorkspaceAccessDeniedException $e) { Response::json(['error'=>'FORBIDDEN'],403);
} catch (WorkspaceVersionConflictException $e) { Response::json(['error'=>'CONFLICT','currentVersion'=>$e->currentVersion()],409);
} catch (OutOfBoundsException $e) { Response::json(['error'=>$e->getMessage()],404);
} catch (InvalidArgumentException|LengthException $e) { Response::json(['error'=>$e->getMessage()],422);
} catch (Throwable $e) { $id=Security::logException('spreadsheets',$e); Response::json(['error'=>'Falha interna. Código: '.$id],500); }
