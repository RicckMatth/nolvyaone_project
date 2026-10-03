# NolvyaOne Workspace Schema Contract

This document defines the canonical structure and invariants for the Workspace State in Phase 06.

## 1. Version Models: Revision vs Schema Version
The system distinguishes strictly between two types of versioning:

* **Workspace Revision (`workspace_states.version`)**: Defines the temporal optimistic locking revision of a workspace document on the server. Examples: 1, 2, 3... 27. It changes on every save. Handled exclusively by `WorkspaceRepository` and API endpoint payloads (`{"version": 27, "state": {...}}`).
* **Document Schema Version (`schemaVersion`)**: Embedded directly inside the AppState JSON. Dictates structural migrations. Example: `{"schemaVersion": 3}`. Only changes during explicit migrations.

**The current canonical Schema Version is `3`.**

## 2. Required Root Fields
A valid Schema 3 workspace MUST contain the following root keys at all times:
- `schemaVersion` (int, exactly 3)
- `user` (object with `name` string up to 60 chars)
- `settings` (object with configurations)
- Entity Collections (Arrays): `projects`, `tasks`, `goals`, `files`, `people`, `decisions`, `ideas`, `organizations`, `documents`, `calendar`, `constellations`, `relationships`, `events`, `flows`, `bills`
- `recentlyViewed` (Array)
- `insightRegistry` (Object)
- `history` (Object containing `baselineAt`, `baseline`, and `changes`)

## 3. Entity Collections
Every entity in the arrays must possess:
- `id`: Globally unique string (e.g. `project_123`)
- `type`: String matching the collection map (e.g., `project` goes in `projects`)
- `name` or `title`: String
- `tags`: Array of strings
- `status`: String (e.g., `tasks` must strictly use: `Backlog`, `Planned`, `In Progress`, `Blocked`, `Done`)

## 4. Sub-Entity Specific Invariants
- **Goals**: `progress` must be numeric (0-100).
- **Tasks**: `project`, if provided, must reference an existing `project` ID.
- **Relationships**: Unique by `source`, `target`, and `type`. Source and target must reference valid IDs. Self-references (`source === target`) are invalid.
- **Constellations**: `color` must be Hex (`#RRGGBB`). `entities` array must reference valid IDs.
- **Bills**: `amount` >= 0, `currency` (BRL|USD|EUR), `reminderDays` 0..365, `recurrence` (none|weekly|monthly|yearly).
- **History**: `sequence` must be strictly increasing. `changes` array limited to 50000 items. Identifications must match.

## 5. Migration Policy
- State is detected dynamically (`detectVersion`).
- Legacy schemas are migrated in memory (`MigrationService.migrateToCurrent`) before they become `AppState`.
- Invalid formats and future schemas (`schemaVersion > 3`) fall into safe recovery (no silent overwrite).
- Migrations never auto-save to the backend to prevent Zero Data Loss invariants. Save only occurs upon an intentional user mutation.
- Any future structural update must increment `CURRENT_SCHEMA_VERSION`, implement explicit JS migrations, and update the PHP `WorkspaceValidator`.
