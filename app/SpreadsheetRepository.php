<?php
declare(strict_types=1);

final class SpreadsheetRepository
{
    public static function available(): bool
    {
        $q = Database::connection()->query("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('spreadsheet_workbooks','spreadsheet_revisions')");
        return (int)$q->fetchColumn() === 2;
    }
    public static function listing(int $workspace, bool $deleted, int $offset): array
    {
        $q = Database::connection()->prepare("SELECT id,name,version,updated_at,deleted_at,JSON_EXTRACT(payload, '$.projects') AS projects_json,JSON_EXTRACT(payload, '$.favorite') AS favorite_json FROM spreadsheet_workbooks WHERE workspace_id=? AND deleted_at IS " . ($deleted ? 'NOT NULL' : 'NULL') . ' ORDER BY updated_at DESC,id LIMIT 100 OFFSET ' . $offset);
        $q->execute([$workspace]);
        return array_map(function(array $row): array {
            $row['projects']=json_decode($row['projects_json'],true,128,JSON_THROW_ON_ERROR);
            $row['favorite']=json_decode($row['favorite_json'],true,128,JSON_THROW_ON_ERROR);
            unset($row['projects_json'],$row['favorite_json']); return $row;
        },$q->fetchAll());
    }
    public static function get(int $workspace, string $id, ?int $revision = null): array
    {
        $q = Database::connection()->prepare('SELECT * FROM spreadsheet_workbooks WHERE workspace_id=? AND id=?');
        $q->execute([$workspace,$id]); $row = $q->fetch();
        if (!$row) throw new OutOfBoundsException('Planilha não encontrada.');
        if ($revision !== null) {
            $q = Database::connection()->prepare('SELECT payload FROM spreadsheet_revisions WHERE workbook_id=? AND version=?');
            $q->execute([$id,$revision]); $payload = $q->fetchColumn();
            if ($payload === false) throw new OutOfBoundsException('Revisão não encontrada.');
            $row['payload'] = $payload;
        }
        return ['id'=>$row['id'], 'version'=>(int)$row['version'], 'deleted'=>$row['deleted_at'] !== null, 'book'=>json_decode($row['payload'],false,128,JSON_THROW_ON_ERROR)];
    }
    public static function revisions(int $workspace, string $id, int $offset): array
    {
        self::get($workspace,$id);
        $q = Database::connection()->prepare('SELECT version,created_at FROM spreadsheet_revisions WHERE workbook_id=? ORDER BY version DESC LIMIT 50 OFFSET ' . $offset);
        $q->execute([$id]); return $q->fetchAll();
    }
    public static function write(int $workspace, int $user, string $action, ?string $id, int $expected, ?array $book): array
    {
        return Database::transaction(function(PDO $pdo) use ($workspace,$user,$action,$id,$expected,$book): array {
            // Same lock order as workspace saves; validate links against authoritative JSON.
            $q=$pdo->prepare('SELECT payload FROM workspace_states WHERE workspace_id=? FOR UPDATE'); $q->execute([$workspace]);
            $payload=$q->fetchColumn();
            if ($payload === false) throw new OutOfBoundsException('Workspace não encontrado.');
            $state=$payload ? json_decode($payload,true,512,JSON_THROW_ON_ERROR) : [];
            $old=null;
            if ($action !== 'create') {
                $q=$pdo->prepare('SELECT version,payload,deleted_at FROM spreadsheet_workbooks WHERE workspace_id=? AND id=? FOR UPDATE'); $q->execute([$workspace,$id]); $old=$q->fetch();
                if (!$old) throw new OutOfBoundsException('Planilha não encontrada.');
                if ((int)$old['version'] !== $expected) throw new WorkspaceVersionConflictException((int)$old['version']);
                if ($old['deleted_at'] !== null && $action !== 'restore') throw new InvalidArgumentException('Restaure a planilha antes de editar.');
                if (in_array($action,['delete','restore'],true)) $book=json_decode($old['payload'],true,128,JSON_THROW_ON_ERROR);
            }
            $book=SpreadsheetValidator::validate($book ?? []);
            $previous=$old ? json_decode($old['payload'],true,128,JSON_THROW_ON_ERROR) : ['projects'=>[]];
            $valid=array_column($state['projects'] ?? [],'id');
            foreach ($book['projects'] as $project) {
                // Existing orphaned links survive archive/import and remain removable.
                if (!in_array($project,$valid,true) && !in_array($project,$previous['projects'],true)) throw new InvalidArgumentException('Projeto não pertence a este workspace.');
            }
            $json=json_encode($book,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
            $version=$action==='create' ? 1 : $expected+1;
            if ($version >= 4294967295) throw new LengthException('Limite de versões atingido.');
            if ($action==='create') {
                $id=Security::randomPublicId();
                $q=$pdo->prepare('INSERT INTO spreadsheet_workbooks (id,workspace_id,name,version,payload,created_by,updated_by) VALUES (?,?,?,?,?,?,?)'); $q->execute([$id,$workspace,$book['name'],1,$json,$user,$user]);
            } else {
                $q=$pdo->prepare('UPDATE spreadsheet_workbooks SET name=?,version=?,payload=?,updated_by=?,updated_at=CURRENT_TIMESTAMP,deleted_at=' . ($action==='delete' ? 'CURRENT_TIMESTAMP' : 'NULL') . ' WHERE workspace_id=? AND id=?');
                $q->execute([$book['name'],$version,$json,$user,$workspace,$id]);
            }
            $q=$pdo->prepare('INSERT INTO spreadsheet_revisions (workbook_id,version,payload,created_by) VALUES (?,?,?,?)'); $q->execute([$id,$version,$json,$user]);
            return ['id'=>$id,'version'=>$version,'deleted'=>$action==='delete','book'=>$book];
        });
    }
}
