<?php
declare(strict_types=1);

class DomainProjectionMapper {
    public static function entities(array $state): array {
        $collections = [
            'projects' => 'project',
            'tasks' => 'task',
            'goals' => 'goal',
            'files' => 'file',
            'people' => 'person',
            'decisions' => 'decision',
            'ideas' => 'idea',
            'organizations' => 'organization',
            'documents' => 'document',
            'calendar' => 'event'
        ];

        $flattened = [];

        foreach ($collections as $key => $expectedType) {
            if (!isset($state[$key]) || !is_array($state[$key])) {
                continue;
            }

            foreach ($state[$key] as $position => $item) {
                if (!isset($item['id'])) {
                    throw new RuntimeException("Entity in collection {$key} missing id");
                }
                
                if (!isset($item['type']) || $item['type'] !== $expectedType) {
                    throw new RuntimeException("Entity in collection {$key} has missing or invalid type");
                }

                $json = json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);

                $displayName = '';
                if (isset($item['name']) && is_string($item['name'])) {
                    $displayName = $item['name'];
                } elseif (isset($item['title']) && is_string($item['title'])) {
                    $displayName = $item['title'];
                }

                $status = '';
                if (isset($item['status']) && is_string($item['status'])) {
                    $status = $item['status'];
                }

                $archived = 0;
                if (isset($item['archived']) && $item['archived'] === true) {
                    $archived = 1;
                }

                if (!isset($item['createdAt'])) {
                    throw new RuntimeException("Entity {$item['id']} missing createdAt");
                }
                
                if (!isset($item['updatedAt'])) {
                    throw new RuntimeException("Entity {$item['id']} missing updatedAt");
                }

                $flattened[] = [
                    'entity_id' => $item['id'],
                    'entity_type' => $item['type'],
                    'position' => $position,
                    'display_name' => $displayName,
                    'status' => $status,
                    'archived' => $archived,
                    'created_at' => self::toUtcDateTime($item['createdAt']),
                    'updated_at' => self::toUtcDateTime($item['updatedAt']),
                    'payload_json' => $json,
                    'payload_hash' => hash('sha256', $json)
                ];
            }
        }

        return $flattened;
    }

    public static function relationships(array $state): array {
        $flattened = [];

        if (!isset($state['relationships']) || !is_array($state['relationships'])) {
            return $flattened;
        }

        $relationshipIds = [];

        foreach ($state['relationships'] as $position => $rel) {
            if (!isset($rel['id'], $rel['source'], $rel['target'], $rel['type'], $rel['createdAt'])) {
                throw new RuntimeException("Relationship missing essential fields");
            }
            
            if (isset($relationshipIds[$rel['id']])) {
                throw new RuntimeException("Duplicate relationship ID: {$rel['id']}");
            }
            $relationshipIds[$rel['id']] = true;

            $json = json_encode($rel, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);

            $flattened[] = [
                'relationship_id' => $rel['id'],
                'position' => $position,
                'source_entity_id' => $rel['source'],
                'target_entity_id' => $rel['target'],
                'relationship_type' => $rel['type'],
                'created_at' => self::toUtcDateTime($rel['createdAt']),
                'payload_json' => $json,
                'payload_hash' => hash('sha256', $json)
            ];
        }

        return $flattened;
    }

    private static function toUtcDateTime(mixed $iso): string {
        if (!is_string($iso) || !preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/', $iso)) {
            throw new RuntimeException("Invalid timestamp format");
        }
        
        try {
            $dt = new DateTimeImmutable($iso);
            $errors = DateTimeImmutable::getLastErrors();
            if ($errors !== false && ($errors['warning_count'] > 0 || $errors['error_count'] > 0)) {
                throw new RuntimeException("Invalid timestamp semantics");
            }
        } catch (\Throwable $e) {
            throw new RuntimeException("Invalid timestamp semantics: " . $e->getMessage());
        }
        
        $dtUtc = $dt->setTimezone(new DateTimeZone('UTC'));
        
        $year = (int)$dtUtc->format('Y');
        if ($year < 1000 || $year > 9999) {
            throw new RuntimeException("Timestamp year out of range for DATETIME: {$year}");
        }
        
        return $dtUtc->format('Y-m-d H:i:s.v');
    }
}
