<?php
declare(strict_types=1);

require_once __DIR__ . '/DomainProjectionMapper.php';

class DomainProjectionRepository {
    public static function sync(PDO $pdo, int $workspaceId, array $state, int $stateVersion): void {
        $entities = DomainProjectionMapper::entities($state);
        $relationships = DomainProjectionMapper::relationships($state);

        // Fetch existing entities mapping: entity_id => ['hash' => payload_hash, 'position' => position]
        $stmt = $pdo->prepare("SELECT entity_id, payload_hash, position FROM entities WHERE workspace_id = ?");
        $stmt->execute([$workspaceId]);
        $existingEntities = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $existingEntities[$row['entity_id']] = [
                'hash' => $row['payload_hash'],
                'position' => (int)$row['position']
            ];
        }

        // Fetch existing relationships mapping: relationship_id => ['hash' => payload_hash, 'position' => position]
        $stmt = $pdo->prepare("SELECT relationship_id, payload_hash, position FROM relationships WHERE workspace_id = ?");
        $stmt->execute([$workspaceId]);
        $existingRels = [];
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $existingRels[$row['relationship_id']] = [
                'hash' => $row['payload_hash'],
                'position' => (int)$row['position']
            ];
        }

        $incomingEntityIds = [];
        $incomingRelIds = [];

        $entitiesToInsert = [];
        $entitiesToUpdate = [];

        foreach ($entities as $entity) {
            $id = $entity['entity_id'];
            $incomingEntityIds[$id] = true;

            if (!isset($existingEntities[$id])) {
                $entitiesToInsert[] = $entity;
            } else {
                $ext = $existingEntities[$id];
                if ($ext['hash'] !== $entity['payload_hash'] || $ext['position'] !== $entity['position']) {
                    $entitiesToUpdate[] = $entity;
                }
            }
        }

        $relsToInsert = [];
        $relsToUpdate = [];

        foreach ($relationships as $rel) {
            $id = $rel['relationship_id'];
            $incomingRelIds[$id] = true;

            if (!isset($existingRels[$id])) {
                $relsToInsert[] = $rel;
            } else {
                $ext = $existingRels[$id];
                if ($ext['hash'] !== $rel['payload_hash'] || $ext['position'] !== $rel['position']) {
                    $relsToUpdate[] = $rel;
                }
            }
        }

        $staleEntityIds = [];
        foreach ($existingEntities as $id => $data) {
            if (!isset($incomingEntityIds[$id])) {
                $staleEntityIds[] = $id;
            }
        }

        $staleRelIds = [];
        foreach ($existingRels as $id => $data) {
            if (!isset($incomingRelIds[$id])) {
                $staleRelIds[] = $id;
            }
        }

        // DELETE ORDER
        // 1. insert/update incoming entities
        // 2. delete stale relationships
        // 3. insert/update incoming relationships
        // 4. delete stale entities
        // 5. update projection metadata

        if (!empty($entitiesToInsert)) {
            $stmtInsertEntity = $pdo->prepare("
                INSERT INTO entities (
                    workspace_id, entity_id, entity_type, position, display_name, status, archived, 
                    created_at, updated_at, payload_json, payload_hash
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            foreach ($entitiesToInsert as $e) {
                $stmtInsertEntity->execute([
                    $workspaceId, $e['entity_id'], $e['entity_type'], $e['position'], 
                    $e['display_name'], $e['status'], $e['archived'], $e['created_at'], 
                    $e['updated_at'], $e['payload_json'], $e['payload_hash']
                ]);
            }
        }

        if (!empty($entitiesToUpdate)) {
            $stmtUpdateEntity = $pdo->prepare("
                UPDATE entities SET 
                    entity_type = ?, position = ?, display_name = ?, status = ?, archived = ?, 
                    created_at = ?, updated_at = ?, payload_json = ?, payload_hash = ?
                WHERE workspace_id = ? AND entity_id = ?
            ");
            foreach ($entitiesToUpdate as $e) {
                $stmtUpdateEntity->execute([
                    $e['entity_type'], $e['position'], $e['display_name'], $e['status'], $e['archived'], 
                    $e['created_at'], $e['updated_at'], $e['payload_json'], $e['payload_hash'],
                    $workspaceId, $e['entity_id']
                ]);
            }
        }

        if (!empty($staleRelIds)) {
            self::batchDelete($pdo, 'relationships', 'relationship_id', $workspaceId, $staleRelIds);
        }

        if (!empty($relsToInsert)) {
            $stmtInsertRel = $pdo->prepare("
                INSERT INTO relationships (
                    workspace_id, relationship_id, position, source_entity_id, target_entity_id, 
                    relationship_type, created_at, payload_json, payload_hash
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            foreach ($relsToInsert as $r) {
                $stmtInsertRel->execute([
                    $workspaceId, $r['relationship_id'], $r['position'], $r['source_entity_id'], 
                    $r['target_entity_id'], $r['relationship_type'], $r['created_at'], 
                    $r['payload_json'], $r['payload_hash']
                ]);
            }
        }

        if (!empty($relsToUpdate)) {
            $stmtUpdateRel = $pdo->prepare("
                UPDATE relationships SET 
                    position = ?, source_entity_id = ?, target_entity_id = ?, relationship_type = ?, 
                    created_at = ?, payload_json = ?, payload_hash = ?
                WHERE workspace_id = ? AND relationship_id = ?
            ");
            foreach ($relsToUpdate as $r) {
                $stmtUpdateRel->execute([
                    $r['position'], $r['source_entity_id'], $r['target_entity_id'], $r['relationship_type'], 
                    $r['created_at'], $r['payload_json'], $r['payload_hash'],
                    $workspaceId, $r['relationship_id']
                ]);
            }
        }

        if (!empty($staleEntityIds)) {
            self::batchDelete($pdo, 'entities', 'entity_id', $workspaceId, $staleEntityIds);
        }

        // Projection Metadata Upsert
        $entityCount = count($entities);
        $relCount = count($relationships);

        $stmtMeta = $pdo->prepare("
            INSERT INTO workspace_domain_projection (
                workspace_id, state_version, entity_count, relationship_count, projected_at
            ) VALUES (?, ?, ?, ?, UTC_TIMESTAMP())
            ON DUPLICATE KEY UPDATE 
                state_version = VALUES(state_version),
                entity_count = VALUES(entity_count),
                relationship_count = VALUES(relationship_count),
                projected_at = VALUES(projected_at)
        ");
        $stmtMeta->execute([$workspaceId, $stateVersion, $entityCount, $relCount]);
    }

    private static function batchDelete(PDO $pdo, string $table, string $idColumn, int $workspaceId, array $ids): void {
        $chunks = array_chunk($ids, 200);
        foreach ($chunks as $chunk) {
            $placeholders = str_repeat('?,', count($chunk) - 1) . '?';
            $sql = "DELETE FROM {$table} WHERE workspace_id = ? AND {$idColumn} IN ({$placeholders})";
            $params = array_merge([$workspaceId], $chunk);
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
        }
    }
}
