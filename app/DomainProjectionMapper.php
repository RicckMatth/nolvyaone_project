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

        foreach ($collections as $key => $type) {
            if (!isset($state[$key]) || !is_array($state[$key])) {
                continue;
            }

            foreach ($state[$key] as $position => $item) {
                if (!isset($item['id'])) {
                    throw new RuntimeException("Entity in collection {$key} missing id");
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

                $flattened[] = [
                    'entity_id' => $item['id'],
                    'entity_type' => $item['type'] ?? $type,
                    'position' => $position,
                    'display_name' => $displayName,
                    'status' => $status,
                    'archived' => $archived,
                    'created_at' => self::toUtcDateTime($item['createdAt'] ?? null),
                    'updated_at' => self::toUtcDateTime($item['updatedAt'] ?? null),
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

        foreach ($state['relationships'] as $position => $rel) {
            if (!isset($rel['id'], $rel['source'], $rel['target'], $rel['type'])) {
                throw new RuntimeException("Relationship missing essential fields");
            }

            $json = json_encode($rel, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);

            $flattened[] = [
                'relationship_id' => $rel['id'],
                'position' => $position,
                'source_entity_id' => $rel['source'],
                'target_entity_id' => $rel['target'],
                'relationship_type' => $rel['type'],
                'created_at' => self::toUtcDateTime($rel['createdAt'] ?? null),
                'payload_json' => $json,
                'payload_hash' => hash('sha256', $json)
            ];
        }

        return $flattened;
    }

    private static function toUtcDateTime(?string $iso): string {
        if (!$iso) {
            return gmdate('Y-m-d H:i:s.000');
        }
        try {
            $dt = new DateTimeImmutable($iso);
            $dt = $dt->setTimezone(new DateTimeZone('UTC'));
            return $dt->format('Y-m-d H:i:s.v');
        } catch (Throwable $e) {
            return gmdate('Y-m-d H:i:s.000');
        }
    }
}
